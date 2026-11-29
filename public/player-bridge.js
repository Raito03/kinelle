/*
 * Kinelle player bridge.
 *
 * Injected at document start into EVERY frame by the Android app
 * (WebViewCompat.addDocumentStartJavaScript) and the desktop app (Tauri
 * initialization script for all frames). A web page cannot do this to a
 * cross-origin player, so in a plain browser this file is never run.
 *
 * In the app's own page it only announces itself. Inside player frames it
 * finds the <video>, reports its state to the app, and carries out the app's
 * commands: play, seek, speed, volume, subtitles, picture. Commands travel
 * down through every frame; state goes straight to the top window.
 */
(function () {
  'use strict';
  if (window.__kinelleBridgeLoaded) return;
  window.__kinelleBridgeLoaded = true;

  var NS = 'kinelle-bridge';
  var TOKEN = '__KINELLE_TOKEN__';
  var isTop = window === window.top;

  if (isTop) {
    // The app checks for this to know the controls can work
    window.__KINELLE_BRIDGE__ = { token: TOKEN, version: 1 };
    return;
  }

  var fid = Math.random().toString(36).slice(2, 10);
  var depth = 0;
  try {
    for (var w = window; w !== window.top && depth < 10; w = w.parent) depth++;
  } catch (e) {
    depth = 1;
  }

  // ---------- messaging ----------

  function send(msg) {
    msg.ns = NS;
    msg.token = TOKEN;
    msg.fid = fid;
    msg.depth = depth;
    try {
      msg.origin = location.origin;
    } catch (e) {
      msg.origin = '';
    }
    try {
      window.top.postMessage(msg, '*');
    } catch (e) {
      /* top went away */
    }
  }

  function relayDown(data) {
    for (var i = 0; i < window.frames.length; i++) {
      try {
        window.frames[i].postMessage(data, '*');
      } catch (e) {
        /* frame went away */
      }
    }
  }

  // ---------- finding the video ----------

  // Players built on web components keep the <video> in a shadow root;
  // record every root, open or closed, as it is made.
  var shadowRoots = [];
  try {
    var attach = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function () {
      var root = attach.apply(this, arguments);
      shadowRoots.push(root);
      return root;
    };
  } catch (e) {
    /* not patchable here */
  }

  function allVideos() {
    var list = Array.prototype.slice.call(document.getElementsByTagName('video'));
    for (var i = 0; i < shadowRoots.length; i++) {
      try {
        var found = shadowRoots[i].querySelectorAll('video');
        for (var j = 0; j < found.length; j++) list.push(found[j]);
      } catch (e) {
        /* root detached */
      }
    }
    return list;
  }

  function score(v) {
    var r = v.getBoundingClientRect();
    var area = Math.max(0, r.width) * Math.max(0, r.height);
    var d = isFinite(v.duration) ? v.duration : 0;
    return (v.readyState > 0 ? 2 : 0) + (d > 120 ? 6 : d > 0 ? 1 : 0) + area / 1e6;
  }

  var current = null;

  function best() {
    var vids = allVideos();
    var top = null;
    var topScore = -1;
    for (var i = 0; i < vids.length; i++) {
      var s = score(vids[i]);
      if (s > topScore) {
        topScore = s;
        top = vids[i];
      }
    }
    if (top && top !== current) {
      current = top;
      watch(top);
      applyPicture();
      applyCueStyle();
    }
    return current && current.isConnected ? current : top;
  }

  // ---------- settings the app has asked for ----------

  var cfg = { keys: false };
  var picture = { fit: '', zoom: 1, brightness: 1, contrast: 1, saturate: 1, hue: 0 };
  var cueStyle = null;
  var subDelay = 0;
  var cueBase = typeof WeakMap === 'function' ? new WeakMap() : null;
  var loop = null;
  var probeMuted = false;
  var audio = null;
  var wantedRate = 0;

  function applyPicture() {
    var v = current;
    if (!v) return;
    var f = [];
    if (picture.brightness !== 1) f.push('brightness(' + picture.brightness + ')');
    if (picture.contrast !== 1) f.push('contrast(' + picture.contrast + ')');
    if (picture.saturate !== 1) f.push('saturate(' + picture.saturate + ')');
    if (picture.hue) f.push('hue-rotate(' + picture.hue + 'deg)');
    v.style.setProperty('filter', f.join(' ') || 'none', 'important');
    if (picture.fit) v.style.setProperty('object-fit', picture.fit, 'important');
    else v.style.removeProperty('object-fit');
    if (picture.zoom !== 1) v.style.setProperty('transform', 'scale(' + picture.zoom + ')', 'important');
    else v.style.removeProperty('transform');
  }

  function applyCueStyle() {
    if (!cueStyle) return;
    var css =
      'video::cue{font-size:' + cueStyle.size + '% !important;color:' + cueStyle.color + ' !important;' +
      'background-color:rgba(0,0,0,' + cueStyle.bg + ') !important;' +
      'text-shadow:0 0 4px #000,0 0 2px #000 !important;font-family:Inter,Arial,sans-serif !important}';
    var roots = [document].concat(shadowRoots);
    for (var i = 0; i < roots.length; i++) {
      try {
        var host = roots[i] === document ? document.head || document.documentElement : roots[i];
        if (!host) continue;
        var el = host.querySelector ? host.querySelector('style[data-kinelle-cue]') : null;
        if (!el) {
          el = document.createElement('style');
          el.setAttribute('data-kinelle-cue', '');
          host.appendChild(el);
        }
        el.textContent = css;
      } catch (e) {
        /* root detached */
      }
    }
    var v = current;
    if (!v) return;
    eachShowingCue(v, function (cue) {
      try {
        cue.snapToLines = false;
        cue.line = cueStyle.line;
      } catch (e) {
        /* read-only cue */
      }
    });
  }

  function eachShowingCue(v, fn) {
    for (var i = 0; i < v.textTracks.length; i++) {
      var tr = v.textTracks[i];
      if (tr.mode !== 'showing' || !tr.cues) continue;
      for (var j = 0; j < tr.cues.length; j++) fn(tr.cues[j]);
    }
  }

  function applyDelay() {
    var v = current;
    if (!v || !cueBase) return;
    eachShowingCue(v, function (cue) {
      var base = cueBase.get(cue);
      if (!base) {
        base = { s: cue.startTime, e: cue.endTime };
        cueBase.set(cue, base);
      }
      try {
        cue.startTime = Math.max(0, base.s + subDelay);
        cue.endTime = Math.max(0, base.e + subDelay);
      } catch (e) {
        /* read-only cue */
      }
    });
  }

  // Volume above 100% needs Web Audio. Only safe for video the frame itself
  // fetched (blob: from HLS/DASH players), and once the frame has been used,
  // otherwise the audio context starts suspended and the sound would stop.
  function canBoost(v) {
    var src = v.currentSrc || v.src || '';
    var active = !navigator.userActivation || navigator.userActivation.hasBeenActive;
    return active && (src.indexOf('blob:') === 0 || src.indexOf(location.origin) === 0);
  }

  function setVolume(v, level) {
    level = Math.max(0, Math.min(2, level));
    if (level > 1 && !audio && canBoost(v)) {
      try {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        var ctx = new Ctx();
        var src = ctx.createMediaElementSource(v);
        var gain = ctx.createGain();
        src.connect(gain);
        gain.connect(ctx.destination);
        audio = { ctx: ctx, gain: gain, video: v };
        ctx.resume();
      } catch (e) {
        audio = null;
      }
    }
    if (audio && audio.video === v) {
      v.volume = Math.min(1, level);
      audio.gain.gain.value = level > 1 ? level : 1;
    } else {
      v.volume = Math.min(1, level);
    }
    if (level > 0 && v.muted && !probeMuted) v.muted = false;
  }

  function volumeOf(v) {
    if (audio && audio.video === v && audio.gain.gain.value > 1) return audio.gain.gain.value;
    return v.volume;
  }

  // ---------- reporting ----------

  var watched = typeof WeakSet === 'function' ? new WeakSet() : null;
  var EVENTS = ['play', 'pause', 'ratechange', 'volumechange', 'loadedmetadata', 'durationchange', 'seeked', 'playing', 'waiting', 'ended', 'emptied'];

  function watch(v) {
    if (!watched || watched.has(v)) return;
    watched.add(v);
    for (var i = 0; i < EVENTS.length; i++) {
      v.addEventListener(EVENTS[i], onVideoEvent, true);
    }
    v.addEventListener('timeupdate', onTime, true);
    if (v.textTracks && v.textTracks.addEventListener) {
      v.textTracks.addEventListener('addtrack', function () {
        report();
      });
      v.textTracks.addEventListener('change', function () {
        applyCueStyle();
        applyDelay();
      });
    }
  }

  function onVideoEvent(e) {
    var v = e.target;
    if (v !== current) return;
    // Some players reset the speed when a new source loads
    if ((e.type === 'loadedmetadata' || e.type === 'playing') && wantedRate && v.playbackRate !== wantedRate) {
      v.playbackRate = wantedRate;
    }
    if (e.type === 'ended' && v.duration > 120) send({ t: 'event', name: 'ended' });
    if (e.type === 'playing' && v.duration > 120) send({ t: 'event', name: 'playing' });
    report();
  }

  function onTime(e) {
    var v = e.target;
    if (v !== current || !loop) return;
    if (v.currentTime >= loop.b || v.currentTime < loop.a - 0.5) v.currentTime = loop.a;
  }

  function tracksOf(v) {
    var out = [];
    if (!v.textTracks) return out;
    for (var i = 0; i < v.textTracks.length; i++) {
      var tr = v.textTracks[i];
      if (tr.kind !== 'subtitles' && tr.kind !== 'captions') continue;
      out.push({ i: i, label: tr.label || '', lang: tr.language || '', mode: tr.mode, ours: !!tr.__kinelle });
    }
    return out;
  }

  function bufferedEnd(v) {
    try {
      for (var i = v.buffered.length - 1; i >= 0; i--) {
        if (v.buffered.start(i) <= v.currentTime + 1) return v.buffered.end(i);
      }
    } catch (e) {
      /* no ranges */
    }
    return 0;
  }

  var lastReport = '';
  function report() {
    var v = best();
    if (!v) return;
    var d = isFinite(v.duration) ? v.duration : 0;
    var state = {
      paused: v.paused,
      ended: v.ended,
      time: v.currentTime || 0,
      duration: d,
      buffered: bufferedEnd(v),
      rate: v.playbackRate,
      volume: volumeOf(v),
      muted: v.muted && !probeMuted,
      ready: v.readyState,
      waiting: v.readyState < 3 && !v.paused,
      width: v.videoWidth,
      height: v.videoHeight,
      tracks: tracksOf(v),
      boost: canBoost(v),
      loop: loop,
      area: Math.round(v.getBoundingClientRect().width * v.getBoundingClientRect().height),
    };
    var key = JSON.stringify(state);
    if (key === lastReport) return;
    lastReport = key;
    send({ t: 'state', v: state });
  }

  setInterval(report, 500);

  // ---------- "does this page have the title?" ----------

  var NOT_FOUND = /(not\s+found|no\s+(sources?|streams?|links?|servers?|results?|video)\s+(were\s+)?(found|available)|(media|video|movie|episode|content|title|file)\s+(is\s+)?(not\s+available|unavailable|not\s+exist|does\s+not\s+exist|has\s+been\s+removed)|couldn'?t\s+find|could\s+not\s+find|unable\s+to\s+(find|load)|we\s+couldn'?t|coming\s+soon|error\s+404|404\s*[-:|]|page\s+not\s+found)/i;

  function pageReport() {
    var status = 0;
    try {
      var nav = performance.getEntriesByType('navigation')[0];
      status = (nav && nav.responseStatus) || 0;
    } catch (e) {
      /* old engine */
    }
    var text = '';
    try {
      text = ((document.body && document.body.innerText) || '').slice(0, 3000);
    } catch (e) {
      /* no body */
    }
    var hasVideo = allVideos().length > 0;
    send({
      t: 'page',
      status: status,
      notFound: !hasVideo && NOT_FOUND.test(text) && text.length < 2000,
      textLength: text.length,
      hasVideo: hasVideo,
      title: (document.title || '').slice(0, 120),
      snippet: text.slice(0, 160).replace(/\s+/g, ' '),
    });
  }

  function onReady() {
    pageReport();
    setTimeout(pageReport, 2500);
    setTimeout(pageReport, 6000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();

  // ---------- starting a player that waits for a click (server scan) ----------

  var PLAY_SELECTORS = [
    '.vjs-big-play-button', '.jw-display-icon-display', '.jw-icon-display', '.jw-display-icon-container',
    '.plyr__control--overlaid', '.art-state', '.dplayer-mobile-play', '.mejs__overlay-button', '.fp-play',
    '.shaka-play-button', 'media-play-button', '.vds-play-button', '[data-media-play-button]',
    '#pl_but', '.play-button', '.playButton', '.play-btn', '.btn-play', '#play-button', '#playbtn',
    'button[aria-label="Play"]', 'button[aria-label="play"]', '[title="Play"]', 'button.play',
  ];

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.width > 8 && r.height > 8 && getComputedStyle(el).visibility !== 'hidden';
  }

  function probe() {
    var v = best();
    if (v && (v.currentSrc || v.src || v.querySelector('source'))) {
      if (v.paused) {
        probeMuted = true;
        v.muted = true;
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      }
      return 'played';
    }
    for (var i = 0; i < PLAY_SELECTORS.length; i++) {
      var el = null;
      try {
        el = document.querySelector(PLAY_SELECTORS[i]);
      } catch (e) {
        el = null;
      }
      if (el && visible(el)) {
        el.click();
        return 'clicked';
      }
    }
    return 'none';
  }

  // ---------- commands ----------

  function run(cmd, arg) {
    var v = best();
    if (cmd === 'probe') return probe();
    if (!v) return 'no-video';
    switch (cmd) {
      case 'found':
        // The scan found this player: undo the muted probe and carry on
        if (probeMuted) {
          probeMuted = false;
          v.muted = false;
        }
        if (arg && arg.startAt > 0 && v.currentTime < 5 && v.duration > arg.startAt) v.currentTime = arg.startAt;
        if (arg && arg.pause) v.pause();
        else if (v.paused) {
          var pp = v.play();
          if (pp && pp.catch) pp.catch(function () {});
        }
        break;
      case 'play':
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
        break;
      case 'pause':
        v.pause();
        break;
      case 'toggle':
        if (v.paused) run('play');
        else v.pause();
        break;
      case 'seek':
        v.currentTime = Math.max(0, Math.min(v.duration || Infinity, Number(arg) || 0));
        break;
      case 'seekBy':
        v.currentTime = Math.max(0, Math.min(v.duration || Infinity, v.currentTime + (Number(arg) || 0)));
        break;
      case 'frame':
        v.pause();
        v.currentTime = Math.max(0, v.currentTime + (Number(arg) || 1) / 24);
        break;
      case 'rate':
        wantedRate = Math.max(0.1, Math.min(4, Number(arg) || 1));
        v.playbackRate = wantedRate;
        break;
      case 'volume':
        setVolume(v, Number(arg));
        break;
      case 'mute':
        probeMuted = false;
        v.muted = !!arg;
        break;
      case 'track':
        for (var i = 0; i < v.textTracks.length; i++) {
          var tr = v.textTracks[i];
          if (tr.kind !== 'subtitles' && tr.kind !== 'captions') continue;
          tr.mode = i === arg ? 'showing' : 'disabled';
        }
        applyCueStyle();
        applyDelay();
        break;
      case 'addTrack':
        var track = v.addTextTrack('subtitles', arg.label || 'Loaded', arg.lang || '');
        track.__kinelle = true;
        for (var c = 0; c < arg.cues.length; c++) {
          var q = arg.cues[c];
          try {
            track.addCue(new VTTCue(q[0], q[1], q[2]));
          } catch (e) {
            /* bad cue */
          }
        }
        for (var k = 0; k < v.textTracks.length; k++) {
          if (v.textTracks[k] !== track && v.textTracks[k].mode === 'showing') v.textTracks[k].mode = 'disabled';
        }
        track.mode = 'showing';
        applyCueStyle();
        applyDelay();
        break;
      case 'subDelay':
        subDelay = Number(arg) || 0;
        applyDelay();
        break;
      case 'subStyle':
        cueStyle = arg;
        applyCueStyle();
        break;
      case 'picture':
        for (var key in arg) if (Object.prototype.hasOwnProperty.call(arg, key)) picture[key] = arg[key];
        applyPicture();
        break;
      case 'loop':
        loop = arg && arg.b > arg.a ? { a: arg.a, b: arg.b } : null;
        break;
      default:
        return 'unknown';
    }
    lastReport = '';
    report();
    return 'ok';
  }

  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.ns !== NS || d.token !== TOKEN) return;
    if (d.t !== 'cmd' && d.t !== 'config') return;
    // Only from above: the app, or a frame relaying for it
    if (e.source !== window.parent) return;
    relayDown(d);
    if (d.t === 'config') {
      for (var key in d.cfg) if (Object.prototype.hasOwnProperty.call(d.cfg, key)) cfg[key] = d.cfg[key];
      return;
    }
    if (d.fid !== '*' && d.fid !== fid) return;
    if (d.cmd !== 'probe' && !best()) return;
    var out;
    try {
      out = run(d.cmd, d.arg);
    } catch (err) {
      out = 'error: ' + (err && err.message);
    }
    if (d.id) send({ t: 'result', id: d.id, cmd: d.cmd, out: out });
  });

  // ---------- keys and activity, for the app's controls ----------

  var KEYS = /^( |k|j|l|m|f|n|p|v|e|\[|\]|=|ArrowLeft|ArrowRight|ArrowUp|ArrowDown|MediaPlayPause|MediaTrackNext|MediaTrackPrevious|MediaFastForward|MediaRewind)$/;

  window.addEventListener(
    'keydown',
    function (e) {
      if (!cfg.keys || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      var tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      var key = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!KEYS.test(key) || !best()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      send({ t: 'key', key: key, shift: e.shiftKey, alt: e.altKey });
    },
    true,
  );

  var lastActivity = 0;
  function activity(press) {
    var now = Date.now();
    if (!press && now - lastActivity < 400) return;
    lastActivity = now;
    send({ t: 'activity', press: !!press });
  }
  window.addEventListener('pointermove', function () { activity(false); }, true);
  window.addEventListener('pointerdown', function () { activity(true); }, true);
  window.addEventListener('touchstart', function () { activity(true); }, { capture: true, passive: true });

  send({ t: 'hello' });
})();
