"""Build the Ionity Global brand hero image from the official logo (PIL)."""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import math, os

ROOT = r"E:\.Business Deck Ionity Global"
LOGO = os.path.join(ROOT, "assets", "logos", "ionity-global-logo-primary.png")
OUT = os.path.join(ROOT, "assets", "logos", "ionity-brand-hero.png")

W, H = 1600, 1000
img = Image.new("RGB", (W, H), (7, 17, 32))
px = img.load()

for y in range(H):
    for x in range(W):
        d1 = math.hypot(x - W * 0.82, y - H * 0.05) / (W * 0.75)
        d2 = math.hypot(x - W * 0.08, y - H * 1.02) / (W * 0.7)
        g1 = max(0.0, 1 - d1) ** 2
        g2 = max(0.0, 1 - d2) ** 2
        r = 7 + 60 * g2
        g = 17 + 120 * g1 + 34 * g2
        b = 32 + 190 * g1 + 6 * g2
        px[x, y] = (min(255, int(r)), min(255, int(g)), min(255, int(b)))

grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(grid)
for x in range(0, W, 56):
    gd.line([(x, 0), (x, H)], fill=(120, 170, 255, 26), width=1)
for y in range(0, H, 56):
    gd.line([(0, y), (W, y)], fill=(120, 170, 255, 26), width=1)
img = Image.alpha_composite(img.convert("RGBA"), grid)

ring = Image.new("RGBA", (W, H), (0, 0, 0, 0))
rd = ImageDraw.Draw(ring)
cx, cy = W // 2, H // 2 - 30
for rad, col, wd in ((380, (0, 184, 230, 70), 2), (310, (0, 121, 227, 90), 2), (450, (255, 149, 0, 40), 2)):
    rd.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], outline=col, width=wd)
for a in range(0, 360, 15):
    x1 = cx + 310 * math.cos(math.radians(a)); y1 = cy + 310 * math.sin(math.radians(a))
    x2 = cx + 380 * math.cos(math.radians(a)); y2 = cy + 380 * math.sin(math.radians(a))
    rd.line([(x1, y1), (x2, y2)], fill=(0, 184, 230, 46), width=1)
for i in range(10):
    a = math.radians(i * 36 + 10)
    x = cx + 380 * math.cos(a); y = cy + 380 * math.sin(a)
    rd.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(0, 184, 230, 220))
    rd.ellipse([x - 16, y - 16, x + 16, y + 16], outline=(0, 184, 230, 70), width=1)
img = Image.alpha_composite(img, ring)

# official lockup (transparent PNG with IONITY + orange GLOBAL), cropped to content
logo = Image.open(LOGO).convert("RGBA")
bbox = logo.getbbox()
logo = logo.crop(bbox)
lw = 860
lh = int(logo.height * lw / logo.width)
logo_s = logo.resize((lw, lh), Image.LANCZOS)

pad_x, pad_y = 80, 50
extra_bottom = 64
tile = Image.new("RGBA", (lw + pad_x * 2, lh + pad_y * 2 + extra_bottom), (0, 0, 0, 0))
td = ImageDraw.Draw(tile)
td.rounded_rectangle([0, 0, tile.width - 1, tile.height - 1], radius=40, fill=(250, 252, 255, 250))
tile.alpha_composite(logo_s, (pad_x, pad_y))

def _font(size, bold=False):
    for name in (("segoeuib.ttf" if bold else "segoeui.ttf"), ("arialbd.ttf" if bold else "arial.ttf")):
        try:
            return ImageFont.truetype(os.path.join(r"C:\Windows\Fonts", name), size)
        except Exception:
            continue
    return ImageFont.load_default()

# "GLOBAL" wordmark, orange, letter-spaced, centred under IONITY — as on the 2026 portfolio cover
gfont = _font(64, True)
label = "GLOBAL"
spacing = 26
widths = [td.textlength(ch, font=gfont) for ch in label]
total = sum(widths) + spacing * (len(label) - 1)
x = (tile.width - total) / 2
y = pad_y + lh + 2
for ch, w in zip(label, widths):
    # soft shadow then orange gradient-ish fill
    td.text((x + 2, y + 3), ch, font=gfont, fill=(120, 60, 0, 120))
    td.text((x, y), ch, font=gfont, fill=(255, 149, 0, 255))
    x += w + spacing

glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd2 = ImageDraw.Draw(glow)
gx = cx - tile.width // 2; gy = cy - tile.height // 2
gd2.rounded_rectangle([gx - 8, gy - 8, gx + tile.width + 8, gy + tile.height + 8], radius=50, fill=(0, 150, 255, 170))
glow = glow.filter(ImageFilter.GaussianBlur(40))
img = Image.alpha_composite(img, glow)
img.alpha_composite(tile, (cx - tile.width // 2, cy - tile.height // 2))

bar = Image.new("RGBA", (W, H), (0, 0, 0, 0))
bd = ImageDraw.Draw(bar)
bd.rectangle([0, H - 96, W, H], fill=(4, 10, 20, 220))
bd.line([(0, H - 96), (W, H - 96)], fill=(0, 184, 230, 130), width=2)

def font(size, bold=False):
    for name in (("segoeuib.ttf" if bold else "segoeui.ttf"), ("arialbd.ttf" if bold else "arial.ttf")):
        try:
            return ImageFont.truetype(os.path.join(r"C:\Windows\Fonts", name), size)
        except Exception:
            continue
    return ImageFont.load_default()

f1 = font(30, True); f2 = font(19, False)
bd.text((48, H - 74), "BUSINESS CORE", font=f1, fill=(255, 255, 255, 255))
bd.text((48, H - 38), "deck.ionity.co.za   ·   indexed at index.ionity.co.za   ·   Policy 986 AED v7.3.1", font=f2, fill=(160, 210, 255, 240))
right = "IONITY GLOBAL (PTY) LTD"
rw = bd.textlength(right, font=f2)
bd.text((W - 48 - rw, H - 38), right, font=f2, fill=(255, 176, 72, 250))
img = Image.alpha_composite(img, bar).convert("RGB")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
img.save(OUT, "PNG", optimize=True)
print("wrote", OUT, img.size)
