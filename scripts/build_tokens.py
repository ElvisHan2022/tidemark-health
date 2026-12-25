"""Write assets/tokens.css and assets/tokens.js from design/tokens.json.

Why: the brief asks for one source of colour for CSS, the WebGL gradient and three.js scenes,
while the site has no build step. Run this after editing tokens.json and commit the outputs;
`--check` fails if the committed outputs are stale.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design" / "tokens.json"
CSS = ROOT / "assets" / "tokens.css"
JS = ROOT / "assets" / "tokens.js"
HEAD = "/* Generated from design/tokens.json by scripts/build_tokens.py. Do not edit. */\n"


def block(selector, values, prefix="", extra=""):
    body = " ".join(f"--{prefix}{k}: {v};" for k, v in values.items() if not k.startswith("about") and isinstance(v, str))
    return f"{selector} {{ {body}{extra} }}\n"


def css(t):
    light, dark = t["site"]["light"], t["site"]["dark"]
    out = [HEAD, block(":root", light, extra=" color-scheme: light;")]
    out.append("@media (prefers-color-scheme: dark) {\n  " + block(':root:not([data-theme="light"])', dark, extra=" color-scheme: dark;") + "}\n")
    out.append(block(':root[data-theme="dark"]', dark, extra=" color-scheme: dark;"))
    for name, p in t["landing"].items():
        vals = {k: v for k, v in p.items() if isinstance(v, str) and k != "about"}
        fb = ", ".join(p["fallback"])
        sel = ":root" if name == "shallows" else f':root[data-palette="{name}"]'
        out.append(block(sel, vals, prefix="l-", extra=f" --l-fallback: linear-gradient(160deg, {fb});"))
    sky = t["constellation"]
    out.append(block(":root", sky["day"], prefix="c-"))
    out.append(block(':root[data-theme="dark"]', sky["night"], prefix="c-"))
    return "".join(out)


def js(t):
    return HEAD.replace("/*", "//").replace(" */", "") + "export default " + json.dumps(t, indent=1) + ";\n"


def main():
    t = json.loads(SRC.read_text(encoding="utf-8"))
    want = {CSS: css(t), JS: js(t)}
    if "--check" in sys.argv:
        stale = [p.name for p, s in want.items() if not p.exists() or p.read_text(encoding="utf-8") != s]
        if stale:
            sys.exit(f"stale: {', '.join(stale)}; run python scripts/build_tokens.py")
        print("tokens up to date")
        return
    for p, s in want.items():
        p.write_text(s, encoding="utf-8")
        print("wrote", p.relative_to(ROOT))


if __name__ == "__main__":
    main()
