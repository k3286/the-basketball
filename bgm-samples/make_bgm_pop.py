#!/usr/bin/env python3
"""ザ・バスケ BGM 3段階: 案1ファンク(F7→Bb7→Gm7→C7)をベースに
通常(ポップでゆったり108)/リーチ(ドラムしっかり118)/10対10(ドラム激しく128)
尾はループ先頭へ回り込む。"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from make_bgm_samples import Loop, kick, snare, hat, bass_note, chord_stab, pluck, SR, rng

def brass(midis, dur=0.4, gain=1.0):
    t = np.arange(int(dur*SR))/SR
    sig = np.zeros(len(t))
    for m in midis:
        f = 440*2**((m-69)/12)
        for h,a in [(1,1),(2,.6),(3,.35),(4,.2),(5,.1)]:
            sig += a*np.sin(2*np.pi*f*h*t + 0.01*np.sin(2*np.pi*5*t))
    env = np.minimum(1,t*80)*np.exp(-t*6)
    return np.tanh(sig/len(midis)*1.4)*env*gain

def crash(dur=1.2, gain=1.0):
    n = int(dur*SR); t = np.arange(n)/SR
    noise = rng.standard_normal(n)
    hp = np.diff(np.concatenate([[0], noise]))
    hp2 = np.diff(np.concatenate([[0], hp]))
    env = np.minimum(1, t*200) * np.exp(-t*3.5)
    return (hp2*0.7 + hp*0.3) * env * gain

def tom(midi=50, dur=0.35, gain=1.0):
    f = 440*2**((midi-69)/12)
    t = np.arange(int(dur*SR))/SR
    pitch = f * (1 + 0.6*np.exp(-t*30))
    phase = 2*np.pi*np.cumsum(pitch)/SR
    return np.sin(phase) * np.exp(-t*10) * gain

# 案1ファンクの進行: F7 F7 Bb7 Bb7 F7 F7 Gm7 C7
PROG = [(41,[53,57,60,63]),(41,[53,57,60,63]),(46,[58,62,65,68]),(46,[58,62,65,68]),
        (41,[53,57,60,63]),(41,[53,57,60,63]),(43,[55,58,62,65]),(48,[60,64,67,70])]
BASS_A=[(0,0,3),(3,0,1),(6,12,2),(8,0,2),(10,7,2),(12,10,1),(13,12,1),(14,0,2)]
BASS_B=[(0,0,3),(4,0,2),(6,10,2),(8,12,2),(11,7,1),(12,0,2),(14,12,2)]
# 案1のメロディを少しポップに音数増し
MEL = {0:[(4,69),(7,72),(12,74),(14,72)],1:[(2,72),(6,69),(10,69),(12,72)],
       2:[(4,74),(7,72),(12,70),(14,72)],3:[(6,72),(10,74),(14,74)],
       4:[(4,69),(7,72),(12,77),(14,74)],5:[(2,74),(6,72),(10,72)],
       6:[(4,74),(8,72),(12,70)],7:[(4,72),(8,76),(12,79),(14,76)]}

def make(level):
    bpm = [108, 118, 128][level]
    spb = 60/bpm; step = spb/4; bars = 8
    loop = Loop(bars*4*spb)
    prog = PROG
    if level==2:  # 半音上げでクライマックス感（ファンクの形は維持）
        prog = [(r+1,[t+1 for t in tones]) for r,tones in prog]
    mel = MEL if level<2 else {b:[(s,m+1) for s,m in v] for b,v in MEL.items()}
    for bar in range(bars):
        root,tones = prog[bar]; base = bar*16*step
        for s in range(16):
            t = base+s*step
            # ドラム: 通常は案1のファンクパターン、リーチでしっかり、10対10で激しく
            if level==0:
                if s in (0,7,8,10) or (bar%2==1 and s==14):
                    loop.add(t, kick(gain=0.95))
            elif level==1:
                if s in (0,4,8,12,7,10,14):
                    loop.add(t, kick(gain=1.1, f0=160))
            else:
                if s in (0,4,8,12,3,6,7,10,11,14):
                    loop.add(t, kick(gain=1.25, f0=160))
                if bar%2==1 and s in (15,):
                    loop.add(t, kick(gain=1.0, f0=150))
            if s in (4,12):
                loop.add(t, snare(gain=0.75+0.15*level, clap=True))
                if level>=1: loop.add(t, snare(gain=0.45), pan=-0.35)
                if level==2: loop.add(t, snare(gain=0.5), pan=0.4)
            if level==2 and s in (3,11) and bar%2==1:
                loop.add(t, snare(gain=0.3))
            if level==1 and bar%2==1 and s in (13,14,15):
                loop.add(t, snare(gain=0.4+0.12*(s-13)), pan=0.2 if s%2 else -0.2)
            if level==1 and bar in (3,7) and s in (12,13,14,15):
                loop.add(t, tom(57-3*(s-12), gain=0.55), pan=-0.3+0.2*(s-12))
            if level==2 and s in (14,15):
                loop.add(t, snare(gain=0.5+0.15*(s-14)), pan=0.25 if s%2 else -0.25)
            if level==2 and bar%2==1 and s in (8,9,10,11):
                loop.add(t, tom(60-3*(s-8), gain=0.6), pan=-0.4+0.25*(s-8))
            if level==2 and bar==7 and s>=4:
                loop.add(t, snare(gain=0.35+0.04*(s-4)), pan=0.3 if s%2 else -0.3)
            if level==1 and s==0 and bar in (0,4):
                loop.add(t, crash(gain=0.35), pan=0.3)
            if level==2 and s==0 and bar%2==0:
                loop.add(t, crash(gain=0.42), pan=0.3 if bar%4==0 else -0.3)
            # ハット: 案1の16分刻み
            if s%2==0:
                loop.add(t, hat(gain=(0.30 if s%4==0 else 0.42)+0.06*level), pan=0.25)
            else:
                loop.add(t, hat(gain=0.16+0.08*level), pan=0.25)
            if level>=1 and s%2==1:
                loop.add(t, hat(gain=0.2+0.05*level), pan=-0.25)
            if s==14 and bar%2==1:
                loop.add(t, hat(gain=0.30+0.06*level, open_=True), pan=0.25)
            if level==2 and s%4==0:
                loop.add(t, hat(gain=0.34, open_=True), pan=-0.25)
        pat = BASS_A if bar%2==0 else BASS_B
        for s,off,ln in pat:
            loop.add(base+s*step, bass_note(root+off, ln*step*0.95, gain=0.85, bright=0.4))
        if level>=1:
            for s in (2,6,10,14):
                loop.add(base+s*step, bass_note(root+12, step*0.9, gain=0.38, bright=0.5))
        for i,s in enumerate([2,7,10,15]):
            if bar==7 and s==15: continue
            loop.add(base+s*step, chord_stab(tones, gain=0.55), pan=-0.3 if i%2==0 else 0.3)
        if level>=1:
            for s in ([0,8] if level==1 else [0,6,8,14]):
                loop.add(base+s*step, brass(tones, gain=0.5))
        for s,m in mel.get(bar,[]):
            loop.add(base+s*step, pluck(m, gain=0.34), pan=0.1)
            if level==2:
                loop.add(base+s*step, pluck(m+12, dur=0.25, gain=0.15), pan=-0.2)
        if level>=1 and bar in (3,7):
            for i,s in enumerate(range(8,16)):
                loop.add(base+s*step, pluck(tones[i%4]+24, dur=0.2, gain=0.18), pan=0.3)
    return loop

if __name__ == "__main__":
    import subprocess
    for i,name in enumerate(["bgm-pop-1","bgm-pop-2","bgm-pop-3"]):
        loop = make(i)
        wav = f"/tmp/{name}.wav"
        loop.finish(wav, peak=[0.62, 0.58, 0.52][i])
        mp3 = os.path.expanduser(f"~/workspace/the-basketball-android/{name}.mp3")
        subprocess.run(["ffmpeg","-y","-v","error","-i",wav,
                        "-codec:a","libmp3lame","-b:a","192k",mp3], check=True)
        print(f"{name}: loop {loop.n/SR:.2f}s -> {mp3}")
