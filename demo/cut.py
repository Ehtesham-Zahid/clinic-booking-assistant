# Cuts footage pieces into per-scene JPEG frame folders at 30 fps. Pieces: (clip, start, end, speed)
import json, os, subprocess, shutil
FPS = 30
SCENES = json.load(open("scenes.json"))
for s in SCENES:
    if "pieces" not in s: continue
    d = f"clips/frames/{s['id']}"; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    parts = []
    for i, (clip, a, b, sp) in enumerate(s["pieces"]):
        out = f"clips/frames/{s['id']}_{i}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-to", str(b), "-i", f"clips/{clip}.webm",
                        "-vf", f"setpts=(PTS-STARTPTS)/{sp},fps={FPS}", "-an", "-c:v", "libx264", "-crf", "12", "-preset", "fast", out], check=True)
        parts.append(out)
    lst = f"clips/frames/{s['id']}.txt"; open(lst, "w").write("".join(f"file '{os.path.basename(p)}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-vf", f"fps={FPS}", "-q:v", "3", f"{d}/%05d.jpg"], check=True)
    for p in parts: os.remove(p)
    os.remove(lst)
    print(s["id"], len(os.listdir(d)), "frames")
