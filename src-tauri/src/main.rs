// Kein zusätzliches Konsolenfenster unter Windows
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{WebviewUrl, WebviewWindowBuilder};

/// Fragt nach dem Speicherort und schreibt die Datei. None, wenn abgebrochen wurde.
#[tauri::command]
async fn speichern(app: tauri::AppHandle, name: String, daten: Vec<u8>) -> Result<Option<String>, String> {
    #[cfg(feature = "selbsttest")]
    let ziel = {
        let _ = &app;
        std::env::var("SELBSTTEST_ZIEL").ok().map(|z| std::path::PathBuf::from(z).join(&name))
    };
    #[cfg(not(feature = "selbsttest"))]
    let ziel = {
        use tauri_plugin_dialog::DialogExt;
        let endung = name.rsplit('.').next().unwrap_or("pdf").to_string();
        app.dialog()
            .file()
            .set_file_name(&name)
            .add_filter(endung.to_uppercase(), &[endung.as_str()])
            .blocking_save_file()
            .and_then(|p| p.into_path().ok())
    };
    let Some(ziel) = ziel else { return Ok(None) };
    std::fs::write(&ziel, daten).map_err(|e| e.to_string())?;
    Ok(Some(ziel.display().to_string()))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![speichern])
        .setup(|app| {
            let fenster = WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("Immobilienbewertung")
                .inner_size(1200.0, 900.0)
                .min_inner_size(380.0, 500.0)
                // Eigene Seiten bleiben im Fenster, Links ins Web öffnet der Standardbrowser
                .on_navigation(|url| {
                    let eigen = url.scheme() == "tauri"
                        || matches!(url.host_str(), Some("tauri.localhost" | "localhost" | "127.0.0.1"));
                    if !eigen && url.scheme() == "https" {
                        let _ = tauri_plugin_opener::open_url(url.as_str(), None::<&str>);
                    }
                    eigen
                });
            // Selbsttest: Skript einspielen, Ergebnis über den Fenstertitel ausgeben
            #[cfg(feature = "selbsttest")]
            let fenster = fenster
                .initialization_script(std::fs::read_to_string(std::env::var("SELBSTTEST")?)?)
                .on_document_title_changed(|w, titel| {
                    if let Some(e) = titel.strip_prefix("TEST:") {
                        println!("{e}");
                        use tauri::Manager;
                        w.app_handle().exit(0);
                    }
                });
            fenster.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Programm konnte nicht starten");
}
