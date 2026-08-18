# Athena — Entwicklungsumgebung einrichten

## Voraussetzungen installieren

Alle Befehle in einer **PowerShell als Administrator** ausführen.

### 1. Node.js (LTS)

```powershell
winget install OpenJS.NodeJS.LTS
```

Danach PowerShell neu starten, dann prüfen:
```powershell
node --version   # >= 20
npm --version
```

### 2. Rust (via rustup)

```powershell
winget install Rustlang.Rustup
```

Danach PowerShell neu starten, dann prüfen:
```powershell
rustc --version
cargo --version
```

### 3. Microsoft C++ Build Tools (für Rust unter Windows)

```powershell
winget install Microsoft.VisualStudio.2022.BuildTools
```

Im Installer: **"Desktop-Entwicklung mit C++"** auswählen.

### 4. WebView2 Runtime

Unter Windows 10/11 meist bereits vorhanden. Falls nicht:
```powershell
winget install Microsoft.EdgeWebView2Runtime
```

---

## Projekt starten

```powershell
cd C:\Projects\athena

# 1. Frontend-Abhängigkeiten installieren
npm install

# 2. Rust-Abhängigkeiten laden und Dev-Server starten
npm run tauri dev
```

## Produktions-Build erstellen

```powershell
npm run tauri build
```

Der Installer liegt danach unter `src-tauri/target/release/bundle/`.
