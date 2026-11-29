#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""绘制宣传片 6 个场景（1080x1920 竖屏），生成 promo/frames/*.png 与 QR 码"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frames")
os.makedirs(OUT, exist_ok=True)

FONT_DIR = "/usr/share/fonts/opentype/noto"
def font(size, bold=True):
    name = "NotoSansCJK-Bold.ttc" if bold else "NotoSansCJK-Regular.ttc"
    p = os.path.join(FONT_DIR, name)
    if not os.path.exists(p):
        import subprocess
        subprocess.run("fc-list | grep -i cjk | head -1", shell=True)
        p = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"
    return ImageFont.truetype(p, size)

# ---------- 工具 ----------
def gradient(w, h, c1, c2, vertical=True):
    img = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / max(h - 1, 1)
        img.putpixel((0, y), tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)))
    return img.resize((w, h))

def rounded(draw, box, r, fill):
    draw.rounded_rectangle(box, radius=r, fill=fill)

def text_center(draw, xy, s, f, fill, anchor="mm"):
    draw.text(xy, s, font=f, fill=fill, anchor=anchor)

def card(draw, box, fill=(255, 255, 255, 255), r=28):
    draw.rounded_rectangle(box, radius=r, fill=fill)

def dots(draw, n=26, color=(255, 255, 255, 26)):
    import random
    random.seed(7)
    for _ in range(n):
        x, y = random.randint(0, W), random.randint(0, H)
        r = random.randint(3, 9)
        draw.ellipse((x - r, y - r, x + r, y + r), fill=color)

def save(img, name):
    img.save(os.path.join(OUT, name))
    print("帧:", name)

NAVY = (13, 34, 76)
BLUE = (43, 79, 184)
ACCENT = (255, 122, 26)
INK = (15, 23, 42)
SUB = (100, 116, 139)
LINE = (226, 232, 240)

CAT_COLOR = {"科技": (37, 99, 235), "社会": (220, 38, 38), "文化": (217, 119, 6),
             "教育": (124, 58, 237), "生态": (5, 150, 105), "经济": (13, 148, 136),
             "科学": (8, 145, 178), "国际": (100, 116, 139)}

# ================= 场景 1：片头 =================
def scene1():
    img = gradient(W, H, NAVY, (35, 67, 160))
    d = ImageDraw.Draw(img, "RGBA")
    dots(d)
    # 光晕
    glow = Image.new("RGBA", (900, 900), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((0, 0, 900, 900), fill=(255, 255, 255, 18))
    glow = glow.filter(ImageFilter.GaussianBlur(160))
    img.paste(glow, ((W - 900) // 2, 300), glow)
    d = ImageDraw.Draw(img, "RGBA")
    # logo
    card(d, (W // 2 - 130, 560, W // 2 + 130, 820), (255, 255, 255, 34), 60)
    text_center(d, (W // 2, 690), "论", font(200), (255, 255, 255, 255))
    text_center(d, (W // 2, 950), "时论", font(120), (255, 255, 255, 255))
    text_center(d, (W // 2, 1110), "高中生议论文时事素材库", font(62), (255, 255, 255, 235))
    text_center(d, (W // 2, 1215), "每天看时事 · 攒关键词 · 练角度", font(46, False), (255, 255, 255, 190))
    # 底部标签
    for i, t in enumerate(["关键词", "时事概括", "话题延伸"]):
        x = W // 2 - 300 + i * 300
        card(d, (x - 130, 1450, x + 130, 1520), (255, 255, 255, 26), 40)
        text_center(d, (x, 1485), t, font(40), (255, 255, 255, 235))
    save(img, "s1.png")

# ================= 场景 2：素材卡 =================
def scene2():
    img = gradient(W, H, (243, 245, 249), (226, 232, 243))
    d = ImageDraw.Draw(img, "RGBA")
    text_center(d, (W // 2, 120), "一条素材 · 顶十页摘抄", font(60), INK)
    # 素材卡
    x0, y0, x1, y1 = 90, 220, W - 90, 1180
    card(d, (x0, y0, x1, y1), (255, 255, 255, 255), 36)
    d.line((x0, y0, x1, y0), fill=CAT_COLOR["科技"], width=14)
    # 分类 + 标题
    card(d, (x0 + 50, y0 + 46, x0 + 190, y0 + 118), CAT_COLOR["科技"], 22)
    text_center(d, (x0 + 120, y0 + 82), "科技", font(40), (255, 255, 255, 255))
    d.text((x0 + 230, y0 + 46), "神舟乘组完成在轨交接，\n首位外籍航天员即将返回", font=font(52), fill=INK)
    # 关键词
    ky = y0 + 260
    for i, k in enumerate(["航天", "合作共赢", "开放包容", "科技自立", "开放共赢"]):
        kw = d.textlength(k, font=font(34))
        cx = x0 + 50 + (i % 3) * 320
        cy = ky + (i // 3) * 80
        card(d, (cx, cy, cx + kw + 48, cy + 64), (238, 242, 255), 32)
        d.text((cx + 24, cy + 12), k, font=font(34), fill=(55, 48, 163))
    # 板块
    sec = [("时事概括", (15, 23, 42), "11月28日，神舟二十三号与二十四号乘组\n交接并移交空间站钥匙，首名外籍航天员\n将随神舟二十三号返回东风着陆场。"),
           ("话题延伸 · 观点角度", (37, 99, 235), "▸ 开放合作：中国空间站欢迎各国航天员\n  入驻，合作让探索走得更远。\n▸ 科技强国：自主创新是底气，开放\n  合作是格局，两者并不矛盾。")]
    sy = y0 + 470
    for title, color, body in sec:
        d.line((x0 + 50, sy, x0 + 62, sy + 44), fill=color, width=8)
        d.text((x0 + 84, sy), title, font=font(40), fill=INK)
        d.text((x0 + 84, sy + 78), body, font=font(34, False), fill=(51, 65, 85), spacing=10)
        sy += 340
    text_center(d, (W // 2, 1340), "每张卡片一键复制，直接进作文积累本", font(44), SUB)
    save(img, "s2.png")

# ================= 场景 3：主题筛选 =================
def scene3():
    img = gradient(W, H, NAVY, (35, 67, 160))
    d = ImageDraw.Draw(img, "RGBA")
    dots(d)
    text_center(d, (W // 2, 140), "十二大主题 · 一键聚合", font(64), (255, 255, 255, 255))
    text_center(d, (W // 2, 245), "素材按主题自动打标，点一下就找到", font(42, False), (255, 255, 255, 180))
    themes = ["科技自立", "生态长跑", "传统文化", "诚信守诺", "匠心精神", "青年返乡",
              "数字科技", "开放共赢", "法治公平", "教育", "体育精神", "创新实干"]
    colors = [(255, 122, 26), (16, 185, 129), (236, 72, 153), (245, 158, 11), (139, 92, 246), (14, 165, 233)]
    x0, y0 = 100, 430
    for i, t in enumerate(themes):
        cx = x0 + (i % 2) * 460
        cy = y0 + (i // 2) * 140
        w_ = d.textlength(t, font=font(52))
        card(d, (cx, cy, cx + min(w_ + 90, 430), cy + 104), colors[i % 6], 52)
        d.text((cx + 45, cy + 18), t, font=font(52), fill=(255, 255, 255, 255))
    text_center(d, (W // 2, 1390), "加上关键词搜索与领域分类", font(44), (255, 255, 255, 190))
    text_center(d, (W // 2, 1490), "找素材只要 3 秒", font(60), (255, 255, 255, 255))
    save(img, "s3.png")

# ================= 场景 4：名言事例库 =================
def scene4():
    img = gradient(W, H, (243, 245, 249), (255, 236, 220))
    d = ImageDraw.Draw(img, "RGBA")
    text_center(d, (W // 2, 120), "名言事例库", font(64), INK)
    text_center(d, (W // 2, 225), "607 条名言 + 1093 条事例，即搜即得", font(44), SUB)
    quotes = [("“天行健，君子以自强不息”", "——《周易》"),
              ("“文化自信是更基本、更深沉、更持久的力量”", "——习近平"),
              ("“少年强则国强”", "——梁启超"),
              ("“人而无信，不知其可也”", "——《论语》"),
              ("“路漫漫其修远兮，吾将上下而求索”", "——屈原")]
    y = 400
    for i, (q, s) in enumerate(quotes):
        card(d, (110, y, W - 110, y + 200), (255, 255, 255, 255), 30)
        d.line((110, y, 122, y + 200), fill=(37, 99, 235), width=10)
        d.text((160, y + 42), q, font=font(40), fill=INK)
        d.text((160, y + 118), s, font=font(34, False), fill=SUB)
        y += 240
    text_center(d, (W // 2, 1680), "输入“坚持”“诚信”，一秒出素材", font(44), (193, 65, 12))
    save(img, "s4.png")

# ================= 场景 5：每日更新 =================
def scene5():
    img = gradient(W, H, NAVY, (35, 67, 160))
    d = ImageDraw.Draw(img, "RGBA")
    dots(d)
    text_center(d, (W // 2, 200), "每天 07:00 自动更新", font(72), (255, 255, 255, 255))
    feats = [("🕖", "每天早晨", "新闻素材自动入库"),
             ("⭐", "一键收藏", "随时回看重点"),
             ("📋", "复制素材卡", "进积累本"),
             ("🌐", "手机 / 在线", "哪里都能看")]
    y = 470
    for emo, t1, t2 in feats:
        card(d, (130, y, W - 130, y + 200), (255, 255, 255, 26), 34)
        d.text((190, y + 44), emo, font=font(72), fill=(255, 255, 255, 255))
        d.text((330, y + 52), t1, font=font(54), fill=(255, 255, 255, 255))
        d.text((330, y + 120), t2, font=font(38, False), fill=(255, 255, 255, 190))
        y += 240
    text_center(d, (W // 2, 1560), "每天 5 分钟 · 作文不愁料", font(56), (255, 180, 90))
    save(img, "s5.png")

# ================= 场景 6：结尾二维码 =================
def scene6():
    import qrcode
    url = "https://mcpba0214.github.io/shilun-sucai/"
    qr = qrcode.make(url).convert("RGB").resize((640, 640))
    img = gradient(W, H, NAVY, (35, 67, 160))
    d = ImageDraw.Draw(img, "RGBA")
    dots(d)
    text_center(d, (W // 2, 320), "时论 · 议论文时事素材库", font(76), (255, 255, 255, 255))
    text_center(d, (W // 2, 460), "免费 · 每天更新 · 扫码即用", font(48), (255, 255, 255, 200))
    card(d, (W // 2 - 370, 600, W // 2 + 370, 1340), (255, 255, 255, 255), 40)
    img.paste(qr, (W // 2 - 320, 660))
    text_center(d, (W // 2, 1450), "mcpba0214.github.io/shilun-sucai", font(40), (255, 255, 255, 215))
    text_center(d, (W // 2, 1550), "时论 · 让每个素材都变成你的分数", font(42), (255, 180, 90))
    save(img, "s6.png")

for fn in [scene1, scene2, scene3, scene4, scene5, scene6]:
    fn()
print("全部帧完成")
