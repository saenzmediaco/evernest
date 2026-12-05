# EverNest brand guidelines

**Family memories, kept for good.**

Visual overview: https://claude.ai/artifact/WbvauNedF6Q1eXJji7KkbC

## 1. The symbol: "The Nest"

Eight soft squares gather in a ring around one round egg: a nest seen from above, and a family gathered around its newest member.

- **The squares** are the moments you keep, each one its own little frame.
- **The egg** is the only curve and the only color. The eye always lands on the child at the center.

### Geometry

It sits on a 5 × 5 grid inside a 64 × 64 box:

- Squares: 10 × 10, with 3.5 gaps and a corner radius of 2.8.
- Egg: radius 5.4, in the center cell.

### Do

- Use the files in this folder as they are.
- Keep clear space equal to one grid square (about 1/6 of the symbol's width) on every side.
- Keep the egg orange, or the same single color as the squares in one-color versions.

### Don't

- Rotate it, rearrange or add squares, or change the egg's shape.
- Add outlines, shadows or gradients.
- Use more than one color besides the orange egg.

### Minimum sizes

| Logo | Smallest size |
|---|---|
| Symbol | 16 px |
| Horizontal logo | 100 px wide |
| Stacked logo | 64 px wide |

## 2. Logo versions

| # | Version | File |
|---|---|---|
| 1 | Primary (stacked) | `logo/svg/evernest-stacked-light.svg` |
| 2 | Secondary (horizontal) | `logo/svg/evernest-horizontal-light.svg` |
| 3 | Standalone symbol | `logo/svg/evernest-symbol-light.svg` |
| 4 | App icon | `app-icon/app-icon.png` (1024 × 1024, sage) and `app-icon/android-*.png` |
| 5 | Light background | `*-light.svg` (ink, orange egg) |
| 5b | Sage background | `*-sage.svg` (ink symbol, white name) |
| 6 | Dark background | `*-dark.svg` (cream, orange egg) |
| 7 | One color, black | `*-black.svg` |
| 8 | One color, white | `*-white.svg` |
| 9 | Favicon | `favicon/favicon.svg`, `favicon.ico`, `favicon-16/32/48/64/192/512.png`, `apple-touch-icon.png` |

Each version comes in two formats:

- **SVG** in `logo/svg/`, for print and web.
- **Transparent PNG** in `logo/png/`. Lockups are 2048 px wide; symbols are 1024 px.

## 3. Wordmark

- **EverNest** is set in **Outfit SemiBold**, a clean, round geometric sans.
- Always write it as one word with a capital E and a capital N.
- The letters are converted to outlines in every file, so no font needs to be installed.

## 4. Color

| Name | Hex | Use |
|---|---|---|
| Ink | `#1D1D1B` | Symbol, text, buttons |
| Sage | `#C3CFB7` | App icon, backgrounds, calm surfaces |
| Egg orange | `#EE6A3C` | The egg, the + button, highlights. Use it sparingly |
| Paper | `#F6F7F3` | App background |
| Mist | `#DDE5D4` | Soft cards and chips |
| White | `#FFFFFF` | Cards, photos |

### Kinds of moment

| Kind | Color |
|---|---|
| Firsts | Honey `#E3C98F` |
| Growth | Sage `#AEB8A9` |
| Feeding | Clay `#D9B9A3` |
| Health | Sky `#AFBFC6` |
| Other | Heather `#C4B5BD` |

### Dark mode

| Element | Color |
|---|---|
| Background | Night `#161716` |
| Cards | `#202220` |
| Text | Off-white `#F4F5F0` |
| Buttons | Sage `#C3CFB7` |
| Egg | Orange `#EE6A3C` |

## 5. Typography

| Role | Typeface | Weight |
|---|---|---|
| Logo, titles, big numbers | Outfit | SemiBold 600 |
| Small headings | Outfit | Medium 500 |
| Body text | Manrope | Medium 500 |
| Buttons and labels | Manrope | SemiBold 600 |

- Nothing heavier than 600.
- Both typefaces are free for commercial use (SIL Open Font License) and are on Google Fonts.

## 6. In the phone app (`mobile/`)

- **Colors:** the "EverNest" scheme in `mobile/src/themes.ts`.
  - It is the default for every nest, with light and dark versions.
  - Older schemes stay available in Settings → Colors.
- **Fonts:** set in `mobile/src/theme.ts` and loaded in `mobile/src/app/_layout.tsx`.
- **Logo:** `mobile/src/components/Logo.tsx` exports `Logo`, `NestSymbol` and `Wordmark`. They appear on:
  - the sign-in screen
  - the first-time welcome
  - the nest pill on Home
  - the bottom of Settings
- **Icons:** the app icon, Android icons, splash screen and web favicon are in `mobile/assets/`, set in `mobile/app.json`.

## 7. Regenerating the files

1. Run `python3 branding/source/generate.py`. It draws every SVG from the numbers above, and needs `fonttools`, `uharfbuzz` and the fonts installed in `mobile/`.
2. Run `source/render-png.js` to make the PNGs.
