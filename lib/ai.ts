import { Platform } from 'react-native';

import { API_BASE, API_BASE_DEFAULT, backendUrl } from './config';
import { fairSplitDemo, generateSteps, type SplitResult } from './demoSplit';
import type { Chore, Difficulty, Member } from './types';

/**
 * ChoreChart backend client. The Java backend serves
 * POST /api/split (fair weekly rota) and POST /api/steps (how-to
 * steps for a chore). When it does not answer — no deployment yet,
 * no network — every call falls back to the on-device demo
 * generators (lib/demoSplit.ts) and the result is labelled DEMO, so
 * the app is always useful and never presents demo output as live.
 *
 * No API key lives in this file or anywhere in app code.
 */

function baseUrl(): string {
  if (API_BASE) return API_BASE;
  if (Platform.OS === 'web') return '';
  return API_BASE_DEFAULT;
}

/** True when a backend origin is configured at all. */
export function backendConfigured(): boolean {
  return backendUrl.trim().length > 0 || Platform.OS !== 'web';
}

async function postJson<T>(path: string, body: unknown, timeoutMs = 8000): Promise<T | null> {
  const url = `${baseUrl()}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface BackendSplit {
  assignments?: { choreId?: string; memberId?: string; reason?: string }[];
  fairnessScore?: number;
  mode?: string;
}

/**
 * Ask the backend for this week's fair split; fall back to the
 * on-device generator when it does not answer. The returned mode
 * says which one it was.
 */
export async function fairSplitRemote(
  members: Member[],
  chores: Chore[],
  history: { memberId: string; minutes: number }[],
): Promise<SplitResult> {
  const memberInput = members.map((m) => ({ id: m.id, name: m.name }));
  const choreInput = chores.map((c) => ({
    id: c.id,
    name: c.name,
    minutes: c.minutes,
    effort: c.effort,
    difficulty: c.difficulty,
  }));
  const live = await postJson<BackendSplit>('/api/split', {
    members: memberInput,
    chores: choreInput,
    history,
  });
  if (
    live &&
    Array.isArray(live.assignments) &&
    live.assignments.length === chores.length &&
    typeof live.fairnessScore === 'number'
  ) {
    const assignments = live.assignments
      .filter((a) => typeof a.choreId === 'string' && typeof a.memberId === 'string')
      .map((a) => ({
        choreId: a.choreId as string,
        memberId: a.memberId as string,
        reason:
          typeof a.reason === 'string' && a.reason.trim()
            ? a.reason.trim()
            : 'Balanced against the household load this week.',
      }));
    if (assignments.length === chores.length) {
      return {
        assignments,
        fairnessScore: Math.max(0, Math.min(100, Math.round(live.fairnessScore))),
        mode: 'live',
      };
    }
  }
  return fairSplitDemo(memberInput, choreInput, history);
}

export interface StepsResult {
  choreId: string;
  choreName: string;
  steps: { title: string; detail: string }[];
  tools: string[];
  minutes: number;
  difficulty: Difficulty;
  mode: 'demo' | 'live';
}

interface BackendSteps {
  choreId?: string;
  choreName?: string;
  steps?: { title?: string; detail?: string }[];
  tools?: string[];
  minutes?: number;
  difficulty?: string;
  mode?: string;
}

/** How-to steps for a chore — live when the backend answers, demo otherwise. */
export async function stepsRemote(chore: Chore): Promise<StepsResult> {
  const live = await postJson<BackendSteps>('/api/steps', {
    choreId: chore.id,
    choreName: chore.name,
    difficulty: chore.difficulty,
    minutes: chore.minutes,
  });
  if (live && Array.isArray(live.steps) && live.steps.length > 0) {
    const steps = live.steps
      .filter((s) => typeof s.title === 'string' && s.title.trim())
      .map((s) => ({
        title: (s.title as string).trim(),
        detail: typeof s.detail === 'string' ? s.detail.trim() : '',
      }));
    if (steps.length > 0) {
      return {
        choreId: chore.id,
        choreName: chore.name,
        steps,
        tools: Array.isArray(live.tools)
          ? live.tools.filter((t): t is string => typeof t === 'string')
          : chore.tools,
        minutes: typeof live.minutes === 'number' && live.minutes > 0 ? live.minutes : chore.minutes,
        difficulty:
          live.difficulty === 'easy' || live.difficulty === 'medium' || live.difficulty === 'hard'
            ? live.difficulty
            : chore.difficulty,
        mode: 'live',
      };
    }
  }
  return generateSteps(chore.id, chore.name, chore.difficulty, chore.minutes);
}

/** True when the backend answers its health check. */
export async function backendAlive(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${baseUrl()}/api/split`, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    // The endpoint answers 405 to GET when it is up; any HTTP answer means alive.
    return res.status === 405 || res.ok;
  } catch {
    return false;
  }
}
