# AGENTS.md — `bio-sim-3d-dna-lab`

## Spec
| Key | Value |
|---|---|
| Stack | Static HTML5 + CSS + Three.js ESM (`unpkg` importmap), $0 Cloudflare Pages |
| License | `Apache-2.0` (`Andrés Valero`, `2026`) |
| Logic | `src/genetics.mjs` (pure ESM, shared by browser 3D app & Node tests) |

## Files
| Path | Role |
|---|---|
| `index.html` | Viewport, controls, collapsible Spanish guide, Reel 9:16 toggle |
| `styles.css` | Dark bio-lab UI + `body.reel-mode` 9:16 vertical recording frame |
| `src/genetics.mjs` | A-T/C-G pairing, H-bonds (2/3), mRNA transcription (T→U), codon translation, point mutation classifier |
| `src/app.mjs` | Three.js double helix, OrbitControls, transcription bubble animation, red mutation highlight |
| `tests/genetics.test.mjs` | `node --test` biological logic verification |

## Checks & Deploy
```sh
npm test
npx wrangler pages deploy . --project-name=bio-sim-3d-dna-lab
```
