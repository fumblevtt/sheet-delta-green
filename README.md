# sheet-delta-green

An unofficial, fan-made Delta Green agent documentation sheet (DD 315) module for
[fumblevtt](https://github.com/johannes-z/excali-vtt). Not affiliated with Arc Dream Publishing or the Delta Green
Partnership. See `NOTICE.md`.

## Develop

```sh
bun install
# link the SDK from a local fumblevtt checkout:
(cd ../fumblevtt/packages/sdk && bun link)
bun link @fumblevtt/sdk
bun run dev        # rebuilds dist/ on save
```

In a fumblevtt room (development mode, administrators), link this folder with the local folder
link instead of a GitHub link. Changes show up on reload.

`bun run build`, `bun run typecheck` and `bun test` check everything.

## Install in fumblevtt

Paste this repository's GitHub link into the room's Modules tab. The built files in `dist/` are
committed, so run `bun run build` and commit `dist/` before releasing.

## Using the sheet

- Click a skill or stat name to roll; Shift+click to pick a -40/-20/+20/+40 modifier first. A failed skill roll ticks its box.
- _Improve checked skills_ rolls 1d4 per ticked skill, adds it and clears the boxes.
- Weapons: the arrow next to Skill % attacks, next to Damage rolls the damage, next to Lethality % rolls lethality. A failed lethality roll shows its damage: the two d10 added, 0 counting as 10.
- Click _Sanity Points (SAN)_ for a sanity check: enter the loss on success and on failure, e.g. `0` and `1d6`. The loss is rolled and subtracted. A fumble loses the maximum. Losing 5 or more, or reaching the Breaking Point, is flagged in the chat.
