#!/usr/bin/env python3
"""
Instala o actualiza userscript/feed-finito.user.js en Violentmonkey (Firefox Android) vía ADB.

Requisitos:
  - Teléfono conectado por USB con Depuración USB autorizada y pantalla desbloqueada.
  - Firefox Android (org.mozilla.firefox) con Violentmonkey ya instalado.
"""

import http.server
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import xml.etree.ElementTree as ET

REPO_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT_PATH = os.path.join(REPO_DIR, "userscript", "feed-finito.user.js")
PORT = 18768
FIREFOX_PKG = "org.mozilla.firefox"


def run(cmd, check=True, capture=False):
    kwargs = {"check": check}
    if capture:
        kwargs["stdout"] = subprocess.PIPE
        kwargs["stderr"] = subprocess.PIPE
        kwargs["text"] = True
    return subprocess.run(cmd, **kwargs)


def dump_nodes():
    run(
        ["adb", "shell", "uiautomator", "dump", "/sdcard/ui.xml"],
        check=True,
        capture=True,
    )
    res = run(["adb", "shell", "cat", "/sdcard/ui.xml"], check=True, capture=True)
    root = ET.fromstring(res.stdout)
    out = []
    for n in root.iter("node"):
        txt = n.attrib.get("text", "")
        if txt:
            out.append(
                (
                    txt,
                    n.attrib.get("bounds", ""),
                    n.attrib.get("class", ""),
                    n.attrib.get("enabled", ""),
                )
            )
    return out


def center(bounds):
    m = re.match(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", bounds)
    if not m:
        return None
    x1, y1, x2, y2 = map(int, m.groups())
    return (x1 + x2) // 2, (y1 + y2) // 2


def main():
    if not os.path.exists(SCRIPT_PATH):
        print(f"ERROR: No se encontró {SCRIPT_PATH}", file=sys.stderr)
        sys.exit(1)

    if shutil.which("node"):
        run(["node", "--check", SCRIPT_PATH])
        print("Sintaxis JS verificada con node --check.")

    devices = run(["adb", "devices"], capture=True).stdout
    if "\tdevice" not in devices:
        print("ERROR: No hay ningún dispositivo Android autorizado en 'adb devices':")
        print(devices)
        sys.exit(1)

    # Copia de respaldo en Descargas del dispositivo
    run(["adb", "push", SCRIPT_PATH, "/sdcard/Download/feed-finito.user.js"])

    with open(SCRIPT_PATH, "rb") as f:
        script_bytes = f.read()

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(script_bytes)))
            self.end_headers()
            self.wfile.write(script_bytes)

        def log_message(self, fmt, *args):
            pass

    srv = http.server.HTTPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    try:
        run(["adb", "reverse", f"tcp:{PORT}", f"tcp:{PORT}"])
        url = f"http://127.0.0.1:{PORT}/feed-finito.user.js"
        run(
            [
                "adb",
                "shell",
                "am",
                "start",
                "-a",
                "android.intent.action.VIEW",
                "-d",
                url,
                FIREFOX_PKG,
            ],
            capture=True,
        )
        print("Abriendo userscript en Firefox Android (esperando pantalla de Violentmonkey)...")
        time.sleep(3.5)

        nodes = dump_nodes()
        tapped = False
        for t, b, c, en in nodes:
            low = t.strip().lower()
            if (
                "Button" in c
                and en == "true"
                and (
                    low.startswith("reinstalar")
                    or low.startswith("instalar")
                    or low.startswith("actualizar")
                    or low.startswith("confirm installation")
                    or low.startswith("install")
                )
            ):
                xy = center(b)
                if xy:
                    print(f"Tocando botón {t!r} en {xy}...")
                    run(["adb", "shell", "input", "tap", str(xy[0]), str(xy[1])])
                    tapped = True
                    time.sleep(2.5)
                    break

        if not tapped:
            print(
                "AVISO: No se detectó automáticamente el botón de instalación de Violentmonkey.\n"
                "Verifica que Violentmonkey esté instalado en Firefox Android y confirma manualmente en pantalla."
            )
            return

        nodes2 = dump_nodes()
        for t, b, c, en in nodes2:
            if "script instalado" in t.lower() or "script installed" in t.lower() or "feed finito" in t.lower():
                if len(t) < 120:
                    print("Estado:", t)

        for t, b, c, en in nodes2:
            if t.strip().lower() in ("cerrar", "close") and "Button" in c and en == "true":
                xy = center(b)
                if xy:
                    run(["adb", "shell", "input", "tap", str(xy[0]), str(xy[1])])
                    break

        print("Instalación/actualización completada en Firefox Android.")
    finally:
        srv.shutdown()
        run(["adb", "reverse", "--remove", f"tcp:{PORT}"], check=False)


if __name__ == "__main__":
    main()
