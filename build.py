"""Genera index.html (el juego en un solo archivo) y pruebas/test.html (el mismo, con el estado a la vista de los robots).

Uso:  python build.py
"""
import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parent
page = (ROOT / "src/juego.html").read_text()
for name in ("pixelify", "pressstart"):
    font = base64.b64encode((ROOT / f"src/{name}.woff2").read_bytes()).decode()
    page = page.replace(f"@{name.upper()}@", font)
TEST = 'window.T={S,hop,pull,kick,tempo,tick,draw,start,press,release,take,KIND,near,speed,cruise,room,view,horizon,settle,skin,WORLDS,cap,LAPS,lapDone,get W(){return W},get H(){return H}};window.frame0=frame;'
(ROOT / "index.html").write_text(page.replace("//@TEST\n", ""))
(ROOT / "pruebas/test.html").write_text(page.replace("//@TEST", TEST))
