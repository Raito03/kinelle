mod guard;

use tauri::webview::NewWindowResponse;
use tauri::{WebviewUrl, WebviewWindowBuilder};

/// WebView2 reports only full-page navigations to the navigation hook.
const MAIN_FRAME_ONLY: bool = cfg!(windows);

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // Built here rather than in tauri.conf.json so the guards are attached
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("StreamFlix")
                .inner_size(1280.0, 800.0)
                .min_inner_size(800.0, 520.0)
                .on_navigation(|url| {
                    let ok = guard::allow_navigation(url, MAIN_FRAME_ONLY);
                    if !ok {
                        eprintln!("[guard] blocked navigation to {}://{}", url.scheme(), url.host_str().unwrap_or(""));
                    }
                    ok
                })
                // Ad popups: window.open and target=_blank from players go nowhere
                .on_new_window(|url, _| {
                    eprintln!("[guard] blocked popup to {}", url.host_str().unwrap_or(""));
                    NewWindowResponse::Deny
                })
                .on_download(|_, _| false)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running StreamFlix");
}
