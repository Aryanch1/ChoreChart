import type { ChoreStep, Difficulty, Member } from './types';

/**
 * ChoreChart on-device demo generators: the fair split and the how-to
 * steps. Used when the live Java backend is not connected; every
 * result they produce is labelled DEMO.
 *
 * The fair split is honest load balancing, not a coin toss: chores
 * are dealt heaviest-first to whoever has carried the least so far
 * (past history minutes plus what is already assigned this week), so
 * the lightest member gets the next big job. The fairness score is
 * 100 minus the spread of weekly loads, measured by the coefficient
 * of variation — a perfectly even split scores 100.
 */

export interface SplitMemberInput {
  id: string;
  name: string;
}

export interface SplitChoreInput {
  id: string;
  name: string;
  minutes: number;
  effort: number;
  difficulty: Difficulty;
}

export interface SplitHistoryInput {
  memberId: string;
  minutes: number;
}

export interface SplitAssignment {
  choreId: string;
  memberId: string;
  reason: string;
}

export interface SplitResult {
  assignments: SplitAssignment[];
  fairnessScore: number;
  mode: 'demo' | 'live';
}

/**
 * Greedy fair split. Returns an assignment for every chore, a
 * one-line reason per assignment, and a 0-100 fairness score.
 *
 * Edge cases: no members → no assignments, score 0. No chores →
 * no assignments, score 100 (nothing to split is perfectly fair).
 * One member → everything goes to them, score 100.
 */
export function fairSplitDemo(
  members: SplitMemberInput[],
  chores: SplitChoreInput[],
  history: SplitHistoryInput[],
): SplitResult {
  if (members.length === 0) {
    return { assignments: [], fairnessScore: 0, mode: 'demo' };
  }
  if (chores.length === 0) {
    return { assignments: [], fairnessScore: 100, mode: 'demo' };
  }

  const loads = new Map<string, number>();
  for (const m of members) loads.set(m.id, 0);
  for (const h of history) {
    if (loads.has(h.memberId)) {
      loads.set(h.memberId, (loads.get(h.memberId) ?? 0) + Math.max(0, h.minutes));
    }
  }

  // Heaviest first: effort x minutes is the real weight of a chore.
  const ordered = [...chores].sort(
    (a, b) => b.effort * b.minutes - a.effort * a.minutes,
  );

  const assignments: SplitAssignment[] = [];
  for (const chore of ordered) {
    let lightest = members[0];
    for (const m of members) {
      if ((loads.get(m.id) ?? 0) < (loads.get(lightest.id) ?? 0)) lightest = m;
    }
    const before = loads.get(lightest.id) ?? 0;
    const totalAfter = [...loads.values()].reduce((s, v) => s + v, 0) + chore.minutes;
    const average = Math.round(totalAfter / members.length);
    assignments.push({
      choreId: chore.id,
      memberId: lightest.id,
      reason: `${lightest.name} is lightest so far at ${before} min — this takes them to ${before + chore.minutes} min, near the ${average} min household average.`,
    });
    loads.set(lightest.id, before + chore.minutes);
  }

  const finalLoads = members.map((m) => loads.get(m.id) ?? 0);
  const mean = finalLoads.reduce((s, v) => s + v, 0) / finalLoads.length;
  const fairnessScore = fairnessScoreOf(finalLoads, mean);
  return { assignments, fairnessScore, mode: 'demo' };
}

/** 100 when loads are perfectly even, falling as the spread grows. */
export function fairnessScoreOf(loads: number[], mean: number): number {
  if (loads.length <= 1) return 100;
  if (mean <= 0) return 100;
  const variance =
    loads.reduce((s, v) => s + (v - mean) * (v - mean), 0) / loads.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(100, Math.round(100 * (1 - Math.min(1, cv)))));
}

/** A member's total minutes from history entries. */
export function historyLoads(
  members: Member[],
  history: { memberId: string | null; minutes: number }[],
): SplitHistoryInput[] {
  const byId = new Map<string, number>();
  for (const h of history) {
    if (!h.memberId) continue;
    byId.set(h.memberId, (byId.get(h.memberId) ?? 0) + h.minutes);
  }
  return members.map((m) => ({ memberId: m.id, minutes: byId.get(m.id) ?? 0 }));
}

// ---------------------------------------------------------------------------
// How-to steps
// ---------------------------------------------------------------------------

interface StepTemplate {
  steps: ChoreStep[];
  tools: string[];
}

const STEP_TEMPLATES: Record<string, StepTemplate> = {
  dishes: {
    tools: ['Dish soap', 'Sponge', 'Dish rack', 'Tea towel'],
    steps: [
      { title: 'Scrape and stack', detail: 'Scrape food into the bin first. Stack plates together and glasses together so nothing chips.' },
      { title: 'Hot soapy water', detail: 'Fill the sink with hot water and a squirt of soap. Glasses and cutlery go in first — they are the cleanest.' },
      { title: 'Wash, rinse, rack', detail: 'Wash the dirtiest last. Rinse each piece under hot water and stand it in the rack to drain.' },
      { title: 'Wipe and put away', detail: 'Wipe the sink and the draining board, then put everything away dry. A dry rack means no water marks.' },
    ],
  },
  'vacuum-living-room': {
    tools: ['Vacuum cleaner', 'Crevice tool', 'Dusting brush'],
    steps: [
      { title: 'Pick up first', detail: 'Clear the floor — shoes, cables, toys. A vacuum works twice as fast on a clear floor.' },
      { title: 'Edges and corners', detail: 'Use the crevice tool along the skirting boards and into corners where dust gathers.' },
      { title: 'Slow overlapping passes', detail: 'Push slowly in overlapping lines, like mowing a lawn. Two slow passes beat four fast ones.' },
      { title: 'Under the furniture', detail: 'Reach under the sofa and armchairs — that is where most of the dust lives.' },
      { title: 'Empty and store', detail: 'Empty the bin or bag, wind the cord, and put the vacuum back where it lives.' },
    ],
  },
  'clean-bathroom': {
    tools: ['Bathroom cleaner', 'Toilet brush', 'Cloths', 'Rubber gloves'],
    steps: [
      { title: 'Spray and wait', detail: 'Spray the sink, shower and toilet and leave the cleaner to work for five minutes. It does the hard part for you.' },
      { title: 'Toilet first', detail: 'Scrub the bowl with the brush, wipe the seat and base, and flush. Gloves on for this one.' },
      { title: 'Sink and shower', detail: 'Wipe the sink and taps, then scrub the shower tray and rinse the screen until it runs clear.' },
      { title: 'Mirror and floor', detail: 'Buff the mirror with a dry cloth, then mop the floor from the far corner to the door.' },
    ],
  },
  laundry: {
    tools: ['Detergent', 'Laundry basket', 'Drying rack'],
    steps: [
      { title: 'Sort the load', detail: 'Separate lights from darks and check every pocket. One red sock is all it takes.' },
      { title: 'Load and dose', detail: 'Fill the drum loosely — clothes need room to move — and measure the detergent, do not guess.' },
      { title: 'Pick the cycle', detail: 'Cold wash for everyday clothes, hot for towels and bedding. Start the machine.' },
      { title: 'Hang straight away', detail: 'Hang the wash as soon as the cycle ends. Clothes left in the drum start to smell within the hour.' },
      { title: 'Fold and put away', detail: 'Fold dry clothes and put them away. A finished load is a folded load.' },
    ],
  },
  'take-out-bins': {
    tools: ['Bin bags', 'Gloves'],
    steps: [
      { title: 'Tie and lift', detail: 'Tie each bag tightly and lift it out. Check the bottom of the bin for leaks.' },
      { title: 'Line the bin', detail: 'Put a fresh bag in and fold the rim over the edge so it stays put.' },
      { title: 'To the kerb', detail: 'Carry the bags to the outside bin and close the lid properly — open lids invite pests.' },
      { title: 'Wash your hands', detail: 'Bins are the dirtiest job in the house. Wash your hands well when you are done.' },
    ],
  },
  'cook-dinner': {
    tools: ['Chopping board', 'Knife', 'Pans', 'Wooden spoon'],
    steps: [
      { title: 'Plan the plate', detail: 'Pick one protein, one carb and one vegetable. Simple plates get eaten; fussy ones get argued about.' },
      { title: 'Prep everything first', detail: 'Chop, measure and line everything up before the heat goes on. Cooking is calm when the prep is done.' },
      { title: 'Cook in order', detail: 'Start what takes longest. Taste as you go and season little by little.' },
      { title: 'Serve and sit down', detail: 'Plate up, call everyone, and eat together. Then the cook gets the night off washing up.' },
    ],
  },
  'wipe-kitchen': {
    tools: ['All-purpose spray', 'Cloths', 'Sponge'],
    steps: [
      { title: 'Clear the counters', detail: 'Move everything off the worktops so you can actually reach the surface.' },
      { title: 'Spray and wipe', detail: 'Spray the counters and wipe in long strokes. Do the hob last — it is the greasiest.' },
      { title: 'Handles and switches', detail: 'Wipe cupboard handles, the fridge door and light switches. Hands touch these all day.' },
      { title: 'Sink shine', detail: 'Rinse the sink, wipe it dry, and hang the cloth up. A dry sink stays clean longer.' },
    ],
  },
  'water-plants': {
    tools: ['Watering can', 'Spray bottle'],
    steps: [
      { title: 'Finger test', detail: 'Push a finger into the soil. If the top inch is dry, the plant is thirsty; if it is damp, skip it.' },
      { title: 'Water slowly', detail: 'Pour slowly at the base until a little water runs into the saucer. Stop before it floods.' },
      { title: 'Mist the leaves', detail: 'Mist leafy plants lightly. Dusty leaves cannot breathe properly.' },
      { title: 'Empty the saucers', detail: 'Tip away standing water after ten minutes. Roots sitting in water rot.' },
    ],
  },
};

function genericSteps(name: string, difficulty: Difficulty, minutes: number): StepTemplate {
  const careful = difficulty === 'hard' ? 'Take your time — this one needs care, not speed.' : 'Keep a steady pace and it will be done before you know it.';
  return {
    tools: ['Your usual supplies'],
    steps: [
      { title: 'Gather what you need', detail: `Get everything for ${name} together before you start, so you are not hunting for supplies halfway through.` },
      { title: 'Do the main job', detail: `${careful} Work through the room methodically, one section at a time.` },
      { title: 'Check your work', detail: 'Step back and look. The bits you missed are always the ones at eye level or behind the door.' },
      { title: 'Tidy up', detail: 'Put the tools away and wash your hands. A finished chore leaves the room better than you found it.' },
    ],
  };
}

/**
 * How-to steps for any chore. Known demo chores get their own
 * written steps; custom chores get a sensible generic set built from
 * their difficulty and time. Always returns a complete set — never
 * an empty list.
 */
export function generateSteps(
  choreId: string,
  choreName: string,
  difficulty: Difficulty,
  minutes: number,
): { choreId: string; choreName: string; steps: ChoreStep[]; tools: string[]; minutes: number; difficulty: Difficulty; mode: 'demo' } {
  const template = STEP_TEMPLATES[choreId] ?? genericSteps(choreName, difficulty, minutes);
  return {
    choreId,
    choreName,
    steps: template.steps,
    tools: template.tools,
    minutes: Math.max(1, Math.round(minutes)),
    difficulty,
    mode: 'demo',
  };
}
