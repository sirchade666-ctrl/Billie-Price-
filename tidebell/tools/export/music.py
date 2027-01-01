"""Re-renders the soundtrack as exact loops: python3 tools/export/music.py outdir [track...]

Writes outdir/wav/*.wav (16-bit master) and outdir/ogg/*.ogg. Each file starts and ends on the
loop point, so an engine only needs "loop" switched on. The game's own MP3s carry 0.25 s of
wrap-around at each end instead, because MP3 cannot loop cleanly.
"""
import os
import subprocess
import sys
import types
import wave

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import music

OUT = sys.argv[1]
real = subprocess.run


def capture(cmd, input=None, **kw):
    name = os.path.splitext(os.path.basename(cmd[-1]))[0]
    pad = int(music.SR * 0.25) * 4
    pcm = input[pad:-pad]
    for d in ("wav", "ogg"):
        os.makedirs(f"{OUT}/{d}", exist_ok=True)
    with wave.open(f"{OUT}/wav/{name}.wav", "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(music.SR)
        w.writeframes(pcm)
    real(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{OUT}/wav/{name}.wav", "-c:a", "libvorbis", "-q:a", "6", f"{OUT}/ogg/{name}.ogg"], check=True)
    return types.SimpleNamespace(returncode=0)


music.subprocess = types.SimpleNamespace(run=capture)
music.OUT = f"{OUT}/wav"
for n in sys.argv[2:] or music.T:
    music.T[n]()
