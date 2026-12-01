# AGENTS.md

This repository makes vertical animated story Shorts in the "egg-head" style (three.js + Canvas 2D + puppeteer frame capture) for several channels.

Before doing anything:

1. Read `SKILL.md` and follow it step by step. It holds the workflow, the rules and the known pitfalls.
2. Read the channel profile the user is working for: `kanallar/<kanal>/KANAL.md` (language, voices, settings, units, captions, title and description format, reference channel). It overrides `SKILL.md` where they differ. If the user names no channel, ask which one; a new channel starts from `kanallar/_sablon/` (`docs/YENI_KANAL.md`).
3. Read `docs/STIL_KITABI.md` and the report in `docs/analiz/` for whatever you are about to build.

- The most up-to-date sample is `stories/sandalye-meydan-okumasi/`. Copy it to start a new story; set `NAME` and `KANAL` in its `story.js`.
- Render on the user's own machine when possible: `bash scripts/render.sh <story> <mode>` (`docs/RENDER.md`).
- Measure before calling a picture "too dark" or "flat": `python tools/olc.py <video> kanallar/<kanal>/referans_olcum.json`.
- Ask before spending credits and before any public action (upload, schedule, comment, replacing a video).
- Approved work still to do is in `docs/YAPILACAKLAR.md`.
- Reply to the user in their language (usually Turkish). Never use em dashes in replies.
