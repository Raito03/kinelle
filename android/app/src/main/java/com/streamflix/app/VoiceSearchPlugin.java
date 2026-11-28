package com.streamflix.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.RecognizerIntent;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;

/**
 * Voice search through the system speech dialog (Google's on most devices).
 * The recogniser app records the audio, so StreamFlix needs no microphone
 * permission. Android WebView has no Web Speech API, hence this plugin.
 */
@CapacitorPlugin(name = "VoiceSearch")
public class VoiceSearchPlugin extends Plugin {

    private static Intent recognizerIntent() {
        return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            .putExtra(RecognizerIntent.EXTRA_PROMPT, "Say a movie or TV show");
    }

    /** Whether this device has an app that can show the speech dialog. */
    @PluginMethod
    public void available(PluginCall call) {
        boolean found = recognizerIntent().resolveActivity(getContext().getPackageManager()) != null;
        call.resolve(new JSObject().put("available", found));
    }

    @PluginMethod
    public void listen(PluginCall call) {
        try {
            startActivityForResult(call, recognizerIntent(), "onSpeech");
        } catch (ActivityNotFoundException e) {
            call.reject("No speech recogniser", "unavailable");
        }
    }

    @ActivityCallback
    private void onSpeech(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() == Activity.RESULT_OK && data != null) {
            ArrayList<String> matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            String text = matches == null || matches.isEmpty() ? "" : matches.get(0);
            call.resolve(new JSObject().put("text", text));
            return;
        }
        switch (result.getResultCode()) {
            case Activity.RESULT_CANCELED:
                call.reject("Cancelled", "aborted");
                break;
            case RecognizerIntent.RESULT_NO_MATCH:
                call.reject("No speech recognised", "no-speech");
                break;
            case RecognizerIntent.RESULT_NETWORK_ERROR:
            case RecognizerIntent.RESULT_SERVER_ERROR:
                call.reject("Speech service unreachable", "network");
                break;
            case RecognizerIntent.RESULT_AUDIO_ERROR:
                call.reject("Microphone error", "audio-capture");
                break;
            default:
                call.reject("Speech recognition failed", "unknown");
        }
    }
}
