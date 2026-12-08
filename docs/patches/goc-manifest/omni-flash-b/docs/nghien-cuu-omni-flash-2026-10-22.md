# Tìm hiểu Omni Flash (2026-10-22)

Một agent tìm trên web và viết báo cáo này. Phần tóm tắt tiếng Việt do Claude viết. Mọi nhận định đều kèm nguồn; nguồn của bên thứ ba chưa được kiểm chứng.

## Tóm tắt

- **"Omni Flash" là Gemini Omni Flash của Google.** Chủ dự án dùng nó qua **Google Flow**, ở chế độ Ingredients, với tối đa 7 ảnh.
- **Trong Flow, ảnh được gắn khi gõ `@` rồi chọn ảnh từ danh sách**, khi đó ảnh hiện thành một "chip". Nếu dán chữ `@CHAR-…` dưới dạng văn bản thường, chưa chắc model biết chữ đó là ảnh nào. Model có thể chỉ đoán theo thứ tự tải hoặc theo mô tả. Đây là câu hỏi quan trọng nhất, có thể giải thích việc nhầm mặt giữa các nhân vật nam.
- Tên thẻ dán dưới dạng chữ (`CHAR-MARCUS-BLACK-SHIRT-STUDIO`) cũng đưa chữ quần áo vào prompt.
- **Khuyến nghị chung** (từ vendor và tester, chưa có tài liệu chính thức):
  - giữ ≤ 3 người được theo dõi trong một khung;
  - ghi rõ ảnh là tham chiếu nhận dạng, không phải khung hình;
  - nêu số người theo cách khẳng định ("exactly one man and one woman") thay vì chỉ dùng câu phủ định;
  - ảnh tham chiếu nhiều panel có thể bị chép thành hai người.
- **Không nguồn nào nói về cửa, xe, hay người ngoài khung.** Những phần đó vẫn phải tự thử.

## Báo cáo gốc (tiếng Anh)

Labels: [OFF] = official Google; [REPO] = GitHub/API wrapper docs; [VEND] = vendor/third-party guide (mostly untested claims); [TEST] = third-party hands-on test (small samples); [REL] = a related model, not Omni.

### What the model is (confidence: high)

"Omni Flash" is **Google DeepMind's Gemini Omni Flash**.

- Announced at I/O on 19 May 2026; version **1.1** released 27 Aug 2026.
- API IDs: `gemini-omni-flash-preview` and `gemini-omni-1.1-flash`.
- Available in the Gemini app, **Google Flow** and YouTube Shorts. Clips are up to 10 s, with audio.
- Sources [OFF]:
  - https://blog.google/innovation-and-ai/technology/ai/google-io-2026-all-our-announcements/
  - https://ai.google.dev/gemini-api/docs/omni
  - https://deepmind.google/models/model-cards/gemini-omni-flash/

"Up to 7 references" matches **Flow → Ingredients mode → Omni 1.1 Flash**:

- In Flow, reference-to-video takes 7 image slots.
- A Flow "Character" (1–2 images + a voice) uses slots from the same 7. [REPO]
  - https://useapi.net/docs/api-google-flow-v1/post-google-flow-videos
  - https://github.com/useapi/google-flow-api/tree/main/omni-flash
- The Gemini app allows 5 images. [OFF tweet, linked from https://github.com/cnemri/awesome-gemini-omni]

### 1. How reference images bind to the text

**API (official syntax):**

- Positional tags `<IMAGE_REF_N>` / `<VIDEO_REF_N>` (0-based), plus `<FIRST_FRAME>` / `<LAST_FRAME>`.
- Complex prompts can open with a declaration header such as `[# References <IMAGE_REF_0>@Image1 ...]`.
- Official multi-person example: "Starting with woman <IMAGE_REF_0>, she is holding <IMAGE_REF_1> … Then we see the man <IMAGE_REF_2> holding <IMAGE_REF_3>".
- Recommended closing line: the images are references and "should not be used as literal initial frames".
- Sources: [OFF] ai.google.dev/gemini-api/docs/omni; [REPO] https://raw.githubusercontent.com/google-gemini/gemini-skills/main/skills/gemini-omni-flash-api/SKILL.md

**Flow UI:**

- Type `@` and pick an uploaded asset or Character **by name**.
- The prompt "should complement, not contradict, your visual inputs".
- Sources [OFF]: https://support.google.com/flow/answer/16894016, https://support.google.com/flow/answer/16353334

**Without tags:** the model infers roles from order and description. Vendors say this becomes ambiguous beyond two or three inputs. [VEND]

- https://runware.ai/docs/models/google-gemini-omni-flash-1-1/guides/reference-driven-video
- https://morphic.com/resources/how-to/gemini-omni-flash-1-1-guide

**Unknown:** no public source says whether a pasted plain-text `@CHAR-…` string is bound to an image, or how Flow passes a chip to the model (as a name or as IMAGE_REF_N).

### 2. Several characters at once (confidence: low–medium)

- Official model card: "maintaining complete consistency throughout edits, generating scenes with complex motion, or rendering perfectly accurate text remains a challenge". [OFF]
- Four or more tracked subjects "merge or drift"; keep ≤3. [VEND] morphic
- In one test, two of four tracked objects merged. [TEST] https://www.jxp.com/gemini-omni/blog/gemini-omni-review
- Two people in one frame "often drops sync or misattributes dialogue". [TEST] https://invideo.io/blog/gemini-omni-flash-review/
- Naming which reference is which prevents blending identities. Waist-up framing on a neutral background gives the cleanest lock. [VEND] runware
- Flow tips [OFF]:
  - use a plain background for subject references;
  - keep location references free of people;
  - keep a consistent look and feel across ingredient images.
- Two characters that blend drift toward an average face, and outfits move between them. Suggested fixes:
  - one named sheet per character;
  - distinct wardrobe colours;
  - a positive count ("Show one Jerry and one Lucy").
  
  [VEND/REL, untested] https://higgsfield.ai/blog/two-characters-one-scene-ai-video
- Similar clothing and viewpoint changes remain challenging (LTX). [REL research] https://arxiv.org/abs/2609.18393

### 3. Duplicated and extra people (confidence: low)

- A multi-view sheet may be copied literally, so the same character appears twice. Fix: state that sheets carry identity only. [VEND/REL] higgsfield
- Negative instructions only partly work: "no text" still gave a caption in 1 of 3 runs. [TEST] jxp
- Flow: location references should contain no people. [OFF]

### 4. Hard cuts inside one generation

- Multiple shots are the default. "single continuous shot" / "No scene cuts" force one shot. [OFF]
- Timecodes are supported (`[0-3s] …`), as is "After 2s cut to a new scene with the same characters". [OFF]
- Consistency is rated 3/5 over 4+ shots; drift expected after shot 4. [TEST/VEND] https://geminiomniprompts.org/guide/
- Time ranges are budgets, not frame-accurate cuts. [VEND] morphic
- **Extend** adds 10 s per step, up to 40 s, using the end of the clip as context. [OFF]
- In Flow, start/end frames cannot be combined with references. [REPO] useapi

### 5. Prompt length and structure

- "The more detail you add, the more control you'll have", but "you don't have to be as prescriptive" (compared with Veo). [OFF] https://deepmind.google/models/gemini-omni/prompt-guide/
- "Overly descriptive prompts can lead to unintended changes" (said for edits). [OFF]
- Testers report 30–80 words works best. [TEST, secondhand] https://promptslove.com/blog/gemini-omni-1-1-flash-review/
- Hard cap: 20,000 characters. [VEND]
- Lens specs may render as on-screen text, so describe camera moves as actions. [VEND] https://help.scenario.com/articles/5851558176-the-gemini-omni-family-the-essentials

### 6. Doors, vehicles, hands, text

- Text: spell out exactly what should appear. [OFF]
- Grips were fine in tests; a key press happened without a finger touching it. [TEST]
- Object physics works about 50/50. [TEST] invideo
- **No Omni-specific reports on doors or vehicles.**

### 7. Failure catalogues

- **OnlyShot**: Seedance/Jimeng, 17 failure modes. Reusable items:
  - a reference-completeness check;
  - explicit character naming;
  - a length cap.
  
  https://github.com/a-cat-with-carrots/onlyshot-ai-short-drama-skill
- **jxp**: 22-test Omni review. [TEST]
- **geminiomniprompts.org/guide**: Omni failure-mode page. [VEND]
- **heyuan110**: Seedance 2.0 failure table (one job per reference; one camera move per shot). [REL] https://www.heyuan110.com/posts/ai/2026-07-11-seedance-2-prompt-guide/
- **google-gemini/gemini-skills**: gemini-omni-flash-api SKILL.md, the official prompt rules.
- **awesome-gemini-omni**: curated links.
- **FailureAtlas** (arXiv 2509.21995): a probing method for finding failure modes.

### Our practice vs recommended

| Ours | Recommended / evidence | Verdict |
|---|---|---|
| @CHAR-/@LOC-/@PROP- tags written as text | Flow binds through a picked @-chip; the API binds by position | **Test** whether the tags become chips; remove wardrobe words from tag names |
| REFERENCES block: tag + name + man/woman | Matches the official "woman <IMAGE_REF_0>" pattern | **Keep**; add "references are identity only, not frames or panels" |
| No clothing or hair words | Vendors suggest a short differentiator that matches the image | **Test** a 3–5 word differentiator for look-alikes |
| 5–8 panel sheets | Plain background, waist-up, front + profiles; panels may be duplicated | **Test** against a 1–2 panel crop |
| Up to 7 references | ≤3 tracked people is safer | **Keep** the limit; cap on-screen people at 3 |
| 2–3 hard cuts of 2.5–4.5 s | Timecodes supported; drift grows with the number of shots | **Keep**; consider `[0-3s]` brackets |
| SETTING names everyone in the segment | Naming people not in a shot may pull them into it | **Test** |
| "Only X is in this shot" | Negatives are weak; positive counts are advised | **Change**: add "exactly one man, one woman" |
| "the man out of frame" | No evidence | **Test** against omitting him |
| No last-frame chaining | Chaining compounds drift; Extend exists | **Keep** |
| ~4,000-character prompts | Testers: 30–100 words; official: don't over-prescribe | **Test** a compact version |

### Suggested experiments

1. **Binding:** plain-text tags vs. Flow @-chips vs. a positional header, on two look-alike men.
2. **Sheet format:** multi-panel vs. one waist-up front image vs. front + profile.
3. **Differentiator:** none vs. one cue per person that matches the image.
4. **Length:** current prompt vs. a ~120-word timecoded prompt.
5. **Absent people:** "the man out of frame" vs. omitting him vs. "a voice off-screen".
