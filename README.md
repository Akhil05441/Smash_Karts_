# SMASH KARTS: GRAND PRIX TOURNAMENT

An arcade-style, 60fps interactive tournament website for a **24-team Smash Karts Grand Prix** built with Vite, React, TypeScript, Tailwind CSS, Framer Motion, GSAP, Zustand, and IndexedDB.

## Quick Start

```bash
npm install
npm run dev
```

Run unit tests for the tournament state machine:

```bash
npm test
```

Build for production:

```bash
npm run build
```

## Tournament Format & State Machine

1. **Round 1 (Knockout)**: 24 seeded teams (`Team A`–`Team X`) compete in 12 matches — 6 matches on the Left edge (`A–L`) and 6 matches on the Right edge (`M–X`) → **12 winners**.
2. **Round 2 (Knockout)**: 12 winners compress inward into 6 matches (3 Left, 3 Right) → **6 winners**.
3. **Round 3 (Center Showdowns)**: Left-side survivors face Right-side survivors in 3 center-column showdowns → **3 finalists**.
4. **Final League ("Last 3")**: The 3 survivors play a single round-robin (3 matches, or configurable Double Round-Robin in Admin).
   - Standings columns: `Rank | Team | Played | Won | Lost | Points` (**Win = 3 pts, Loss = 0 pts**).
   - **Sudden Death Eliminator**: Any 2-way or 3-way tie on points automatically triggers an **ELIMINATOR ROUND** with a **SUDDEN DEATH!** banner and match block(s) to decide the final podium (`1st`, `2nd`, `3rd`).
5. **Auto-Advance & Cascade Reset**: Winners advance immediately. Changing or clearing an earlier match warns the user with a **Cascade Reset Warning** showing which downstream matches will be reset, with full **Undo / Redo** support.

## Features

- **Compressing Symmetric Bracket**: Animated SVG track connectors, team-colored winner paths, moving karts along connector lines when rounds complete, and subtle shrink/dim on finished rounds.
- **Pan / Zoom & Sticky Round Navigator**: Drag background to pan, scroll wheel or pinch to zoom, plus sticky `R1 • R2 • R3 • FINAL LEAGUE • CHAMPION` progress navigator.
- **Screenshot Proof Pipeline**: Upload, drag-and-drop, or paste (`Ctrl+V`) winning screenshots in the Match Result modal. Images are compressed client-side (`≤1600px`, WebP/JPEG) and persisted in **IndexedDB**, while bracket state persists in **localStorage**.
- **Lightbox Viewer**: Zoom, pan, download, replace, or delete match screenshots inside a native `<dialog>` lightbox.
- **GSAP Intro & Champion Podium**: 24-kart entrance with skid marks, smoke, `3-2-1 GO!` countdown, skippable with a "Play intro once" preference, plus a celebratory podium with victory lap, fireworks, and PNG poster export.
- **Admin Security System & Player Read-Only View**: Starts locked in **Player View (Read-Only)** where players can view the bracket and inspect/zoom uploaded screenshots in the Lightbox without any ability to upload, replace, delete, edit results, shuffle seeds, or rename teams. Only the Admin can unlock full editing via a salted PBKDF2-SHA256 passcode (`Set Admin PIN` / `Admin Login`), change the passcode, or lock back to Player View. *(Note: Since this is a pure client-side app with no backend, passcode enforcement applies to the shared browser/device session; multi-device remote isolation requires a backend server.)*
- **Admin Pit Lane**: Edit all 24 team names, shuffle seeds, switch league mode, run simulation presets (`Full Win`, `3-Way Tie`, `2-Way Tie`), and export/import full JSON backups including screenshots.
- **Accessibility & Reduced Motion**: Semantic landmarks, native `<dialog>` modals, `:focus-visible` outlines, keyboard navigation, centralized `aria-live` announcements, and full `prefers-reduced-motion` support.
