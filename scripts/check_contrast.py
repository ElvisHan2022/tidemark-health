"""Check landing text against every colour the gradient can show (WCAG 2.1 AA).

Why: the brief asks for AA contrast over the brightest (or darkest) frame. The shader only mixes
each section's three colours and adds grain of +/- grain/2, so the extremes are the three
colours themselves shifted by the grain. Glass panels are ignored, which makes this conservative.
"""
import json
import sys
from pathlib import Path

T = json.loads((Path(__file__).resolve().parent.parent / "design" / "tokens.json").read_text(encoding="utf-8"))


def rgb(h):
    h = h.lstrip("#")[:6]
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def lum(c):
    f = lambda v: v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (f(min(1, max(0, v))) for v in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def main():
    g = T["effects"]["grain"] / 2
    worst_all = 99
    for name, p in T["landing"].items():
        for role, need in (("text", 4.5), ("muted", 4.5)):
            fg = rgb(p[role])
            worst = (99, "")
            for sec, s in p["sections"].items():
                for k in ("c1", "c2", "c3"):
                    for d in (-g, g):
                        r = ratio(fg, [v + d for v in rgb(s[k])])
                        if r < worst[0]:
                            worst = (r, f"{sec}.{k}")
            ok = worst[0] >= need
            worst_all = min(worst_all, worst[0])
            print(f"{name:10} {role:6} worst {worst[0]:5.2f}:1 on {worst[1]:12} {'pass' if ok else 'FAIL'} (AA {need})")
    sys.exit(0 if worst_all >= 4.5 else 1)


if __name__ == "__main__":
    main()
