# UI/UX & Design Spec: Matchday Hub

## 1. Design Philosophy
- **Apple-style minimalism & precision:** Generous whitespace, calm matte/frosted dark surfaces, `1px` hairline borders, restrained typography, and zero decorative clutter (no glowing neon boxes, corner watermarks, or stacked badge noise).
- **Text-only by design:** No player photos, club badges, or official league logos. Crisp typography, minimalist pitch lines, and subtle Apple-style Liquid Glass surfaces carry the whole aesthetic.
- **Mobile-first & zero friction:** Built for fans opening links from WhatsApp or X on their phones — zero login wall, instant 1-tap play.

---

## 2. Visual Identity: "Apple Sports / Liquid Glass Dark"
Inspired by Apple's iOS/macOS dark mode, Liquid Glass translucent controls, and restrained editorial registries (`cosscom/ui`, `react-cupertino-ui`, `motion-primitives`).

### Colour Palette
| Role | Colour | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| Primary Canvas | Obsidian Black | `#09090B` | Calm page canvas with ultra-subtle ambient top glow |
| Elevated Surface | Smoked Glass Slate | `rgba(24, 24, 29, 0.78)` | Cards & panels (`1px solid rgba(255, 255, 255, 0.09)`) |
| Liquid Glass Chrome | Translucent Glass | `rgba(30, 32, 40, 0.68)` | Floating nav pill, bottom dock, segmented controls (`backdrop-filter: blur(24px) saturate(180%)`) |
| Primary Accent | Apple System Blue | `#0A84FF` | Primary CTAs, active indicators, Elo crowd bars |
| Win / Solved | Apple Green | `#30D158` | Solved slots, daily clears, win states |
| Highlight / Streak | Apple Amber | `#FFD60A` | Streaks, Elo badges, winner highlights |
| Miss / Card | Apple Red / Yellow | `#FF453A` / `#FFD60A` | Strikes/lives in Top-10 |
| Primary Text | Crisp White | `#F5F5F7` | Headings, player names, labels |
| Secondary Text | Muted Zinc | `#A1A1AA` | Metadata, sources, subtle subtitles |

### Typography (Editorial Triplet)
- **Editorial Display Serif:** *Instrument Serif* (upright + italic accents) for statement hero headlines, game titles, and duel player names — tight leading (`1.02–1.1`) and `-0.02em` tracking.
- **UI & Body Grotesque:** *Plus Jakarta Sans* paired with `-apple-system, BlinkMacSystemFont` for crisp Apple-like legibility across buttons, forms, and descriptions.
- **Technical & Scoreboard Mono:** *JetBrains Mono* (`tabular-nums`, uppercase, `0.06em` tracking) at compact sizes (`11px–13px`) for index markers (`01`–`05`), Elo ratings, countdowns, and scores.

### Tactile Elements
- **Floating Liquid Glass Dock / Nav:** Translucent pill dock floating at the bottom on mobile and centered in the top header on desktop.
- **Playable Front Page + All-Visible Editorial Spread (Zero Bento Grid):** The Hub drops boxed card grids, vertical list rows, and hidden horizontal carousels so **all 5 modes are visible at once** — a live playable *This-or-That* duel above the fold, followed by an open hairline-divided newspaper spread for *Top-10*, *QOTD*, *Draft Builder*, and *Lineup Builder*.
- **Segmented Controls:** iOS-style pill segments for `Top-10 | QOTD`, Quick-Fill filters, and friend counts.
- **Referee Cards as Lives:** Clean rounded yellow/red card indicators in *Top-10*.
- **Clean Vertical Pitch:** Muted deep slate-emerald turf, razor-thin hairline pitch markings, and minimalist geometric jersey pins with crisp white nameplates.

---

## 3. Navigation & Home Screen UX ("The Matchday Hub")
- **Floating Liquid Glass Navigation (Always 1 Tap Away):**
  - **Mobile:** Floating bottom glass pill dock with **5 clean tabs**: `Hub`, `Daily`, `Duels`, `Draft`, `Lineup`.
  - **Desktop:** Floating centered glass pill nav in the sticky header with the same 5 destinations.
- **Top Header:** Minimal brand crest + title on the left; compact **Personal Leaderboard** trophy pill on the right (opens a native `<dialog>` slide-over sheet).
- **Hub Layout (Playable Front Page + All-Visible Newspaper Spread):**
  - **Above the fold:** Minimalist editorial masthead (*Instrument Serif* headline + monospace Matchday date & live streak counters) leading directly into a **live playable This-or-That duel** (0-click start).
  - **Below the fold (All 4 remaining games visible at once, zero boxes):**
    - *Daily Twin Column (`|` hairline divider):* **Daily Top-10** (left) and **Question of the Day** (right) rendered cleanly on the open canvas.
    - *Anytime Twin Column (`|` hairline divider):* **Blind Draft Builder** (left) and **Lineup Builder** (right) rendered cleanly on the open canvas.

---

## 4. Per-Game UX Rules
- **Top-10:**
  - Clean progress bar (`X/10`) and 3 referee card indicators; guess input pinned near the top so mobile keyboards never cover the board.
  - Compact **2-column scoreboard** (`1–5` left, `6–10` right), subtle miss pills, and **Download Broadcast Card PNG** on completion.
- **QOTD:**
  - Clean question card with 3 progressive hint tiles (`League`, `Club`, `Nationality`) unlocking on misses + **Download Broadcast Card PNG**.
- **This-or-That:**
  - Minimalist duel stage with two crisp tap cards (stacked on mobile, side-by-side on desktop) + small centered `vs` pill, smooth Elo shift & crowd `%` progress bar, auto-advancing (<1s).
- **Draft Builder (One-Device Pass & Play):**
  - **Setup & Stepper:** Clean segmented controls + position-by-position stepper (`GK → CB → LB → RB → MF → FWD`) with DB search, removable player chips, and **Quick-Fill Remaining**.
  - **Face-Down Draw:** Calm **"On the Clock: [Name]"** header, crisp matte-glass mystery cards with smooth 3D-feel flip reveal, and a native **View Squads** drawer.
  - **Full-Time Reveal:** Clean podium cards for **"Best Team on Paper"** and **"Match Sim Winner"**, concise match results, and vertical pitch viewer.
- **Lineup Builder:**
  - Interactive vertical pitch with DB search + free-text slot dialog, **Download Pitch Card** PNG, **Copy Share Link**, and **Sim vs Matchday All-Stars XI**.

---

## 5. The "Full-Time" Mega Footer (Hub Only)
Full-bleed illustrated horizon footer at the bottom of the **Hub** only — pairing Nexiron-inspired editorial breathing room with a calm twilight stadium + pitch silhouette:
- **Upper Twilight Sky:** Brand title + tagline + quiet kickoff countdown on the left; 3 clean airy link columns (*Games*, *Tools*, *Clubhouse*) on the right.
- **Lower Illustration:** Subtle twilight sky, soft layered clouds, understated stadium canopy silhouette, and sweeping perspective turf lines.
- **Bottom Legal Strip:** *"Text player names only. Not affiliated with any league, club or player."* + subtle footer links.

---

## 6. Subtle Sponsor Integration (Non-Intrusive)
- **Zero empty placeholders:** Hidden completely until a sponsor is active, aside from a quiet *"Support / Partner"* link in the Mega Footer.
- **Presenter Line:** Single muted line (`Supported by [Partner]`) tucked quietly under the Hub daily header when active.
