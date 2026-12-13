"""Render the two-minute snowglobe loop. Requires NumPy and FFmpeg."""
from functools import lru_cache
from pathlib import Path
import subprocess as sp

import numpy as np

HERE = Path(__file__).resolve().parent
R = 44100
BAR = 1.5  # 3/4 at 120 bpm
LENGTH = 80 * BAR
CUT = 17
rng = np.random.default_rng(1224)
tau = 2 * np.pi
sin = np.sin


def ramp(x):
    return np.clip(x, 0, 1)


def noise(t, hz):
    grid = np.linspace(0, t[-1], int(t[-1] * hz * 2) + 1)
    return np.interp(t, grid, rng.normal(size=len(grid)))


# Only decode the opening. The last recorded downbeat, E6, is at 16.5 s.
opening = np.frombuffer(sp.check_output([
    'ffmpeg', '-v', 'error', '-i', str(HERE / 'theme.mp3'), '-t', str(CUT),
    '-ar', str(R), '-ac', '2', '-f', 'f32le', '-'
]), np.float32).reshape(CUT * R, 2)


def bell_sample():
    # Take the first F5 before the E enters, filtering out the low string bed.
    x = opening[round(.044*R):round(.54*R)].mean(axis=1)
    t = np.arange(len(x)) / R
    f = np.fft.rfftfreq(len(x), 1/R)
    x *= ramp(t/.01) * ramp((t[-1]-t)/.04)
    x = np.fft.irfft(np.fft.rfft(x) * ramp((f-510)/150), n=len(t))
    # Extend the ring in overlapping grains spaced 140 cycles apart.
    ring = np.zeros(5*R)
    hop = round(140*R/698.46)
    for i in range(0, len(ring)-len(x), hop):
        fade = ramp((t-.21)/.16)
        ring[i:i+len(x)] += x * (1-fade) * (ramp((t-.21+hop)/.16) if i else 1)
    return ring * np.exp(-1.45*np.maximum(np.arange(len(ring))/R-.26, 0))


bell = bell_sample()


@lru_cache(None)
def voice(kind, note, take):
    f = 440 * 2**((note-69)/12)
    t = np.arange(3*R)/R
    phase = tau*f*t
    if kind == 'bell':
        y = np.interp(t*R*f/698.46, np.arange(len(bell)), bell)
        y *= np.exp((1.45*f/698.46-1.46)*np.maximum(t-.22, 0))
    elif kind == 'bow':
        # Two desks, each with its own intonation, bow pressure and vibrato.
        y = 0
        for j in range(5):
            rate = rng.uniform(4.3, 5.8)
            a = phase*(1+(j-2)*.0035+rng.uniform(-.0015, .0015))
            a += .0045*f/rate*sin(tau*rate*t+rng.uniform(0, tau))
            a += rng.uniform(0, tau) + .002*f*np.exp(-t*13)
            tone = sum(sin(h*a+.1*h)*np.exp(-h*f/4300)/h**.86
                       for h in range(1, min(16, int(15500/f))))
            y += tone * (.82+.18*sin(t*5+j))
        y += noise(t, 4600)*.019
        y *= (1-np.exp(-t*8.5)) * (.9+.1*sin(t*4+take))
    elif kind == 'harp':
        y = sum(g*sin(phase*h*(1+.00009*h*h))*np.exp(-t*(3+.58*h))
                for h, g in enumerate([1, .48, .26, .18, .11, .05, .06], 1))
        y += .063*noise(t, 3700)*np.exp(-t*64)
    elif kind == 'glass':
        y = sum(g*(sin(phase*h)+.6*sin(phase*h*1.0017))*np.exp(-t*d)
                for h, g, d in [(1, 1, 2.5), (2, .37, 4), (2.52, .14, 6),
                                (3.02, .2, 5), (4.17, .08, 8)] if h*f < 16000)
    elif kind == 'drum':
        y = sin(tau*(46*t-1.71*np.exp(-29*t)))*np.exp(-1.96*t)
        y += (.58*sin(tau*92*t)+.47*sin(tau*157*t))*np.exp(-4.7*t)
        y += .5*noise(t, 1800)*np.exp(-t*37)
    elif kind == 'shake':
        y = sum(sin(tau*rng.uniform(5400, 11400)*t) for _ in range(16))
        y = (y+noise(t, 12000))*np.exp(-t*19)
    elif kind == 'swell':
        y = (noise(t, 6100)+1.8*noise(t, 650))*np.exp(-abs(t-1.35)*3.9)
    else:
        raise ValueError(kind)
    y *= ramp(t/.004)
    # Volume values below are RMS at the front of each note.
    start = {'bow': .3, 'swell': 1.26}.get(kind, 0)
    return (y / y[round(start*R):round((start+.18)*R)].std()).astype('f')


mix = np.zeros((int(LENGTH+5)*R, 2), np.float32)


def play(at, kind, note, level, duration, pan=0):
    take = int(pan > 0) if kind == 'bow' else 0
    if kind == 'shake':
        take = rng.integers(5)
    if kind == 'bell':
        at -= .016*2**((77-note)/12)
    i = round((at+rng.uniform(-.005, .005))*R)
    n = round(duration*R)
    y = voice(kind, note, take)[:n].copy()
    release = min(n//2, round((.42 if kind == 'bow' else .15)*R))
    y[-release:] *= np.linspace(1, 0, release)
    angle = (1+pan+rng.uniform(-.045, .045))*np.pi/4
    gains = np.array([np.cos(angle), sin(angle)]) * np.sqrt(2)
    mix[i:i+n] += y[:, None] * gains * level * rng.uniform(.96, 1.04)


# Bass, cello, inner parts and first violin, in ascending order.
chords = {
    'd': (38, 50, 57, 62, 65, 69),  # D minor
    'b': (34, 46, 53, 58, 62, 65),
    'f': (41, 48, 57, 60, 65, 69),
    'c': (36, 48, 55, 60, 64, 67),
    'g': (31, 43, 55, 58, 62, 67),
    'a': (33, 45, 52, 57, 61, 64),
    's': (33, 45, 52, 57, 62, 64),  # suspended fourth
    'm': (33, 45, 53, 57, 60, 65),  # F/A
    'e': (40, 48, 55, 60, 64, 67),  # C/E
    'r': (36, 48, 53, 57, 62, 65),  # Dm/C
    'h': (35, 47, 55, 59, 62, 67),  # G/B
}
# A dot holds a note for an eighth, a dash leaves space for the other line.
# Lead is centred on F5. The answering line is played an octave below.
pitches = dict(zip('abcdefgABCDEFq', [69,70,72,74,76,77,79,81,82,84,86,88,89,73], strict=True))
# First bar number, chords, bell melody, independent answer, target RMS in dB.
score = [
    # Finish the climb from F5, A5, F6, E6. Keep the E ringing into D.
    (11, 'mbgsa', 'E.D.C. D.CDB. B.A.g. A.gAf. e..qea',
     'e.c.a. b...a. g..b.d d...a. q...e.', -14),
    # Turn the four-note cell upwards while the bass steps down.
    (16, 'drbmgdsa', 'f.efd. f.efA. B.ABg. A.gAf. g.fgd. f.efa. d.e.f. e..deq',
     'd..... c...a. b..d.f c..... b...g. a...d. a..d.f e...q.', -15),
    # High and low bells trade the three-beat call.
    (24, 'bcefdgba', 'A.B.D. C.g.e. g.A.C. A.f.c. f.efA. B.ABg. f.g.B. A..gfe',
     'd...f. e.d.ec c...e. f.efc. d...a. g...d. b.abc. q..ea.', -14),
    # Stretch the original rhythm to twice its length.
    (32, 'drbmgdsa', 'f...ef d..... f...ef c..... g...fg d...b. a..def e..q..',
     '------ --acda ------ --afec ------ --baga d..... q.....', -18),
    # Plucked accompaniment and a more lyrical variation.
    (40, 'fcefbghc', 'a.c.f. e.dec. g..fe. f...ca b.d.f. g.fgd. d.g.B. g..ec.',
     'f..... g..... c...g. a...f. d...b. b...g. g...d. e...g.', -17),
    # Staggered entrances, with each response picking up the previous bar.
    (48, 'fdbrgbsa', 'A.gAf. ----d. B.ABf. ----c. g.fgd. f.g.A. A.B.Ag e.deq.',
     'a..... a.gaf. d..... b.abf. b...d. g.fgd. f.e.fd q...a.', -15),
    # Rising sequence over the opening's bass motion.
    (56, 'dbfcgbsa', 'f.efd. f.efg. A.gAf. g.fge. B.ABg. D.CDB. E.DED. E..Aeq',
     'd.fa.d b.dfb. c.fac. c.egc. d.gbd. b.dfb. a..df. e..q..', -14),
    # Peak, then let the low strings sing the motif under the high answer.
    (64, 'dbfcgbad', 'A.B.D. F.EDB. C.A.F. E.DCg. D.CDB. A.B.D. E.DEA. D.....',
     'f.efd. f.efd. f.efc. e.dec. g.fgd. f.efd. e.deq. d...a.', -13),
    # Pull away one desk at a time. Leave the tonic to the first F5.
    (72, 'drbmgdsa', 'A.gAf. f.efd. f..ed. c...a. b.abg. a..dfa d...e. q...e.',
     'd..... c..... b...d. a..... g...b. d..... a..... ------', -17),
]

def line_events(pattern):
    assert len(pattern) == 6
    for i, char in enumerate(pattern):
        if char not in '.-':
            end = i+1
            while end < 6 and pattern[end] == '.':
                end += 1
            yield i*.25, pitches[char], (end-i)*.25


def arrange_bar(bar, chord, melody, reply):
    t = bar*BAR
    v = chords[chord]
    quiet = 32 <= bar < 48 or bar >= 74
    peak = 56 <= bar < 72
    weight = .54 if quiet else 1
    if bar >= 76:
        weight *= (80-bar)/4

    for k, (n, gain, pan) in enumerate(zip(v, [.028,.046,.043,.039,.04,.031],
                                              [0,-.15,.36,-.51,.49,-.37])):
        if bar >= 78 and k in (0, 4, 5):
            continue
        for side in [-1, 1]:
            play(t-.115+.012*k, 'bow', n, gain*weight*.71, 2.06, pan+side*.4)

    for at, n, dur in line_events(melody):
        accent = 1 if at == 0 else .74 if dur == .25 else .89
        play(t+at, 'bell', n, (.067 if n >= 81 else .078)*accent, dur+1.18, -.06)
        if not quiet and dur >= .5:
            play(t+at-.071, 'bow', n-12, .049*accent, dur+.32, -.46)
        if bar < 16:
            play(t+at, 'glass', n+12, .013*accent, 1.15, .23)
        if peak and at in (0, 1):
            play(t+at, 'glass', n+12, .014*accent, 1.45, .34)
    for at, n, dur in line_events(reply):
        if bar < 32 or peak:
            play(t+at-.06, 'bow', n-12, .041, dur+.34, .44)
        play(t+at, 'harp', n-12, .038 if quiet else .029, dur+.57, .32)
        if 32 <= bar < 56 or 64 <= bar < 72:
            play(t+at, 'bell', n-12, .048, dur+.76, .26)

    if bar < 78:
        play(t, 'harp', v[1], .048, 1.41, -.12)
        if bar >= 16:
            order = (1,2,3,4,5,4) if bar%2 == 0 else (1,3,5,4,3,2)
            for k in range(1, 6):
                if (32 <= bar < 40 or bar >= 74) and k%2:
                    continue
                play(t+k*.25, 'harp', v[order[k]], .018 if k%2 else .026, .89, -.39)

    if not quiet:
        big = bar in (16, 24, 56, 64)
        play(t, 'drum', 0, .174 if big else .092, 1.8)
        if bar < 24 or peak or bar%2:
            play(t+1, 'drum', 0, .077, 1.43)
        for k in range(6):
            play(t+k*.25, 'shake', 0, .003 if k%2 else .005, .23, .38*(-1)**k)
    if bar in (16, 24, 40, 48, 56, 64, 72):
        play(t-1.35, 'swell', 0, .034 if bar in (40, 72) else .057, 2.8)
        for j, n in enumerate([v[3], v[4], v[5], v[3]+12, v[5]]):
            play(t+.125*j, 'glass', n+24, .022, 1.25, -.37+j*.19)


def room():
    # Stereo impulse response, convolved in blocks to bound memory use.
    size = 2**18
    block = size//2
    dry = mix.copy()
    for c in range(2):
        t = np.arange(2*R)/R
        ir = noise(t, 5700)*np.exp(-t*2.62)*ramp((t-.027)*42)
        ir *= .36/np.linalg.norm(ir)
        for at, gain in [(.024,.15), (.047,.125), (.079,.1), (.134,.076), (.249,.091)]:
            ir[round((at+.008*c)*R)] += gain
        impulse = np.fft.rfft(ir, size)
        for i in range(0, len(mix), block):
            x = dry[i:i+block]
            wet = np.fft.irfft(impulse*np.fft.rfft(x[:,c]*.84+x[:,1-c]*.16, size))
            dest = mix[i:i+size, c]
            dest += wet[:len(dest)]


def render():
    gains = []
    next_bar = 11
    for first, progression, lead, answer, db in score:
        assert first == next_bar
        for chord, melody, reply in zip(progression, lead.split(), answer.split(), strict=True):
            arrange_bar(next_bar, chord, melody, reply)
            gains.append(db)
            next_bar += 1
    assert next_bar*BAR == LENGTH
    room()
    # Match the opening's stereo width, including the reflected sound.
    mid = mix.mean(axis=1)
    mix[:] *= .73
    mix[:] += (.27*mid)[:,None]

    # Ride phrase levels slowly, without flattening the drum attacks.
    bar_size = round(BAR*R)
    start = 11*bar_size
    end = int(LENGTH*R)
    rms = mix[start:end].reshape(len(gains), -1).std(axis=1)
    levels = np.clip(10**(np.array(gains)/20)/rms, .77, 1.42)
    levels[-8:] *= np.linspace(1, .54, 8)
    centers = start + (np.arange(len(levels))+.5)*bar_size
    mix[start:] *= np.interp(np.arange(start, len(mix)), centers, levels)[:,None]

    # Equal-power handoff during the sustained E, before the next attack.
    finish = CUT*R
    fade = np.linspace(0, np.pi/2, round(.28*R))[:,None]
    begin = finish-len(fade)
    mix[:begin] = opening[:begin]
    mix[begin:finish] = opening[begin:]*np.cos(fade) + mix[begin:finish]*sin(fade)
    mix[:len(mix)-end] += mix[end:]
    y = .79*np.tanh(mix[:end]*(.84/.79))
    edge = sin(np.linspace(0, np.pi/2, round(.004*R)))[:,None]**2
    y[:len(edge)] *= edge
    y[-len(edge):] *= edge[::-1]
    print('RMS per six seconds (dB)', np.round(20*np.log10(y.reshape(20,-1).std(axis=1)),1))
    sp.run([
        'ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '2',
        '-i', '-', '-codec:a', 'libmp3lame', '-q:a', '3',
        '-metadata', 'title=Christmas on Molino', str(HERE.parent / 'src-globe' / 'music.mp3')
    ], input=y.tobytes(), check=True)


if __name__ == '__main__':
    render()
