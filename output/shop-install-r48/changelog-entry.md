# MT03A01_L02_S07 — round 48: install the reviewed picture-book shop art (2026-12-30)

Source: user, "now add these images in the file". File2 only. Nothing staged, committed or pushed.

## Checklist

| # | page | change (verbatim) | status | proof |
|---|---|---|---|---|
| 1 | T1 toy-shop story | "now add these images in the file" | ✅ | Installed the six reviewed WebPs: shop, bag, teddy, ball, block and car. All six active files match the reviewed copies byte for byte; dimensions and transparency verified in `output/shop-install-r48/assets.json`. Actual-scene screenshots: `output/shop-install-r48/local-index.html-stocked.png` and `local-index.html-sold.png`. |

## How I read the point

Install the six candidates from `output/imagegen/toy-shop-review-20261230/` in the existing scene. The user approved these images after requesting a more interesting, uncluttered illustrated style and an evenly coloured bag front.

## Decisions

- Replaced only the six `assets/codex/ts_*.webp` files already referenced by the scene. Runtime canvases remain 1280×940, 340×380, 116×130 (three toys), and 130×130 (car). Shop remains displayed at 640×470 stage px. No new art generation or layout changes.
- Preserved previous artwork in `_archive_v1/shop_art_before_20261230r48/`; verified backup hashes before replacement. `output/shop-install-r48/installed.json` records old/new hashes. To undo the artwork replacement, restore those six files and regenerate asset sizes.
- Regenerated `ASSET_SIZES`; all 248 entries match their on-disk byte sizes. Both HTML entry files use cache revision `20261230r48` for app.js and style.css and remain byte-identical.
- Existing user changes to lesson logic, CSS, cover and documentation were preserved.

## Card diff

No card, maths, instructions or VO edits. Changed beyond the point: none

## EAR-CHECK

No audio files or cue changes. Scripted story playback ran muted while preserving its timing.

## Verification

- `node --check app.js` passed. app.js, style.css and card.json have zero bare LF; HTML pair is identical and uses LF.
- Four sequential story runs: both HTML entry files through `file://` and HTTP. Each loaded the new shop, completed stocking and sale, and transitioned out of the scene. Current scene has 81 toy elements and 39 remaining after sale; existing counts and movement were preserved.
- All 13 slides mounted in each run: 52 successful mounts, zero page errors and zero HTTP 4xx. See `output/shop-install-r48/qa.json` and `verify.cjs`.
- Read actual stocked/sold screenshots by eye: shelf alignment, number legibility and the plain bag front checked. All six assets retain real alpha and original dimensions.
- Initial parallel-tab timing capture missed a brief stocking state; reran the four captures sequentially, which passed. No production change was needed for the capture issue.

Limits: scripted, muted, headless Chrome at 1333×750. No physical-device play-through, listening review or full answer-path regression in this asset replacement round.

## Observations: noticed, NOT changed

None.

---

