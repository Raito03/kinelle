package com.streamflix.app;

import android.content.Context;
import android.util.Log;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.Reader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

/**
 * Loads EasyList at runtime (keeping the last good copy on disk) and refuses
 * WebView requests that hit a blocked host.
 */
final class AdBlocker {

    private static final String TAG = "StreamFlixAdBlock";
    private static final String LIST_URL = "https://easylist.to/easylist/easylist.txt";
    private static final long MAX_AGE_MS = 4L * 24 * 60 * 60 * 1000;
    /** A real EasyList has tens of thousands of domain rules; far fewer means a bad download. */
    private static final int MIN_RULES = 5000;

    private volatile AdRules rules = AdRules.seed();
    /** Set from the saved Settings choice at start-up, then by PlayerGuardPlugin. */
    private static volatile boolean enabled = true;

    static boolean isEnabled() { return enabled; }
    static void setEnabled(boolean on) { enabled = on; }

    void start(Context context) {
        final File cache = new File(context.getFilesDir(), "easylist.txt");
        new Thread(() -> {
            if (cache.exists()) load(cache);
            if (!cache.exists() || System.currentTimeMillis() - cache.lastModified() > MAX_AGE_MS) {
                refresh(cache);
            }
        }, "adblock-list").start();
    }

    private static AdRules read(File file) throws IOException {
        try (Reader r = new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8)) {
            return AdRules.parse(r);
        }
    }

    private void load(File file) {
        try {
            rules = read(file);
            Log.i(TAG, "Loaded " + rules.size() + " ad host rules");
        } catch (IOException e) {
            Log.w(TAG, "Could not read cached list", e);
        }
    }

    private void refresh(File cache) {
        File tmp = new File(cache.getPath() + ".tmp");
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(LIST_URL).openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(tmp)) {
                byte[] buf = new byte[16384];
                for (int n = in.read(buf); n > 0; n = in.read(buf)) out.write(buf, 0, n);
            }
            AdRules fresh = read(tmp);
            if (fresh.size() < MIN_RULES) throw new IOException("Only " + fresh.size() + " rules");
            if (!tmp.renameTo(cache)) throw new IOException("Could not save list");
            rules = fresh;
            Log.i(TAG, "Downloaded " + fresh.size() + " ad host rules");
        } catch (IOException e) {
            Log.w(TAG, "List refresh failed, keeping last good copy", e);
        } finally {
            if (tmp.exists() && !tmp.delete()) Log.w(TAG, "Could not delete temp list");
        }
    }

    /** @return a 403 response for blocked hosts, or null to let the request through. */
    WebResourceResponse intercept(WebResourceRequest request) {
        if (request.isForMainFrame()) return null;
        if (GuardStats.isMedia(request.getUrl().getPath())) GuardStats.media();
        String host = request.getUrl().getHost();
        if (!enabled || !rules.isBlocked(host)) return null;
        GuardStats.blockedRequest();
        Log.d(TAG, "Blocked request to " + host);
        // A failure status, not an empty 200, so Service Workers don't cache it.
        return new WebResourceResponse("text/plain", "utf-8", 403, "Blocked",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
}
