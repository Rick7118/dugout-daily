# Football Games Site: Idea and Future Scope

## The idea
A website of multiple quick, unique football mini-games on shared pieces: **no single flagship game** — our USP is original, bite-sized games. Designed for **revisit + staying factor**:
- **Daily Refresh games (Revisit):** quick daily puzzles (~5-minute "Matchday Card" loop with streaks and shareable results)
- **Solo Staying-Factor game & Rating Engine:** *This-or-That* endless duels powering a global player Elo
- **Replayable Anytime games & tools:** *Draft Builder* (one-device group game) and *Lineup Builder* (pre-match & fantasy debate tool)
- **Personal Leaderboard:** zero-login local browser storage at launch for personal bests, daily streaks, and *This-or-That* streaks (no global leaderboard planned for now; optional accounts only later)

**Main goal:** get real users. Money is a bonus, not the target.

## Core principle
One engine, many games. A puzzle is data (`title`, `source`, `entries`, `rank_by`), so a new category costs data work, not new code.

---

## Games

### Phase 1: build first (Daily arcade + Staying factor + Tools)
1. **Top-10 list game** *(Daily)*
   - Name the top 10 (club departures, red cards, clean sheets, awards) before losing 3 lives.
   - Daily puzzle, streak, shareable result.
   - Start with `ordered: false` (any order counts).
2. **Question of the day (QOTD) with hints** *(Daily)*
   - One question a day; hints unlock as you miss (league, club, nationality).
   - Score by fewest hints used.
   - Questions hand-written, facts verified.
3. **This-or-that rapid fire** *(Solo Staying Factor — Global Elo Engine)*
   - Endless 1v1 player duels; maintains a **global Elo for all players in the database** (seeded with realistic starting Elo/tiers on Day 1, then adjusted live by crowd votes).
   - Shows **live crowd % and Elo movement** after each vote, plus a **"Guess the Crowd Pick" streak** for the Personal Leaderboard.
   - Includes **spam-dampening** per user/pair so no single user can skew Elo.
4. **Draft Builder (replayable with friends, one device)** *(Play Anytime)*
   - Built for one user/group to create and play multiple times a day on one device.
   - Setup: choose number of members (`n`) and **one shared formation** (all users stick to the same formation for clean, equal calculation).
   - Prompted player pool: based on `n` and the formation, users are prompted for exact position-locked counts (e.g., 4 members in 11-a-side = `4 GK, 8 CB, 4 LB, 4 RB, 12 MF, 12 FWD`).
   - **Strict DB-only picks** (every player has real global Elo) with a **"Quick-Fill Remaining"** button (from DB or filtered by league/era) to keep setup fast.
   - **Single mode — Face-Down Cards:** chosen players are shuffled face-down per position (`GK → CB → ...`), and members take turns flipping mystery cards to build their teams.
   - **Ending:** reveal all `n` squads and show **both** **"Best Team on Paper"** (pure Elo) + **"Match Sim Winner"** (Elo + weighted luck). No leaderboard or running tally in Draft Builder.
5. **Lineup Builder** *(Play / Use Anytime)*
   - Users choose a formation, create custom lineups (DB search + **free-text allowed** so pre-match XIs are never blocked), and export them for pre-match hype or fantasy debates.
   - Outputs a **pitch-view image export** (text names only + subtle site link) plus a **shareable link** so friends can tweak or sim against your XI.

### Phase 2: build next (Unique modes & standalone sim)
6. **Unique daily / survival modes** *(next wave after Phase 1 launch)*
   - **Transfer / Club Chain:** Connect clubs via shared players to build an endless survival streak *(Daily + Play Anytime)*.
   - **Club Roulette XI:** Spin a sequence of clubs across slots (`GK, DEF, MID, FWD, Wildcard`) and build a lineup that feeds into the match sim *(Daily + Play Anytime)*.
   - **Spot the Fake (3 Truths, 1 Lie):** Four clubs or stats — pick the one fabricated item *(Daily)*.
   - **The Teammate Bridge:** Connect two unrelated players by naming a shared teammate (or shortest chain) *(Daily)*.
   - **Crowd Mind:** Daily prompt / hot-take game scoring either the #1 crowd pick or a valid low-rarity answer (pairs with This-or-That) *(Daily)*.
7. **Standalone Lineup vs lineup sim**
   - Build or load two XIs (including shared Lineup Builder links) and make them face each other.
   - Uses global Elo ratings plus weighted luck; output score, scorers, short commentary.
   - Keep the sim as one pure function: `lineups in, result + events out`.

### Phase 3: later
8. **Online multiplayer draft rooms**
   - Live remote rooms (WebSockets) building on the Draft Builder format. Hardest build.
9. **Football grid** (Immaculate Grid style)
   - Only once there is a clean player database, and with a twist.
10. **Online versions of YouTube football games**
    - Pick specific games and a twist first.

### Extra (not a game)
- **ML match model:** Poisson / Dixon-Coles style expected goals, trained on real matches, swapped in behind the sim function only if it beats the baseline.

---

## Data plan (the hardest part)
- **Launch player database:** ~300–500 active Top-5 European league stars + ~100 all-time legends, balanced across `GK, CB, LB, RB, MF, FWD`, each seeded with a baseline starting Elo/tier.
- Start with **hand-built lists** (about 14 puzzles, then about 30).
- Use **Wikipedia / Wikidata** for all-time and historical lists. Verify each list against a second source.
- Store a `source` field on every list and show it on the results screen. Credit Wikipedia.
- Scrape offline only, review by hand, then commit the JSON. No scraping in production.
- Avoid bulk scraping of Transfermarkt / FBref (terms of service).
- **LLMs:** only for cleaning data, drafting puzzle ideas, hints and match commentary. Never as the source of facts.

### Puzzle format (starting point)
```json
{
  "id": "2026-12-17",
  "title": "...",
  "category": "goals",
  "rank_by": "total goals",
  "source": "Wikipedia, checked Dec 2026",
  "ordered": false,
  "entries": [
    {"rank": 1, "name": "...", "value": 0, "aliases": []}
  ]
}
```
- Validate with Pydantic at startup.
- Check guesses server-side; never send answers to the browser.
- Fuzzy name matching (`rapidfuzz`) plus an aliases list.

## Tech notes
- FastAPI + Postgres, or static JSON puzzles to begin with.
- Shared pieces to build once: player database, daily/streak system, share image, accounts, room system (for multiplayer).
- Built with Antigravity and Gemini Hydrogen: give the agent the schema as a contract, one task per prompt, review every diff.

---

## Growth
- Friend group (5 to 10 people) for testing and bug reports.
- **Personal Leaderboard** saved in zero-login local browser storage at launch (your own best streaks, top runs, win %, and *This-or-That* streak) rather than a global leaderboard early on; optional accounts/sync only later if users ask for cross-device streaks.
- Shareable result grids so every post is an ad.
- X: build in public, reply to football quiz tweets on match days, tie puzzles to live events (derbies, transfer deadline).
- **Key metric:** day-7 retention. Track daily active users from day one with privacy-friendly analytics.
- Virality can happen (one X post carried Jellykit), but plan for the slow path.

## Money (later)
- No monetisation until daily users are steady.
- About 500+ daily users: "Buy me a coffee" and a sponsor/advertise page with real numbers.
- About 1,000+ daily users: ads or a small sponsor slot; "Club of the Day by X" style sponsorships.
- Premium (ad-free, stats history, custom lists) only with scale.
- Keep the core daily game free.

## Legal and safety
- **No real-money gambling or paid fantasy.** Banned in India for real-money play; regulated nearly everywhere.
- Virtual points only: no purchases, no cash-out, nothing spendable on other things.
- Text player names only. No player photos, club badges or official league logos.
- Footer: "Not affiliated with any league, club or player."
- General information only; get legal advice before adding paid features, stakes or sponsorships with imagery.

---

## Dropped
- Fantasy league (too large, needs live licensed data).
- Any gambling or real-money angle.

## Future scope
- More list categories and competitions once Phase 1 retains users.
- Rarity scores and global leaderboards once there are enough users to make them meaningful.
- Era-adjusted player ratings for fair all-time comparisons.
- Multiplayer draft rooms with a built-in winner decider (sim).
- ML-driven match sim with a "beat the model" prediction mode (points only).
- Club-of-the-day rotation to give each fanbase a reason to show up.

## Biggest risks
1. Data accuracy: one wrong number hurts trust.
2. Retention: strangers returning on day 7.
3. Scope creep: building the platform before one game proves itself.

## Next steps
1. Finalise the puzzle schema.
2. Hand-build 3 puzzles and verify each with a second source.
3. Build `GET /today` and `POST /guess` with fuzzy matching.
4. Test with friends before adding streaks and sharing.
