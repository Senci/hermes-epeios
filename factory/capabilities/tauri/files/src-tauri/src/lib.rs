use std::{fs, io, path::Path};
use tauri::{AppHandle, Manager};

const MAX_NOTE_BYTES: usize = 1024 * 1024;

fn read_note(file: &Path) -> io::Result<String> {
    match fs::read_to_string(file) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(String::new()),
        result => result,
    }
}

fn write_note(file: &Path, text: &str) -> io::Result<()> {
    // The webview is untrusted input: check it here, not only in the interface.
    if text.len() > MAX_NOTE_BYTES {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "note is too long",
        ));
    }
    if let Some(parent) = file.parent() {
        fs::create_dir_all(parent)?;
    }
    // Write next to the target and rename, so a crash never leaves half a note.
    let draft = file.with_extension("tmp");
    fs::write(&draft, text)?;
    fs::rename(draft, file)
}

fn note_file(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    Ok(dir.join("note.txt"))
}

#[tauri::command]
fn load_note(app: AppHandle) -> Result<String, String> {
    read_note(&note_file(&app)?).map_err(|error| error.to_string())
}

#[tauri::command]
fn save_note(app: AppHandle, text: String) -> Result<(), String> {
    write_note(&note_file(&app)?, &text).map_err(|error| error.to_string())
}

pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![load_note, save_note])
        .run(tauri::generate_context!())
        .expect("error while running the app");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn saves_loads_and_rejects_oversized_notes() {
        let dir = std::env::temp_dir().join(format!("{{name}}-{}", std::process::id()));
        let file = dir.join("nested").join("note.txt");
        assert_eq!(read_note(&file).unwrap(), "");
        write_note(&file, "Grüße").unwrap();
        assert_eq!(read_note(&file).unwrap(), "Grüße");
        assert!(write_note(&file, &"x".repeat(MAX_NOTE_BYTES + 1)).is_err());
        assert_eq!(read_note(&file).unwrap(), "Grüße");
        fs::remove_dir_all(dir).unwrap();
    }
}
