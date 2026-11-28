package com.streamflix.app;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.Reader;
import java.util.Collections;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Host-level ad blocking using the domain rules of an EasyList-format filter
 * list ("||ads.example.com^"). Path, element-hiding and conditional rules are
 * ignored, which keeps false positives (and broken players) low.
 *
 * EasyList is by The EasyList authors (https://easylist.to/), used under
 * CC BY-SA 3.0.
 */
final class AdRules {

    private static final Pattern BLOCK =
        Pattern.compile("^\\|\\|([a-z0-9.-]+\\.[a-z0-9-]+)\\^(?:\\$(?:third-party|3p|popup))?$");
    private static final Pattern ALLOW =
        Pattern.compile("^@@\\|\\|([a-z0-9.-]+\\.[a-z0-9-]+)\\^");

    /** Used before the first list download. */
    private static final String[] SEED = {
        "doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.com",
        "popads.net", "popcash.net", "propellerads.com", "adsterra.com", "exoclick.com",
        "juicyads.com", "trafficjunky.net", "onclickads.net", "hilltopads.net", "clickadu.com",
        "antiadblocksystems.com", "adscore.com",
    };

    /** The app, player and catalog hosts are never blocked, whatever a list says. */
    private static final String[] PROTECTED = {
        "localhost", "videasy.xyz", "vidspark.to", "peachify.top", "vidlove.cc", "111movies.net",
        "vsembed.ru", "2embed.cc", "vidsrc.sbs", "viduki.net", "imdb.iamidiotareyoutoo.com",
        "strem.io", "metahub.space", "justwatch.com", "media-amazon.com", "tmdb.org",
    };

    private final Set<String> blocked;
    private final Set<String> allowed;

    private AdRules(Set<String> blocked, Set<String> allowed) {
        this.blocked = blocked;
        this.allowed = allowed;
    }

    static AdRules seed() {
        Set<String> hosts = new HashSet<>();
        Collections.addAll(hosts, SEED);
        return new AdRules(hosts, new HashSet<>());
    }

    /** Parse a filter list; the seed hosts are always included. */
    static AdRules parse(Reader list) throws IOException {
        AdRules rules = seed();
        BufferedReader reader = new BufferedReader(list);
        for (String line = reader.readLine(); line != null; line = reader.readLine()) {
            String rule = line.trim().toLowerCase(Locale.ROOT);
            Matcher block = BLOCK.matcher(rule);
            if (block.matches()) {
                rules.blocked.add(block.group(1));
                continue;
            }
            Matcher allow = ALLOW.matcher(rule);
            if (allow.find()) rules.allowed.add(allow.group(1));
        }
        return rules;
    }

    int size() {
        return blocked.size();
    }

    boolean isBlocked(String host) {
        if (host == null) return false;
        String h = host.toLowerCase(Locale.ROOT);
        for (String p : PROTECTED) {
            if (h.equals(p) || h.endsWith("." + p)) return false;
        }
        boolean hit = false;
        // Check the host and each parent domain: a.b.example.com, b.example.com, example.com
        while (h.indexOf('.') >= 0) {
            if (allowed.contains(h)) return false;
            if (blocked.contains(h)) hit = true;
            h = h.substring(h.indexOf('.') + 1);
        }
        return hit;
    }
}
