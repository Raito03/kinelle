package com.kinelle.app;

import android.content.Context;
import android.util.Log;
import android.webkit.WebView;

import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.ByteArrayOutputStream;
import java.lang.ref.WeakReference;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Collections;

/**
 * Puts public/player-bridge.js into every frame the WebView loads, the embedded
 * players' cross-origin frames included. That lets the app's own player
 * controls (seek, speed, subtitles, picture) and the server scan reach the
 * video element, which a web page alone can't do.
 *
 * The token tells the app's messages apart from anything else a player posts.
 */
final class PlayerBridge {

    private static final String TAG = "KinelleBridge";
    private static final String ASSET = "public/player-bridge.js";

    static final String TOKEN = newToken();
    /**
     * The WebView the script went into. Per WebView, not per process: Back on
     * the home screen finishes the activity but often keeps the process, and
     * the next launch has a new WebView that needs the script again.
     */
    private static volatile WeakReference<WebView> installedOn = new WeakReference<>(null);

    private PlayerBridge() {}

    static boolean isInstalled(WebView webView) {
        return webView != null && installedOn.get() == webView;
    }

    static boolean isSupported() {
        return WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT);
    }

    /**
     * From the app's assets, or (a build pointed at a dev server) from that
     * server first, so the script can change without a new APK.
     */
    static void install(Context context, WebView webView, String devServerUrl) {
        if (!isSupported()) {
            Log.w(TAG, "WebView too old for document-start scripts; player controls stay off");
            return;
        }
        if (devServerUrl == null || devServerUrl.isEmpty()) {
            add(webView, readAsset(context));
            return;
        }
        new Thread(() -> {
            String js = fetch(devServerUrl.replaceAll("/+$", "") + "/player-bridge.js");
            if (js == null) js = readAsset(context);
            final String code = js;
            webView.post(() -> add(webView, code));
        }, "player-bridge").start();
    }

    private static void add(WebView webView, String js) {
        if (js == null || isInstalled(webView)) return;
        try {
            WebViewCompat.addDocumentStartJavaScript(webView, js.replace("__KINELLE_TOKEN__", TOKEN), Collections.singleton("*"));
            installedOn = new WeakReference<>(webView);
            Log.i(TAG, "Player bridge installed");
        } catch (RuntimeException e) {
            Log.w(TAG, "Player bridge not installed", e);
        }
    }

    private static String readAsset(Context context) {
        try (InputStream in = context.getAssets().open(ASSET)) {
            return read(in);
        } catch (Exception e) {
            Log.w(TAG, "No " + ASSET, e);
            return null;
        }
    }

    private static String fetch(String url) {
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(url).openConnection();
            conn.setConnectTimeout(3000);
            conn.setReadTimeout(3000);
            if (conn.getResponseCode() != 200) return null;
            try (InputStream in = conn.getInputStream()) {
                return read(in);
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static String read(InputStream in) throws java.io.IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }

    private static String newToken() {
        byte[] b = new byte[12];
        new SecureRandom().nextBytes(b);
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format("%02x", x));
        return s.toString();
    }
}
