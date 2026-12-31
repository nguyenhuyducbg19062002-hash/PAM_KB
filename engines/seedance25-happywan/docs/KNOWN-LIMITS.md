# Known limits, kept for later

A record, not instructions. An entry is worked on only when it spoils a rendered clip; then note the film, the clip and what was seen.
Measured 2026-12-26 on reference images only (gpt-image-2, 1K, one generation per image). No video was rendered in these tests.

| Limit | What was seen | When it matters | Lead, not proven |
| --- | --- | --- | --- |
| A thing on one side of a body changes sides between views of one board | socks, a single antler, unequal claws; a drawer cabinet | the story turns on that side, or the clip cuts from front to back | one left/right frame in the prompt and only front + back + close views: 3 of 10 boards wrong for both checkers instead of 7 |
| Counted parts drift | 6 arms for 7, 13 legs for 10, 8 drawers for 6, 5 flames for 9 | the script or the picture counts them | small numbers in the design; let many be a mass |
| A look edit repeats the faults of its base, and a one-sided edit of a body not built like a person can land on the wrong side | in round 2, 3 of 6 right | a lasting wound or loss on one side | no fix found |
| Resting faces of people can come out alike across a cast, or set | some boards of every round | leads | none tested |
| Auto-approval checks nothing | every finished image is used | a broken image reaches the clips | when a clip shows it, remake that one image |
| A place with its own physics keeps some of ours | a bucket hung down where things fall up (before `world` existed) | the law is seen in the clip | `world` in `references.json`: tested on prompts, not yet on images or video |
| A film style other than photoreal | the prompts carry it everywhere | every film with `style` | not yet tested on images or video |

Evidence: `docs/history/CHARACTER_DESIGN_TRIAL_2026-12-26/` in the Seedance25-Pipeline repo. The rejected round-4 code is there too.
