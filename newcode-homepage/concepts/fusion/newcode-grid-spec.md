# newcode.ai grid (measured on the live site, 2026-11-26)

Source: computed styles on https://www.newcode.ai/ at 1920, 1440, 1024, 768 and 390.
Full stylesheet dump: live-newcode.css in this same folder.

## Side margins
- Live rule: `--gutter: clamp(1.25rem, 3.3333vw, 3rem)`.
- The root font size is 20px from 1024 up and 16px below. In px that is exactly `clamp(20px, 3.3333vw, 60px)`.
- Resulting margin: 1920 → 60, 1440 → 48, 1024 → 34, 768 → 25.6, 390 → 20.
- The header (nav pill) uses its own gutter: `clamp(1.25rem, 2.7083vw, 2.4375rem)`, which is 39 at 1440.

## Container
- There is no max-width. Content spans the full viewport minus the margin on each side.
- Content width: 1344 at 1440, 1800 at 1920, 956 at 1024.
- Section padding is `padding-inline: var(--gutter)`.

## Splits (grids are 0 gap unless stated; percentages are of the content width)

| Name | Split | At 1440 | At 1920 |
|---|---|---|---|
| Halves | 1fr 1fr, gap 0 | 672 + 672 | 900 + 900 |
| Halves with gap | 1fr 1fr, column-gap 6.1% | 631 / 82 / 631 | |
| Section head | label column 16.9%, rest for content | 227 \| 1117 | 304 \| 1496 |
| Split with gap 15.03% | 34.9% \| 15.03% gap \| 65.1% of the remainder | 380 \| 202 \| 708 | |
| Footer top | 47.2% \| 52.8% | 635 \| 709 | |
| Footer columns | 5 equal, gap 3% | 5 × 236.5 | |
| List rows | 5 columns: 3.06% \| 57.7% \| 5.45% \| 25.4% \| 8.43% | 41 \| 775 \| 73 \| 341 \| 113 | |

- **Hero copy:** text column max-width 552px at 1440. Text blocks are capped at about 552 to 742px.
- **Below 768:** everything stacks to one column within the 20px margins.

## Mapping for the fusion page (every section must follow this)
- **Every section:** content left edge = margin, right edge = viewport width minus margin. The full-bleed backgrounds (purple cards, the film) may still run edge to edge, but text and UI align to the margins.
- **Two-part layouts** (text beside a visual: 4 C's, harness beats, integrations, practice): use the halves (the 6.1% gap variant where text needs breathing room) or the 15.03% gap split. Pick whichever is closest to the current proportions.
- **Section heads** (H2 plus intro): sit at the left margin. A small eyebrow label may use the 16.9% label column.
- **Footer:** footer top 47.2 / 52.8, link columns 5 equal with a 3% gap.
