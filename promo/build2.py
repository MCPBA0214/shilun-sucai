#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""总装 v2：按配音时长渲染动画帧 → 拼接 → 混音（无缩放运镜）"""
import asyncio, os, subprocess, json, shutil
import anim_frames as af

HERE = os.path.dirname(os.path.abspath(__file__))

def dur_of(f):
    r = subprocess.run(["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", f],
                       capture_output=True, text=True)
    return float(json.loads(r.stdout)["format"]["duration"])

def main():
    # 1) 按配音定分镜时长（沿用已生成的 n*.mp3）
    durs = []
    for i in range(1, 7):
        d = dur_of(os.path.join(HERE, f"n{i}.mp3")) + 1.1
        durs.append(max(d, 4.6))
    total = sum(durs)
    print("分镜时长:", [round(x, 2) for x in durs], "总长", round(total, 2))

    # 2) 渲染动画帧 + 编码分镜
    for i, d in enumerate(durs, 1):
        shutil.rmtree(os.path.join(af.OUT, f"s{i}"), ignore_errors=True)
        af.render_scene(i, d)
        subprocess.run(["ffmpeg", "-y", "-framerate", str(af.FPS),
                        "-i", os.path.join(af.OUT, f"s{i}", "f%04d.jpg"),
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-an",
                        os.path.join(HERE, f"clip{i}.mp4")], check=True, capture_output=True)
        print(f"分镜 {i} 编码完成")

    with open(os.path.join(HERE, "list.txt"), "w") as f:
        for i in range(1, 7):
            f.write(f"file 'clip{i}.mp4'\n")
    subprocess.run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", os.path.join(HERE, "list.txt"),
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                    os.path.join(HERE, "video.mp4")], check=True, capture_output=True)

    # 3) 混音
    acc, ins, parts = 0.0, [], []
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
    out = os.path.join(HERE, "时论素材库宣传片.mp4")
    subprocess.run(["ffmpeg", "-y", "-i", os.path.join(HERE, "video.mp4")] + ins +
                   ["-filter_complex", mix, "-map", "0:v", "-map", "[aout]",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-t", f"{total:.2f}",
                    "-movflags", "+faststart", out], check=True, capture_output=True)
    print("✅ 宣传片 v2 完成:", out)

if __name__ == "__main__":
    main()
