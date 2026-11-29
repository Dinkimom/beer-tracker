import { describe, expect, it } from 'vitest';

import { sprintResultsVerdict } from './sprintResultsMoment';

describe('sprintResultsVerdict', () => {
  it('names the sprint by its glasses', () => {
    expect(sprintResultsVerdict(5)).toBe('great');
    expect(sprintResultsVerdict(4.3)).toBe('good');
    expect(sprintResultsVerdict(3)).toBe('fair');
    expect(sprintResultsVerdict(1.2)).toBe('weak');
  });
});
