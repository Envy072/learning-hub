import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, loadState, saveState } from '../lib/storage';
import { createSeedState, STATE_VERSION } from '../data/seed';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, v),
  };
}

describe('LocalStorage persistence', () => {
  it('seeds fresh demo data when nothing is stored', () => {
    const result = loadState(memoryStorage());
    expect(result.status).toBe('fresh');
    expect(result.state.enrolments.length).toBeGreaterThan(0);
  });

  it('round-trips saved state', () => {
    const storage = memoryStorage();
    const state = createSeedState();
    state.profile.firstName = 'Alex';
    expect(saveState(state, storage)).toBe(true);
    const loaded = loadState(storage);
    expect(loaded.status).toBe('loaded');
    expect(loaded.state.profile.firstName).toBe('Alex');
    expect(loaded.state.enrolments).toEqual(state.enrolments);
  });

  it('recovers from corrupt JSON with demo defaults', () => {
    const result = loadState(memoryStorage({ [STORAGE_KEY]: '{not json' }));
    expect(result.status).toBe('recovered');
    expect(result.state.version).toBe(STATE_VERSION);
  });

  it('drops invalid entries, unknown courses and duplicate enrolments', () => {
    const state = createSeedState();
    const tampered = {
      ...state,
      enrolments: [
        ...state.enrolments,
        { courseId: 'workplace-safety', completedModuleIds: [] }, // duplicate
        { courseId: 'does-not-exist', completedModuleIds: [] },
        { courseId: 'sql-basics', completedModuleIds: ['sql-basics-m1', 'bogus-module', 42] },
        'garbage',
      ],
      notifications: [...state.notifications, { id: 'x', title: 'bad', category: 'nope' }],
      profile: { ...state.profile, firstName: '', interests: ['Leadership', 'Not a category'], weeklyGoalMinutes: -5 },
    };
    const result = loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify(tampered) }));
    expect(result.status).toBe('recovered');
    const ids = result.state.enrolments.map((e) => e.courseId);
    expect(ids.filter((id) => id === 'workplace-safety')).toHaveLength(1);
    expect(ids).not.toContain('does-not-exist');
    expect(result.state.enrolments.find((e) => e.courseId === 'sql-basics')!.completedModuleIds).toEqual(['sql-basics-m1']);
    expect(result.state.notifications).toHaveLength(state.notifications.length);
    expect(result.state.profile.firstName).toBe('Yasin'); // empty name rejected, falls back to demo default
    expect(result.state.profile.interests).toEqual(['Leadership']);
    expect(result.state.profile.weeklyGoalMinutes).toBe(120);
  });

  it('resets data saved by an incompatible version', () => {
    const result = loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 999 }) }));
    expect(result.status).toBe('recovered');
  });

  it('reports failure when storage throws (e.g. quota exceeded)', () => {
    const storage = memoryStorage();
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    expect(saveState(createSeedState(), storage)).toBe(false);
  });
});
