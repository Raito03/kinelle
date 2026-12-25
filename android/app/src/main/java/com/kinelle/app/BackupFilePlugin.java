package com.kinelle.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Saves the backup file (Settings > Privacy & data). A WebView ignores
 * downloads made from a page, and a TV has no share sheet, so the file is
 * written here, to the Downloads folder.
 */
@CapacitorPlugin(name = "BackupFile")
public class BackupFilePlugin extends Plugin {

    static boolean safeName(String name) {
        return name != null && name.matches("[A-Za-z0-9._-]{1,80}\\.json");
    }

    /** Whether this device has anything that can pick a file (many TVs have no file manager). */
    @PluginMethod
    public void canPickFile(PluginCall call) {
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");
        boolean can = false;
        for (ResolveInfo info : getContext().getPackageManager().queryIntentActivities(pick, 0)) {
            // Android TV answers with a stub that only says "no app found", and the media
            // photo picker (Android 13+) shows pictures, never a JSON file
            if (info.activityInfo == null) continue;
            String pkg = info.activityInfo.packageName;
            if (!pkg.contains("stubs") && !pkg.contains("providers.media")) can = true;
        }
        JSObject ret = new JSObject();
        ret.put("can", can);
        call.resolve(ret);
    }

    @PluginMethod
    public void saveToDownloads(PluginCall call) {
        String name = call.getString("name");
        String text = call.getString("text");
        if (!safeName(name) || text == null) {
            call.reject("Bad backup file");
            return;
        }
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        try {
            String where;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = getContext().getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                values.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) throw new IOException("Downloads is not available");
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) throw new IOException("Downloads is not available");
                    out.write(bytes);
                }
                where = "Downloads";
            } else {
                // Before Android 10 a public folder needs a storage permission: use the app's own
                File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) throw new IOException("Storage is not available");
                File file = new File(dir, name);
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(bytes);
                }
                where = file.getAbsolutePath();
            }
            JSObject ret = new JSObject();
            ret.put("location", where);
            call.resolve(ret);
        } catch (IOException | RuntimeException e) {
            call.reject("Couldn't save the backup: " + e.getMessage());
        }
    }
}
