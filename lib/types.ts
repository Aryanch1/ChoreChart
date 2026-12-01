/** ChoreChart types — members, chores, rota, history, profile. */

export type WeekDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export const WEEK_DAYS: WeekDay[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTIES: { id: Difficulty; label: string; blurb: string }[] = [
  { id: 'easy', label: 'Easy', blurb: 'Quick and light' },
  { id: 'medium', label: 'Medium', blurb: 'A proper job' },
  { id: 'hard', label: 'Hard', blurb: 'Needs elbow grease' },
];

export type Frequency = 'daily' | 'weekly' | 'twice-weekly';

export const FREQUENCIES: { id: Frequency; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'twice-weekly', label: 'Twice a week' },
  { id: 'weekly', label: 'Weekly' },
];

export interface Member {
  id: string;
  name: string;
  /** Consecutive days with at least one chore done. */
  streak: number;
  /** ISO date (YYYY-MM-DD) of the last day this member completed a chore. */
  lastDoneDay: string | null;
}

/** The eight demo chore ids — kept exact everywhere they appear. */
export const DEMO_CHORE_IDS = [
  'dishes',
  'vacuum-living-room',
  'clean-bathroom',
  'laundry',
  'take-out-bins',
  'cook-dinner',
  'wipe-kitchen',
  'water-plants',
] as const;

export interface Chore {
  id: string;
  name: string;
  room: string;
  difficulty: Difficulty;
  minutes: number;
  /** Effort 1-5. */
  effort: number;
  tools: string[];
  frequency: Frequency;
  assigneeId: string;
  day: WeekDay;
  done: boolean;
  /** ISO date (YYYY-MM-DD) the chore was last marked done, or null. */
  doneAt: string | null;
  /** ISO date (YYYY-MM-DD) the chore was snoozed to, or null. */
  snoozedTo: string | null;
  /** True when the chore came from the seeded demo household. */
  isDemo: boolean;
}

export interface ChoreStep {
  title: string;
  detail: string;
}

export interface HistoryEntry {
  id: string;
  at: number;
  kind: 'done' | 'snooze' | 'redo' | 'split';
  title: string;
  choreId: string | null;
  memberId: string | null;
  minutes: number;
}

export interface UserProfile {
  uid: string;
  name: string | null;
  email: string | null;
  photo: string | null;
  provider: string | null;
}

/** Weekday of a Date, Monday-first. */
export function weekdayOf(d: Date): WeekDay {
  const js = d.getDay(); // 0 = Sunday
  return WEEK_DAYS[(js + 6) % 7];
}

export function todayDay(): WeekDay {
  return weekdayOf(new Date());
}

export function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function todayIso(): string {
  return toIso(new Date());
}

/** Days of the week up to and including today, Monday-first. */
export function daysSoFarThisWeek(): WeekDay[] {
  const idx = WEEK_DAYS.indexOf(todayDay());
  return WEEK_DAYS.slice(0, idx + 1);
}

/** True when a chore belongs in today's deck. */
export function dueToday(chore: Chore, today: WeekDay, iso: string): boolean {
  if (chore.done) return false;
  // A snoozed chore only reappears on the day it was snoozed to.
  if (chore.snoozedTo) return chore.snoozedTo === iso;
  // Daily chores show up every day; twice-weekly chores show up on
  // their day and again three days later.
  if (chore.frequency === 'daily') return true;
  if (chore.day === today) return true;
  if (chore.frequency === 'twice-weekly') {
    const second = WEEK_DAYS[(WEEK_DAYS.indexOf(chore.day) + 3) % 7];
    if (second === today) return true;
  }
  // Undone chores from earlier this week roll over into today.
  return WEEK_DAYS.indexOf(chore.day) < WEEK_DAYS.indexOf(today);
}

/** Today's deck: everything due today, in rota order. */
export function deckChores(chores: Chore[]): Chore[] {
  const today = todayDay();
  const iso = todayIso();
  return chores.filter((c) => dueToday(c, today, iso));
}

/** Chores marked done today, for the progress pill. */
export function doneTodayCount(chores: Chore[]): number {
  const iso = todayIso();
  return chores.filter((c) => c.done && c.doneAt === iso).length;
}

export function todayProgress(chores: Chore[]): number {
  const done = doneTodayCount(chores);
  const total = done + deckChores(chores).length;
  if (total === 0) return 0;
  return Math.round((done / total) * 100);
}

/** Minutes assigned to each member across the whole week. */
export function memberLoads(
  members: Member[],
  chores: Chore[],
): { member: Member; minutes: number }[] {
  return members.map((member) => ({
    member,
    minutes: chores
      .filter((c) => c.assigneeId === member.id)
      .reduce((sum, c) => sum + c.minutes, 0),
  }));
}

export function householdAverageLoad(members: Member[], chores: Chore[]): number {
  if (members.length === 0) return 0;
  const total = chores.reduce((sum, c) => sum + c.minutes, 0);
  return total / members.length;
}
