#!/usr/bin/env python3
"""
One-shot / re-runnable theme converter.

Rewrites hard-coded colour literals in the live UI files into CSS variables and
(re)generates app/theme.css, which defines every variable twice:
  :root                  → the original (dark) value — the dark theme is unchanged
  [data-theme='light']   → a derived light-theme value

  '#686460'                 → 'var(--c-686460)'
  'rgba(255,255,255,0.05)'  → 'rgba(var(--rgb-ffffff), 0.05)'

Left untouched on purpose: brand/tool logo colours, the screenshot-frame backgrounds,
black shadows (rgba(0,0,0,…)), and `accentColor:` data values (code appends hex alpha
to those, e.g. `${svc.accentColor}38`, which a var() would break).

Run from the repo root:  python3 scripts/themeify.py
Safe to re-run: already-converted values are not matched again; theme.css is rebuilt
from every --c-*/--rgb-* variable referenced in the files.
"""
import glob
import re

FILES = [
    'components/PresentationSlides.tsx', 'components/WorkShowcase.tsx', 'components/Canvas.tsx',
    'components/BottomNav.tsx', 'components/GlobalCursor.tsx', 'app/page.tsx', 'app/globals.css',
    *sorted(glob.glob('components/frames/*.tsx')), *sorted(glob.glob('components/mobile/*.tsx')),
]

KEEP_HEX = {  # brand / tool marks + screenshot frames + status green: same in both themes
    '#9d5cf2', '#ff61f6', '#ff9a00', '#31a8ff', '#d199ff', '#d97757', '#4285f4', '#10a37f',
    '#7c3aed', '#f43f5e', '#0057ff', '#0a66c2', '#ea4c89', '#0b1120', '#ffffff', '#4ade80',
}
KEEP_RGB = {(0, 0, 0)}  # shadows stay black (use rgba(var(--rgb-080808), a) for a themed dark overlay)

HEX_RE = re.compile(r"(?<![\w-])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b")
RGB_RE = re.compile(r"rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([\d.]+)\s*)?\)")
ACCENT_PROP_RE = re.compile(r"accentColor:\s*'#[0-9a-fA-F]{3,6}'")


def norm(h: str) -> str:
    h = h.lower()
    return ''.join(c * 2 for c in h) if len(h) == 3 else h


def light_of(r: int, g: int, b: int) -> tuple:
    """Derive the light-theme counterpart of a dark-theme colour."""
    mean = (r + g + b) / 3
    sat = max(r, g, b) - min(r, g, b)
    if sat <= 28:  # neutral / warm grey — mapped by ROLE, not by plain inversion
        def warm(L, k=1.0):  # warm paper/ink tint: a touch more red, less blue
            return tuple(max(0, min(255, round(L + d * k))) for d in (2, 0, -5))
        # Surfaces (dark values below ~30): canvas → warm grey, frames/cards → near-white,
        # raised/hover panels → progressively tinted so they still separate from the card.
        if mean <= 10:
            return warm(229)          # canvas / page background
        if mean <= 19:
            return warm(251, 0.4)     # frame & card background
        if mean <= 24:
            return warm(244, 0.6)     # raised panel
        if mean <= 30:
            return warm(236, 0.8)     # sunken panel / strong divider
        # Foreground (text, icons, rules): keep the hierarchy, but lift contrast — light
        # themes need more of it than the dark one's deliberately faint greys.
        t = min(1.0, (mean - 30) / 207)          # 0 = faintest dark grey, 1 = primary text
        L = 172 - 152 * (t ** 0.6)                # faint → ~#aca9a1, primary → ~#16140f
        return warm(L, 0.8)
    if mean > 120:  # light saturated accents (gold, pastel blue/green/pink) → deeper for contrast
        return tuple(round(c * 0.66) for c in (r, g, b))
    return (r, g, b)


# ── Skins ──────────────────────────────────────────────────────────────────────
# Extra palettes on top of light/dark, applied as a re-tint of the finished light/dark value
# (so the light/dark role mapping above is reused as-is):
#   nebula — "technical": ink-violet surfaces, lavender paper, electric violet accent
#   washi  — "creative": paper-grey + charcoal ink, vermilion seal accent
import colorsys

SKINS = {
    'nebula': {
        'hue': 252, 'neutral_hue': 255.6,
        'neutral_sat': (0.38, 0.24, 0.14, 0.45),   # (ink, dark panels, mid greys, paper)
        'accent': {'dark': (0.77, 1.0), 'light': (0.6, 1.0)},   # (lightness, saturation)
    },
    'washi': {
        'hue': 4, 'neutral_hue': 280,
        'neutral_sat': (0.08, 0.07, 0.06, 0.12),
        'accent': {'dark': (0.62, 0.62), 'light': (0.41, 0.71)},   # dark #db6b62 · light #b3261e
    },
}


def skin_of(r: int, g: int, b: int, mode: str, skin: str) -> tuple:
    k = SKINS[skin]
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    hue = h * 360
    if max(r, g, b) - min(r, g, b) <= 28:           # neutrals → re-tinted neutrals
        ink, panel, mid, paper = k['neutral_sat']
        s2 = ink if l < 0.14 else paper if l > 0.86 else panel if l < 0.3 else mid
        nr, ng, nb = colorsys.hls_to_rgb(k['neutral_hue'] / 360, l, s2)
    elif s > 0.2 and 20 <= hue <= 55:               # the gold accent family → the skin's accent
        al, as_ = k['accent'][mode]
        deep = l <= (0.45 if mode == 'dark' else 0.3)
        l2, s2 = ((l + 0.1 if mode == 'dark' else l), 0.6) if deep else (al, as_)
        nr, ng, nb = colorsys.hls_to_rgb(k['hue'] / 360, l2, s2)
    else:
        return (r, g, b)       # other data colours (green / red / blue / pink) keep their hue
    return tuple(max(0, min(255, round(c * 255))) for c in (nr, ng, nb))


# `color:` (not backgroundColor/borderColor) followed, within the same value, by a var(--c-…).
TEXT_RE = re.compile(r"((?<![\w-])color:\s*[^,;}\n]{0,90}?)var\(--[ct]-([0-9a-f]{6})\)")


def is_dark_shade(h: str) -> bool:
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return (r + g + b) / 3 <= 52 and max(r, g, b) - min(r, g, b) <= 28


def light_text_of(r: int, g: int, b: int) -> tuple:
    """Light counterpart of a near-black shade used as faint text / ghost numerals."""
    mean = (r + g + b) / 3
    if mean <= 22:  # giant ghost digits / watermarks — keep them a whisper
        L = 232
    else:           # faint labels — readable but clearly tertiary
        L = 168 - (mean - 22) * 1.3
    return tuple(max(0, min(255, round(L + d))) for d in (2, 0, -5))


def convert(src: str) -> tuple:
    protected = {}

    def protect(m):
        key = f'\x00{len(protected)}\x00'
        protected[key] = m.group(0)
        return key

    s = ACCENT_PROP_RE.sub(protect, src)
    n = 0

    def hex_sub(m):
        nonlocal n
        h = '#' + norm(m.group(1))
        if h in KEEP_HEX:
            return m.group(0)
        n += 1
        return f'var(--c-{h[1:]})'

    def rgb_sub(m):
        nonlocal n
        r, g, b = (int(x) for x in m.groups()[:3])
        a = m.group(4)
        if (r, g, b) in KEEP_RGB:
            return m.group(0)
        n += 1
        key = f'{r:02x}{g:02x}{b:02x}'
        return f'rgba(var(--rgb-{key}), {a})' if a is not None else f'rgb(var(--rgb-{key}))'

    s = HEX_RE.sub(hex_sub, s)
    s = RGB_RE.sub(rgb_sub, s)
    for k, v in protected.items():
        s = s.replace(k, v)
    return s, n


# Light-only touches that a colour swap can't express (kept in the generated file).
LIGHT_EXTRAS = """
/* ── Light-only surface treatment ── */
[data-theme='light'] .artboard:not(.selected):not(:hover) {
  box-shadow: 0 0 0 1px rgba(60, 45, 20, 0.07), 0 1px 2px rgba(60, 45, 20, 0.06), 0 14px 34px -10px rgba(60, 45, 20, 0.18);
}
[data-theme='light'] .artboard::before { mix-blend-mode: multiply; opacity: 0.025; }
[data-theme='light'] .bottom-nav {
  box-shadow: 0 8px 28px -6px rgba(60, 45, 20, 0.18), 0 0 0 1px rgba(60, 45, 20, 0.06);
}

/* ── Nebula skin: violet-tinted shadows + its own type (Archivo / JetBrains Mono) ── */
html[data-skin='nebula'] {
  --font-display: var(--font-archivo), 'Archivo', sans-serif;
  --font-body: var(--font-archivo), 'Archivo', sans-serif;
  --font-mono: var(--font-jetbrains), 'JetBrains Mono', monospace;
}
[data-skin='nebula'][data-theme='light'] .artboard:not(.selected):not(:hover) {
  box-shadow: 0 0 0 1px rgba(40, 20, 110, 0.08), 0 1px 2px rgba(40, 20, 110, 0.06), 0 14px 34px -10px rgba(60, 30, 160, 0.22);
}
[data-skin='nebula'][data-theme='light'] .bottom-nav {
  box-shadow: 0 8px 28px -6px rgba(60, 30, 160, 0.22), 0 0 0 1px rgba(40, 20, 110, 0.08);
}
[data-skin='nebula'] .frame-number, [data-skin='nebula'] .m-num { font-family: var(--font-mono); }
/* blueprint sheet: fine grid + a stronger major grid every 5 cells on the canvas */
[data-skin='nebula'] .canvas-bg {
  background-image:
    linear-gradient(rgba(var(--rgb-c8a96e), 0.09) 1px, transparent 1px),
    linear-gradient(90deg, rgba(var(--rgb-c8a96e), 0.09) 1px, transparent 1px),
    linear-gradient(rgba(var(--rgb-c8a96e), 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(var(--rgb-c8a96e), 0.035) 1px, transparent 1px);
  background-size: 160px 160px, 160px 160px, 32px 32px, 32px 32px;
}
[data-skin='nebula'] .artboard {
  background:
    linear-gradient(rgba(var(--rgb-c8a96e), 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(var(--rgb-c8a96e), 0.05) 1px, transparent 1px),
    var(--c-0f0f0f);
  background-size: 36px 36px, 36px 36px;
}

/* ── Washi skin: Mincho serif headings, Kaku Gothic body, Newsreader italic labels, paper grain ── */
html[data-skin='washi'] {
  --font-display: var(--font-mincho), 'Shippori Mincho', serif;
  --font-body: var(--font-kaku), 'Zen Kaku Gothic New', sans-serif;
  --font-mono: var(--font-newsreader), 'Newsreader', serif;
}
[data-skin='washi'] .frame-number, [data-skin='washi'] .m-num { font-family: var(--font-mono); font-style: italic; letter-spacing: 0.04em; }
[data-skin='washi'] .frame-title { text-transform: none; letter-spacing: -0.01em; }
[data-skin='washi'] .artboard { background: var(--c-0f0f0f); }
[data-skin='washi'] .artboard::before { opacity: 0.07; animation: none; }
[data-skin='washi'][data-theme='light'] .artboard::before { mix-blend-mode: multiply; opacity: 0.06; }
[data-skin='washi'][data-theme='light'] .artboard:not(.selected):not(:hover) {
  box-shadow: 0 0 0 1px rgba(40, 36, 44, 0.08), 0 1px 2px rgba(40, 36, 44, 0.06), 0 16px 36px -12px rgba(40, 36, 44, 0.2);
}
"""


def main():
    used_c, used_rgb, used_t = set(), set(), set()
    for f in FILES:
        src = open(f).read()
        out, n = convert(src)
        if out != src:
            open(f, 'w').write(out)
        # Near-black shades used as TEXT (deliberately faint labels in dark mode) must not become
        # the paper colour in light mode: give `color:` uses their own --t-* variable.
        texted = TEXT_RE.sub(lambda m: m.group(1) + ('var(--t-' if is_dark_shade(m.group(2)) else 'var(--c-') + m.group(2) + ')', out)
        if texted != out:
            out = texted
            open(f, 'w').write(out)
        # White hairlines/fills (rgba(255,255,255,a)) become dark ink in light mode; scale their
        # alpha with --ink-a so borders and dividers stay as visible on paper as on black.
        boosted = re.sub(r'rgba\(var\(--rgb-ffffff\), ([\d.]+)\)', r'rgba(var(--rgb-ffffff), calc(\1 * var(--ink-a)))', out)
        if boosted != out:
            out = boosted
            open(f, 'w').write(out)
        used_c |= set(re.findall(r'var\(--c-([0-9a-f]{6})\)', out))
        used_rgb |= set(re.findall(r'var\(--rgb-([0-9a-f]{6})\)', out))
        used_t |= set(re.findall(r'var\(--t-([0-9a-f]{6})\)', out))
        print(f'{n:4d}  {f}')

    def rgb(h):
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

    dark, light = [], []
    skin_blocks = {name: ([], []) for name in SKINS}   # name → (dark lines, light lines)
    HEXF = '#{:02x}{:02x}{:02x}'
    RGBF = '{}, {}, {}'

    def add(kind, h, base_dark, base_light, fmt):
        dark.append(f'  --{kind}-{h}: ' + fmt.format(*base_dark) + ';')
        light.append(f'  --{kind}-{h}: ' + fmt.format(*base_light) + ';')
        for name, (d, l) in skin_blocks.items():
            d.append(f'  --{kind}-{h}: ' + fmt.format(*skin_of(*base_dark, 'dark', name)) + ';')
            l.append(f'  --{kind}-{h}: ' + fmt.format(*skin_of(*base_light, 'light', name)) + ';')

    for h in sorted(used_c):
        add('c', h, rgb(h), light_of(*rgb(h)), HEXF)
    for h in sorted(used_t):
        add('t', h, rgb(h), light_text_of(*rgb(h)), HEXF)
    for h in sorted(used_rgb):
        add('rgb', h, rgb(h), light_of(*rgb(h)), RGBF)

    skins_css = ''.join(
        f"\n/* {name} skin (<html data-skin={name}>) — dark, then light */\n"
        f"[data-skin='{name}'] {{\n" + '\n'.join(d) + '\n}\n\n'
        f"[data-skin='{name}'][data-theme='light'] {{\n" + '\n'.join(l) + '\n}\n'
        for name, (d, l) in skin_blocks.items()
    )

    css = (
        '/* GENERATED by scripts/themeify.py — do not hand-edit; re-run the script instead.\n'
        ' * Every colour literal in the live UI is a variable here: :root = dark (original),\n'
        ' * [data-theme=light] = derived light palette; [data-skin=…] = extra skins (dark + light each).\n'
        ' * Theme is set on <html data-theme>, skin on <html data-skin>. */\n'
        ':root {\n  --ink-a: 1;\n' + '\n'.join(dark) + '\n}\n\n'
        "[data-theme='light'] {\n  --ink-a: 1.8;\n  color-scheme: light;\n" + '\n'.join(light) + '\n}\n\n'
        + skins_css
        + LIGHT_EXTRAS
    )
    open('app/theme.css', 'w').write(css)
    print(f'theme.css: {len(used_c)} colours, {len(used_rgb)} rgb triplets')


if __name__ == '__main__':
    main()
