# ChoreChart — Fair chores, zero arguments.

ChoreChart is a household chore rota for roommates and families. Work through today's
chores on a swipeable deck, let the AI Fair Split deal the week so nobody carries more
than their share, see the whole week pinned up at a glance, and check who is carrying
what on the Household screen. Every chore comes with how-to steps, a time, a difficulty,
and the tools it needs.

The point is a quieter house: no more "whose turn is it?", no more one person doing
everything while everyone else forgets, and no more arguing from memory — the chart
counts minutes and effort, not grudges.

Live link: https://chorechart-1iarbhes7-aryanch1.vercel.app

Figma: https://www.figma.com/design/4Mu7a92Q48NoPey60jCTl3 (file created; one canvas-population write was attempted and returned ok, but could not be verified — the Figma MCP Starter-plan tool-call limit was reached; DESIGN.md is the source of truth)

## Who it helps

Anyone sharing a home — roommates, families, couples — where chores drift onto one
person, and anyone who has ever had the "I did it last time" argument with no record
to settle it.

## Features

- **Today deck** — a stack of today's chore cards (top card full, the next ones peeking), tap Done or Snooze to move on, with a progress pill that fills as the day gets done. Daily chores return every morning; undone chores roll over.
- **AI Fair Split** — suggests this week's rota from members, chores and history, with a fairness score out of 100 and a one-line reason per assignment. Live when the Java backend is connected, honest DEMO from the on-device generator when it is not. Apply the split in one tap.
- **Week plan** — a 7-day Monday-to-Sunday rota with per-day chore chips (owner, minutes, done state), today highlighted.
- **Household** — every member's fairness load bar (minutes this week vs the household average) and day streaks.
- **Chore detail** — how-to steps, difficulty, time, effort, tools, and mark done — in a full-screen takeover with a cherry-red header banner.
- **Add a chore** — name, room, effort and time steppers, assignee and frequency chips, and a "Suggest fair assignee" AI button.
- **History** — completed chores with one-tap re-do, plus snoozes and splits, and a clear-history control in Settings.
- **Accounts** — Welcome gate (Continue with Google, Create account, Log in with Forgot password, Continue without an account as a guest for this visit only), profile editor, per-user data under `users/{uid}`.
- **Demo mode, honestly labelled** — the seeded demo household "Maple Street Flat" (You, Priya, Arjun, Meera) and its eight demo chores, clearly labelled DEMO and clearable from Settings, plus on-device demo split and steps generators when the live service is not connected. DEMO badges everywhere it applies.

## Tech

React Native + Expo SDK 58 + TypeScript, expo-router, one codebase for Android, iOS and web. The Java backend serves `POST /api/split` (fair weekly rota) and `POST /api/steps` (how-to steps); see `backend/` for the server. Firebase Auth + Firestore are wired in code with `TODO-CHORECHART` placeholders — no project exists, and no Firebase project is to be created for this app (account at its project limit), so the app runs in full local/guest mode.

## License

MIT — Copyright (c) 2026 Aryanmouli Cherupalli
