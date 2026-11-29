package com.streamflix.app;

import java.util.Locale;

/**
 * What the player did since the last reset: video requests (proof it is
 * loading or playing, which a cross-origin player can't tell the app) and what
 * the ad guard stopped. Read by PlayerGuardPlugin; thread-safe.
 */
final class GuardStats {

    private static final String[] MEDIA_EXTENSIONS = { ".m3u8", ".mpd", ".ts", ".m4s", ".mp4", ".webm", ".m4v", ".aac" };

    private static int mediaRequests;
    private static long lastMediaAt;
    private static int blockedRequests;
    private static int blockedNavigations;
    private static int blockedPopups;

    private GuardStats() {}

    /** A video manifest or segment, judged by the path (query and fragment ignored). */
    static boolean isMedia(String path) {
        if (path == null || path.isEmpty()) return false;
        String p = path.toLowerCase(Locale.ROOT);
        int cut = p.indexOf('?');
        if (cut >= 0) p = p.substring(0, cut);
        cut = p.indexOf('#');
        if (cut >= 0) p = p.substring(0, cut);
        for (String ext : MEDIA_EXTENSIONS) {
            if (p.endsWith(ext)) return true;
        }
        return false;
    }

    static synchronized void media() {
        mediaRequests++;
        lastMediaAt = System.currentTimeMillis();
    }

    static synchronized void blockedRequest() { blockedRequests++; }
    static synchronized void blockedNavigation() { blockedNavigations++; }
    static synchronized void blockedPopup() { blockedPopups++; }

    static synchronized void reset() {
        mediaRequests = 0;
        lastMediaAt = 0;
        blockedRequests = 0;
        blockedNavigations = 0;
        blockedPopups = 0;
    }

    /** [mediaRequests, lastMediaAt, blockedRequests, blockedNavigations, blockedPopups] */
    static synchronized long[] snapshot() {
        return new long[] { mediaRequests, lastMediaAt, blockedRequests, blockedNavigations, blockedPopups };
    }
}
