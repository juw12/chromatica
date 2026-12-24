# -*- mode: python ; coding: utf-8 -*-
# PyInstaller recipe for Chromatica on Windows and macOS. Build with  python desktop/build.py
#   Windows  dist/Chromatica/Chromatica.exe (+ _internal/)  - no console; its window uses Edge WebView2 (pywebview)
#   macOS    dist/Chromatica.app                      - a normal Dock app; its window uses WKWebView (pywebview)
import os
import sys

DESKTOP = os.path.dirname(os.path.abspath(SPEC))  # noqa: F821 (provided by PyInstaller)
VERSION = os.environ.get("CHROMATICA_VERSION", "1.0.0")
VERSION_FILE = os.environ.get("CHROMATICA_VERSION_FILE") or None
ICON = os.environ.get("CHROMATICA_ICON") or None
IS_WIN = sys.platform == "win32"

EXCLUDES = ["tkinter", "unittest", "test", "idlelib", "lib2to3"]
# pywebview: bundle only the backend this system uses (the others would drag in Qt, GTK or CEF).
OTHER_BACKENDS = ["webview.platforms.qt", "webview.platforms.gtk", "webview.platforms.cef",
                  "webview.platforms.android", "PyQt5", "PyQt6", "PySide2", "PySide6", "qtpy", "gi"]
if IS_WIN:
    HIDDEN = ["webview", "webview.platforms.winforms", "webview.platforms.edgechromium", "clr"]
    EXCLUDES += OTHER_BACKENDS + ["webview.platforms.cocoa"]
else:
    HIDDEN = ["webview", "webview.platforms.cocoa"]
    EXCLUDES += OTHER_BACKENDS + ["webview.platforms.winforms", "webview.platforms.edgechromium",
                                  "webview.platforms.mshtml", "webview.platforms.win32"]

a = Analysis(  # noqa: F821
    [os.path.join(DESKTOP, "chromatica_app.py")],
    pathex=[DESKTOP],
    datas=[(os.path.join(DESKTOP, "offline.html"), "."), (os.path.join(DESKTOP, "shell.json"), ".")],
    hiddenimports=HIDDEN,
    excludes=EXCLUDES,
)
pyz = PYZ(a.pure)  # noqa: F821
# Windows shows this picture the moment Chromatica is started, before Python and the web view load (that can take
# half a minute on a busy PC); the app closes it once its window is there. macOS has no splash: its Dock icon bounces.
SPLASH_IMAGE = os.path.join(DESKTOP, "splash.png")
splash = Splash(SPLASH_IMAGE, binaries=a.binaries, datas=a.datas, text_pos=None, always_on_top=False) if IS_WIN and os.path.isfile(SPLASH_IMAGE) else None  # noqa: F821
exe = EXE(  # noqa: F821
    pyz,
    a.scripts,
    *([splash] if splash else []),
    [],
    exclude_binaries=True,
    name="Chromatica",
    console=False,
    icon=ICON,
    version=VERSION_FILE if IS_WIN else None,
    upx=False,
)
coll = COLLECT(exe, a.binaries, a.datas, *([splash.binaries] if splash else []), name="Chromatica", upx=False)  # noqa: F821

if sys.platform == "darwin":
    app = BUNDLE(  # noqa: F821
        coll,
        name="Chromatica.app",
        icon=ICON,
        bundle_identifier="io.github.juw12.chromatica.desktop",
        version=VERSION,
        info_plist={
            "CFBundleName": "Chromatica",
            "CFBundleDisplayName": "Chromatica",
            "CFBundleShortVersionString": VERSION,
            "CFBundleVersion": VERSION,
            "NSHighResolutionCapable": True,
            "NSRequiresAquaSystemAppearance": False,
            "LSApplicationCategoryType": "public.app-category.lifestyle",
            "NSHumanReadableCopyright": "Open source - github.com/juw12/chromatica",
        },
    )
