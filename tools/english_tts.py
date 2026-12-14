"""
PRD-60C stage 1: one spoken clip per English Adventure key word, each PROVED by ASR.

    ~/.venvs/kokoro/bin/python tools/english_tts.py            # render what is missing
    ~/.venvs/kokoro/bin/python tools/english_tts.py --check    # verify what is on disk, write nothing
    ~/.venvs/kokoro/bin/python tools/english_tts.py tea salt   # only these
    ~/.venvs/kokoro/bin/python tools/english_tts.py --list tools/english-place-words.json   # the size-test sample

Same voice, speed, carrier sentence, codec and Whisper round trip as tools/spelling_tts.py (G27), whose functions are
reused. A word that G27 already speaks (assets/spelling/audio/words) is not rendered again. A clip that Whisper does not
hear as the word with any carrier is NOT written; the word then simply has no listen button. The list of words comes
from tools/english-words.json, written by tools/build-english-audio.mjs --words.
Passing clips are recorded (sha1, what was heard) in assets/english/audio/verified.json.
"""
import os, sys, json, hashlib, shutil, tempfile
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spelling_tts as S

ROOT = S.ROOT
AUD = os.path.join(ROOT, 'assets', 'english', 'audio')
G27 = os.path.join(ROOT, 'assets', 'spelling', 'audio', 'words')
# What Whisper may legitimately write: true homophones, and numerals for number words.
SAME = {'ate': ['eight'], 'buy': ['by', 'bye'], 'sea': ['see', 'c'], 'meet': ['meat'], 'hi': ['high'], 'wear': ['where'],
        'where': ['wear'], 'two': ['to', 'too', '2'], 'four': ['for', '4'], 'one': ['won', '1'], 'eight': ['ate', '8'],
        'no': ['know'], 'know': ['no'], 'right': ['write'], 'write': ['right'], 'hour': ['our'], 'our': ['hour'],
        'there': ['their'], 'their': ['there'], 'son': ['sun'], 'week': ['weak'], 'here': ['hear'], 'hear': ['here'],
        'wait': ['weight'], 'bye': ['by', 'buy'], 'mom': ['mum'], 'ok': ['okay'], 'tv': ['television'],
        'three': ['3'], 'five': ['5'], 'six': ['6'], 'seven': ['7'], 'nine': ['9'], 'ten': ['10'], 'eleven': ['11'],
        'twelve': ['12'], 'x-ray': ['xray'],
        # a word that sounds exactly like a letter name
        'tea': ['t'], 'bee': ['b'], 'see': ['c', 'sea'], 'you': ['u'], 'why': ['y'], 'are': ['r'], 'eye': ['i'], 'pea': ['p'],
        # more true homophones and the other spelling of the same word
        'aisle': ["i'll", 'isle'], 'aunt': ['ant'], 'cheque': ['check'], 'cheques': ['checks'], 'favorite': ['favourite'],
        'flour': ['flower'], 'loan': ['lone'], 'principal': ['principle'], 'sell': ['cell'], 'sells': ['cells'],
        'thirteen': ['13'], 'fourteen': ['14'], 'fifteen': ['15'], 'sixteen': ['16'], 'seventeen': ['17'],
        'eighteen': ['18'], 'nineteen': ['19'], 'twenty': ['20'], 'thirty': ['30'], 'forty': ['40'], 'fifty': ['50'],
        'sixty': ['60'], 'seventy': ['70'], 'eighty': ['80'], 'ninety': ['90'], 'hundred': ['100'],
        'forty-five': ['45'], 'forty-two': ['42']}


ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = {'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90}


def numeral(key):
    """'thirty-five' -> '35'; None when the key is not a number word below 100."""
    parts = key.split('-')
    if len(parts) == 1:
        return str(ONES.index(key)) if key in ONES else str(TENS[key]) if key in TENS else None
    if len(parts) == 2 and parts[0] in TENS and parts[1] in ONES[1:10]:
        return str(TENS[parts[0]] + ONES.index(parts[1]))
    return None


def toks(text):
    return S.norm_toks(text.replace('-', ' '))


def hears(key, text):
    got = toks(text)
    if got == toks(key) or ''.join(got) == ''.join(toks(key)):     # 'check out' is 'checkout'
        return True
    if len(got) == 1 and got[0] == numeral(key):
        return True
    return len(got) == 1 and got[0] in [S.norm_toks(w)[0] for w in SAME.get(key, [])]


def main():
    from faster_whisper import WhisperModel
    argv = sys.argv[1:]
    # --list FILE: another word list (tools/english-place-words.json = the Kosakata size-test sample, owner 2026-12-14)
    lst = argv[argv.index('--list') + 1] if '--list' in argv else os.path.join(ROOT, 'tools', 'english-words.json')
    args = [a for i, a in enumerate(argv) if not a.startswith('--') and not (i and argv[i - 1] == '--list')]
    check = '--check' in sys.argv
    words = json.load(open(lst, encoding='utf-8'))
    jobs = [w for w in words if not os.path.exists(os.path.join(G27, w + '.webm'))]
    if args:
        jobs = [w for w in jobs if w in args]
    asr = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=3)
    k = None
    if not check:
        from kokoro_onnx import Kokoro
        k = Kokoro(os.path.expanduser('~/.cache/kokoro/kokoro-v1.0.onnx'),
                   os.path.expanduser('~/.cache/kokoro/voices-v1.0.bin'))
    os.makedirs(os.path.join(AUD, 'words'), exist_ok=True)
    mpath = os.path.join(AUD, 'verified.json')
    manifest = json.load(open(mpath)) if os.path.exists(mpath) else {}
    fails, done, tmp = [], 0, tempfile.mkdtemp()
    for key in jobs:
        dst = os.path.join(AUD, 'words', key + '.webm')
        if check:
            if key not in manifest:
                continue
            t = S.heard(asr, S.decode16(dst), 'words')
            good = hears(key, t) and manifest[key]['sha1'] == hashlib.sha1(open(dst, 'rb').read()).hexdigest()
            print(('OK  ' if good else 'FAIL'), key.ljust(14), repr(t), flush=True)
            if not good:
                fails.append(key)
            continue
        if '--force' not in sys.argv and key in manifest and os.path.exists(dst) and \
                manifest[key]['sha1'] == hashlib.sha1(open(dst, 'rb').read()).hexdigest():
            continue
        good, tries, carrier = False, [], ''
        for carrier in S.CARRIERS['words']:
            try:
                s, sr = k.create(carrier + key.replace('-', ' ') + '.', voice=S.VOICE, speed=S.SPEED, lang='en-us')
                s = S.trim_norm(S.cut_carrier(np.asarray(s, np.float32), sr), sr)
            except RuntimeError as e:       # no sentence break found: try the next carrier
                tries.append('(' + str(e) + ')')
                continue
            src = os.path.join(tmp, key + '.webm')
            S.encode(s, sr, src)
            t = S.heard(asr, S.decode16(src), 'words')
            tries.append(t)
            if hears(key, t):
                good = True
                break
        print(('OK  ' if good else 'FAIL'), key.ljust(14), ' / '.join(repr(x) for x in tries), flush=True)
        if not good:
            fails.append(key)
            continue
        shutil.move(src, dst)
        manifest[key] = {'sha1': hashlib.sha1(open(dst, 'rb').read()).hexdigest(), 'heard': t, 'carrier': carrier.strip()}
        with open(mpath, 'w') as fh:        # saved after every clip: a killed run keeps its work
            json.dump(dict(sorted(manifest.items())), fh, indent=1)
            fh.write('\n')
        done += 1
    print('\nwords', len(words), 'to render', len(jobs), 'written', done, 'verified on disk', len(manifest))
    if fails:
        print('NOT HEARD AS THE WORD (' + str(len(fails)) + '):', ' '.join(fails))
    shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(1 if (check and fails) else 0)


if __name__ == '__main__':
    main()
