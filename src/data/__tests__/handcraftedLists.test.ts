import { describe, expect, it } from 'vitest';
import { HANDCRAFTED_LIST_QUESTIONS } from '../handcraftedLists';

describe('HANDCRAFTED_LIST_QUESTIONS data integrity', () => {
  it('contains 25-35 unique, well-formed templates', () => {
    expect(HANDCRAFTED_LIST_QUESTIONS.length).toBeGreaterThanOrEqual(25);
    expect(HANDCRAFTED_LIST_QUESTIONS.length).toBeLessThanOrEqual(35);

    const ids = new Set(HANDCRAFTED_LIST_QUESTIONS.map((q) => q.id));
    expect(ids.size).toBe(HANDCRAFTED_LIST_QUESTIONS.length);
  });

  it('has zero overlap between members and decoys and supports 5-mole rounds', () => {
    for (const q of HANDCRAFTED_LIST_QUESTIONS) {
      expect(q.members.length).toBeGreaterThanOrEqual(2);
      expect(q.decoys.length).toBeGreaterThanOrEqual(4);
      expect(q.members.length + q.decoys.length).toBeGreaterThanOrEqual(5);
      expect(q.explanation.trim().length).toBeGreaterThan(15);

      const memberSet = new Set(q.members.map((m) => m.trim().toLowerCase()));
      for (const decoy of q.decoys) {
        expect(memberSet.has(decoy.text.trim().toLowerCase())).toBe(false);
      }
    }
  });
});
