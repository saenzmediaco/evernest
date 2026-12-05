# EverNest brand guidelines

**Family memories, kept for good.**

EverNest helps families keep photos, videos, milestones and stories for the people who come next. The brand should feel like a premium technology company: warm, calm and trustworthy, and never like a generic baby app.

Visual overview: https://claude.ai/artifact/WbvauNedF6Q1eXJji7KkbC

## 1. The symbol: "Rings"

Three open rings share one center. It reads as a nest seen from above and as the growth rings of a tree: generations gathered around one center.

- Each ring is left open, with the openings on one diagonal and alternating sides, the way twigs weave. There is always room for what comes next.
- Geometry, on a 64 × 64 grid:
  - Center (32, 32).
  - Radii 22, 15 and 8.
  - Openings point to −60°, 120° and −60°.
  - Every opening is the same length along the ring (336 / radius degrees).
- Stroke: 2.7 units with round ends.
- **Small version:** below about 24 px, use the two-ring version in `favicon/` (radii 21 and 10, stroke 4.6) so the mark stays crisp.

### How it was chosen

Three directions were developed and scored from 1 to 5 on memorability, scalability, emotional connection and distinctiveness:

| Direction | Idea | Score |
|---|---|---|
| **A · Rings (selected)** | A nest from above, tree rings, generations | **19 / 20** |
| B · Weave | A side-view nest of crossing arcs | 13 / 20: blurs when small, reads as a lotus |
| C · Loop | An infinity line, "forever" | 12 / 20: generic, close to well-known tech marks |

An earlier sketch, a small "e" resting in a curve, was set aside because it read as a smiley face.

### Do

- Use the files in this folder exactly as they are.
- Keep clear space around the logo equal to the gap between two rings × 2 (about a third of the symbol's width) on every side.
- Use one color per logo: forest, ivory, black or white.

### Don't

- Stretch, rotate, outline or add shadows.
- Use gradients.
- Put the logo on a busy photo without a solid panel behind it.
- Recolor the rings differently from one another.
- Redraw the wordmark in another font.

### Minimum sizes

| Logo | Smallest size |
|---|---|
| Symbol | 24 px wide (below that, use the two-ring favicon version) |
| Horizontal logo | 96 px wide on screen, 25 mm in print |
| Stacked logo | 64 px wide on screen, 18 mm in print |

## 2. Logo versions

| # | Version | File |
|---|---|---|
| 1 | Primary (stacked) | `logo/svg/evernest-stacked-light.svg` |
| 2 | Secondary (horizontal) | `logo/svg/evernest-horizontal-light.svg` |
| 3 | Standalone symbol | `logo/svg/evernest-symbol-light.svg` |
| 4 | App icon | `app-icon/app-icon.png` (1024 × 1024, iPhone) and `app-icon/android-*.png` |
| 5 | On light backgrounds | `*-light.svg` (forest #39473D) |
| 6 | On dark backgrounds | `*-dark.svg` (ivory #F5F1E9) |
| 7 | One color, black | `*-black.svg` |
| 8 | One color, white | `*-white.svg` |
| 9 | Favicon | `favicon/favicon.svg`, `favicon.ico`, `favicon-16/32/48/64/192/512.png`, `apple-touch-icon.png` |

- Each logo comes in two formats:
  - **SVG** in `logo/svg/`, for print and web.
  - **Transparent PNG** in `logo/png/`. Lockups are 2048 px wide; symbols are 1024 px.
- Each logo also has a sans version, with `-sans-` in the file name.
- The wordmark letters are converted to outlines, so the files need no fonts installed.

## 3. Wordmark

- **Primary:** *EverNest* in **Newsreader Medium**, a warm book serif. It feels like a printed heirloom. Use it for the logo, covers and big titles.
- **Alternate:** **Manrope Medium**. Use it for small, functional places, such as legal footers and tiny UI labels.
- Always write the name as **EverNest**: one word, with a capital E and a capital N.

## 4. Color

| Name | Hex | Use |
|---|---|---|
| Warm ivory | `#F5F1E9` | Backgrounds, paper, packaging |
| Deep forest | `#39473D` | Logo, buttons, headlines |
| Muted sage | `#899486` | Accents, highlights, the + button |
| Warm taupe | `#B7A997` | Secondary details, foil, linen |
| Soft charcoal | `#343632` | Body text, dark surfaces |
| White | `#FFFFFF` | Cards, photos |

### Supporting colors

- Nest mist `#DDE2D9`
- Linen `#ECE6DA`

### Kinds of moment

Soft natural tints, so the timeline is easy to scan:

| Kind | Color |
|---|---|
| Firsts | Honey `#E3C98F` |
| Growth | Sage `#AEB8A9` |
| Feeding | Clay `#D9B9A3` |
| Health | Sky `#AFBFC6` |
| Other | Heather `#C4B5BD` |

### Dark mode

- Background: night `#1E221F`
- Cards: `#272C28`
- Text: ivory
- Buttons and accent: pale sage `#C9D2C3`
- Logo: ivory

### Contrast

Body text on ivory (charcoal and `#62655E`) passes WCAG AA, and so does ivory on forest.

## 5. Typography

| Role | Typeface | Weight |
|---|---|---|
| Wordmark, titles, big numbers | Newsreader | Medium 500 |
| Quotes and handwritten notes | Newsreader | Italic 400 |
| Body text | Manrope | Medium 500 |
| Buttons and labels | Manrope | SemiBold 600 |

- Keep everything light: nothing heavier than 600.
- Both typefaces are free under the SIL Open Font License, including for commercial use. They are on Google Fonts.

## 6. In the phone app (`mobile/`)

- **Colors:** the "EverNest" scheme in `mobile/src/themes.ts`.
  - It is the default for every nest, with light and dark versions.
  - The older schemes are still available in Settings → Colors.
- **Fonts:** set in `mobile/src/theme.ts` (`fonts`) and loaded in `mobile/src/app/_layout.tsx`.
- **Logo component:** `mobile/src/components/Logo.tsx`.
  - Exports `Logo` (horizontal or stacked), `NestSymbol` (it switches to the two-ring version below 24 points) and `Wordmark`, all drawn as vectors.
  - Used on the sign-in screen, the first-time welcome screen, the nest pill on Home, and the bottom of Settings.
- **App icon, Android icons, splash screen and web favicon:** in `mobile/assets/`, configured in `mobile/app.json`.

## 7. Regenerating the files

`source/generate.py` draws every SVG from the geometry above. `source/render-png.js` turns them into PNGs.

To change the symbol:

1. Edit the numbers in `generate.py`.
2. Run `python3 branding/source/generate.py`. It needs `fonttools` and `uharfbuzz`, and the fonts installed in `mobile/`.
3. Render the PNGs again.
