#!/usr/bin/env python3
# موسیقی موقت و اورجینال (ساخت رویه‌ای؛ بدون هیچ دارایی بیرونی/پولی): لو‌فای آرام + اوج کوتاه در تایم‌لپس. خروجی: assets/music/theme.m4a
# اجرا: python3 scripts/make-music.py <ثانیه> [شروع‌تایم‌لپس] [پایان‌تایم‌لپس]
import sys, numpy as np, wave
dur = float(sys.argv[1]); lap0 = float(sys.argv[2]) if len(sys.argv) > 2 else 45.7; lap1 = float(sys.argv[3]) if len(sys.argv) > 3 else 57.7
SR = 44100; n = int(dur * SR); t = np.arange(n) / SR; rng = np.random.default_rng(7)
L = np.zeros(n); R = np.zeros(n)
def add(sig, at, pan=0.0, g=1.0):
    i = int(at * SR); j = min(n, i + len(sig))
    if i >= n: return
    s = sig[:j - i] * g; L[i:j] += s * (1 - max(0, pan)); R[i:j] += s * (1 + min(0, pan))
def env(m, a, d, sus, r):
    e = np.ones(m); na = max(1, int(a * SR)); nd = int(d * SR); nr = max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na); 
    if nd > 0 and na + nd < m: e[na:na + nd] = np.linspace(1, sus, nd); e[na + nd:] = sus
    e[-nr:] *= np.linspace(1, 0, nr); return e
def tone(f, d, kind='sine'):
    m = int(d * SR); x = np.arange(m) / SR
    if kind == 'sine': y = np.sin(2 * np.pi * f * x) + .3 * np.sin(2 * np.pi * 2 * f * x)
    elif kind == 'pad': y = sum(np.sin(2 * np.pi * f * (1 + dd) * x + ph) for dd, ph in [(-.004, 0), (0, 1), (.004, 2)]) / 3
    else: y = np.sin(2 * np.pi * f * x) * np.exp(-x * 5)
    return y
def hz(m): return 440 * 2 ** ((m - 69) / 12)
bpm = 92; beat = 60 / bpm; bar = beat * 4
prog = [(57, [60, 64, 67, 71]), (53, [57, 60, 64, 67]), (48, [55, 60, 64, 67]), (55, [59, 62, 65, 69])]  # Am7 Fmaj7 C G6  (bass, chord)
nb = int(dur / bar) + 1
for b in range(nb):
    t0 = b * bar; bass, ch = prog[b % 4]
    # در تایم‌لپس انرژی بالاتر
    lapk = 1.0 if lap0 <= t0 < lap1 else 0.0
    for m in ch: add(tone(hz(m), bar * 1.02, 'pad') * env(int(bar * 1.02 * SR), .35, .5, .7, .5), t0, pan=(m % 7 - 3) / 8, g=.05)
    for k in range(4 if not lapk else 8):
        step = beat / (1 if not lapk else 2); add(tone(hz(bass - 12), step * .9, 'sine') * env(int(step * .9 * SR), .01, .1, .5, .1), t0 + k * step, g=.18)
    arp = [ch[0], ch[2], ch[1], ch[3], ch[2], ch[1], ch[3], ch[0] + 12]
    for k, m in enumerate(arp[: (8 if not lapk else 8)]):
        st = beat / 2 if not lapk else beat / 4; reps = 1 if not lapk else 2
        for r_ in range(reps): add(tone(hz(m + 12), .5, 'pluck'), t0 + (k * reps + r_) * st, pan=.3 if k % 2 else -.3, g=.07 if not lapk else .09)
    # ضرب: کیک و هت ملایم
    for k in range(4):
        kk = np.arange(int(.25 * SR)) / SR; kick = np.sin(2 * np.pi * (45 + 90 * np.exp(-kk * 30)) * kk) * np.exp(-kk * 9); add(kick, t0 + k * beat, g=.22 if (k % 2 == 0 or lapk) else 0)
        hh = rng.standard_normal(int(.05 * SR)) * np.exp(-np.arange(int(.05 * SR)) / SR * 80); add(hh, t0 + k * beat + beat / 2, g=.03 if not lapk else .05)
x = np.stack([L, R], 1)
fade = np.minimum(1, np.minimum(t / 2.0, (dur - t) / 3.0)); x *= fade[:, None]
# پایین‌آوردن موزیک زیر گفتار: حجم کلی کم
x = np.tanh(x * 1.4) * .5
pcm = (x * 32767).astype('<i2')
with wave.open('/tmp/theme.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok', dur)
import subprocess; subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/theme.wav","-c:a","aac","-b:a","160k","assets/music/theme.m4a"],check=True)
