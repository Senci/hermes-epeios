fn main() {
    // Listing the commands makes each one need an explicit permission in capabilities/.
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["load_note", "save_note"])),
    )
    .expect("failed to run tauri-build");
}
