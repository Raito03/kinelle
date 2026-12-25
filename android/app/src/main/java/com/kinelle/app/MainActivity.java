package com.kinelle.app;

import android.net.Uri;
import android.os.Bundle;
import android.os.Message;
import android.view.View;
import android.util.Log;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;

/**
 * MainActivity for Kinelle.
 *
 * Protects against ads from the embedded players, which run unsandboxed:
 *  - only the app itself can be the full page (see NavigationPolicy), and
 *    nothing is ever handed to a browser or another app;
 *  - popup windows are dropped;
 *  - requests to known ad hosts are refused (see AdBlocker).
 */
public class MainActivity extends BridgeActivity {

    private static final String TAG = "KinelleGuard";

    private final AdBlocker adBlocker = new AdBlocker();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(VoiceSearchPlugin.class);
        registerPlugin(AppUpdatePlugin.class);
        registerPlugin(BackupFilePlugin.class);
        registerPlugin(PlayerGuardPlugin.class);
        super.onCreate(savedInstanceState);
        AdBlocker.setEnabled(PlayerGuardPlugin.blockAdsSaved(this));
        adBlocker.start(getApplicationContext());
        if (getBridge() == null || getBridge().getWebView() == null) return;
        configureWebView(getBridge().getWebView());
        guardServiceWorkers();
        PlayerBridge.install(this, getBridge().getWebView(), getBridge().getConfig().getServerUrl());
    }

    private void configureWebView(WebView webView) {
        WebSettings settings = webView.getSettings();

        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);

        // With multiple windows "supported" and the default onCreateWindow (which
        // returns false), window.open and target=_blank go nowhere. Without it they
        // would load in this WebView instead.
        settings.setSupportMultipleWindows(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);

        // Allow focus navigation for D-pad / TV remote
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);

        // Allow mixed content (http iframes in https context)
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        final String appHost = Uri.parse(getBridge().getLocalUrl()).getHost();
        webView.setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                boolean block = NavigationPolicy.shouldBlock(
                    url.getScheme(), url.getHost(), request.isForMainFrame(), appHost);
                if (block) {
                    GuardStats.blockedNavigation();
                    Log.i(TAG, "Blocked navigation to " + url.getScheme() + "://" + url.getHost());
                }
                // Never defer to Capacitor here: its default opens other hosts in the browser.
                return block;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse blocked = adBlocker.intercept(request);
                return blocked != null ? blocked : super.shouldInterceptRequest(view, request);
            }
        });

        // Popups are dropped either way (multiple windows "supported", no window
        // created); this only counts them for the ad tests and server labels.
        webView.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
            // A player's own full-screen button: Capacitor closes the request at
            // once, so pass it on to the app, which goes full screen natively
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                super.onShowCustomView(view, callback);
                com.getcapacitor.PluginHandle handle = getBridge().getPlugin("PlayerGuard");
                if (handle != null && handle.getInstance() instanceof PlayerGuardPlugin) {
                    ((PlayerGuardPlugin) handle.getInstance()).fullscreenRequested();
                }
            }

            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                GuardStats.blockedPopup();
                Log.i(TAG, "Blocked popup window");
                return false;
            }
        });
    }

    /** Service Worker traffic bypasses the WebViewClient, so filter it separately. */
    private void guardServiceWorkers() {
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                WebResourceResponse blocked = adBlocker.intercept(request);
                return blocked != null ? blocked : getBridge().getLocalServer().shouldInterceptRequest(request);
            }
        });
    }
}
