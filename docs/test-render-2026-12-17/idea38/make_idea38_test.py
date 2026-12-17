"""IDEA 38 — viết lại 4 clip đầu (EP01) thành 9 prompt Flow Omni ≤15s theo luật đã kiểm bằng render thật.

Chạy: python -I make_idea38_test.py <thư mục IDEA 38 gốc> <thư mục ra>
Ra: <tên>-video-prompts.xlsx (sheet "seedance", cùng cột với bản gốc để Studio_tool đọc được),
    bản chép nguyên reference-prompts.xlsx, PROMPTS.txt để đọc.
"""
import shutil
import sys
from pathlib import Path

import openpyxl

STEM = "the-man-with-a-thousand-stolen-talents"

CHAR_NOTE = "(character images: take face, hair, body and clothes from the image; each person appears once; ignore the image backgrounds)"
LOC_NOTE = "(location only; take no people from it)"
NO_TEXT = "No subtitles, no captions, no text laid over the picture."


def binding(refs, roles):
    head = "\n".join(f"@Image {i} = {r}" for i, r in enumerate(refs, 1))
    body = " ".join(f"@Image {i} is {roles[r]}." for i, r in enumerate(refs, 1))
    return head, body


ROLES = {
    "CHAR-NICOLE@past-rain": f"Nicole Carter, 34, in a plain dark coat soaked by rain, auburn hair wet {CHAR_NOTE}",
    "CHAR-NICOLE": f"Nicole Carter, 29, the bride, in her ivory silk wedding gown with one sleeve folded like a wing {CHAR_NOTE}",
    "CHAR-NICOLE@everyday": f"Nicole Carter, 29, in her rust-brown wool jacket over a cream silk shell, at work {CHAR_NOTE}",
    "CHAR-ADRIAN": f"Adrian Vale, the groom, in a pale stone wedding suit {CHAR_NOTE}",
    "CHAR-ADRIAN@studio": f"Adrian Vale in a navy linen jacket over a white T-shirt {CHAR_NOTE}",
    "CHAR-ADRIAN@photo": "Adrian Vale — he appears ONLY inside a photograph, never as a person in the scene",
    "CHAR-BRIANNA@photo": "Brianna Cole — she appears ONLY inside a photograph, never as a person in the scene",
    "CHAR-BRIANNA": f"Brianna Cole, the wedding singer {CHAR_NOTE}",
    "CHAR-OFFICIANT": f"the wedding officiant, silver-haired, in a dove-grey suit {CHAR_NOTE}",
    "CHAR-WORKMAN": f"a sign workman in a navy work polo with a scraper on his tool belt {CHAR_NOTE}",
    "LOC-VALE-FLAGSHIP-EXT": f"the street front of the VALE limestone flagship boutique at night in the rain: a tall lit display window, black-framed glass doors to the left of it {LOC_NOTE}",
    "LOC-BEL-AIR-GARDEN": f"a formal Bel Air garden set for a wedding: rows of white chairs either side of a central aisle facing a low white platform under an arch of white roses {LOC_NOTE}",
    "LOC-CARTER-ATELIER": f"Nicole's small brick-walled atelier CARTER: a drafting table, shelves of cloth bolts, a glass front door {LOC_NOTE}",
    "PROP-NORA-SHEARS": "old ten-inch tailor's shears, black handles worn to silver (prop)",
    "PROP-SKETCHBOX": "a rain-softened brown cardboard box packed with swollen sketchbooks (prop)",
    "PROP-CARTER-LABEL": "a small ivory woven garment label reading CARTER, one end torn (prop)",
    "PROP-GOLD-WATCH": "a vintage men's gold wristwatch on a worn brown leather strap (prop)",
}


def prompt(n, refs, roles_override, audio, staging, shots, total, hold_from):
    roles = dict(ROLES, **roles_override)
    head, body = binding(refs, roles)
    shot_txt = "\n".join(shots)
    text = (
        f"{n}. Cinematic live-action drama, 16:9, requested duration {total} seconds. Use the images as identity and set references, not as starting frames.\n"
        f"{body}\n\n"
        f"Audio: {audio} {NO_TEXT}\n\n"
        f"FIXED STAGING — keep it in every shot: {staging}\n\n"
        f"{shot_txt}\n"
        f"[{hold_from}-{total}s] Final hold: keep the last shot to the end — same camera, framing, set and people; no new cut, action or dialogue; only breathing and ambient movement.\n\n"
        "Every shot: static camera unless the shot says it moves; one action per shot; nobody changes place unless the shot says so; nobody new enters. Real skin texture, natural real-time movement."
    )
    return head, text


WED_STAGE = (
    "clear April midday sun in every shot. Under the rose arch on the low white platform: Nicole stands on the LEFT, the officiant in the centre one step back, Adrian on the RIGHT; "
    "they do not move from these places. Brianna stands at a microphone stand on the lawn to the RIGHT of the platform. The guests sit still in their white chairs facing the arch, only in the background. "
    "Every camera is on the guests' side of the arch, so Nicole is always on the LEFT of the frame and Adrian on the RIGHT. "
    "In every close shot of Nicole she sits in the left half of the frame and looks toward frame RIGHT at Adrian; in every close shot of Adrian he is in the right half and looks toward frame LEFT at Nicole. "
    "Nicole holds the ribboned tailor's shears closed in her LEFT hand at her side."
)

FLASH = "FLASHBACK — her previous life: slightly desaturated, cooler colour, soft film grain."

CLIPS = []

# ---- Clip 1 (EP01-S1-A, 26s gốc) → 2 prompt
RAIN_STAGE = (
    "night, steady rain, the lit display window is the brightest light. Nicole stands alone on the wet sidewalk facing the display window and does not walk. "
    "The tailor's shears lie on black velvet inside the window. The window is always on the RIGHT side of the frame and, whenever her face shows, she looks toward frame RIGHT at it. "
    "The giant campaign photograph is on a building across the street behind her; it is seen only as a reflection in the window glass."
)
CLIPS.append(("EP01-S1-A1", 15, ["CHAR-NICOLE@past-rain", "CHAR-ADRIAN", "CHAR-BRIANNA", "LOC-VALE-FLAGSHIP-EXT", "PROP-NORA-SHEARS", "PROP-SKETCHBOX"],
    {"CHAR-ADRIAN": ROLES["CHAR-ADRIAN@photo"], "CHAR-BRIANNA": ROLES["CHAR-BRIANNA@photo"]},
    "steady rain on the pavement, tyres hissing on a wet street far off; no music, no dialogue.", RAIN_STAGE, [
    "[0-3s] Wide shot, from the middle of the street behind her: Nicole small at the centre with her back to the camera, the sagging box hugged to her chest, the lit display window ahead of her, the black glass doors at frame left. Rain streams through the window light.",
    "[3-6s] Medium shot, from the sidewalk at her left side: Nicole in profile facing frame RIGHT, wet hair on her face, the box hugged to her chest, the edge of the lit window at frame right. She hugs the box tighter as rain runs off her hair.",
    "[6-9s] Close insert, slow push in, through the rain-streaked glass: the tailor's shears on black velvet, sharp, a small blank brass tag beside them; Nicole's wet shoulder soft at the left edge of the frame.",
    "[9-12s] Close-up, from her left side: Nicole's face in the left half of the frame, looking toward frame RIGHT at the shears; her eyes fill, unblinking; her knuckles whiten on the wet cardboard.",
    "[12-14s] Medium shot, from behind her: the giant campaign photograph reflected large in the window glass above her — Adrian in a dark suit with his arm around the waist of Brianna in a white wedding gown, under the words \"THE BRIDE — BY ADRIAN VALE\" in large white capitals. Rain streaks the reflection.",
], 14))
CLIPS.append(("EP01-S1-A2", 15, ["CHAR-NICOLE@past-rain", "LOC-VALE-FLAGSHIP-EXT", "PROP-SKETCHBOX", "PROP-CARTER-LABEL", "PROP-NORA-SHEARS"], {},
    "steady rain, soft wet cardboard folding; no music, no dialogue.", RAIN_STAGE, [
    "[0-3s] Close shot, high from her left side: Nicole's hands on the wet box at her chest fold open its soaked flaps.",
    "[3-6s] Insert looking down into the open box: the torn CARTER label across the swollen sketches, and on top a 4x6 colour photograph of a younger Nicole smiling on a sunny sidewalk under a shop sign that reads \"CARTER\". Raindrops land on the photograph.",
    "[6-9s] Close-up, from her left side: Nicole's wet face in the left half of the frame; she looks up from the box toward frame RIGHT at the window; her lips part and no sound comes.",
    "[9-11s] Medium shot, from her left side: Nicole moves the box into the arm nearest the camera, against her side.",
    "[11-14s] Medium close-up in profile, from her left side: Nicole presses her free palm flat on the window glass at frame right, the shears lit beyond it, and holds it there in the rain.",
], 14))

# ---- Clip 2 (EP01-S2-A, 30s gốc) → 2 prompt
CLIPS.append(("EP01-S2-A1", 15, ["CHAR-NICOLE", "CHAR-ADRIAN", "CHAR-OFFICIANT", "CHAR-BRIANNA", "LOC-BEL-AIR-GARDEN", "PROP-NORA-SHEARS"], {},
    "the rain sound from before fades out in the first second into garden birdsong and Brianna softly singing a slow love song into the microphone; no other music.", WED_STAGE, [
    "[0-3s] Close insert at waist height: Nicole's palm resting in Adrian's open hand — her hand from frame left, his from frame right — white rose petals soft behind.",
    "[3-6s] Wide shot, from the aisle behind the last row of chairs: the rose arch with Nicole on the left, the officiant in the centre, Adrian on the right, Brianna at the microphone to the right of the platform; guests seated either side of the aisle.",
    "[6-9s] Medium shot, from the front of the platform on the left: Nicole in the left half of the frame in her wedding gown, the ribboned shears closed in her left hand at her side; she looks toward frame RIGHT at Adrian.",
    "[9-12s] Insert: the officiant's open service book in his hands, an ivory wedding program lying on it, printed in gold script \"NICOLE & ADRIAN — APRIL 11, 2026\".",
    "[12-14s] Close insert: Nicole's left hand on the ribboned shears against the ivory silk of the gown; her fingers tighten.",
], 14))
CLIPS.append(("EP01-S2-A2", 15, ["CHAR-NICOLE", "CHAR-ADRIAN", "CHAR-BRIANNA", "LOC-BEL-AIR-GARDEN", "PROP-NORA-SHEARS"], {},
    "garden birdsong, guests murmuring softly, Brianna singing; Nicole's two lines are her inner voice as voice-over — her lips stay closed while they play.", WED_STAGE, [
    "[0-3s] Over-the-shoulder shot: Adrian's shoulder and the back of his head soft in the RIGHT foreground; Nicole facing the camera in the left-centre lifts her eyes to his face, one breath in, held.",
    "[3-6s] Close-up: Nicole in the left half of the frame, looking toward frame RIGHT, white roses soft behind; she stands still, lips closed. Voice-over, Nicole, quiet and exact: \"My wedding day? April 11, 2026.\"",
    "[6-10s] Medium two-shot, slow push in, from the head of the aisle: Nicole on the left, Adrian on the right, her palm in his hand; Adrian smiles warmly at her; Nicole holds still. Voice-over, Nicole, low and certain: \"I've gone back five years... to the day it all began.\"",
    "[10-14s] Medium shot, from the lawn in front of the microphone: Brianna in the centre holds the last high note, it breaks into a rasp, she smiles through it and steps back from the microphone.",
], 14))

# ---- Clip 3 (EP01-S2-B, 28s gốc) → 2 prompt
CLIPS.append(("EP01-S2-B1", 15, ["CHAR-NICOLE", "CHAR-ADRIAN", "CHAR-OFFICIANT", "LOC-BEL-AIR-GARDEN", "PROP-GOLD-WATCH", "PROP-NORA-SHEARS"], {},
    "garden birdsong, guests murmuring softly, spoken dialogue; no music.", WED_STAGE + " Brianna has left the frame.", [
    "[0-2.5s] Over-the-shoulder shot: Nicole's shoulder soft in the LEFT foreground; Adrian facing the camera in the right-centre smiles at her, her palm resting in his hand.",
    "[2.5-5s] Medium close-up: the officiant in the centre, white roses behind, looks up from his book. Officiant, solemn and warm: \"The trust ritual.\"",
    "[5-9.5s] Medium three-shot, from the head of the aisle: Nicole on the left, the officiant in the centre, Adrian on the right. Officiant: \"Each gives the other the thing that makes them who they are.\" Adrian smiles; Nicole stands still.",
    "[9.5-12.5s] Close insert from above: Adrian's hands from frame right buckle the gold watch onto Nicole's right wrist from frame left; her wrist stays still. A small leather buckle clicks.",
    "[12.5-14s] Close-up: Adrian in the right half of the frame lifts his eyes toward frame LEFT to her face. Adrian, soft: \"My grandfather's.\"",
], 14))
CLIPS.append(("EP01-S2-B2", 15, ["CHAR-NICOLE", "CHAR-ADRIAN", "LOC-BEL-AIR-GARDEN", "PROP-NORA-SHEARS"], {},
    "garden birdsong, guests murmuring softly, Adrian's dialogue; no music.", WED_STAGE, [
    "[0-3s] Close insert: Adrian's open palm from frame right taps two fingers on itself twice; Nicole's left hand closed on the ribboned shears at the left edge of the frame.",
    "[3-7s] Medium close-up: Adrian in the right half of the frame, looking toward frame LEFT, his open palm held out low; his smile stays wide while his eyes drop to the shears. Adrian, warm, for the guests: \"And Nora's shears. So I can keep them safe.\"",
    "[7-9.5s] Medium close-up: Nicole in the left half of the frame, looking toward frame RIGHT, Adrian's open palm at the right edge; her fist closes harder on the shears, knuckles white; her face stays composed.",
    f"[9.5-14s] {FLASH} Same arch, same sun, same places: medium two-shot, slow push in to their hands, Nicole on the left smiling, Adrian on the right; Nicole lays the shears in Adrian's open palm and his fingers close around them.",
], 14))

# ---- Clip 4 (EP01-S2-C, 28s gốc) → 3 prompt (đám cưới / xưởng có đèn / xưởng 2029)
CLIPS.append(("EP01-S2-C1", 8, ["CHAR-NICOLE", "CHAR-ADRIAN", "LOC-BEL-AIR-GARDEN"], {},
    "quiet room tone, no music; both lines are Nicole's inner voice as voice-over — nobody's lips move with them.", f"{FLASH} " + WED_STAGE, [
    "[0-3s] Close-up: Nicole in the left half of the frame smiling up toward frame RIGHT at Adrian, white roses soft behind; her empty hand lowers. Voice-over, Nicole, low and exact: \"Last time, I gave him Grandma's shears.\"",
    "[3-7s] Medium close-up: Adrian in the right half of the frame smiling down at his closed hand held at his chest. Voice-over, Nicole: \"A few days later, I couldn't finish a single design.\" Adrian stays silent.",
], 7))
ATELIER_LAMP = (
    f"{FLASH} The atelier at night under warm pendant lamps. Nicole sits alone at the drafting table, which is always on the LEFT of the frame; the glass front door is in the background on the RIGHT. "
    "Torn sketches cover the floor around her. She stays seated."
)
CLIPS.append(("EP01-S2-C2", 15, ["CHAR-NICOLE@everyday", "CHAR-ADRIAN@studio", "LOC-CARTER-ATELIER"], {"CHAR-ADRIAN@studio": ROLES["CHAR-ADRIAN@photo"]},
    "a pencil scratching then silence, a low room tone; Nicole's lines are inner voice-over — her lips stay closed.", ATELIER_LAMP, [
    "[0-4s] Medium shot, high from just inside the glass door: Nicole at the drafting table in the left half of the frame, pencil on a sketch; the pencil stops mid-line, starts again, and stops again.",
    "[4-9s] Insert filling the frame: a glossy magazine cover lying on the table in the lamplight — Adrian smiling as he holds up an ivory one-shouldered silk wedding gown with one sleeve folded like a wing, under the words \"THE BRIDE — BY ADRIAN VALE\"; Nicole soft beyond it. Voice-over, Nicole, flat: \"He passed off my work as his own.\"",
    "[9-14s] Medium close-up, from the back corner by the cloth shelves: Nicole in the left half of the frame, lamplight on her face, looks down at the cover and lays the pencil flat on the sketch. Voice-over, Nicole, flat and colder: \"I even signed my brand over to him. Then I found out about Brianna.\"",
], 14))
ATELIER_DAY = (
    f"{FLASH} The atelier in 2029 in flat grey daylight. The drafting table is always on the LEFT of the frame; the glass front door, lettered CARTER in large white capitals, is on the RIGHT. "
    "Nicole sits at the drafting table; Adrian stands beside her; the sign workman stays OUTSIDE the glass door and never comes in."
)
CLIPS.append(("EP01-S2-C3", 10, ["CHAR-NICOLE@everyday", "CHAR-ADRIAN@studio", "CHAR-WORKMAN", "LOC-CARTER-ATELIER"], {},
    "a pen scratching a signature, vinyl lettering peeling off glass, a low room tone; no music, no dialogue.", ATELIER_DAY, [
    "[0-3s] Medium shot, from the back corner by the cloth shelves: Nicole at the drafting table on the left signs transfer papers; Adrian standing beside her rests his hand on her shoulder; the lettered glass door behind them on the right.",
    "[3-6s] Medium shot, from the drafting table toward the door: outside the glass, the sign workman steps up with a scraper and peels the CARTER lettering off the glass.",
    "[6-9s] Insert: the bare glass door in grey daylight, Nicole soft at the drafting table in the left foreground.",
], 9))


def main(src, out):
    src, out = Path(src), Path(out)
    out.mkdir(parents=True, exist_ok=True)
    ref_src = src / f"{STEM}-reference-prompts.xlsx"
    if not ref_src.is_file():
        raise SystemExit(f"thiếu {ref_src}")
    ref_ids = {r[1] for r in openpyxl.load_workbook(ref_src, read_only=True).worksheets[0].iter_rows(values_only=True) if r[1]}
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "seedance"
    ws.append(["STT", "Clip ID", "Thời lượng", "ID reference", "Prompt Seedance"])
    lines = []
    for n, (cid, dur, refs, over, audio, stage, shots, hold) in enumerate(CLIPS, 1):
        missing = [r for r in refs if r not in ref_ids]
        if missing:
            raise SystemExit(f"{cid}: không có trong reference-prompts.xlsx: {missing}")
        if dur not in (4, 6, 8, 10, 15) or hold > dur - 1:
            raise SystemExit(f"{cid}: thời lượng {dur}s / giữ cuối từ {hold}s sai")
        head, text = prompt(n, refs, over, audio, stage, shots, dur, hold)
        ws.append([str(n), cid, str(dur), head, text])
        lines.append(f"===== {n}. {cid} ({dur}s)\n{head}\n\n{text}\n")
    notes = wb.create_sheet("Ghi chú")
    notes.append(["Mục", "Nội dung"])
    notes.append(["Nguồn", "IDEA 38, 4 clip đầu (EP01-S1-A, EP01-S2-A/B/C) viết lại cho Google Flow Omni (omi-1.2): mỗi prompt ≤15s, ≤5 cú máy, khóa vị trí trái/phải, bỏ chữ chồng lên hình."])
    notes.append(["Chữ chồng hình", "Đã bỏ: \"NOVEMBER 2031\" (đầu 1), \"APRIL 11, 2026\" (đầu 3), \"PREVIOUS LIFE\" (cảnh hồi tưởng) — thêm khi dựng."])
    wb.save(out / f"{STEM}-video-prompts.xlsx")
    shutil.copy2(ref_src, out / ref_src.name)
    (out / "PROMPTS.txt").write_text("\n".join(lines), encoding="utf-8")
    print(f"{len(CLIPS)} prompt → {out}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) != 3:
        raise SystemExit("cách dùng: python -I make_idea38_test.py <thư mục IDEA 38> <thư mục ra>")
    main(sys.argv[1], sys.argv[2])
