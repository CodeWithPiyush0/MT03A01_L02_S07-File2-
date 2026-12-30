# codex.md: art for MT03A01_L02_S07

This is the brief for Codex, or any image model, to paint the art for this lesson.
It matches the build of 2026-12-13 (round 17), plus the round-39 pictures below (2026-12-24; the toy shop's sizes as of round 40).

## Round 47: the cover no longer uses a picture

**Why.** The Lead said the chalkboard cover felt like a classroom; the cover should feel like a game the child wants to play, without clutter. The cover is now **drawn in code** from art the lesson already has: a sky with slow sun rays and clouds, the game pages' sum panel with its number tiles (586 − 234 and "? ? ?"), the lesson's three blocks (`assets/pv_flat_matched.webp`, `assets/pv_rod11.webp`, `assets/pv_cube10.webp`) floating on the left, and the rocket (`assets/codex/rk_rocket_lit.webp`) hovering on the right.

**So nothing new is needed for the cover.** `assets/codex/cover_board.webp` (round 12, row 1 below) is no longer used; the section "The cover (the first screen)" below is kept only as a record. Do not paint a new cover background unless a later round asks for one.

## Round 39: the toy shop (T1) and the space can (P6), new and optional

**Why.** T1 now opens on its story told as a picture, a toy shop, instead of a line of text. P6's blue fuel cans were hard to see against the blue sky of space. Both are **drawn in CSS for now** (the user: "if u need new assets add it in the codex file, but for now create it using css"). Each picture below replaces its CSS stand-in as soon as it is in `ASSET_SIZES` (see "After adding the files"). Until then the CSS version stays, so any subset works.

**Round 40 changed the toy shop's sizes.** The scene now fills the whole card, so the shop, the bag and the toys are bigger, and the shop holds 18 toys (3 rows of 6) instead of 24. The sun and the two little icons on the sign are gone. The sizes, coordinates and guide pictures below are the round-40 ones.

| # | File (exact path) | File size (px) | Shown at (px) | What it is | Guide picture |
|---|---|---|---|---|---|
| 1 | `assets/codex/ts_shop.webp` | 1280 × 940 | 640 × 470 | The toy shop's front: a sign board on top, a red-and-white striped awning with a scalloped edge, a warm wall, and a big wooden-framed window with **two empty shelves** (the third row of toys stands on the window's bottom frame) | `codex_guides/ts_shop_guide.png` |
| 2 | `assets/codex/ts_bag.webp` | 340 × 380 | 170 × 190 | A paper shopping bag with a rope handle, seen from the front | `codex_guides/ts_bag_guide.png` |
| 3 | `assets/codex/ts_teddy.webp` | 116 × 130 | 58 × 65 | A small brown teddy bear, sitting, facing us | none: the shape is free |
| 4 | `assets/codex/ts_ball.webp` | 116 × 130 | 58 × 65 | A beach ball (red, white, yellow), resting at the bottom of the canvas | none |
| 5 | `assets/codex/ts_block.webp` | 116 × 130 | 58 × 65 | A toy building block, a cube with a star on its face (**no letter or number**), resting at the bottom | none |
| 6 | `assets/codex/ts_car.webp` | 130 × 130 | 65 × 65 | A little toy car, side view, facing right, wheels at the bottom | none |
| 7 | `assets/codex/rk_can_space.webp` | 240 × 300 | 120 × 150 | **The same fuel can as `rk_can.webp`**, with a warm orange body (about `#FF8A1F`, darker orange edge). It is used on P6 only. | `codex_guides/rk_can_guide.png` |

All seven have a transparent background.

**What stays drawn by the page** (don't paint these):
- the sky, clouds, hill and pavement behind the shop;
- the numbers (on the sign's plate and on the bag's label);
- the plate and the label themselves;
- the "?" bubble;
- every movement: the scene fading in, the shop rising, the awning unrolling, the sign coming down, the toys coming onto the shelves and flying into the bag, the numbers' digits gliding into the sum.

Rules for the shop (see `codex_guides/ts_shop_guide.png`; the coordinates below are in file px):
- **Keep the stand-in's layout,** because the page puts the toys and the plate on it by these numbers:
  - the sign board across x 340–940, y 0–156;
  - the awning across the full width, y about 132–296;
  - the window's inside (the shelves' space) at x 132–1148, y 364–884.
- **Where the toys stand:** the two shelves' top faces at y 514 and 698, and the window's bottom edge at y 884 for the third row. Each runs the full width of the window's inside. The page stands 6 toys in each row, centred about 169 px apart from x 217, so keep the shelves empty and their tops level.
- **The sign:**
  - keep its middle plain where the page puts the number plate (x 450–830, y 22–134);
  - write no shop name, letters or numbers on it.
- The shop's bottom edge stands on the page's pavement: no ground, shadow or sky in the picture.

Rules for the bag (see `codex_guides/ts_bag_guide.png`):
- Keep its front plain where the page puts the label: x 40–300, y 172–316.
- The toys drop in at its top opening, about x 170, y 124, so give it an open top.

Rules for the toys:
- **They stand on a shelf,** so draw each one sitting on the bottom edge of its canvas, centred, filling most of it.
- They fly into the bag, turning a little, so each must be one whole shape.
- Cheerful colours, as in the stand-in: the page shows 18 at once on light-cream shelves.
- No faces on anything but the teddy.

Rules for the space can:
- Everything as `rk_can.webp` (the outline, the cap, the plain number zone at centre (122, 172), about 156 × 84), only the body is orange.
- The page writes the number in white with a brown outline, so keep the number zone an even orange.
- The page adds a soft light around the can. The right answer still turns to `rk_can_ok.webp` (green).

## The bot stays drawn in code (round 17)

**Don't make any picture for the bot.** In rounds 13 to 16 its body shell and 8 parts were made as pictures. They matched the drawing so closely that a child would see no difference, and their stretched joins showed faintly, so round 17 removed them and their guides: `vb_body`, `vb_jet`, `vb_arm`, `vb_antenna`, `vb_antenna_on`, `vb_slot`, `vb_screen`, `vb_screen_on` and `vb_meter`. The whole bot (shell, screen, eyes, antenna, arms, jet boots and flames, head slot, battery meter and floor shadow) is drawn in CSS again.

The page would still use any of those files if one were added back, so don't make them.

The power cells the child taps (`vb_cell`, `vb_cell_ok`) are not part of the bot. They stay in use.

**Status (round 17): all 8 round-12 pictures below were delivered; 7 are in use.** `vb_body` was removed in round 17, because the bot is drawn in code again (see above). Nothing more is needed. The pictures matched their guides, so the page needed no adjustment for any of them. Since round 13, the page also stands a boy (`assets/cover25/boy.webp`, from the round-9 cover) at the right edge of the cover, so **keep that file**.

## Round 12: the 8 pictures (delivered)

| # | File (exact path) | For | Guide picture |
|---|---|---|---|
| 1 | `assets/codex/cover_board.webp` | the cover: a wall with a big empty chalkboard | `codex_guides/cover_board_guide.png` |
| 2 | `assets/codex/rk_rocket.webp` | the rocket (P4–P6) | `codex_guides/rk_rocket_guide.png` |
| 3 | `assets/codex/rk_rocket_lit.webp` | the same rocket, its lights on once fuelled | the same guide |
| 4 | `assets/codex/rk_can.webp` | the fuel can (P4–P6) | `codex_guides/rk_can_guide.png` |
| 5 | `assets/codex/rk_can_ok.webp` | the same can, green (the right answer) | the same guide |
| 6 | `assets/codex/vb_cell.webp` | the power-cell answer card (G1–G3) | `codex_guides/vb_cell_guide.png` |
| 7 | `assets/codex/vb_cell_ok.webp` | the same cell, green (the right answer) | the same guide |
| 8 | `assets/codex/vb_body.webp` | **removed in round 17**: the bot is drawn in code again | (guide removed) |

Each guide picture in `codex_guides/` is the shape the page draws now, at the exact file size, with the areas the page needs marked. Give it to the image model with the text below. Paint the same outline, but nicer. The guides are only for making the art; the lesson never loads them.

**Why these were not in the earlier brief.** The bot, the rocket, the fuel cans and the power cells were drawn in code, because parts of them move or change: the flame, Swiftie's face in the window, the numbers, the bot's eyes, screen and battery meter, and the green "right answer" look. Round 12 splits each one into two layers:

- **Your picture is the body.**
- **The moving parts stay in code, drawn on top of it.**

So the page is ready for these pictures now.

**Every picture is optional.** Until a file exists, its drawn stand-in stays, so the lesson works with any subset of the 8. A missing `_lit` or `_ok` file only means that change is not shown.

**`assets/codex/cover_scene.webp` (round 9) is no longer used**: the cover is no longer the classroom with the two children. It can be deleted, and so can `assets/cover25/girl.webp` and `room.webp`. Keep `assets/cover25/boy.webp`, because round 13 uses him on the cover. **Don't make `cover_bg.webp` (round 8) or `cover_space.webp` (round 7)** either.

**Status of the earlier pictures: all 12 from round 11 are delivered and in use** (the workshop and the 11 rocket-scene files). Notes from fitting them:

- `rk_pad`, `rk_skydock`, `rk_station`:
  - Their decks are drawn a little from above, so the page lifts each picture until the middle of its top face is under the rocket.
  - If one is redrawn, keep the deck at the same height in the picture: the top face from about row 72–90 to row 120–137 of the file.
- `rk_pad` (round 12): the launch pad and the tower now stand lower, on the near grass, with a soft shadow under them, so they no longer look as if they float. A redraw needs nothing new.
- `rk_tower`: the lattice came out thin (about 21 px of the 92 px file), so the page shows it twice as wide. A redraw could fill more of the width.
- `rk_earth`:
  - Its bottom edge is ocean `#1A71C3` (not `#2E7BD6`), with some land touching it.
  - The page now uses that colour below it and fades the picture's lower edge, so nothing more is needed.
- `rk_ground`: its bottom edge is `#428A19`; the page uses that colour below it.

## What to make

Save each picture as a WebP at the exact path and size given.
The page stretches every image to the box it is given, so keep the exact aspect ratio.
The sizes are 2× the box, so the art stays sharp on tablets.

### The cover (the first screen) - not used since round 47 (see the top)

| File (exact path) | File size (px) | Shown at (px) | What it is |
|---|---|---|---|
| `assets/codex/cover_board.webp` | 2426 × 1260 | 1213 × 630 (the whole cover card) | A warm, plain wall with one big, empty green chalkboard in a wooden frame and a chalk tray under it, seen straight on. |

The voice on the cover says: "today we will learn to subtract 3-digit numbers by writing them one under the other".

The cover acts that out. While Swiftie speaks, the page writes **452 − 128** on the board:

1. side by side;
2. then one under the other, column by column (since round 13, with no column headings);
3. then it borrows from the tens and writes the answer **324**.

So the board is the whole picture: no children, no blocks, no table. The page adds the boy itself (round 13). Use `codex_guides/cover_board_guide.png` for the positions. Rules for it (in file px; the shown size is half):

- **The picture is opaque**, a full backdrop.
- **The title strip:** y 0–236 is plain wall. The title is written there, so keep it calm and light.
- **The board:**
  - The frame's outer edge is x 512–1914, y 244–960. Make the frame warm honey-brown wood, about 28 px wide.
  - The green writing face is x 540–1886, y 272–932.
  - **Keep the face empty**: no chalk writing, numbers, letters or drawings. It may have a soft, slightly uneven chalkboard texture, with a few very faint smudges near the corners only.
  - Use a calm mid green around `#2F5E48` to `#3C6B53`, so the white lines and the coloured digit boxes stand out.
- **The chalk tray:** a wooden ledge under the board, about x 580–1846, y 948–980. A couple of chalk sticks and a duster lying on it are fine.
- **The wall:**
  - Warm cream to peach, like File1's cover: about `#FFF4E2` at the top to `#F3D9B2` at the bottom.
  - It may have a very faint texture, or a soft shadow under the board. Nothing else on it.
- **Keep plain:**
  - the bottom-left corner (x 0–500, y 760–1260), where Swiftie stands;
  - the bottom-right corner (x 1790–2426, y 680–1260), where the page puts the boy (round 13);
  - the bottom middle, around (1212, 1096) with a radius of 140, where the round Play button sits.
- **Don't paint** people, blocks, numbers, letters, writing, a robot or a rocket.

### The rocket and the fuel cans (P4–P6)

All of these have a transparent background.

| File (exact path) | File size (px) | Shown at (px) | What it is |
|---|---|---|---|
| `assets/codex/rk_rocket.webp` | 440 × 840 | 220 × 420 | A friendly cartoon rocket standing upright: a white body, a red nose cone, two red fins, a round window and a short nozzle at the bottom. |
| `assets/codex/rk_rocket_lit.webp` | 440 × 840 | 220 × 420 | **The same picture** with its lights on: a glowing yellow band around the body and glowing light-blue portholes. Everything else is identical, pixel for pixel, because the page fades from one to the other. |
| `assets/codex/rk_can.webp` | 240 × 300 | 120 × 150 | A rounded blue fuel can (jerrycan / canister): a dark cap on top and a wide blue body. |
| `assets/codex/rk_can_ok.webp` | 240 × 300 | 120 × 150 | **The same can** with a green body (`#2BCB5A`, darker green edge). It shows on the right answer. |

Rules for the rocket (see `codex_guides/rk_rocket_guide.png`):

- Keep the stand-in's outline and positions, because the page places things on the rocket by these numbers:
  - nose tip at the top centre (x 220, y about 24);
  - fins from about y 496 to y 708;
  - the nozzle's bottom at about y 716.
- **The window:**
  - Centre (220, 296), radius 80 for the glass, with a dark rim around it.
  - Paint the glass a plain light blue (`#BFE6FF`). Swiftie's face is put in it, and a highlight is drawn over it.
- **The fuel inlet spot** at (220, 412) can stay plain body. The cans fly to it; a small hatch is fine but not needed.
- **No flame or smoke:** the page draws the flame under the nozzle and animates it.
- The rocket stands upright and straight, seen from the side, with no tilt and no shadow under it. The pad's shadow is drawn by the page.

Rules for the can (see `codex_guides/rk_can_guide.png`):

- **The number zone:** centre (122, 172), about 156 × 84. The page writes a big white number with a dark-blue outline there, so keep that area a plain, even blue.
- Keep the can's outline like the stand-in: the cap at x about 80–160 and y 8–48, the body at x about 20–220 and y 56–288.
- A soft highlight on the left edge is fine.

### The power cells (G1–G3)

All of these have a transparent background.

| File (exact path) | File size (px) | Shown at (px) | What it is |
|---|---|---|---|
| `assets/codex/vb_cell.webp` | 432 × 192 | 216 × 96 | A power cell (battery) lying on its side: a rounded rectangle body with a small terminal nub on its right end. Light body, blue-grey edge. |
| `assets/codex/vb_cell_ok.webp` | 432 × 192 | 216 × 96 | **The same cell** in green: a pale green body and a green edge (`#00B132`). It shows on the right answer. |

Rules for the cell (see `codex_guides/vb_cell_guide.png`):

- **The body** is x 0–400 of the file: the card the child taps. **The terminal nub** is x 400–422, y 60–132.
- **The number zone:** centre (200, 96), about 240 × 96. The page writes the answer in dark blue (`#1F3B66`) there, so keep it light and plain.
- **No label plate or inner box** behind the number (round 20, point 9: "place the numbers directly inside the battery boxes: remove the box inside the battery image"). The body is one plain light fill from edge to edge. The plate in the round-11 picture was painted over in round 20 (tools: the body's own colours, blended across).
- Don't paint a lightning bolt, plus/minus signs or any text.

The bot itself is drawn in code (see the top). Don't make a picture for it.

### The workshop (G1–G4 and P1–P3: the bot pages)

Delivered in round 11 and in use.

| File (exact path) | File size (px) | Shown at (px) | What it is |
|---|---|---|---|
| `assets/codex/bg_workshop.webp` | 2666 × 1500 | 1333 × 750 (the whole stage) | A calm, minimal robot workshop seen straight on: a soft pale-blue wall, perhaps a faint pegboard or a few small shelves near the edges, and a quiet floor along the bottom. |

This file is **opaque**, a full backdrop. Rules for it:

- **Keep the middle empty.** The table, the bot, the cards and the keypad cover almost the whole stage, with the table running from about x 420 to the right edge and nearly top to bottom. Put any detail only in the outer 8% at the left and right, and keep it very faint.
- Keep the top strip of the wall clearly lighter than the blue instruction panel (`#CBE8FF`), so the panel stands out when it is open.
- The top-left corner (about 180 × 170 px of the shown size) sits behind Swiftie's circle, so keep it plain.
- The floor is the bottom 64 px of the shown size (128 px in the file). Give it a flat colour close to `#C4D3E4`; on tall screens, the area below the stage is filled with that colour.
- Colours: the wall goes from `#F8FBFF` at the top to `#E4ECF6` at the bottom. Keep the contrast low throughout, so the blue, green and orange blocks stay the strongest thing on screen.
- Nothing that looks like a number, a block, a battery or a robot. The page draws those, and the child must not confuse them with the background.

### The rocket scenes (P4–P6)

Delivered in round 11 and in use. All of these have a transparent background.

| File (exact path) | File size (px) | Shown at (px) | What it is |
|---|---|---|---|
| `assets/codex/rk_ground.webp` | 2666 × 460 | 1333 × 230 | A green grassy launch field seen from the side, with a few bushes and a pale city skyline on its right half. The top edge is a soft hill line, and it runs full width. **It is also drawn mirrored on both sides** (to fill wide screens), so its left and right edges must look natural when mirrored. |
| `assets/codex/rk_tower.webp` | 92 × 840 | 46 × 420 | A tall, thin red-and-white launch tower (lattice), standing on its base. |
| `assets/codex/rk_pad.webp` | 660 × 300 | 330 × 150 | A grey launch pad on two legs, with yellow edge stripes, seen from the side. |
| `assets/codex/rk_cloudsea.webp` | 2826 × 420 | 1413 × 210 | A sea of fluffy white clouds seen from the side. The bottom is solid white (pure `#FFFFFF`, because it joins a white fill below it), and the top is bumpy. It runs full width. |
| `assets/codex/rk_skydock.webp` | 660 × 280 | 330 × 140 | A small floating landing platform resting on the clouds: a metal deck with landing lights. The rocket lands on its flat top. |
| `assets/codex/rk_station.webp` | 700 × 280 | 350 × 140 | A small friendly space-station platform with a flat deck on top for the rocket to land on, plus solar panels. |
| `assets/codex/rk_earth.webp` | 3466 × 640 | 1733 × 320 | The curve of the Earth seen from space: blue ocean, green land, and a thin light-blue glow along the top edge. The top edge is the arc. The bottom is ocean blue close to `#2E7BD6` (it joins a fill of that colour). |
| `assets/codex/rk_planet_ring.webp` | 460 × 460 | 230 × 230 | An orange planet with a cream ring, fitted inside the square. It is seen only in deep space (P6). |
| `assets/codex/rk_planet_small.webp` | 240 × 240 | 120 × 120 | A small purple planet or moon with soft craters, round and inside the square. |
| `assets/codex/rk_nebula.webp` | 1240 × 640 | 620 × 320 | A soft pink-violet space nebula with a few sparkles, faded at all edges. This one has no stand-in, so it appears only once this file exists. |

`rk_cloud_a.webp` and `rk_cloud_b.webp` from an earlier brief are **no longer needed**, because round 4 removed the drifting clouds. Don't make them.

## Style (all files)

- Flat-vector children's-book style, matching the rest of the lesson: clean shapes, soft gradients, a light inner shadow, and no hard black outlines.
- Bright, friendly colours for 8-year-olds:
  - daytime sky colours for the ground, tower, pad and clouds;
  - deep-space colours for the Earth, planets, nebula and station;
  - the quietest colours of all for the workshop.
- **No red as a warning colour**: the lesson never uses red for "wrong". The rocket's red nose and fins and the tower's red lattice are fine.
- **The background must be really transparent** (alpha) in every file except two: no white, checkerboard or coloured backdrop. The workshop and the cover are the only opaque files.
- No text, letters, numbers, logos, flags or brand marks anywhere (the shop's sign included).
- No people or characters. Swiftie, the mascot, is drawn by the page itself.
- Nothing scary: no fire or explosions. The rocket's flame and the bot's jet flames stay animated in code.
- Keep each subject inside its canvas, so nothing is cut at the edges. The exceptions run edge to edge: the full-width strips (ground, cloud sea, Earth) and the workshop and cover backdrops.
- WebP, quality 85–90. Aim for under 250 KB each; the workshop and the cover can go up to 400 KB.

## Don't make these

These stay drawn in code because they move or change:

- **Bot pages:**
  - the whole bot: its shell, screen, eyes, antenna, arms, jet boots and flames, head slot, battery meter and floor shadow (round 17);
  - the numbers on the power cells, and the shards a wrong cell breaks into;
  - the blocks, the table, the keypad and the sparkles.
- **Cover:** everything written on the board (the digit boxes, the minus sign, the line, the column bands, the borrow marks and the answer), plus Swiftie, the boy and the sparkles.
- **Rocket:** the flame, Swiftie's face in the window, the numbers on the cans, the stars and the speed lines.
- **Written sums (all pages):** the digit boxes, the strike-through cuts, the new values above them and the flying "+10" chip.

## After adding the files (required)

From the project root, run:

```
node tools/gen_asset_sizes.js
```

The page uses a file only if it is listed in `ASSET_SIZES` inside `app.js`, and this command regenerates that list.
Then bump the `?v=` on `app.js` and `style.css` in `index.html` and in `MT03A01_L02_S07.html`, and check these in the browser:

- **Cover:**
  - the board picture fills the cover card, and the title sits on plain wall above it;
  - 452 − 128 is written inside the green face (not on the frame), and the answer row stays above the tray;
  - Swiftie, the boy and the Play button sit on plain areas.
- **G1–G3:**
  - the power cells show the picture, with the number in the middle of the body;
  - the right one turns to the green picture.
- **G1–G4, P1–P3:**
  - the bot is drawn in code, with no picture on any part of it;
  - the workshop wall shows behind the table and the bot, and nothing in it competes with the blocks;
  - on a tall window, the floor below the stage matches the picture's floor.
- **P4:**
  - the rocket stands on the pad, with the flame under its nozzle and Swiftie's face filling the window;
  - after the right can, the lit picture fades in;
  - the right can turns green, with its number still readable;
  - the ground meets the bottom of the screen and continues past both edges on a wide window;
  - the pad sits under the rocket.
- **P5:** the cloud sea hides the ground, and the dock sits on top of the clouds.
- **P6:** the Earth's arc rises from below, and the station sits under the rocket.
- **P6 (round 39, once `rk_can_space` is in):** the three cans are orange with the number readable, and the right one still turns green.
- **T1 (round 39, once any `ts_*` file is in):**
  - the shop's picture fills its place, the sign's plate sits on the plain middle of the board, and the 286 is readable on it;
  - the toys stand on the two shelves and the window's bottom edge, not floating and not sunk into them;
  - the toys sold vanish into the bag's top, and 152 sits on the bag's label.
