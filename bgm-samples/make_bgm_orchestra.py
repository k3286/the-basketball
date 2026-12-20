#!/usr/bin/env python3
"""ザ・バスケ BGM リーチ/10対10 オーケストラ版。
リーチ(118): 短い動機の繰り返し+弦の刻み+ティンパニ+金管(運命風の雰囲気、旋律はオリジナル)
10対10(128): 合唱風の声+速い弦の刻み+激しいドラム(ダース・モール戦風の雰囲気、旋律はオリジナル)
通常 bgm-pop-1.mp3(ファンク)は変更しない。尾はループ先頭へ回り込む。"""
import sys, os, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from make_bgm_samples import Loop, kick, snare, hat, bass_note, SR, rng, midi_freq
from make_bgm_pop import crash, tom

# ---------- オーケストラ音色 ----------
def strings(midi, dur, gain=1.0, attack=0.03):
    """弦楽器風: デチューンした倍音の束+ビブラート。"""
    t = np.arange(int(dur * SR)) / SR
    f = midi_freq(midi)
    sig = np.zeros(len(t))
    for det in (-6, -2, 2, 6):  # cents
        fd = f * 2 ** (det / 1200)
        vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t + det)
        phase = 2 * np.pi * np.cumsum(fd * vib) / SR
        for h in range(1, 9):
            sig += np.sin(phase * h) / h ** 1.15
    sig /= 4
    env = np.minimum(1, t / attack)
    rel = min(len(t), int(0.06 * SR))
    env[-rel:] *= np.linspace(1, 0.25, rel)
    return sig * env * gain * 0.55

def brass_note(midi, dur, gain=1.0):
    t = np.arange(int(dur * SR)) / SR
    f = midi_freq(midi)
    sig = np.zeros(len(t))
    for det in (-3, 3):
        fd = f * 2 ** (det / 1200)
        vib = 1 + 0.003 * np.sin(2 * np.pi * 4.8 * t)
        phase = 2 * np.pi * np.cumsum(fd * vib) / SR
        for h, a in [(1, 1), (2, .65), (3, .4), (4, .22), (5, .12), (6, .06)]:
            sig += a * np.sin(phase * h)
    env = np.minimum(1, t * 25) * (0.75 + 0.25 * np.exp(-t * 3))
    rel = min(len(t), int(0.08 * SR))
    env[-rel:] *= np.linspace(1, 0.2, rel)
    return np.tanh(sig * 0.55) * env * gain

def timpani(midi, dur=0.7, gain=1.0):
    f = midi_freq(midi)
    t = np.arange(int(dur * SR)) / SR
    pitch = f * (1 + 0.25 * np.exp(-t * 25))
    phase = 2 * np.pi * np.cumsum(pitch) / SR
    sig = np.sin(phase) + 0.5 * np.sin(phase * 1.5) * np.exp(-t * 8) \
        + 0.3 * np.sin(phase * 2.0) * np.exp(-t * 10)
    skin = rng.standard_normal(len(t)) * np.exp(-t * 60) * 0.35
    return (sig * np.exp(-t * 5.5) + skin) * gain

def choir(midi, dur, gain=1.0, vowel=(730, 1090, 2440)):
    """合唱風: フォルマント強調した倍音+複数声のデチューン+ビブラート。"""
    t = np.arange(int(dur * SR)) / SR
    f = midi_freq(midi)
    sig = np.zeros(len(t))
    for det, vib_hz in [(-8, 5.0), (-3, 5.4), (3, 4.8), (8, 5.6)]:
        fd = f * 2 ** (det / 1200)
        vib = 1 + 0.006 * np.sin(2 * np.pi * vib_hz * t + det) * np.minimum(1, t * 4)
        phase = 2 * np.pi * np.cumsum(fd * vib) / SR
        for h in range(1, 40):
            fh = f * h
            if fh > 6000:
                break
            # フォルマント包絡: 母音の共鳴帯域で倍音を強調
            amp = 0.12
            for i, fc in enumerate(vowel):
                amp += (1.0 / (i + 1)) * np.exp(-0.5 * ((fh - fc) / (fc * 0.28)) ** 2)
            amp /= h ** 0.7
            sig += amp * np.sin(phase * h + h * 0.7)
    sig /= 4
    env = np.minimum(1, t * 18)  # 子音っぽい立ち上がり
    rel = min(len(t), int(0.09 * SR))
    env[-rel:] *= np.linspace(1, 0.15, rel)
    return np.tanh(sig * 0.8) * env * gain

# ---------- リーチ: 運命風オーケストラ (118 BPM, Dマイナー) ----------
def make_reach():
    bpm = 118
    spb = 60 / bpm; step = spb / 4; bars = 8
    loop = Loop(bars * 4 * spb)
    # (コード名, ルート, コードトーン, 動機の短音, 動機の長音) 旋律はオリジナル
    plan = [
        (38, [50, 53, 57], 69, 65),   # Dm: A A A F
        (43, [55, 58, 62], 67, 63),   # Gm: G G G Eb
        (46, [58, 62, 65], 65, 62),   # Bb: F F F D
        (45, [57, 61, 64], 64, 61),   # A : E E E C#
        (38, [50, 53, 57], 69, 65),   # Dm
        (43, [55, 58, 62], 70, 67),   # Gm: Bb Bb Bb G
        (46, [58, 62, 65], 69, 65),   # Bb: A A A F
        (45, [57, 61, 64], 61, 64),   # A : C# C# C# E -> ループ頭Dmへ
    ]
    for bar in range(bars):
        root, tones, short_m, long_m = plan[bar]
        base = bar * 16 * step
        # 動機: 短・短・短・長(弦ユニゾン+オクターブ)
        for i, s in enumerate((0, 2, 4)):
            t = base + s * step
            for octv, g, pan in [(0, 0.85, -0.25), (12, 0.5, 0.25), (-12, 0.6, 0.0)]:
                loop.add(t, strings(short_m + octv, step * 1.9, gain=g, attack=0.012), pan=pan)
            loop.add(t, timpani(root + 12, gain=0.85))
            loop.add(t, bass_note(root, step * 1.8, gain=0.8, bright=0.15))
        t = base + 6 * step
        long_dur = step * 9.5
        for octv, g, pan in [(0, 0.9, -0.25), (12, 0.55, 0.25), (-12, 0.65, 0.0)]:
            loop.add(t, strings(long_m + octv, long_dur, gain=g, attack=0.02), pan=pan)
        # 金管が長音を支える(コードトーン)
        for m in tones:
            loop.add(t, brass_note(m + 12, long_dur, gain=0.34), pan=-0.15)
        loop.add(t, timpani(root + 12, dur=1.1, gain=1.0))
        loop.add(t, bass_note(root, long_dur, gain=0.85, bright=0.12))
        if bar in (0, 4):
            loop.add(base, crash(gain=0.30), pan=0.3)
        # 低弦の8分刻み(後半は16分で推進力)
        for s in range(16):
            tt = base + s * step
            if s % 2 == 0:
                off = 0 if (s // 2) % 2 == 0 else 7
                loop.add(tt, strings(root + 24 + off, step * 1.7, gain=0.30, attack=0.01), pan=-0.35)
            elif bar >= 6:
                loop.add(tt, strings(root + 24, step * 0.95, gain=0.20, attack=0.008), pan=0.35)
        # 弦パッド(コードの持続)
        for m in tones:
            loop.add(base, strings(m + 12, 16 * step, gain=0.13, attack=0.25), pan=0.2)
        # ティンパニロールで次小節へ(後半2小節はクレッシェンド)
        if bar in (3, 7):
            for i, s in enumerate(range(8, 16)):
                loop.add(base + s * step, timpani(root + 12, dur=0.3, gain=0.35 + 0.07 * i))
        if bar == 7:
            for i, s in enumerate(range(12, 16)):
                loop.add(base + s * step, snare(gain=0.35 + 0.1 * i))
    return loop

# ---------- 10対10: 合唱+弦刻み+激しいドラム (128 BPM, Dマイナー) ----------
def make_climax():
    bpm = 128
    spb = 60 / bpm; step = spb / 4; bars = 8
    loop = Loop(bars * 4 * spb)
    # Dm Dm Bb Gm / Dm Bb A A (ルート, コードトーン, 刻みパターン用音)
    plan = [
        (38, [50, 53, 57]), (38, [50, 53, 57]), (46, [50, 58, 62]), (43, [55, 58, 62]),
        (38, [50, 53, 57]), (46, [50, 58, 62]), (45, [49, 57, 61]), (45, [49, 57, 61]),
    ]
    # 合唱の掛け声リズム(オリジナル): (step, コードトーンindex, オクターブ)
    chant = [(0, 2, 12), (3, 2, 12), (6, 1, 12), (8, 2, 12), (11, 0, 12), (14, 1, 12)]
    for bar in range(bars):
        root, tones = plan[bar]
        base = bar * 16 * step
        # 速い弦の16分刻み(アルペジオ状に上下)
        arp = [tones[0] + 12, tones[1] + 12, tones[2] + 12, tones[1] + 12]
        for s in range(16):
            tt = base + s * step
            m = arp[s % 4] + (12 if bar >= 4 and s % 8 >= 4 else 0)
            loop.add(tt, strings(m, step * 0.95, gain=0.42, attack=0.006),
                     pan=-0.3 if s % 2 == 0 else 0.3)
            # 低弦は8分でルートを刻む
            if s % 2 == 0:
                loop.add(tt, strings(root + 12, step * 1.6, gain=0.4, attack=0.008), pan=-0.15)
                loop.add(tt, bass_note(root, step * 1.7, gain=0.75, bright=0.15))
        # 合唱: 女声高音と男声低音の掛け合い
        for s, idx, octv in chant:
            tt = base + s * step
            m = tones[idx] + octv
            loop.add(tt, choir(m + 12, step * 2.6, gain=0.62), pan=0.15)
            loop.add(tt, choir(m, step * 2.6, gain=0.55, vowel=(660, 1050, 2400)), pan=-0.15)
        if bar in (3, 7):  # フレーズ終わりは合唱のロングトーン
            for m in tones:
                loop.add(base + 8 * step, choir(m + 24, step * 8, gain=0.4), pan=0.1)
                loop.add(base + 8 * step, choir(m + 12, step * 8, gain=0.38), pan=-0.1)
        # 金管ヒット
        for s in (0, 6, 8, 14):
            for m in tones:
                loop.add(base + s * step, brass_note(m + 12, step * 2.2, gain=0.30), pan=0.2)
        # 激しいドラム: 大太鼓+ティンパニ+スネア+シンバル
        for s in range(16):
            tt = base + s * step
            if s in (0, 4, 8, 12, 3, 6, 10, 14):
                loop.add(tt, kick(gain=1.15, f0=140, f1=44))
            if s in (0, 8):
                loop.add(tt, timpani(root + 12, gain=0.9))
            if s in (4, 12):
                loop.add(tt, snare(gain=0.85))
                loop.add(tt, snare(gain=0.5), pan=-0.35)
            if bar % 2 == 1 and s in (13, 14, 15):
                loop.add(tt, snare(gain=0.45 + 0.15 * (s - 13)), pan=0.25 if s % 2 else -0.25)
            if bar % 2 == 1 and s in (8, 9, 10, 11):
                loop.add(tt, tom(57 - 3 * (s - 8), gain=0.55), pan=-0.4 + 0.25 * (s - 8))
            if s % 2 == 0:
                loop.add(tt, hat(gain=0.34), pan=0.3)
            else:
                loop.add(tt, hat(gain=0.22), pan=-0.3)
        if bar % 2 == 0:
            loop.add(base, crash(gain=0.40), pan=0.3 if bar % 4 == 0 else -0.3)
        # 小節終わりの弦の駆け上がり
        if bar in (1, 3, 5):
            for i, s in enumerate(range(12, 16)):
                loop.add(base + s * step, strings(tones[0] + 24 + 2 * i, step, gain=0.35, attack=0.005), pan=0.25)
        if bar == 7:  # 最終小節: スネア連打クレッシェンドでループ頭へ
            for i, s in enumerate(range(4, 16)):
                loop.add(base + s * step, snare(gain=0.3 + 0.05 * i), pan=0.3 if s % 2 else -0.3)
                loop.add(base + s * step, timpani(root + 12, dur=0.3, gain=0.3 + 0.04 * i))
    return loop

if __name__ == "__main__":
    for make, name, peak in [(make_reach, "bgm-pop-2", 0.58), (make_climax, "bgm-pop-3", 0.57)]:
        loop = make()
        wav = f"/tmp/{name}.wav"
        loop.finish(wav, peak=peak)
        mp3 = os.path.expanduser(f"~/workspace/the-basketball-android/{name}.mp3")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav,
                        "-codec:a", "libmp3lame", "-b:a", "192k", mp3], check=True)
        print(f"{name}: loop {loop.n / SR:.2f}s -> {mp3}")
