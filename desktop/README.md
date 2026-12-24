# Chromatica for Windows and Mac

A small native window around the live site (https://juw12.github.io/chromatica/): Microsoft Edge WebView2 on Windows, the system
WebKit on macOS, both through [pywebview](https://pywebview.flowrl.com/). The window keeps its own browser data
(what you saved in it), so it is all still there the next time Chromatica opens. Because it loads the live
site, every push to `main` reaches the installed app on its next start; only a change to this folder needs a new build.

| File | What it is |
| --- | --- |
| `chromatica_app.py` | the program: one window, remembers its size, a second start brings the open window forward |
| `shell.json` | the shell's version (bump it when this folder changes) |
| `build.py` | builds the app for the system it runs on |
| `chromatica.spec`, `chromatica.iss` | PyInstaller recipe, Windows installer (Inno Setup 6, per user, no admin rights) |
| `smoke_test.py` | opens the built app and checks its window shows Chromatica |
| `offline.html` | shown when the site cannot be reached on the very first start |

```
python -m pip install pyinstaller pillow pywebview
python desktop/build.py
python desktop/smoke_test.py --built --local-site
```

`.github/workflows/desktop.yml` does the same on Windows, an Apple-chip Mac and an Intel Mac, installs and uninstalls
the Windows setup, and publishes the files that passed to the
[desktop release](https://github.com/juw12/chromatica/releases/tag/desktop). The download links never change.

## 1.0.1 (24 Dec 2026)

- Opens on office and school networks. The window now loads the site through Windows' own web view, which uses the
  proxy Windows is set up with (also a PAC file). Before, a separate check from Python decided the network was
  offline and showed the offline page although the game would have loaded.
- Windows shows a start picture 0.3 s after Chromatica is opened and takes it down when the window is there (2.2 s on
  this laptop when warm; the first start of a new download waited 25 s on Windows' own check, now with the picture up).
- The offline page appears only when no Chromatica page loads: at once when the web view reports that it can't reach
  the site, otherwise after 20 s. Tried on this office network (game opens) and with no connection (offline page 2 s
  after the window opened).

## 1.0.2 (24 Dec 2026)

- F11 switches the window to full screen and back.
