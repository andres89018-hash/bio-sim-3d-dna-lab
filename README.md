# `bio-sim-3d-dna-lab`

Interactive 3D **DNA Double Helix, mRNA Transcription & Point Mutation** simulator built with static HTML5 + Three.js ESM. Zero build step, `$0/mo` deploy on Cloudflare Pages, with a built-in **9:16 Vertical Reel Mode** for educational videos.

## Features

- **3D Orbitable Double Helix:** color-coded base pairs (`A-T` with 2 hydrogen bonds, `C-G` with 3 hydrogen bonds) and twin sugar-phosphate backbones.
- **mRNA Transcription (`Transcribir a ARNm`):** opens a local transcription bubble and synthesizes a glowing mRNA strand replacing Thymine (`T`) with Uracil (`U`).
- **Point Mutation Simulator (`Introducir Mutación Puntual`):** highlights the mutated pair in pulsing red and classifies the impact in Spanish (*silenciosa*, *cambio de sentido*, or *sin sentido / STOP prematuro*).
- **Reel Recording Mode (`Modo Reel 9:16`):** snaps the viewport to a clean 9:16 vertical frame for 60s educational recordings.
- **Collapsible Spanish Guide:** clear, rigorous step-by-step explanation alongside live `ADN 5'→3'`, `Molde 3'→5'`, and `ARNm 5'→3'` sequences.

## Run Locally

Serve the folder with any static server (ESM modules require HTTP):

```sh
npx serve .
# or
python -m http.server 8080
```

## Deploy to Cloudflare Pages ($0/mo)

```sh
npx wrangler pages deploy . --project-name=bio-sim-3d-dna-lab
```

## Run Automated Tests

```sh
npm test
```

## License

Apache License 2.0. See [LICENSE](LICENSE).
