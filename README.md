# 🏁 SMASH KARTS: GRAND PRIX TOURNAMENT 🏎️💥

> A 24-team Smash Karts tournament website with a kart intro animation, a compressing bracket, match screenshots, and a final points table. 🏆

---

## 🎯 About

This project shows a full **24-team Smash Karts tournament** on one page.

🏎️ It opens with an animated kart race intro
⚔️ Teams face each other on both sides of the bracket
📉 The bracket compresses round by round: 12 ➜ 6 ➜ 3
📸 Every match has an icon where you can save the **winning screenshot**
🏆 The last 3 teams play a points table to decide the champion

---

## ✨ Features

- 🎬 Animated kart intro with a 3-2-1 GO! countdown
- 🧬 Bracket that compresses inward each round
- 🔗 Match blocks shaped like an ER diagram (Team A ─── Team B)
- 📸 Click the icon on the line to add the winning screenshot
- 📊 Live points table for the final 3 teams
- 🔥 Automatic eliminator round if there is a tie
- 🛠️ Admin mode to edit team names and results
- 🥇 Champion podium with confetti
- 📱 Works on mobile and desktop

---

## 🏁 Tournament Format

```
             🏎️  24 TEAMS (Team A ➜ Team X)  🏎️
                          │
          ┌───────────────┴───────────────┐
       LEFT 12                         RIGHT 12
          │                               │
     ⚔️ ROUND 1                      ⚔️ ROUND 1
     (6 matches)                     (6 matches)
          │                               │
       6 winners                       6 winners
          │                               │
     ⚔️ ROUND 2                      ⚔️ ROUND 2
     (3 matches)                     (3 matches)
          │                               │
       3 winners                       3 winners
          └───────────────┬───────────────┘
                          │
                    ⚔️ ROUND 3
                    (3 matches)
                          │
                   🔥 LAST 3 TEAMS 🔥
                          │
            ┌─────────────┴─────────────┐
            │   📊 FINAL LEAGUE TABLE   │
            │   A vs B · B vs C · A vs C │
            └─────────────┬─────────────┘
                          │
                🏆 MOST WINS = CHAMPION 🏆
```

### 📜 Rules

1. ⚔️ Round 1, 2 and 3 are **knockout**: win and move on, lose and you're out
2. 🔁 The last 3 teams play each other once (3 matches)
3. ⭐ Win = **3 points**, Loss = **0 points**
4. 🥇 Most wins becomes the **Champion**
5. 🔥 If teams are tied, an **Eliminator Round** decides the winner (or 3rd place)

---

## 🔗 Match Block

Each match looks like this:

```
┌──────────────┐                    ┌──────────────┐
│  🏎️ Team A   │──────── 📸 ────────│  🏎️ Team B   │
│              │      (click to     │              │
│   score: 0   │    add winning     │   score: 0   │
│              │     screenshot)    │              │
└──────────────┘                    └──────────────┘
```

| Icon | Meaning |
|------|---------|
| ⚪ | Waiting for earlier matches |
| 🟡 | Ready, no result yet |
| 🟢 | Screenshot saved |
| 🔴 | Eliminator match |

---

## 📊 Final League Table

```
┌──────┬──────────┬────────┬─────┬──────┬────────┐
│ Rank │   Team   │ Played │ Won │ Lost │ Points │
├──────┼──────────┼────────┼─────┼──────┼────────┤
│  🥇  │ Team ?   │   2    │  2  │  0   │   6    │
│  🥈  │ Team ?   │   2    │  1  │  1   │   3    │
│  🥉  │ Team ?   │   2    │  0  │  2   │   0    │
└──────┴──────────┴────────┴─────┴──────┴────────┘
```

---

## 🧰 Tech Stack

| | Tool |
|---|------|
| ⚛️ | React + TypeScript |
| ⚡ | Vite |
| 🎨 | Tailwind CSS |
| 🎞️ | Framer Motion + GSAP |
| 🗃️ | Zustand (state) |
| 🧪 | Vitest (tests) |

---

## 🚀 Getting Started

```bash
# 1. Clone the repo
git clone https://github.com/YOUR-USERNAME/YOUR-REPO.git

# 2. Go into the folder
cd YOUR-REPO

# 3. Install packages
npm install

# 4. Start the website
npm run dev
```

🌐 Open **http://localhost:5173** in your browser.

### 📦 Other commands

| Command | What it does |
|---------|--------------|
| `npm run build` | 🏗️ Build for production |
| `npm run preview` | 👀 Preview the build |
| `npm run test` | 🧪 Run tests |

---

## 🎮 How to Use

1. ▶️ Watch the intro (or press **Skip**)
2. 🔀 Shuffle teams or rename them in **Admin mode**
3. 🏁 Click the icon on the line between two teams
4. 📸 Upload or paste the **winning screenshot**
5. 🏆 Pick the winner and save: they move to the next round
6. 📊 Track the last 3 teams in the points table
7. 🥇 Finish the last match to see the champion podium

---

## 📂 Project Structure

```
📁 smash-karts-tournament
 ├── 📁 public
 ├── 📁 src
 │    ├── 📁 components    🧩 UI pieces
 │    ├── 📁 store         🗃️ tournament state
 │    ├── 📁 lib           🧠 bracket + points logic
 │    ├── 📁 hooks         🪝 custom hooks
 │    ├── 📁 assets        🖼️ images, sounds
 │    ├── 📄 App.tsx
 │    └── 📄 main.tsx
 ├── 📁 tests              🧪 unit tests
 ├── 📄 package.json
 └── 📄 README.md
```

---

## 🎨 Color Theme

| Color | Hex |
|-------|-----|
| 🔵 Electric Blue | `#1E90FF` |
| 🟠 Hot Orange | `#FF6B1A` |
| 🟢 Lime Green | `#7CFC00` |
| 🟡 Bright Yellow | `#FFD500` |
| 🩷 Hot Pink | `#FF2D95` |
| 🟣 Purple | `#7B2FF7` |

---

## 🗺️ Roadmap

- [ ] 🔗 Shareable link for spectators
- [ ] 🖼️ Custom team logos
- [ ] 📡 Live sync across devices
- [ ] 📈 Player stats

---

## 🤝 Contributing

1. 🍴 Fork the repo
2. 🌿 Create a branch
3. 💾 Commit your changes
4. 🚀 Open a Pull Request

---

## 📜 License

MIT License ⚖️

---

## ⚠️ Disclaimer

Fan-made project. Smash Karts belongs to its respective owners. Not affiliated with them.

---

### 💜 Built for the grid. May the best kart win! 🏆🏎️💨
