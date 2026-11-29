#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""宣传片分镜逐帧动画渲染（无缩放运镜，元素级动效），输出 frames/s{i}/f0001.jpg …"""
import os, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920
FPS = 25
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frames")
FONT_DIR = "/usr/share/fonts/opentype/noto"

def font(size, bold=True):
    return ImageFont.truetype(os.path.join(FONT_DIR, "NotoSansCJK-Bold.ttc" if bold else "NotoSansCJK-Regular.ttc"), size)

# ---------- 缓动 ----------
def ez(t):  # ease-out-cubic
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3

def back(t):  # ease-out-back 带一点回弹
    t = max(0.0, min(1.0, t))
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2

def prog(t, start, dur):
    return ez((t - start) / dur) if dur > 0 else 1.0

def popk(t, start, dur=0.55):
    return max(0.0, back((t - start) / dur))

def in_window(t, start, dur):
    return 0.0 <= t - start <= dur + 1.0

def slide(t, start, dur, dist):
    return dist * (1 - prog(t, start, dur))

def alpha(t, start, dur, fade=0.4):
    if t < start: return 0
    if t - start > dur + fade: return 0
    p = min(1.0, (t - start) / fade)
    return p

# ---------- 基础 ----------
def base_img(c1=(13, 34, 76), c2=(35, 67, 160)):
    img = Image.new("RGB", (1, H))
    for y in range(H):
        k = y / (H - 1)
        img.putpixel((0, y), tuple(int(c1[i] + (c2[i] - c1[i]) * k) for i in range(3)))
    img = img.resize((W, H))
    return img

def dots(d):
    random.seed(7)
    for _ in range(26):
        x, y = random.randint(0, W), random.randint(0, H)
        r = random.randint(3, 9)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, 26))

def overlay(img, box, scale=1.0):
    """按 scale 缩放粘贴到居中位置"""
    w, h = box.size
    if scale != 1.0:
        box = box.resize((max(1, int(w * scale)), max(1, int(h * scale))))
    img.paste(box, ((W - box.size[0]) // 2, (H - box.size[1]) // 2), box)
    return img

NAVY, BLUE, ACCENT = (13, 34, 76), (43, 79, 184), (255, 122, 26)
INK, SUB, LINE = (15, 23, 42), (100, 116, 139), (226, 232, 240)
CAT = {"科技": (37, 99, 235), "社会": (220, 38, 38), "文化": (217, 119, 6),
       "教育": (124, 58, 237), "生态": (5, 150, 105), "经济": (13, 148, 136),
       "科学": (8, 145, 178), "国际": (100, 116, 139)}

def glow_img():
    g = Image.new("RGBA", (900, 900), (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse((0, 0, 900, 900), fill=(255, 255, 255, 18))
    return g.filter(ImageFilter.GaussianBlur(160))

# ============ 场景 1：片头 ============
def s1(t):
    img = base_img()
    d = ImageDraw.Draw(img, "RGBA")
    dots(d)
    k = alpha(t, 0.1, 4.2, 1.0) * 0.7 + 0.3
    img = overlay(img, glow_img(), 1.0 + 0.04 * math.sin(t * 2.2))
    d = ImageDraw.Draw(img, "RGBA")
    # logo 徽章弹出
    if t >= 0.25:
        k = popk(t, 0.25)
        w0 = int(260 * k)
        x0, y0 = W // 2 - w0 // 2, int(560 + (1 - k) * 60)
        d.rounded_rectangle((x0, y0, x0 + w0, y0 + w0), radius=int(w0 * 0.23), fill=(255, 255, 255, 34))
        d.text((W // 2, y0 + w0 // 2), "论", font=font(max(1, int(200 * k))), fill=(255, 255, 255, 255), anchor="mm")
    if t >= 0.8:
        y = 950 + slide(t, 0.8, 0.6, 90)
        d.text((W // 2, y), "时论", font=font(120), fill=(255, 255, 255, 255), anchor="mm")
    if t >= 1.2:
        y = 1110 + slide(t, 1.2, 0.6, 80)
        d.text((W // 2, y), "高中生议论文时事素材库", font=font(62), fill=(255, 255, 255, 235), anchor="mm")
    if t >= 1.6:
        y = 1215 + slide(t, 1.6, 0.6, 70)
        d.text((W // 2, y), "每天看时事 · 攒关键词 · 练角度", font=font(46, False), fill=(255, 255, 255, 190), anchor="mm")
    for i, tx in enumerate(["关键词", "时事概括", "话题延伸"]):
        st = 2.3 + i * 0.28
        if t >= st:
            k = popk(t, st)
            x = W // 2 - 300 + i * 300
            w0 = int(260 * k)
            d.rounded_rectangle((x - w0 // 2, 1450, x + w0 // 2, 1520), radius=40, fill=(255, 255, 255, 26))
            d.text((x, 1485), tx, font=font(40), fill=(255, 255, 255, 235), anchor="mm")
    return img

# ============ 场景 2：素材卡 ============
def s2(t):
    img = base_img((243, 245, 249), (226, 232, 243))
    d = ImageDraw.Draw(img, "RGBA")
    if t >= 0.2:
        y = 120 + slide(t, 0.2, 0.5, 60)
        d.text((W // 2, y), "一条素材 · 顶十页摘抄", font=font(60), fill=INK, anchor="mm")
    # 卡片整体滑入
    cy = slide(t, 0.5, 0.7, 200)
    x0, y0, x1, y1 = 90, int(220 + cy), W - 90, int(1180 + cy)
    if t >= 0.5:
        d.rounded_rectangle((x0, y0, x1, y1), radius=36, fill=(255, 255, 255, 255))
        d.line((x0, y0, x1, y0), fill=CAT["科技"], width=14)
    if t >= 1.1:
        k = popk(t, 1.1)
        w0 = int(140 * k)
        d.rounded_rectangle((x0 + 50, y0 + 46, x0 + 50 + w0, y0 + 118), radius=22, fill=CAT["科技"])
        if k > 0.6:
            d.text((x0 + 120, y0 + 82), "科技", font=font(40), fill=(255, 255, 255, 255), anchor="mm")
    if t >= 1.4:
        dx = slide(t, 1.4, 0.5, 70)
        d.text((x0 + 230 + dx, y0 + 46), "神舟乘组完成在轨交接，\n首位外籍航天员即将返回", font=font(52), fill=INK)
    kws = ["航天", "合作共赢", "开放包容", "科技自立", "开放共赢"]
    for i, kk in enumerate(kws):
        st = 1.8 + i * 0.16
        if t >= st:
            s = popk(t, st)
            kw = d.textlength(kk, font=font(34))
            cx = x0 + 50 + (i % 3) * 320
            cyy = y0 + 260 + (i // 3) * 80
            w0 = int((kw + 48) * s)
            d.rounded_rectangle((cx, cyy, cx + w0, cyy + 64), radius=32, fill=(238, 242, 255))
            if s > 0.55:
                d.text((cx + 24, cyy + 12), kk, font=font(34), fill=(55, 48, 163))
    sec = [("时事概括", INK, "11月28日，神舟二十三号与二十四号乘组\n交接并移交空间站钥匙，首名外籍航天员\n将随神舟二十三号返回东风着陆场。"),
           ("话题延伸 · 观点角度", (37, 99, 235), "▸ 开放合作：中国空间站欢迎各国航天员\n  入驻，合作让探索走得更远。\n▸ 科技强国：自主创新是底气，开放\n  合作是格局，两者并不矛盾。")]
    sy = y0 + 470
    for i, (title, color, body) in enumerate(sec):
        st = 3.2 + i * 1.1
        if t >= st:
            k = alpha(t, st, 8, 0.5)
            dx = slide(t, st, 0.5, 60)
            d.line((x0 + 50 + dx, sy, x0 + 62 + dx, sy + 44), fill=color, width=8)
            d.text((x0 + 84 + dx, sy), title, font=font(40), fill=INK)
            d.text((x0 + 84 + dx, sy + 78), body, font=font(34, False), fill=(51, 65, 85), spacing=10)
        sy += 340
    if t >= 5.4:
        y = 1340 + slide(t, 5.4, 0.5, 60)
        d.text((W // 2, y), "每张卡片一键复制，直接进作文积累本", font=font(44), fill=SUB, anchor="mm")
    return img

# ============ 场景 3：主题筛选 ============
def s3(t):
    img = base_img()
    d = ImageDraw.Draw(img, "RGBA")
    dots(d)
    if t >= 0.2:
        y = 140 + slide(t, 0.2, 0.5, 60)
        d.text((W // 2, y), "十二大主题 · 一键聚合", font=font(64), fill=(255, 255, 255, 255), anchor="mm")
    if t >= 0.6:
        y = 245 + slide(t, 0.6, 0.5, 50)
        d.text((W // 2, y), "素材按主题自动打标，点一下就找到", font=font(42, False), fill=(255, 255, 255, 180), anchor="mm")
    themes = ["科技自立", "生态长跑", "传统文化", "诚信守诺", "匠心精神", "青年返乡",
              "数字科技", "开放共赢", "法治公平", "教育", "体育精神", "创新实干"]
    colors = [(255, 122, 26), (16, 185, 129), (236, 72, 153), (245, 158, 11), (139, 92, 246), (14, 165, 233)]
    for i, tx in enumerate(themes):
        st = 1.0 + i * 0.17
        if t >= st:
            k = popk(t, st)
            cx, cy = 100 + (i % 2) * 460, 430 + (i // 2) * 140
            w0 = int(min(d.textlength(tx, font=font(52)) + 90, 430) * k)
            d.rounded_rectangle((cx, cy, cx + w0, cy + 104), radius=52, fill=colors[i % 6])
            if k > 0.5:
                d.text((cx + 45, cy + 18), tx, font=font(52), fill=(255, 255, 255, 255))
    if t >= 4.6:
        y = 1390 + slide(t, 4.6, 0.5, 50)
        d.text((W // 2, y), "加上关键词搜索与领域分类", font=font(44), fill=(255, 255, 255, 190), anchor="mm")
    if t >= 5.0:
        y = 1490 + slide(t, 5.0, 0.5, 60)
        d.text((W // 2, y), "找素材只要 3 秒", font=font(60), fill=(255, 255, 255, 255), anchor="mm")
    return img

# ============ 场景 4：名言事例库 ============
def s4(t):
    img = base_img((243, 245, 249), (255, 236, 220))
    d = ImageDraw.Draw(img, "RGBA")
    if t >= 0.2:
        y = 120 + slide(t, 0.2, 0.5, 60)
        d.text((W // 2, y), "名言事例库", font=font(64), fill=INK, anchor="mm")
    if t >= 0.6:
        y = 225 + slide(t, 0.6, 0.5, 50)
        d.text((W // 2, y), "607 条名言 + 1093 条事例，即搜即得", font=font(44), fill=SUB, anchor="mm")
    quotes = [("“天行健，君子以自强不息”", "——《周易》"),
              ("“文化自信是更基本、更深沉、更持久的力量”", "——习近平"),
              ("“少年强则国强”", "——梁启超"),
              ("“人而无信，不知其可也”", "——《论语》"),
              ("“路漫漫其修远兮，吾将上下而求索”", "——屈原")]
    for i, (q, s) in enumerate(quotes):
        st = 1.0 + i * 0.55
        if t >= st:
            dx = slide(t, st, 0.55, 300)
            y = 400 + i * 240
            d.rounded_rectangle((110 + dx, y, W - 110 + dx, y + 200), radius=30, fill=(255, 255, 255, 255))
            d.line((110 + dx, y, 122 + dx, y + 200), fill=(37, 99, 235), width=10)
            d.text((160 + dx, y + 42), q, font=font(40), fill=INK)
            d.text((160 + dx, y + 118), s, font=font(34, False), fill=SUB)
    if t >= 4.6:
        y = 1680 + slide(t, 4.6, 0.5, 60)
        d.text((W // 2, y), "输入“坚持”“诚信”，一秒出素材", font=font(44), fill=(193, 65, 12), anchor="mm")
    return img

# ============ 场景 5：每日更新 ============
def s5(t):
    img = base_img()
    d = ImageDraw.Draw(img, "RGBA")
    dots(d)
    if t >= 0.2:
        y = 200 + slide(t, 0.2, 0.5, 70)
        d.text((W // 2, y), "每天 07:00 自动更新", font=font(72), fill=(255, 255, 255, 255), anchor="mm")
    feats = [("🕖", "每天早晨", "新闻素材自动入库"),
             ("⭐", "一键收藏", "随时回看重点"),
             ("📋", "复制素材卡", "进积累本"),
             ("🌐", "手机 / 在线", "哪里都能看")]
    for i, (emo, t1, t2) in enumerate(feats):
        st = 0.8 + i * 0.45
        if t >= st:
            dx = slide(t, st, 0.5, 260)
            y = 470 + i * 240
            d.rounded_rectangle((130 + dx, y, W - 130 + dx, y + 200), radius=34, fill=(255, 255, 255, 26))
            pulse = 1 + 0.06 * math.sin(t * 5 + i)
            d.text((190 + dx, y + 100), emo, font=font(int(72 * pulse)), fill=(255, 255, 255, 255), anchor="lm")
            d.text((330 + dx, y + 52), t1, font=font(54), fill=(255, 255, 255, 255))
            d.text((330 + dx, y + 120), t2, font=font(38, False), fill=(255, 255, 255, 190))
    if t >= 3.8:
        k = popk(t, 3.8)
        d.text((W // 2, 1560), "每天 5 分钟 · 作文不愁料", font=font(max(1, int(56 * k))), fill=(255, 180, 90), anchor="mm")
    return img

# ============ 场景 6：结尾二维码 ============
def s6(t):
    import qrcode
    img = base_img()
    d = ImageDraw.Draw(img, "RGBA")
    dots(d)
    if t >= 0.3:
        y = 320 + slide(t, 0.3, 0.5, 60)
        d.text((W // 2, y), "时论 · 议论文时事素材库", font=font(76), fill=(255, 255, 255, 255), anchor="mm")
    if t >= 0.8:
        y = 460 + slide(t, 0.8, 0.5, 50)
        d.text((W // 2, y), "免费 · 每天更新 · 扫码即用", font=font(48), fill=(255, 255, 255, 200), anchor="mm")
    if t >= 1.1:
        k = popk(t, 1.1, 0.7)
        w0 = int(740 * k)
        d.rounded_rectangle((W // 2 - w0 // 2, 600, W // 2 + w0 // 2, 600 + w0), radius=40, fill=(255, 255, 255, 255))
    if t >= 1.5:
        k = popk(t, 1.5, 0.7)
        qr = qrcode.make("https://mcpba0214.github.io/shilun-sucai/").convert("RGB").resize((640, 640))
        qr = qr.resize((max(1, int(640 * k)), max(1, int(640 * k))))
        img.paste(qr, (W // 2 - qr.size[0] // 2, 660 + (640 - qr.size[1]) // 2))
    if t >= 2.1:
        d.text((W // 2, 1450 + slide(t, 2.1, 0.5, 40)), "mcpba0214.github.io/shilun-sucai", font=font(40), fill=(255, 255, 255, 215), anchor="mm")
    if t >= 2.6:
        d.text((W // 2, 1550 + slide(t, 2.6, 0.5, 40)), "时论 · 让每个素材都变成你的分数", font=font(42), fill=(255, 180, 90), anchor="mm")
    return img

# ============ 渲染入口 ============
DURS = [4.68, 7.99, 8.3, 7.24, 6.09, 7.72]
SCENES = [s1, s2, s3, s4, s5, s6]

def render_scene(i, dur):
    d_out = os.path.join(OUT, f"s{i}")
    os.makedirs(d_out, exist_ok=True)
    n = int(dur * FPS)
    fn = SCENES[i - 1]
    for f in range(n):
        t = f / FPS
        img = fn(t)
        img.save(os.path.join(d_out, f"f{f:04d}.jpg"), quality=90)
    print(f"场景 {i}: {n} 帧完成")

if __name__ == "__main__":
    for i, d in enumerate(DURS, 1):
        render_scene(i, d)
    print("全部动画帧完成")
