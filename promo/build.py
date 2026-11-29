#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""宣传片总装：TTS 配音 → 分镜视频 → 混音合成 → 输出 mp4"""
import asyncio, os, subprocess, json

HERE = os.path.dirname(os.path.abspath(__file__))
FRAMES = os.path.join(HERE, "frames")
URL = "https://mcpba0214.github.io/shilun-sucai/"

LINES = [
    "时论，高中生议论文时事素材库。",
    "每天精选时事：关键词、时事概括、话题延伸，一条素材顶十页摘抄。",
    "科技自立、生态长跑、诚信守诺……十二大主题一键筛选，找素材只要三秒。",
    "六百零七条名言，一千零九十三个事例，输入关键词，一秒出素材。",
    "每天早晨七点自动更新，收藏、复制、随时积累。",
    "扫码打开网站，免费，每天都在更新。让每个素材都变成你的分数。",
]

async def tts():
    import edge_tts
    for i, t in enumerate(LINES, 1):
        out = os.path.join(HERE, f"n{i}.mp3")
        if os.path.exists(out):
            continue
        await edge_tts.Communicate(t, "zh-CN-XiaoxiaoNeural", rate="+8%").save(out)
        print("配音", i, "完成")

def dur_of(f):
    r = subprocess.run(["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", f],
                       capture_output=True, text=True)
    return float(json.loads(r.stdout)["format"]["duration"])

def build_clip(i, dur):
    src = os.path.join(FRAMES, f"s{i}.png")
    out = os.path.join(HERE, f"clip{i}.mp4")
    z = f"1+0.0011*on" if i % 2 else f"max(1.14-0.0011*on,1.0)"
    vf = (f"zoompan=z='{z}':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=25,"
          f"fade=t=in:st=0:d=0.35,fade=t=out:st={dur-0.35:.2f}:d=0.35,format=yuv420p")
    subprocess.run(["ffmpeg", "-y", "-loop", "1", "-framerate", "25", "-t", f"{dur:.3f}",
                    "-i", src, "-vf", vf, "-c:v", "libx264", "-preset", "veryfast",
                    "-crf", "20", "-an", out], check=True, capture_output=True)
    return out, dur

def main():
    asyncio.run(tts())
    # 每个分镜时长 = 配音时长 + 1.1s，最短 4.6s
    durs = []
    for i in range(1, 7):
        d = dur_of(os.path.join(HERE, f"n{i}.mp3")) + 1.1
        d = max(d, 4.6)
        build_clip(i, d)
        durs.append(d)
    total = sum(durs)
    print("分镜时长:", [round(x, 2) for x in durs], "总长", round(total, 2))

    # 拼接视频
    with open(os.path.join(HERE, "list.txt"), "w") as f:
        for i in range(1, 7):
            f.write(f"file 'clip{i}.mp4'\n")
    subprocess.run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", os.path.join(HERE, "list.txt"),
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                    os.path.join(HERE, "video.mp4")], check=True, capture_output=True)

    # 混音：配音按时序 + 音乐垫底
    acc = 0.0
    ins, parts = [], []
    for i, d in enumerate(durs, 1):
        ms = int(acc * 1000)
        ins += ["-i", os.path.join(HERE, f"n{i}.mp3")]
        parts.append(f"[{i}:a]adelay={ms}|{ms}[a{i}]")
        acc += d
    ins += ["-i", os.path.join(HERE, "music.wav")]
    mi = len(durs) + 1
    mix = ";".join(parts) + f";[{mi}:a]volume=0.20[m]"
    mix += ";" + "".join(f"[a{i}]" for i in range(1, 7)) + f"[m]amix=inputs={mi}:duration=longest:normalize=0"
    mix += f",alimiter=limit=0.95,afade=t=out:st={total-1.3:.2f}:d=1.3[aout]"
    cmd = (["ffmpeg", "-y", "-i", os.path.join(HERE, "video.mp4")] + ins +
           ["-filter_complex", mix, "-map", "0:v", "-map", "[aout]",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-t", f"{total:.2f}",
            "-movflags", "+faststart", os.path.join(HERE, "时论素材库宣传片.mp4")])
    subprocess.run(cmd, check=True, capture_output=True)
    print("✅ 宣传片完成:", os.path.join(HERE, "时论素材库宣传片.mp4"))

if __name__ == "__main__":
    main()
