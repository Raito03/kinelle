package com.streamflix.app;

import java.util.Locale;

/**
 * Pure navigation rules for the WebView (no Android types, so JVM unit tests
 * can cover them).
 *
 * Only the app itself may ever be the full page. Frames inside a player load
 * normally. Nothing is ever handed to a browser or another app.
 */
final class NavigationPolicy {

    private NavigationPolicy() {}

    /** @return true when the WebView must NOT perform this navigation. */
    static boolean shouldBlock(String scheme, String host, boolean isMainFrame, String appHost) {
        String s = scheme == null ? "" : scheme.toLowerCase(Locale.ROOT);
        boolean web = s.equals("http") || s.equals("https");
        if (!isMainFrame) {
            // Player frames: web and inline content only; no intent:, market:, tel: etc.
            return !(web || s.equals("about") || s.equals("data") || s.equals("blob"));
        }
        return !(web && host != null && host.equalsIgnoreCase(appHost));
    }
}
