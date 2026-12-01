import type { Chore, Member } from './types';

/**
 * Seeded demo household "Maple Street Flat", clearly labelled DEMO,
 * clearable from Settings. Members: You, Priya, Arjun, Meera.
 * The eight demo chores keep their exact ids everywhere they appear.
 */

export const DEMO_HOUSEHOLD_NAME = 'Maple Street Flat';

export const DEMO_MEMBERS: Member[] = [
  { id: 'you', name: 'You', streak: 5, lastDoneDay: null },
  { id: 'priya', name: 'Priya', streak: 3, lastDoneDay: null },
  { id: 'arjun', name: 'Arjun', streak: 2, lastDoneDay: null },
  { id: 'meera', name: 'Meera', streak: 4, lastDoneDay: null },
];

function chore(
  id: string,
  name: string,
  room: string,
  difficulty: Chore['difficulty'],
  minutes: number,
  effort: number,
  tools: string[],
  frequency: Chore['frequency'],
  assigneeId: string,
  day: Chore['day'],
): Chore {
  return {
    id,
    name,
    room,
    difficulty,
    minutes,
    effort,
    tools,
    frequency,
    assigneeId,
    day,
    done: false,
    doneAt: null,
    snoozedTo: null,
    isDemo: true,
  };
}

export const DEMO_CHORES: Chore[] = [
  chore('dishes', 'Wash the dishes', 'Kitchen', 'easy', 15, 2, ['Dish soap', 'Sponge', 'Dish rack'], 'daily', 'you', 'Mon'),
  chore('vacuum-living-room', 'Vacuum the living room', 'Living room', 'medium', 25, 3, ['Vacuum cleaner', 'Crevice tool'], 'weekly', 'priya', 'Tue'),
  chore('clean-bathroom', 'Clean the bathroom', 'Bathroom', 'hard', 30, 4, ['Bathroom cleaner', 'Toilet brush', 'Rubber gloves'], 'weekly', 'arjun', 'Wed'),
  chore('laundry', 'Do the laundry', 'Utility room', 'easy', 20, 2, ['Detergent', 'Laundry basket', 'Drying rack'], 'twice-weekly', 'meera', 'Thu'),
  chore('take-out-bins', 'Take out the bins', 'Outside', 'easy', 10, 1, ['Bin bags', 'Gloves'], 'twice-weekly', 'you', 'Fri'),
  chore('cook-dinner', 'Cook dinner', 'Kitchen', 'medium', 45, 3, ['Chopping board', 'Knife', 'Pans'], 'weekly', 'priya', 'Sat'),
  chore('wipe-kitchen', 'Wipe the kitchen', 'Kitchen', 'easy', 15, 2, ['All-purpose spray', 'Cloths'], 'weekly', 'arjun', 'Sun'),
  chore('water-plants', 'Water the plants', 'Living room', 'easy', 10, 1, ['Watering can', 'Spray bottle'], 'weekly', 'meera', 'Mon'),
];

/** Yesterday's ISO date, used to seed streaks that today can extend. */
function yesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Demo members with lastDoneDay set to yesterday, so streaks are live. */
export function seedMembers(): Member[] {
  const yesterday = yesterdayIso();
  return DEMO_MEMBERS.map((m) => ({ ...m, lastDoneDay: yesterday }));
}

/** Demo chores, fresh copies so the seed is never mutated in place. */
export function seedChores(): Chore[] {
  return DEMO_CHORES.map((c) => ({ ...c, tools: [...c.tools] }));
}
