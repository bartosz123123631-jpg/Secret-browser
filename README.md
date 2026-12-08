# Secret Browser

A minimalist desktop web browser for Windows built with **Electron**, protected by a startup password lock screen.

## Features

- **Startup Password Lock** — On first launch, set a local password (minimum 4 characters), hashed with `scrypt` and stored strictly locally on your machine (`vault.json`). After 4 failed attempts, an exponential cooldown is enforced.
- **Language Switcher (`Polish` / `English`)** — Switch languages anytime from the bottom-right button on the lock screen or via the command palette (persisted locally).
- **Tabs & Navigation** — Open, close, duplicate, and mute tabs, reopen closed tabs, and navigate back all the way to the New Tab page.
- **Omnibox with Suggestions** — Enter URLs or search with Google, with live suggestions from your bookmarks and browsing history.
- **Browsing History (`Ctrl+H`)** — Built-in history viewer with search, quick open, single-entry deletion, and clear-all history.
- **Bookmarks** — Star pages from the address bar to pin them to the New Tab page.
- **Command Palette (`Ctrl+K`)** — Quick access to actions, open tabs, bookmarks, history, session lock, and language switching.
- **Find in Page (`Ctrl+F`)** & **Downloads Dock** — In-page text search and download progress chips with cancel and reveal-in-folder actions.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+T` | New tab |
| `Ctrl+W` | Close current tab |
| `Ctrl+Shift+T` | Reopen last closed tab |
| `Ctrl+L` | Focus address bar |
| `Ctrl+H` | Open browsing history |
| `Ctrl+K` | Open command palette |
| `Ctrl+F` | Find in page |
| `Ctrl+Shift+L` | Lock browser |
| `Ctrl+R` / `F5` | Reload page |
| `Alt+←` / `Alt+→` | Back / Forward |
| `Ctrl+Tab` / `Ctrl+1..9` | Switch tabs |
| `Ctrl++` / `Ctrl+-` / `Ctrl+0` | Zoom in / out / reset |
| `F11` | Toggle fullscreen |
| `F12` / `Ctrl+Shift+I` | Toggle DevTools |

## Development & Building (`.exe`)

Requirements: **Node.js** and **npm**.

```bash
# Install dependencies
npm install

# Run in development mode
npm start

# Build Windows installer & portable .exe into dist/
npm run build
```

Running `npm run build` outputs the following into `dist/`:
- `Secret-Browser-Setup-1.0.0.exe` — Windows NSIS installer
- `Secret-Browser-1.0.0-portable.exe` — Standalone portable executable

## Privacy

All data — password hash (`vault.json`), browsing history (`history.json`), bookmarks (`bookmarks.json`), settings (`settings.json`), and window state (`window.json`) — is stored strictly locally in the application's user data directory.

## License

Copyright © 2026 Secret Browser. See [build/license.txt](build/license.txt) for details.
