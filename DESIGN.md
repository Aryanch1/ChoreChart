# ChoreChart — Design

Figma: https://www.figma.com/design/4Mu7a92Q48NoPey60jCTl3 (file created; one canvas-population write was attempted and returned ok, but could not be verified — the Figma MCP Starter-plan tool-call limit was reached; DESIGN.md is the source of truth).

## Identity

**Kitchen corkboard / chore chart on the fridge door.** The app should feel like the
family chore chart pinned to the fridge: warm cream paper, one cherry-red marker pen,
a sage tick when a job is done. Tone: warm, friendly, playful — fair chores, zero
arguments. Nothing on the chart is a mystery: every chore has a day, an owner, a time,
and how-to steps.

Deliberately unlike PackPal (app #17):

| | PackPal | ChoreChart |
|---|---|---|
| Palette | warm sand `#F5EFE4` + deep teal `#0F766E`, coral highlight | warm cream `#FFF9EF` + cherry red `#D64545`, sage `#7FB069` as small secondary |
| Display font | Zilla Slab 700 | Baloo 2 700/800 |
| Navigation | TOP segmented tabs + slim left rail ≥840dp, NO bottom tab bar | flat labelled bottom tab bar (Today / Week / Household / Settings), NO top segmented tabs, NO left rail as primary nav, NO floating glass pill tab bar |
| Home | typographic hero + next-trip countdown + suitcase-fill | Today DECK (stacked chore cards, top card full, next peeking) + small today-progress pill + fairness snapshot strip |
| Refresh motif | paper plane that flies in and loops | spinning pinwheel / chore wheel that fills with cherry red as you pull, then spins while refreshing |
| Detail screens | full-screen takeovers with big teal header banner | full-screen takeovers with big cherry-red header banner |
| Imagery | generated suitcase flat-lay photo + suitcase icon | designed flat chore icon system (MaterialCommunityIcons on tinted discs); NO photo hero, NO stock photos |

## Tokens

- Warm cream: `#FFF9EF` (ground), deep `#F6EBD8`
- Cherry red: `#D64545` (the ONE accent), deep `#B23333`, soft `#FDECEC`, pale `#FFF5F2`
- Sage: `#7FB069` (fairness bars, Done states only), deep `#5E8F4C`, soft `#EAF3E4`
- Ink: `#2D2A26`, soft `#4A443C`, light `#6B645A`
- Status: ok sage `#7FB069`, warn `#D97706`, error `#DC2626`
- Surfaces: white `#FFFFFF`, glass `rgba(255,255,255,0.62)`, line `rgba(45,42,38,0.12)`
- Radii: cards 30px, sheets 38px top, pills fully round, inputs 24px
- Display type: Baloo 2 800 for big numbers and headlines, 700 for titles

## Screen inventory

| Screen | Route | Contents |
|---|---|---|
| Splash | — | cream hold while Baloo 2 loads |
| Welcome gate | `/welcome` | cherry-deep hero, pinwheel mark, Continue with Google / Create account / Log in with Forgot password / Continue without an account (guest per visit) |
| Today deck | `/` | header + today-progress pill, stacked deck (top card full, next two peeking from behind the bottom edge), Done / Snooze / How-to on the top card, fairness snapshot strip, AI Fair Split card, recent activity, Add a chore |
| Chore detail | `/chore/[id]` | cherry header banner (icon, name, room, time, difficulty, effort, assignee, day, frequency), numbered how-to steps with DEMO/LIVE badge, tools chips, Mark done / Snooze, delete for custom chores, not-found state |
| Add chore | `/new` | name, tools, room chips, difficulty chips, minutes + effort steppers, frequency chips, day chips, assignee chips, "Suggest fair assignee" AI button with one-line reason |
| Week plan | `/week` | 7 day cards Mon–Sun (today highlighted with a cherry border and TODAY pill), per-day chore chips with assignee + minutes + done state, empty-day states |
| Household | `/household` | member cards: avatar disc, minutes this week, streak pill, load bar vs household average with over/under line, fairness explainer card |
| History | `/history` | completed chores with date, member and minutes, one-tap Re-do, snoozes and splits, clear-history |
| Settings / Profile | `/settings` | profile editor (avatar as resized base64, display name, email + sign-in method, password-reset email, sign out), demo-data toggle + clear, clear history, version from app.json, help link |
| Help | `/help` | six chore habits |
| Empty states | — | deck all-done card, week free days, history empty card, chore not found |
| Error states | — | steps load failure with retry, form validation messages on Welcome and Add chore, accounts-not-configured message |

## Transitions and animation plan

- Deck: top card enters with a spring FadeInUp; Done/Snooze exits with SlideOutRight (220ms), the next card springs in. Peeking cards sit behind the bottom edge (absolute, bottom −18/−32) and update instantly.
- Buttons: spring press to ~0.95 with overshoot settle + light haptic on primary actions; chips pop to 1.12 on select.
- Refresh: pinwheel rotation scrubs with pull progress (0–360°), fills cherry past half pull, spins at 900ms/turn while refreshing; on web the header refresh button replays it. Native pull-to-refresh uses RefreshControl tinted cherry.
- Loading: bouncing dots, never a frozen button or stock spinner.
- Frosted glass: ONLY the two-layer structure (outer view background + shadow, inner overflow:hidden view clips the BlurView). A bare BlurView paints a hard white plate on Android.
- Primary CTA: cherry gradient + soft cherry glow shadow.

## Responsive notes

- <600dp phones: single column, 20px padding, deck full width.
- 600–840dp: wider cap (640px), 28px padding, display type steps up.
- ≥840dp: two-pane — Today splits into deck column + fairness/split column; Week and Household cards flow into 2-column grids (min 280px); left rail is NOT used.
- ≥1280dp: centred shell, max ~1120px, 40px padding, 3-column grids.
- No horizontal scrolling anywhere; no clipped text; thumb-friendly ≥44px targets.

## Self-scores (honest, vs PackPal)

| Screen | Quality /10 | Distinctness vs PackPal /10 |
|---|---|---|
| Today deck | 9 | 10 — deck + pinwheel + fairness strip replace hero + countdown + suitcase-fill entirely |
| Chore detail | 8 | 9 — cherry banner, numbered steps, icon discs; same takeover pattern, different identity |
| Add chore | 8 | 8 — steppers + AI suggest button; same form language, new content |
| Week plan | 9 | 10 — 7-day corkboard grid, nothing like PackPal's trip cards |
| Household | 9 | 10 — load bars + streaks, a screen PackPal has no equivalent of |
| History | 7 | 8 — simple list, re-do is new |
| Settings / Profile | 8 | 8 — same accounts pattern, cherry/sage re-skin |
| Welcome gate | 8 | 9 — pinwheel mark + cherry-deep hero vs suitcase mark + teal hero |
| Help | 7 | 8 — same card pattern, chore content |

Overall: quality 8/10, distinctness 9/10. The deck, week corkboard, household fairness view and pinwheel are all new; only the accounts/profile plumbing and the card/chip form language are shared with PackPal, which is the point of a template.
