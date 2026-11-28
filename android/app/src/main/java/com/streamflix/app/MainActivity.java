package com.streamflix.app;

import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

/**
 * MainActivity for StreamFlix.
 *
 * Blocks top-level navigation to external (non-app) domains so that embed
 * players' ad scripts cannot yank the user out of the app into the browser.
 * Navigation to our own app URL (capacitor://localhost or https://localhost)
 * and to the embed provider origins is allowed; everything else is blocked.
 */
public class MainActivity extends BridgeActivity {

    private boolean webViewConfigured = false;

    // Hosts/domains we explicitly allow navigation to.
    private static final String[] ALLOWED_NAVIGATION_DOMAINS = {
        "localhost",
        "127.0.0.1",
        "player.videasy.net",
        "peachify.top",
        "vsembed.ru",
        "vidsrc-embed.ru",
        "vidlink.pro",
        "111movies.net",
        "www.2embed.cc",
        "2embed.cc",
        "vidsrc.sbs",
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        tryConfigureWebView();
    }

    @Override
    public void onResume() {
        super.onResume();
        tryConfigureWebView();
    }

    private void tryConfigureWebView() {
        if (webViewConfigured) return;
        if (getBridge() == null || getBridge().getWebView() == null) return;

        configureWebView(getBridge().getWebView());
        webViewConfigured = true;
    }

    private void configureWebView(WebView webView) {
        WebSettings settings = webView.getSettings();

        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);

        // Allow focus navigation for D-pad / TV remote
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);

        // Allow mixed content (http iframes in https context)
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        // Intercept navigation and block external ad domains
        webView.setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return shouldBlock(request.getUrl().getHost());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return shouldBlock(extractHost(url));
            }
        });
    }

    /**
     * Returns true when the host should NOT be navigated to (i.e. block it).
     * Allows the app's own origin and the known embed providers.
     */
    private boolean shouldBlock(String host) {
        if (host == null || host.isEmpty()) return false;
        String h = host.toLowerCase();
        for (String allowed : ALLOWED_NAVIGATION_DOMAINS) {
            if (h.equals(allowed) || h.endsWith("." + allowed)) return false;
        }
        // Block anything that isn't explicitly allowed (external ad domains).
        return true;
    }

    private static String extractHost(String url) {
        try {
            return android.net.Uri.parse(url).getHost();
        } catch (Exception e) {
            return null;
        }
    }
}
