#!/usr/bin/env python3
"""Synthesize two loopable BGM samples for ザ・バスケ.
案1: 明るいファンク (120 BPM, 8 bars = 16.0s)
案2: 渋いブーンバップ風ビート (94 BPM, 4 bars = 約10.2s, スイング)
All note tails wrap around the loop end so the loop point is seamless.
"""
import numpy as np
import wave
import subprocess
import os

SR = 44100
rng = np.random.default_rng(20261220)


def midi_freq(m):
    return 440.0 * 2 ** ((m - 69) / 12)


class Loop:
    def __init__(self, seconds):
        self.n = int(round(seconds * SR))
        self.buf = np.zeros((self.n, 2), dtype=np.float64)

    def add(self, start_sec, signal, pan=0.0, gain=1.0):
        """Add mono signal at start_sec with wrap-around (seamless loop)."""
        start = int(round(start_sec * SR)) % self.n
        sig = signal * gain
        left = np.cos((pan + 1) * np.pi / 4)
        right = np.sin((pan + 1) * np.pi / 4)
        idx = (start + np.arange(len(sig))) % self.n
        self.buf[idx, 0] += sig * left
        self.buf[idx, 1] += sig * right

    def finish(self, path_wav, peak=0.62):
        x = np.tanh(self.buf * 1.15)  # gentle soft clip
        m = np.max(np.abs(x))
        if m > 0:
            x = x * (peak / m)
        pcm = (x * 32767).astype(np.int16)
        with wave.open(path_wav, "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        return m


# ---------- instruments ----------
def kick(dur=0.28, f0=150, f1=48, gain=1.0):
    t = np.arange(int(dur * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 55)
    phase = 2 * np.pi * np.cumsum(f) / SR
    env = np.exp(-t * 16)
    click = np.exp(-t * 400) * 0.5
    return (np.sin(phase) * env + click * np.sin(2 * np.pi * 900 * t)) * gain


def snare(dur=0.22, gain=1.0, clap=False):
    t = np.arange(int(dur * SR)) / SR
    noise = rng.standard_normal(len(t))
    # crude bandpass: difference + smoothing
    bp = np.convolve(np.diff(noise, prepend=0), np.ones(6) / 6, mode="same")
    env = np.exp(-t * 28)
    if clap:
        env = env * (0.6 + 0.4 * np.cos(2 * np.pi * 90 * t) ** 2)
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 45) * 0.6
    return (bp * 2.2 * env + body) * gain


def hat(dur=0.05, gain=1.0, open_=False):
    d = 0.32 if open_ else dur
    t = np.arange(int(d * SR)) / SR
    noise = rng.standard_normal(len(t))
    hp = np.diff(noise, prepend=0)
    hp = np.diff(hp, prepend=0)
    env = np.exp(-t * (14 if open_ else 90))
    return hp * env * gain


def bass_note(midi, dur, gain=1.0, bright=0.35):
    t = np.arange(int(dur * SR)) / SR
    f = midi_freq(midi)
    sig = np.sin(2 * np.pi * f * t) + bright * np.sin(2 * np.pi * f * 2 * t) \
        + bright * 0.4 * np.sin(2 * np.pi * f * 3 * t)
    env = np.minimum(1, t * 200) * (0.75 + 0.25 * np.exp(-t * 8))
    env *= np.exp(-t * 2.2)
    # release fade to avoid clicks
    rel = int(0.01 * SR)
    if len(env) > rel:
        env[-rel:] *= np.linspace(1, 0, rel)
    return np.tanh(sig * 1.3) * env * gain


def chord_stab(midis, dur=0.35, gain=1.0):
    t = np.arange(int(dur * SR)) / SR
    sig = np.zeros(len(t))
    for m in midis:
        f = midi_freq(m)
        for h, a in [(1, 1.0), (2, 0.45), (3, 0.18), (4, 0.07)]:
            sig += a * np.sin(2 * np.pi * f * h * t)
    env = np.minimum(1, t * 300) * np.exp(-t * 11)
    return sig / len(midis) * env * gain


def rhodes(midis, dur=1.6, gain=1.0):
    t = np.arange(int(dur * SR)) / SR
    sig = np.zeros(len(t))
    for m in midis:
        f = midi_freq(m)
        sig += np.sin(2 * np.pi * f * t)
        sig += 0.35 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 6)
        sig += 0.12 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 10)
    trem = 0.9 + 0.1 * np.sin(2 * np.pi * 4.5 * t)
    env = np.minimum(1, t * 120) * np.exp(-t * 1.9) * trem
    return sig / len(midis) * env * gain


def pluck(midi, dur=0.4, gain=1.0):
    t = np.arange(int(dur * SR)) / SR
    f = midi_freq(midi)
    sig = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2 * t) \
        + 0.2 * np.sin(2 * np.pi * f * 3 * t)
    env = np.minimum(1, t * 400) * np.exp(-t * 9)
    return sig * env * gain


# ---------- 案1: 明るいファンク ----------
def make_funk():
    bpm = 120
    spb = 60 / bpm          # sec per beat
    step = spb / 4          # 16th
    bars = 8
    loop = Loop(bars * 4 * spb)
    # F7 F7 Bb7 Bb7 F7 F7 Gm7 C7  (root midi, chord tones)
    prog = [
        (41, [53, 57, 60, 63]),   # F7
        (41, [53, 57, 60, 63]),
        (46, [58, 62, 65, 68]),   # Bb7
        (46, [58, 62, 65, 68]),
        (41, [53, 57, 60, 63]),
        (41, [53, 57, 60, 63]),
        (43, [55, 58, 62, 65]),   # Gm7
        (48, [60, 64, 67, 70]),   # C7
    ]
    # bass groove: (16th step, semitone offset from root, length in steps)
    bass_pat_a = [(0, 0, 3), (3, 0, 1), (6, 12, 2), (8, 0, 2), (10, 7, 2),
                  (12, 10, 1), (13, 12, 1), (14, 0, 2)]
    bass_pat_b = [(0, 0, 3), (4, 0, 2), (6, 10, 2), (8, 12, 2), (11, 7, 1),
                  (12, 0, 2), (14, 12, 2)]
    stab_steps = [2, 7, 10, 15]
    melody = {  # bar: [(step, midi)]
        0: [(4, 69), (7, 72), (12, 74)],
        1: [(2, 72), (10, 69)],
        2: [(4, 74), (7, 72), (12, 70)],
        3: [(6, 72), (14, 74)],
        4: [(4, 69), (7, 72), (12, 77)],
        5: [(2, 74), (10, 72)],
        6: [(4, 74), (8, 72), (12, 70)],
        7: [(4, 72), (8, 76), (12, 79), (14, 76)],
    }
    for bar in range(bars):
        root, tones = prog[bar]
        base = bar * 16 * step
        for s in range(16):
            t = base + s * step
            # drums
            if s in (0, 7, 8, 10) or (bar % 2 == 1 and s == 14):
                loop.add(t, kick(gain=0.95))
            if s in (4, 12):
                loop.add(t, snare(gain=0.75, clap=True))
            if s % 2 == 0:
                loop.add(t, hat(gain=0.30 if s % 4 == 0 else 0.42), pan=0.25)
            else:
                loop.add(t, hat(gain=0.16), pan=0.25)
            if s == 14 and bar % 2 == 1:
                loop.add(t, hat(gain=0.30, open_=True), pan=0.25)
        # bass
        pat = bass_pat_a if bar % 2 == 0 else bass_pat_b
        for s, off, ln in pat:
            loop.add(base + s * step,
                     bass_note(root + off, ln * step * 0.95, gain=0.85, bright=0.4))
        # chord stabs (offbeat funk)
        for i, s in enumerate(stab_steps):
            if bar == 7 and s == 15:
                continue
            loop.add(base + s * step, chord_stab(tones, gain=0.55),
                     pan=-0.3 if i % 2 == 0 else 0.3)
        # melody plucks
        for s, m in melody.get(bar, []):
            loop.add(base + s * step, pluck(m, gain=0.32), pan=0.1)
    return loop


# ---------- 案2: 渋いブーンバップ ----------
def make_boombap():
    bpm = 94
    spb = 60 / bpm
    step = spb / 4
    bars = 4
    loop = Loop(bars * 4 * spb)
    swing = 0.16  # delay odd 16ths by this fraction of a step

    def T(bar, s):
        t = (bar * 16 + s) * step
        if s % 2 == 1:
            t += swing * step
        return t

    # Dm9 / Bbmaj7 / Gm9 / A7  (root, rhodes tones)
    prog = [
        (38, [57, 60, 64, 67]),   # Dm9
        (34, [58, 62, 65, 69]),   # Bbmaj7
        (43, [58, 62, 65, 69]),   # Gm9 (root G2=43 -> use 43-12=31? keep 43 low-ish)
        (33, [57, 61, 64, 67]),   # A7
    ]
    prog[2] = (31, prog[2][1])
    kick_steps = {0: [0, 7, 10], 1: [0, 10], 2: [0, 7, 10], 3: [0, 6, 10]}
    bass_pat = [(0, 0, 6), (7, 0, 2), (10, 12, 3), (14, 10, 2)]
    melody = {
        0: [(8, 74), (11, 72)],
        1: [(4, 70), (12, 69)],
        2: [(8, 74), (14, 72)],
        3: [(4, 73), (10, 76), (14, 73)],
    }
    for bar in range(bars):
        root, tones = prog[bar]
        # rhodes chord at bar start + soft repeat
        loop.add(T(bar, 0), rhodes(tones, dur=2.2, gain=0.62), pan=-0.15)
        loop.add(T(bar, 10), rhodes(tones, dur=1.4, gain=0.34), pan=0.2)
        for s in range(16):
            t = T(bar, s)
            if s in kick_steps[bar]:
                loop.add(t, kick(dur=0.34, f0=130, f1=42, gain=1.0))
            if s in (4, 12):
                loop.add(t, snare(gain=0.85))
            # swung hats, accent pattern
            g = 0.34 if s % 4 == 2 else (0.22 if s % 2 == 0 else 0.15)
            loop.add(t, hat(gain=g), pan=0.3)
            if s == 15 and bar == 3:
                loop.add(t, hat(gain=0.26, open_=True), pan=0.3)
        for s, off, ln in bass_pat:
            loop.add(T(bar, s),
                     bass_note(root + off, ln * step * 0.98, gain=0.95, bright=0.15))
        for s, m in melody.get(bar, []):
            loop.add(T(bar, s), pluck(m, dur=0.7, gain=0.26), pan=0.05)
    # subtle vinyl crackle
    n = loop.n
    crackle = np.zeros(n)
    hits = rng.random(n) < 0.00012
    crackle[hits] = rng.standard_normal(hits.sum()) * 0.25
    crackle = np.convolve(crackle, np.exp(-np.arange(60) / 12), mode="same")
    loop.buf[:, 0] += crackle * 0.5
    loop.buf[:, 1] += np.roll(crackle, 37) * 0.5
    return loop


def export(loop, name):
    outdir = os.path.expanduser("~/workspace/the-basketball-android")
    wav = f"/tmp/{name}.wav"
    mp3 = os.path.join(outdir, f"{name}.mp3")
    peak_before = loop.finish(wav)
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", wav,
         "-codec:a", "libmp3lame", "-b:a", "192k", mp3],
        check=True)
    dur = loop.n / SR
    print(f"{name}: loop {dur:.2f}s, pre-norm peak {peak_before:.2f}, -> {mp3}")


if __name__ == "__main__":
    export(make_funk(), "bgm-sample-1")
    export(make_boombap(), "bgm-sample-2")
