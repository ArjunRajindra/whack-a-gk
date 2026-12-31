# Whack-a-GK — Fast Trivia Arcade

A fast-paced general knowledge trivia arcade game built with **React**, **TypeScript**, and **Vite**. Pop moles out of their burrows as quickly and accurately as you can before the round timer runs out!

## Features

- **Question Mode (Playable)**: 10 rounds per match with 3–5 options popping across 5 burrows in timed waves.
  - **Hit & Avoid Polarities**: Read each prompt carefully—some rounds ask you to whack matching answers (**Hit**), while Red rounds flip the rule (**Avoid**).
  - **Scoring & Streaks**: Up to 12 points per question split across target moles, with a `-12` penalty for wrong hits. Tracks accuracy, average reaction time, best streak, and local high scores.
- **Difficulty & Pacing**:
  - **Easy**: 10s timer · 20% Red rounds
  - **Medium**: 8.5s timer · 40% Red rounds
  - **Hard**: 7.5s timer · Closest decoys
  - Optional **Escalate Over Time** progression and **Manual Launch** per round.
- **Curated Question Bank**: 30 handcrafted GK list templates covering **Global GK** and **India GK** across `science`, `geography`, `history`, `math`, `culture`, and `india-gk`, with seen-question tracking in `localStorage`.
- **Arcade Lawn UI & Audio**: Custom SVG mole characters, floating score popups, and synthesized Web Audio sound effects with a mute toggle.

### Roadmap

- **Mode 2: Surprise** *(Phase 2)* — 30s wave with switching options.
- **Local 2-Player** *(Phase 3)* — Same-device shared-seed competitive mode.

## Tech Stack

- **Framework**: React 19 + TypeScript 5.7
- **Build Tool**: Vite 6
- **Testing**: Vitest 3 + Testing Library (`jsdom`)

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

### Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build for production |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the Vitest test suite once |
| `npm run test:watch` | Run Vitest in watch mode |

## Project Structure

```text
src/
├── components/   # Arcade UI, SVG moles, burrow slots, setup & summary screens
├── data/         # 30 handcrafted GK list templates and integrity tests
├── engine/       # Difficulty, scoring, RNG, wave scheduler, types, and storage
├── styles/       # Lawn arcade styling
├── test/         # Vitest setup
└── utils/        # Web Audio sound effects
```
