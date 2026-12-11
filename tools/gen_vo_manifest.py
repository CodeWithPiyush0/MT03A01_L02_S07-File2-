"""The lesson's voice-over manifest - lesson_vo_manifest.xlsx: what the VO team has to record.

Two sheets:
  VO Manifest   every clip in the order it is first heard (cover, slides T1 .. CEL, then the phase screens):
                slide, #, Audio ID, the Hindi script (spoken exactly), duration of the clip now in the build,
                status - RECORDED (a real recording) or STAND-IN (Edge TTS hi-IN-SwaraNeural, to be recorded)
  Recording spec  folder, format, how to put new recordings in

Reads card.json (the build's own text and order), assets/voiceover (durations) and vo_source/edge_tts (which clips are
Edge stand-ins).
    python tools/gen_vo_manifest.py
"""
import json, os, subprocess
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CARD = json.load(open(os.path.join(ROOT, "card.json"), encoding="utf-8"))
TEXT = CARD["assets"]["audio_text"]
VO_DIR = os.path.join(ROOT, "assets", "voiceover")
EDGE_DIR = os.path.join(ROOT, "vo_source", "edge_tts")
OUT = os.path.join(ROOT, "lesson_vo_manifest.xlsx")


def ids_in(node, out):
    """Audio ids in a card node, in document order."""
    if isinstance(node, str):
        if node in TEXT and node not in out:
            out.append(node)
    elif isinstance(node, list):
        for x in node:
            ids_in(x, out)
    elif isinstance(node, dict):
        for v in node.values():
            ids_in(v, out)
    return out


def dur(cid):
    p = os.path.join(VO_DIR, cid + ".ogg")
    if not os.path.exists(p):
        return None
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p],
                       capture_output=True, text=True)
    try:
        return round(float(r.stdout.strip()), 2)
    except ValueError:
        return None


rows, seen = [], []
groups = [("Cover", CARD.get("landing_hero"))] + [(s["id"], s) for s in CARD["slides"]] + [("End", CARD.get("end_anim"))]
for name, node in groups:
    for cid in ids_in(node, []):
        if cid in seen:
            continue
        seen.append(cid)
        rows.append((name, cid))
for cid in TEXT:
    if cid not in seen:
        rows.append(("Cover / phase screens", cid))

wb = Workbook()
ws = wb.active
ws.title = "VO Manifest"
head = ["Slide", "#", "Audio ID", "Hindi script (speak exactly)", "Clip now (s)", "Status"]
ws.append(head)
for c in ws[1]:
    c.font = Font(bold=True, color="FFFFFF")
    c.fill = PatternFill("solid", fgColor="2F5597")
todo = 0
n = {}
for slide, cid in rows:
    n[slide] = n.get(slide, 0) + 1
    stand_in = os.path.exists(os.path.join(EDGE_DIR, cid + ".mp3"))
    d = dur(cid)
    status = "STAND-IN - record" if stand_in else ("RECORDED" if d is not None else "MISSING")
    todo += status != "RECORDED"
    ws.append([slide, n[slide], cid, TEXT[cid], d, status])
    if status != "RECORDED":
        ws.cell(ws.max_row, 6).fill = PatternFill("solid", fgColor="FFE699")
for col, w in zip("ABCDEF", (14, 5, 26, 90, 12, 20)):
    ws.column_dimensions[col].width = w
for row in ws.iter_rows(min_row=2):
    row[3].alignment = Alignment(wrap_text=True, vertical="top")
ws.freeze_panes = "A2"

sp = wb.create_sheet("Recording spec")
for line in [
    ("Lesson", f"{CARD['title']['hi']} ({CARD['skill_code']})"),
    ("Lines", f"{len(rows)} clips, {todo} to record (status STAND-IN)"),
    ("Voice", "the Swiftie voice of the Grade 2 lessons; warm, unhurried, one line per file"),
    ("Speak", "the Hindi script exactly as written (it is also shown on screen in places)"),
    ("Deliver", "one file per Audio ID, named <Audio ID>.wav (or .mp3), 44.1/48 kHz"),
    ("Put in", "put the takes in one folder and run python tools/build_vo.py --from <folder> (it finishes each clip: "
               "lead/tail, -18.5 LUFS, Ogg/Opus into assets/voiceover/), then python tools/lessons.py (cue times are re-measured) "
               "and node tools/gen_asset_sizes.js; delete the clip's vo_source/edge_tts/<id>.mp3 so it stops counting "
               "as a stand-in"),
]:
    sp.append(line)
sp.column_dimensions["A"].width = 12
sp.column_dimensions["B"].width = 110
for row in sp.iter_rows():
    row[0].font = Font(bold=True)
    row[1].alignment = Alignment(wrap_text=True, vertical="top")

wb.save(OUT)
print(f"{OUT}: {len(rows)} clips, {todo} to record")
