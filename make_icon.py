"""ザ・バスケ アイコン生成。
元画像（バトル感＋真剣な目つき、ユーザー確定 2026-12-20）から
mipmap各サイズ・丸型・adaptive foreground・store-icon-512・icon-1024 を生成する。
"""
from PIL import Image, ImageDraw
import os

PROJ = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(
    PROJ,
    "media-generation-edit-the-first-image-app-icon-0-"
    "bead6c7b-0990-4a93-9711-71eeca110c74.webp",
)

def main():
    src = Image.open(SRC).convert("RGB")
    src.resize((1024, 1024), Image.LANCZOS).save(os.path.join(PROJ, "icon-1024.png"))
    src.resize((512, 512), Image.LANCZOS).save(os.path.join(PROJ, "store-icon-512.png"))
    for name, s in {"mdpi": 48, "hdpi": 72, "xhdpi": 96,
                    "xxhdpi": 144, "xxxhdpi": 192}.items():
        d = os.path.join(PROJ, "app/src/main/res", f"mipmap-{name}")
        img = src.resize((s, s), Image.LANCZOS)
        img.save(os.path.join(d, "ic_launcher.png"))
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, s - 1, s - 1], fill=255)
        rnd = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        rnd.paste(img, (0, 0), mask)
        rnd.save(os.path.join(d, "ic_launcher_round.png"))
    # adaptive foreground: 432px、内容は中央72%（背景色は紺 #0A1A4A）
    fg = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    inner = int(432 * 0.72)
    fg.paste(src.resize((inner, inner), Image.LANCZOS),
             ((432 - inner) // 2, (432 - inner) // 2))
    fg.save(os.path.join(PROJ, "app/src/main/res/drawable-nodpi/ic_launcher_foreground.png"))
    print("icons generated")

if __name__ == "__main__":
    main()
