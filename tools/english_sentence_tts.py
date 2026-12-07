"""
Owner 2026-12-07 on "Susun dalam bahasa Inggris": "soalnya sulit perlu di kasih hint tapi bentuknya suara aja. Jadi
sekalian belajar listening". One spoken clip per compose sentence, each PROVED by ASR (PRD-71 S2: Whisper hears >= 85 %
of the words in order), same voice, speed and codec as tools/spelling_tts.py.

    ~/.venvs/kokoro/bin/python tools/english_sentence_tts.py <sentences.json> [--limit N] [--shard i/n]

<sentences.json> is a JSON list of English sentences (tools/build-english-sentences.mjs --list writes it, ordered so
the earliest levels come first). A clip that does not pass is NOT written: that sentence simply has no listen hint.
Clips go to assets/english/audio/sentences/<sha1 of the text, 12 hex>.webm; passing clips are recorded in
assets/english/audio/sentences.json (key -> text, sha1, what was heard). Saved after every clip: a killed run keeps
its work and a rerun skips what is done.
"""
import os, sys, json, hashlib, shutil, tempfile, fcntl
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spelling_tts as S

OUT = os.path.join(S.ROOT, 'assets', 'english', 'audio', 'sentences')
MAN = os.path.join(S.ROOT, 'assets', 'english', 'audio', 'sentences.json')


def key(text):
    return hashlib.sha1(text.encode('utf-8')).hexdigest()[:12]


# Names in the corpus (people and places). Kokoro reads Indonesian names the English way ("Budi" as "beauty", "Dewi" as
# "Dewey"): the ones it got wrong are given their Indonesian sounds (spelling is phonemic, stress on the second-last
# syllable), checked by ear in Whisper's transcript 2026-12-07 ("Here is Andi", "Here is Medan").
NAME_PH = {'Budi': 'bˈudi', 'Andi': 'ˈɑndi', 'Bayu': 'bˈɑju', 'Dewi': 'dˈeɪwi', 'Wati': 'wˈɑti', 'Eko': 'ˈɛkoʊ',
           'Medan': 'mˈɛdɑn', 'Bandung': 'bˈɑndʊŋ', 'Agus': 'ˈɑɡʊs', 'Sari': 'sˈɑɹi'}
NAMES = {'rina', 'dina', 'budi', 'andi', 'bayu', 'sari', 'tono', 'maya', 'joko', 'dewi', 'fatima', 'surabaya', 'ali',
         'sam', 'wati', 'lina', 'agus', 'nina', 'jakarta', 'eko', 'bandung', 'dubai', 'yogyakarta', 'medan', 'sharjah',
         'bali', 'abu', 'dhabi', 'omar', 'ahmed', 'hassan', 'khan', 'layla', 'sara'}


def names_out(text):
    # Whisper spells a name its own way ("Budi" -> "booty"): names are left out of the WANTED words; what Whisper wrote
    # instead is an extra word, which the in-order match (LCS) tolerates
    return ' '.join(w for w in text.split() if w.strip('.,!?;:').lower() not in NAMES)


def letters(text):
    return ''.join(c for c in text.lower() if c.isalpha())


def heard_ok(kk, text, got):
    if S.speech_passes(kk, names_out(text), got, False):
        return True
    # a compound written together or apart ("lunch box" / "lunchbox") is the same sound
    return letters(names_out(text)) in letters(got)


def save(entry_key, entry):
    # several shards write the same manifest: lock, re-read, add one entry, write
    with open(MAN + '.lock', 'w') as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        man = json.load(open(MAN)) if os.path.exists(MAN) else {}
        man[entry_key] = entry
        tmp = MAN + '.tmp'
        with open(tmp, 'w') as fh:
            json.dump(dict(sorted(man.items())), fh, indent=0, ensure_ascii=False)
            fh.write('\n')
        os.replace(tmp, MAN)


def main():
    from faster_whisper import WhisperModel
    from kokoro_onnx import Kokoro
    args = sys.argv[1:]
    src = args[0]
    limit = int(args[args.index('--limit') + 1]) if '--limit' in args else None
    shard = args[args.index('--shard') + 1] if '--shard' in args else '0/1'
    si, sn = (int(x) for x in shard.split('/'))
    texts = json.load(open(src))
    texts = [t for i, t in enumerate(texts) if i % sn == si]
    done_man = json.load(open(MAN)) if os.path.exists(MAN) else {}
    # v2 = Indonesian names spoken the Indonesian way; a clip made before that and holding a re-voiced name is redone
    def stale(t):
        e = done_man.get(key(t))
        if not e or e['text'] != t or not os.path.exists(os.path.join(OUT, key(t) + '.webm')):
            return True
        return e.get('v') != 2 and any(w.strip('.,!?;:') in NAME_PH for w in t.split())
    todo = [t for t in texts if stale(t)]
    if limit:
        todo = todo[:limit]
    print(f'shard {shard}: {len(texts)} sentences, {len(todo)} to render', flush=True)
    asr = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=2)
    k = Kokoro(os.path.expanduser('~/.cache/kokoro/kokoro-v1.0.onnx'), os.path.expanduser('~/.cache/kokoro/voices-v1.0.bin'))
    os.makedirs(OUT, exist_ok=True)
    tmp = tempfile.mkdtemp()
    # every phonemize call builds an espeak backend that copies libespeak-ng.so (648 kB) into a new temp dir; one call
    # per name per sentence filled the /tmp quota (918 copies, 2026-12-07). The name sounds are looked up ONCE here.
    swap = [(k.tokenizer.phonemize(w, 'en-us'), p_) for w, p_ in list(S.PHONEMES.items()) + list(NAME_PH.items())]
    ok = bad = 0
    def sweep():
        # leftover espeak copies of this run (phonemizer does not always remove its temp dir); a loaded library stays
        # mapped after its file is gone, so a copy older than a minute is safe to delete
        import glob, time
        for so in glob.glob(os.path.join(tempfile.gettempdir(), 'tmp*', 'libespeak-ng.so')):
            try:
                d = os.path.dirname(so)
                if time.time() - os.path.getmtime(so) > 60 and os.listdir(d) == ['libespeak-ng.so']:
                    os.remove(so)
                    os.rmdir(d)
            except OSError:
                pass
    for n_done, text in enumerate(todo):
        if n_done % 20 == 0:
            sweep()
        kk = key(text)
        good, tries = False, []
        for attempt in range(3):
            ph = k.tokenizer.phonemize(text, 'en-us')
            for a, p_ in swap:
                ph = ph.replace(a, p_)
            s, sr = k.create(ph, voice=S.VOICE, speed=S.SPEED + 0.05 * attempt, lang='en-us', is_phonemes=True)
            s = S.trim_norm(np.asarray(s, np.float32), sr)
            f = os.path.join(tmp, kk + '.webm')
            S.encode(s, sr, f)
            t = S.heard(asr, S.decode16(f), 'sentences')
            tries.append(t)
            if heard_ok(kk, text, t):
                good = True
                break
        if not good:
            bad += 1
            print('FAIL', repr(text), '/'.join(repr(x) for x in tries), flush=True)
            continue
        dst = os.path.join(OUT, kk + '.webm')
        shutil.move(f, dst)
        save(kk, {'v': 2, 'text': text, 'sha1': hashlib.sha1(open(dst, 'rb').read()).hexdigest(), 'heard': t})
        ok += 1
        if ok % 50 == 0:
            print(f'shard {shard}: {ok} ok, {bad} failed', flush=True)
    print(f'shard {shard} done: {ok} ok, {bad} failed', flush=True)


if __name__ == '__main__':
    main()
