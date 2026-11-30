package com.kinelle.app;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Lets the web app see what the player is doing (video requests, blocked ads)
 * and turn ad-request blocking on or off. The popup and redirect guard always
 * stays on: it is what keeps the app from being replaced by an ad page.
 */
@CapacitorPlugin(name = "PlayerGuard")
public class PlayerGuardPlugin extends Plugin {

    private static final String PREFS = "player_guard";
    private static final String KEY_BLOCK_ADS = "block_ads";

    static boolean blockAdsSaved(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_BLOCK_ADS, true);
    }

    @PluginMethod
    public void status(PluginCall call) {
        long[] s = GuardStats.snapshot();
        call.resolve(new JSObject()
            .put("mediaRequests", s[0])
            .put("lastMediaAt", s[1])
            .put("blockedRequests", s[2])
            .put("blockedNavigations", s[3])
            .put("blockedPopups", s[4])
            .put("blockAds", AdBlocker.isEnabled()));
    }

    /** Start counting afresh, e.g. when a new server or episode loads. */
    @PluginMethod
    public void reset(PluginCall call) {
        GuardStats.reset();
        call.resolve();
    }

    /** The in-frame player bridge (see PlayerBridge): whether it is on, and its token. */
    @PluginMethod
    public void bridge(PluginCall call) {
        boolean on = PlayerBridge.isInstalled(getBridge().getWebView());
        call.resolve(new JSObject()
            .put("available", on)
            .put("token", on ? PlayerBridge.TOKEN : ""));
    }

    /** Player full screen: system bars hidden, optionally landscape (see PlayerWindow) */
    @PluginMethod
    public void setFullscreen(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        boolean landscape = Boolean.TRUE.equals(call.getBoolean("landscape", false));
        getActivity().runOnUiThread(() -> {
            PlayerWindow.setFullscreen(getActivity(), on, landscape);
            call.resolve(new JSObject().put("enabled", on));
        });
    }

    @PluginMethod
    public void setKeepAwake(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        getActivity().runOnUiThread(() -> {
            PlayerWindow.setKeepAwake(getActivity(), on);
            call.resolve();
        });
    }

    /** A player inside the page asked for full screen (its own button) */
    void fullscreenRequested() {
        notifyListeners("fullscreenRequest", new JSObject());
    }

    @PluginMethod
    public void setBlockAds(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        SharedPreferences.Editor editor = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        editor.putBoolean(KEY_BLOCK_ADS, on).apply();
        AdBlocker.setEnabled(on);
        call.resolve(new JSObject().put("blockAds", on));
    }
}
