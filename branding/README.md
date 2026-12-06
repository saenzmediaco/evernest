# EverNest brand guidelines

**Family memories, kept for good.**

Visual overview (palette, logo and font choices): https://claude.ai/artifact/YJwstLMnPJqRWuqns4B16e

## 1. The symbol: "Crossing ribbons"

A nest seen from the side, made of four thin curved ribbons. Each one tilts a little the other way, so they cross like woven strands. Four colors, one family, held together.

From top to bottom the ribbons are **Coral**, **Soft Coral**, **Memory Blue** and **Family Teal**.

### Geometry

The ribbons are drawn in `source/generate.py` (numbers also in `source/geometry.json`) and centred in a 100 × 100 box.

- Ribbon thickness is 4.2 units.
- Favicons and very small sizes use 6 units, so the ribbons stay visible.

### Do

- Use the files in this folder as they are.
- Keep clear space of about a quarter of the symbol's width on every side.
- Use the four colors in this order, or one single color for all four ribbons.

### Don't

- Add an egg, twigs, outlines, shadows or gradients.
- Change the order of the colors, or add other colors.
- Squash, stretch or rotate the symbol.

### Minimum sizes

| Logo | Smallest size |
|---|---|
| Symbol | 16 px |
| Horizontal logo | 110 px wide |
| Stacked logo | 64 px wide |

## 2. Logo versions

| # | Version | File |
|---|---|---|
| 1 | Primary (stacked) | `logo/svg/evernest-stacked-light.svg` |
| 2 | Secondary (horizontal) | `logo/svg/evernest-horizontal-light.svg` |
| 3 | Standalone symbol | `logo/svg/evernest-symbol-light.svg` |
| 4 | App icon | `app-icon/app-icon.png` (1024 × 1024, cream) and `app-icon/android-*.png` |
| 5 | Light background | `*-light.svg` (four ribbons, navy name) |
| 6 | Dark background | `*-dark.svg` (four ribbons, cream name) |
| 7 | One color, black | `*-black.svg` |
| 8 | One color, white | `*-white.svg` |
| 9 | Favicon | `favicon/favicon.svg`, `favicon.ico`, `favicon-16/32/48/64/192/512.png`, `apple-touch-icon.png` |

Each version comes in two formats:

- **SVG** in `logo/svg/`, for print and web.
- **Transparent PNG** in `logo/png/`. Lockups are 2048 px wide; symbols are 1024 px.

## 3. Wordmark

- **EverNest** is set in **Poppins SemiBold**, a clean, friendly geometric sans.
- Always write it as one word with a capital E and a capital N.
- The letters are converted to outlines in every file, so no font needs to be installed.
- Poppins is free for commercial use (SIL Open Font License, `source/fonts/OFL.txt`).

## 4. Official color palette

| Name | Hex | Use |
|---|---|---|
| Coral | `#F06455` | Main actions and accents, top ribbon |
| Sunshine Yellow | `#FFBE45` | Highlights and celebrations |
| Family Teal | `#36A99A` | Secondary actions and positive moments, bottom ribbon |
| Memory Blue | `#536ACB` | Secondary brand color and navigation, third ribbon |
| Warm Cream | `#FFF4E7` | Main background, app icon background |
| Deep Navy | `#29364D` | Text, the name in the logo, dark backgrounds |
| Soft Coral | `#E9A18C` | Soft card backgrounds, second ribbon |
| Soft Teal | `#A9D5C8` | Soft card backgrounds |

The phone app's screens still use the earlier "EverNest" scheme in `mobile/src/themes.ts`. Moving the screens to this palette is a separate step.

## 5. In the phone app (`mobile/`)

- **Logo:** `mobile/src/components/Logo.tsx` exports `Logo`, `NestSymbol` and `Wordmark`. They appear on:
  - the sign-in screen
  - the first-time welcome
  - the nest pill on Home
  - the bottom of Settings
- **Icons:** the app icon, Android icons, splash screen and web favicon are in `mobile/assets/`, set in `mobile/app.json`.
  - The splash screen is cream in light mode and navy in dark mode.
  - The Android icon background is cream.

## 6. On the website

- `public/brand/` holds the horizontal and stacked light logos.
- `src/app/icon.svg`, `src/app/favicon.ico` and `src/app/apple-icon.png` are the favicons.

## 7. Regenerating the files

1. Run `python3 branding/source/generate.py`. It draws every SVG and needs `fonttools` and `uharfbuzz`.
2. Run `node branding/source/render-png.js branding/source/png-jobs.json` from the repository root to make the PNGs.
3. Rebuild `favicon.ico` from `favicon-64.png` (16, 32, 48 and 64 px).
4. Copy the files into `mobile/assets/`, `src/app/` and `public/brand/`, as listed above.
