#!/usr/bin/env python3
"""دسته‌ای: متن فارسی → واج (espeak-ng IPA) → مدل Piper (onnxruntime) → WAV. ورودی: JSON لیست کار {model,text,out,length,noise,noisew}. بدون شبکه."""
import sys, json, re, subprocess, unicodedata, wave, os, numpy as np, onnxruntime as ort
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PUNCT = r'[,.!?;:؟،؛…]'
def load(name):
    d = os.path.join(ROOT, 'assets/voices/piper', name); j = json.load(open(f'{d}/fa_IR-{name}-medium.onnx.json'))
    return ort.InferenceSession(f'{d}/fa_IR-{name}-medium.onnx', providers=['CPUExecutionProvider']), j
def phonemize(text, voice):
    out = []
    for part in re.split(f'({PUNCT})', text):
        if not part.strip(): continue
        if re.fullmatch(PUNCT, part): out.append({'،': ',', '؟': '?', '؛': ';', '…': '.'}.get(part, part)); continue
        ipa = subprocess.run(['espeak-ng', '-v', voice, '-q', '--ipa', part], capture_output=True, text=True).stdout.strip().replace('\n', ' ')
        out.append(re.sub(r'\s+', ' ', ipa) + ' ')
    return unicodedata.normalize('NFD', ''.join(out).strip())
def synth(sess, j, text, length, noise, noisew):
    m = j['phoneme_id_map']; ids = list(m['^'])
    for ch in phonemize(text, j['espeak']['voice']):
        if ch in m: ids += m[ch] + list(m['_'])
    ids += m['$']; x = np.array([ids], dtype=np.int64)
    a = sess.run(None, {'input': x, 'input_lengths': np.array([x.shape[1]], dtype=np.int64), 'scales': np.array([noise, length, noisew], dtype=np.float32)})[0]
    return a.squeeze().astype(np.float32), j['audio']['sample_rate']
if __name__ == '__main__':
    jobs = json.load(open(sys.argv[1])); cache = {}
    for job in jobs:
        if job['model'] not in cache: cache[job['model']] = load(job['model'])
        s, sr = synth(*cache[job['model']], job['text'], job.get('length', 1.0), job.get('noise', 0.667), job.get('noisew', 0.8))
        w = wave.open(job['out'], 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(s, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
    print(f'piper: {len(jobs)} خط')
