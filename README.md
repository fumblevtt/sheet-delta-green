# Delta Green sheet for FumbleVTT

> [!NOTE]
> This project was developed with AI coding assistants under human direction. Every change was
> reviewed and tested by the maintainer before release. It still comes without warranty; see
> [License](#license).

A [Delta Green](https://www.delta-green.com) agent sheet for [FumbleVTT](https://github.com/fumblevtt/fumble),
the self-hosted virtual tabletop. It follows the layout of the agent documentation sheet (DD Form 315) and rolls stats, skills, weapons and sanity checks directly from the sheet into the room's chat.

> [!NOTE]
> This is an unofficial, noncommercial fan creation. It is not published, approved or endorsed by
> Arc Dream Publishing or the Delta Green Partnership. See [Legal](#legal).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.webp">
  <img src="docs/preview-light.webp" alt="The Delta Green agent sheet in FumbleVTT">
</picture>

## Features

- The complete agent sheet: statistics, derived attributes, skills, bonds, motivations, weapons,
  wounds, gear and notes.
- Roll from the sheet. The chat shows the target, the result and whether it was a success,
  failure, critical or fumble.
- Failed skill rolls tick the skill's box automatically. One click improves all ticked skills.
- Sanity checks roll and subtract the loss, and flag losing 5 or more SAN and reaching the Breaking Point.
- Weapons roll attack, damage and lethality.
- Import characters exported from Roll20 with the _Roll20 Character Exporter/Importer_ extension.
- English and German.

## Installation

1. In your FumbleVTT room, open **Room management → Modules** (gamemasters and assistants).
2. Paste the link to this repository: `https://github.com/fumblevtt/sheet-delta-green`
3. Turn the module on. Players can now create Delta Green characters.

To update, click _Update_ next to the module. Characters are kept when you remove the module and
open again once you reinstall it.

## Using the sheet

- **Skills and stats:** click a skill or stat name to roll. Shift+click to pick a modifier of
  −40, −20, +20 or +40 first. A failed skill roll ticks the skill's box.
- **Improving skills:** _Improve checked skills_ rolls 1d4 for each ticked skill, adds it and clears
  the boxes.
- **Weapons:** the arrow next to _Skill %_ attacks, the one next to _Damage_ rolls the damage, and
  the one next to _Lethality %_ rolls lethality. A failed lethality roll shows its damage: the two
  d10 added, with 0 counting as 10.
- **Sanity:** click _Sanity Points (SAN)_ for a sanity check. Enter the loss on success and on
  failure, e.g. `0` and `1d6`. The loss is rolled and subtracted, and a fumble loses the maximum. The
  chat flags losing 5 or more at once and reaching the Breaking Point.
- **Import:** in FumbleVTT's Characters panel, choose _Import characters_ and pick a JSON file from
  FumbleVTT's own export or from the Roll20 exporter extension.

## Legal

Delta Green is a trademark of the Delta Green Partnership. The intellectual property known as Delta
Green is ™ and © the Delta Green Partnership. Do not sell this module or use it in commercial
products; see Arc Dream's [publishing guidelines](https://www.delta-green.com/publishing-guidelines/).

The MIT license covers this module's source code only. It does not cover the Delta Green name,
setting or sheet design, nor the bundled fonts and icons. [NOTICE.md](NOTICE.md) lists them with
their licenses.

## Development

Requires [Bun](https://bun.sh) and a local checkout of FumbleVTT for the SDK.

```sh
bun install
(cd ../fumble/packages/sdk && bun link)
bun link @fumblevtt/sdk
bun run dev        # rebuilds dist/ on save
```

When FumbleVTT runs in development mode, administrators can link this folder in **Room management →
Modules** instead of a GitHub link. Changes show up on reload.

`bun run build`, `bun run typecheck` and `bun test` check everything. The built files in `dist/`
are committed, because FumbleVTT installs the module straight from GitHub: run `bun run build` and
commit `dist/` before releasing. See the [module SDK](https://github.com/fumblevtt/fumble/blob/main/packages/sdk/README.md)
for how modules work.

## License

[MIT](LICENSE), for the source code. See [Legal](#legal).
