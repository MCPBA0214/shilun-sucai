#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""合成宣传片配乐：约 40 秒舒缓钢琴感琶音 + 低音（numpy 生成，无版权）"""
import numpy as np, wave, struct

SR = 44100
DUR = 40.0
N = int(SR * DUR)
BPM = 84
BEAT = 60 / BPM          # 每拍秒数
BAR = BEAT * 4           # 每小节秒数

# C - G - Am - F 进行（频率）
CHORDS = [
    [261.63, 329.63, 392.00, 523.25],   # C
    [246.94, 293.66, 392.00, 493.88],   # G
    [220.00, 261.63, 329.63, 440.00],   # Am
    [174.61, 220.00, 261.63, 349.23],   # F
]
BASS = [130.81, 98.00, 110.00, 87.31]

def env(n, a=0.012, r=0.6):
    """起音-衰减包络"""
    t = np.arange(n) / SR
    e = np.minimum(t / a, 1.0) * np.exp(-t / r)
    return e / e.max()

def tone(freq, dur, amp=1.0, harmonic=1):
    n = int(SR * dur)
    t = np.arange(n) / SR
    w = np.sin(2 * np.pi * freq * t)
    w += 0.35 * np.sin(2 * np.pi * freq * 2 * t)   # 泛音
    w += 0.12 * np.sin(2 * np.pi * freq * 3 * t)
    w *= env(n)
    return w * amp

audio = np.zeros(N)

def add_at(start, sig):
    """把信号叠加到 start 采样处，自动截断越界部分"""
    a0 = max(start, 0)
    a1 = min(start + len(sig), N)
    if a1 <= a0:
        return
    audio[a0:a1] += sig[a0 - start: a1 - start]

t_pos = 0.0
bar_i = 0
while t_pos < DUR - 0.1:
    chord = CHORDS[bar_i % 4]
    bass = BASS[bar_i % 4]
    # 低音：每小节 2 个长音
    for k in range(2):
        add_at(int(SR * (t_pos + k * 2 * BEAT)), tone(bass, 2.2, amp=0.30))
    # 琶音：每拍一个和弦音（上行）
    for b in range(4):
        f = chord[[0, 1, 2, 3][b]]
        add_at(int(SR * (t_pos + b * BEAT)), tone(f, 0.9, amp=0.22))
    # 每小节末高音点缀
    add_at(int(SR * (t_pos + BAR - BEAT)), tone(chord[3] * 2, 1.2, amp=0.10))
    t_pos += BAR
    bar_i += 1

# 淡入淡出
fade = int(SR * 1.5)
audio[:fade] *= np.linspace(0, 1, fade)
audio[-fade:] *= np.linspace(1, 0, fade)
audio = np.clip(audio, -1, 1)

with wave.open("music.wav", "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b"".join(struct.pack("<h", int(x * 32000)) for x in audio))
print("music.wav 生成，时长 %.1f 秒" % DUR)
