#!/usr/bin/env python3
"""쇼츠스튜디오 — 데모 성우 내레이션(한국어 MP3) + BGM·효과음 생성.

실행:
  python3 dev/make-audio.py            # 전체 다시 만들기
  python3 dev/make-audio.py narr       # 데모 내레이션만
  python3 dev/make-audio.py music      # BGM·효과음만

원리
  - 내레이션: edge-tts(마이크로소프트 신경망 음성)로 4단계(후킹 2초·공감 4초·해결 6초·CTA 3초)
    구간 길이에 맞춰 문장을 다듬고, 길이를 재서 넘치면 속도를 올려 다시 만든다.
  - BGM·효과음: numpy로 직접 합성(외부 음원 저작권 없음) → ffmpeg로 mp3 변환.
결과물은 assets/audio/ 에 저장된다(앱이 정적 파일로 불러 씀).
"""
import asyncio
import os
import re
import subprocess
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
OUT = os.path.join(APP, "assets", "audio")
SR = 44100
TOTAL = 15.0

STAGES = [("hook", 2.0), ("empathy", 4.0), ("solve", 6.0), ("cta", 3.0)]
# 단계별 어투 — 앱의 STAGE_TONE과 같은 결(후킹은 빠르고 높게, 공감은 낮게, 해결은 또박또박, CTA는 밝게)
PROSODY = {
    "hook": (10, 6),
    "empathy": (-6, -3),
    "solve": (0, 0),
    "cta": (6, 4),
}

DEMOS = {
    "d1": {
        "voice": "ko-KR-SunHiNeural",
        "stages": {
            "hook": "이 세럼, 왜 이제 알았지",
            "empathy": "아침마다 칙칙한 얼굴, 화장도 잘 안 먹죠.",
            "solve": "비타민씨는 어두운 용기, 십오 퍼센트 농도, 개봉 한 달 안에 쓰세요.",
            "cta": "가격은 프로필 링크에서 확인하세요.",
        },
    },
    "d2": {
        "voice": "ko-KR-SunHiNeural",
        "stages": {
            "hook": "목 시린 아이, 이거 하나면",
            "empathy": "스카프는 금방 풀리고, 목도리는 답답하죠.",
            "solve": "넥워머는 목을 감싸는 길이, 늘어나는 원단, 세탁기 사용 여부를 보세요.",
            "cta": "사이즈와 색은 링크에서 확인하세요.",
        },
    },
    "d3": {
        "voice": "ko-KR-InJoonNeural",
        "stages": {
            "hook": "텀블러, 아무거나 사면 손해",
            "empathy": "얼음은 금방 녹고, 뚜껑은 새고, 세척은 또 번거롭죠.",
            "solve": "스테인리스 삼중 구조, 패킹 분리 세척, 오백 밀리리터 용량을 확인하세요.",
            "cta": "오늘 가격은 프로필 링크에 있습니다.",
        },
    },
    "d4": {
        "voice": "ko-KR-SunHiNeural",
        "stages": {
            "hook": "속당김, 그 크림 탓입니다.",
            "empathy": "겉은 번들거리는데 속은 당기고, 화장은 들뜨죠.",
            "solve": "보습은 세라마이드, 유분은 적당히, 향료가 없는지 확인하세요.",
            "cta": "프로필 링크에서 오늘 가격 보세요.",
        },
    },
    "d5": {
        "voice": "ko-KR-SunHiNeural",
        "stages": {
            "hook": "참기름은 향으로 고르면 됩니다.",
            "empathy": "비싼 참기름 샀는데 향이 없다고 느낀 적 있죠?",
            "solve": "국산 원료, 저온 압착, 개봉일과 유통기한까지 확인하세요.",
            "cta": "가격과 후기는 링크에서 확인하세요.",
        },
    },
    "d6": {
        "voice": "ko-KR-SunHiNeural",
        "stages": {
            "hook": "이 한 방울, 차이가 보입니다.",
            "empathy": "발림성 좋아도 흡수가 안 되면 그냥 남는 겁니다.",
            "solve": "점도보다 흡수, 향보다 성분, 삼십 밀리리터면 한 달 치입니다.",
            "cta": "프로필 링크에서 확인하세요.",
        },
    },
}


def ffmpeg():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def probe_duration(path):
    """ffmpeg -i 출력의 Duration 값을 초로 돌려준다(ffprobe 없이)."""
    p = subprocess.run([ffmpeg(), "-hide_banner", "-i", path], capture_output=True, text=True)
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", p.stderr)
    if not m:
        return 0.0
    h, mi, s = int(m.group(1)), int(m.group(2)), float(m.group(3))
    return h * 3600 + mi * 60 + s


def trim_tight(path):
    """edge-tts가 붙이는 앞뒤 무음을 잘라낸다(30ms만 남김) + 딸깍 방지 8ms 페이드."""
    tmp = path + ".tmp.mp3"
    sr_ = "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB:detection=peak"
    af = f"{sr_},areverse,{sr_},areverse,afade=t=in:st=0:d=0.008,areverse,afade=t=in:st=0:d=0.008,areverse"
    subprocess.run([ffmpeg(), "-y", "-hide_banner", "-loglevel", "error", "-i", path,
                    "-af", af, "-c:a", "libmp3lame", "-b:a", "64k", tmp], check=True)
    os.replace(tmp, path)


async def synth(text, voice, rate, pitch, path):
    import edge_tts
    com = edge_tts.Communicate(text, voice, rate=f"{rate:+d}%", pitch=f"{pitch:+d}Hz")
    await com.save(path)


async def narrations():
    os.makedirs(OUT, exist_ok=True)
    rows = []
    for did, demo in DEMOS.items():
        for stage, budget in STAGES:
            text = demo["stages"][stage]
            base_rate, pitch = PROSODY[stage]
            path = os.path.join(OUT, f"demo-{did}-{stage}.mp3")
            rate = base_rate
            for attempt in range(9):
                await synth(text, demo["voice"], rate, pitch, path)
                trim_tight(path)
                dur = probe_duration(path)
                if dur <= budget - 0.10:
                    break
                rate = min(20, rate + 4)
            dur = probe_duration(path)
            rows.append((did, stage, budget, round(dur, 2), rate, text))
            flag = "OK " if dur <= budget else "LONG"
            print(f"{flag} {did}-{stage:8s} {dur:5.2f}s / {budget:.1f}s  rate {rate:+3d}%  {text}")
    print("\n총", len(rows), "개 · 넘친 구간", sum(1 for r in rows if r[3] > r[2]))


# ---------------- BGM · 효과음 (numpy 합성) ----------------

def note(freq, dur, amp=0.5, kind="pluck", sr=SR):
    n = int(sr * dur)
    t = np.arange(n) / sr
    if kind == "pluck":
        env = np.exp(-t * 7.0) * (1 - np.exp(-t * 300))
        w = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t) + 0.12 * np.sin(2 * np.pi * freq * 3 * t)
    elif kind == "bass":
        env = np.exp(-t * 3.2) * (1 - np.exp(-t * 200))
        w = np.sin(2 * np.pi * freq * t) + 0.2 * np.sin(2 * np.pi * freq * 0.5 * t)
    elif kind == "bell":
        env = np.exp(-t * 2.2) * (1 - np.exp(-t * 400))
        w = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 2.01 * t) + 0.15 * np.sin(2 * np.pi * freq * 3.02 * t)
    else:  # pad
        env = np.minimum(1, t / 0.35) * np.exp(-t * 0.9)
        w = np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 1.005 * t)
    return (w * env * amp).astype(np.float32)


def kick(sr=SR):
    n = int(sr * 0.22)
    t = np.arange(n) / sr
    f = 130 * np.exp(-t * 26) + 46
    w = np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-t * 22)
    return (w * 0.85).astype(np.float32)


def hat(sr=SR, dur=0.05, amp=0.18):
    n = int(sr * dur)
    rng = np.random.default_rng(7)
    w = rng.standard_normal(n) * np.exp(-np.arange(n) / (sr * 0.012))
    # 살짝 밝게
    w = np.diff(np.concatenate([[0], w]))
    return (w * amp).astype(np.float32)


def clap(sr=SR):
    n = int(sr * 0.16)
    rng = np.random.default_rng(11)
    w = rng.standard_normal(n) * np.exp(-np.arange(n) / (sr * 0.03))
    return (w * 0.35).astype(np.float32)


def add(buf, sig, at):
    i = int(at * SR)
    j = min(len(buf), i + len(sig))
    if i < len(buf):
        buf[i:j] += sig[: j - i]


def chord_freqs(root, kind="maj"):
    semis = {"maj": [0, 4, 7, 12], "min": [0, 3, 7, 12]}[kind]
    return [root * (2 ** (s / 12)) for s in semis]


def build_pop():
    """경쾌한 팝 — 125BPM, C–G–Am–F 4마디를 15초 동안 두 바퀴."""
    bpm = 125
    beat = 60 / bpm
    buf = np.zeros(int(SR * TOTAL) + SR, dtype=np.float32)
    prog = [(261.63, "maj"), (392.00, "maj"), (220.00, "min"), (349.23, "maj")]  # C G Am F
    bar = beat * 4
    for rep in range(2):
        for ci, (root, kind) in enumerate(prog):
            t0 = rep * 4 * bar + ci * bar
            if t0 >= TOTAL:
                continue
            fr = chord_freqs(root, kind)
            # 아르페지오 8분음표
            for k in range(8):
                f = fr[k % len(fr)] * (2 if k >= 4 and k % 4 == 3 else 1)
                add(buf, note(f, 0.5, 0.24 + (0.05 if k % 2 == 0 else 0), "pluck"), t0 + k * beat / 2)
            # 베이스
            add(buf, note(fr[0] / 2, beat * 1.6, 0.30, "bass"), t0)
            add(buf, note(fr[0] / 2, beat * 0.9, 0.22, "bass"), t0 + bar / 2)
            # 드럼
            for b in range(4):
                add(buf, kick(), t0 + b * beat)
                if b % 2 == 1:
                    add(buf, clap(), t0 + b * beat)
                add(buf, hat(), t0 + b * beat + beat / 2)
                add(buf, hat(amp=0.10), t0 + b * beat)
            # 마디 끝 벨 장식
            add(buf, note(fr[3] * 2, 0.8, 0.12, "bell"), t0 + bar - beat / 2)
    return buf[: int(SR * TOTAL)]


def build_soft():
    """잔잔한 감성 — 90BPM, Am–F–C–G 패드 + 벨."""
    bpm = 90
    beat = 60 / bpm
    buf = np.zeros(int(SR * TOTAL) + SR, dtype=np.float32)
    prog = [(220.00, "min"), (174.61, "maj"), (261.63, "maj"), (196.00, "maj")]  # Am F C G
    bar = beat * 4
    for rep in range(2):
        for ci, (root, kind) in enumerate(prog):
            t0 = rep * 4 * bar + ci * bar
            if t0 >= TOTAL:
                continue
            fr = chord_freqs(root, kind)
            for f in fr[:3]:
                add(buf, note(f, bar * 1.1, 0.16, "pad"), t0)
                add(buf, note(f * 1.005, bar * 1.1, 0.10, "pad"), t0)
            for k, f in enumerate([fr[2], fr[3], fr[1] * 2, fr[2] * 2]):
                add(buf, note(f, 1.2, 0.16, "bell"), t0 + k * beat)
            add(buf, note(fr[0] / 2, bar, 0.16, "bass"), t0)
            add(buf, hat(amp=0.05, dur=0.03), t0 + beat * 2)
    return buf[: int(SR * TOTAL)]


def write_wav(path, stereo):
    """stereo: (n,2) float32 -1..1"""
    data = np.clip(stereo, -1, 1)
    pcm = (data * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def normalize(x, peak=0.85):
    m = float(np.max(np.abs(x))) or 1.0
    return x * (peak / m)


def loop_fix(x, ms=12):
    """앞뒤를 아주 살짝 페이드해 이어 붙일 때 딸깍 소리를 없앤다."""
    n = int(SR * ms / 1000)
    y = x.copy()
    y[:n] *= np.linspace(0, 1, n)[:, None]
    y[-n:] *= np.linspace(1, 0, n)[:, None]
    return y


def music():
    os.makedirs(OUT, exist_ok=True)
    ff = ffmpeg()

    # BGM 2종 — 스테레오(살짝 넓게)
    for name, fn in (("bgm-pop", build_pop), ("bgm-soft", build_soft)):
        mono = normalize(fn())
        left = mono
        right = np.roll(mono, int(SR * 0.006)) * 0.98
        st = loop_fix(np.stack([left, right], axis=1), ms=40)
        wav = os.path.join(OUT, name + ".wav")
        write_wav(wav, st)
        mp3 = os.path.join(OUT, name + ".mp3")
        subprocess.run([ff, "-y", "-hide_banner", "-loglevel", "error", "-i", wav,
                        "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", mp3], check=True)
        os.remove(wav)
        print(f"BGM  {name}.mp3  {probe_duration(mp3):.2f}s")

    # 효과음 — 단계 전환 '휙', 후킹 '딩', CTA '팝'
    rng = np.random.default_rng(3)
    def sfx(name, sig):
        sig = normalize(sig.astype(np.float32), 0.8)
        wav = os.path.join(OUT, name + ".wav")
        write_wav(wav, np.stack([sig, sig], axis=1))
        mp3 = os.path.join(OUT, name + ".mp3")
        subprocess.run([ff, "-y", "-hide_banner", "-loglevel", "error", "-i", wav,
                        "-c:a", "libmp3lame", "-b:a", "96k", mp3], check=True)
        os.remove(wav)
        print(f"SFX  {name}.mp3  {probe_duration(mp3):.2f}s")

    # whoosh: 노이즈 스윕
    n = int(SR * 0.45)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    env = np.sin(np.pi * np.clip(t / 0.45, 0, 1)) ** 2
    whoosh = noise * env * 0.7
    sfx("sfx-whoosh", whoosh)

    # ding: 두 음 벨
    ding = np.zeros(int(SR * 0.9), dtype=np.float32)
    add(ding, note(1318.5, 0.8, 0.5, "bell"), 0)
    add(ding, note(1975.5, 0.7, 0.32, "bell"), 0.09)
    sfx("sfx-ding", ding)

    # pop: 짧은 튀는 소리
    n = int(SR * 0.16)
    t = np.arange(n) / SR
    f = 900 * np.exp(-t * 18) + 220
    pop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26)
    sfx("sfx-pop", pop.astype(np.float32))


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what in ("all", "music"):
        music()
    if what in ("all", "narr"):
        asyncio.run(narrations())
