"""Publica Spin Johnny Spin en https://play.mcbridge.pro/spinjohnnyspin.

Usa las funciones de ../whichpokemon/deploy.py y el token de ../.env.local, y como
aquel parte de lo publicado y conserva el resto.

Uso:  python deploy.py --dry-run   # enseña los cambios sin publicar
      python deploy.py
      Con --privacidad publica también ../privacidad/index.html.
"""
import base64, hashlib, os, re, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
ENV = ROOT.parent / ".env.local"
found = ENV.exists() and re.search(r"^VERCEL_TOKEN=[\"']?([^\"'\s]+)", ENV.read_text(), re.M)
if found:
    os.environ["VERCEL_TOKEN"] = found[1]
sys.path.insert(0, str(ROOT.parent / "whichpokemon"))
from deploy import PROJECT, call, current  # noqa: E402

CARD = """    <li><a href="/spinjohnnyspin">
      <img src="/img/spinjohnnyspin.png" width="960" height="540" alt="Johnny salta sobre un pequeño planeta hacia una caja sorpresa">
      <div class="info"><h2>Spin Johnny Spin</h2><p>Corre alrededor de un planeta que encoge sin parar.</p><span class="go">Jugar</span></div>
    </a></li>
"""


def main():
    live = call("GET", f"/v9/projects/{PROJECT}")["targets"]["production"]["id"]
    old = current(live)

    def read(path):
        return base64.b64decode(call("GET", f"/v8/deployments/{live}/files/{old[path]}")["data"])

    mine = {"public/spinjohnnyspin/index.html": (ROOT / "index.html").read_bytes(),
            "public/spinjohnnyspin/og.png": (ROOT / "og.png").read_bytes(),
            "public/img/spinjohnnyspin.png": next(p for p in (ROOT / "imagenes/portada.png", ROOT.parent / "portada-spinjohnnyspin.png") if p.exists()).read_bytes()}
    mine |= {f"api/{p.name}": p.read_bytes() for p in (ROOT / "servidor/api").glob("*.js")}
    privacy = ROOT.parent / "privacidad/index.html"
    if "--privacidad" in sys.argv:
        mine["public/privacidad/index.html"] = privacy.read_bytes()
    home = read("public/index.html").decode()
    if 'href="/spinjohnnyspin"' not in home:
        # Justo después de Run Johnny Run, el otro juego de la saga
        parts = re.split(r'(<li><a href="/runjohnnyrun">.*?</li>\n)', home, flags=re.S)
        if len(parts) != 3:
            sys.exit("La portada ha cambiado: no encuentro dónde añadir la tarjeta")
        home = parts[0] + parts[1] + CARD + parts[2]
    mine["public/index.html"] = home.encode()

    # Todo se vuelve a subir, también lo ajeno, para no depender de lo que Vercel conserve.
    files = {p: read(p) for p in old if p not in mine and not p.startswith("public/spinjohnnyspin/")} | mine
    for p in sorted(files):
        sha = hashlib.sha1(files[p]).hexdigest()
        print("igual  " if old.get(p) == sha else "cambia " if p in old else "nuevo  ", p, len(files[p]))
    for p in sorted(set(old) - set(files)):
        print("quita  ", p)
    if "--dry-run" in sys.argv:
        return
    listed = []
    for p, b in files.items():
        sha = hashlib.sha1(b).hexdigest()
        call("POST", "/v2/files", data=b, headers={"x-vercel-digest": sha, "Content-Type": "application/octet-stream"})
        listed.append({"file": p, "sha": sha, "size": len(b)})
    if call("GET", f"/v9/projects/{PROJECT}")["targets"]["production"]["id"] != live:
        sys.exit("Alguien ha publicado mientras tanto. Vuelve a ejecutarlo.")
    dep = call("POST", "/v13/deployments", json={"name": PROJECT, "project": PROJECT, "target": "production", "files": listed})
    print("Publicando", dep["id"], "(anterior:", live + ")")
    while (state := call("GET", f"/v13/deployments/{dep['id']}")["readyState"]) not in ("READY", "ERROR", "CANCELED"):
        time.sleep(4)
    print(state)
    sys.exit(state != "READY")


if __name__ == "__main__":
    main()
