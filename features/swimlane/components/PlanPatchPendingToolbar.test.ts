import { describe, expect, it } from 'vitest';

import { planPatchCaptionTone } from './PlanPatchPendingToolbar';

describe('planPatchCaptionTone', () => {
  it('marks a removal in red with a delete icon', () => {
    expect(planPatchCaptionTone({ changes: [], remove: true })).toEqual({
      className: 'text-red-600 dark:text-red-400',
      icon: 'trash',
    });
  });

  it('shows a move to another sprint as a move, not a deletion', () => {
    expect(planPatchCaptionTone({ changes: [], moveToSprintId: 8, remove: true })).toEqual({
      className: '',
      icon: 'arrow-right',
    });
  });

  it('marks an add (including with segments) in green with plan-add', () => {
    expect(planPatchCaptionTone({ changes: [], remove: false })).toEqual({
      className: 'text-green-700 dark:text-green-400',
      icon: 'plan-add',
    });
  });

  it('keeps split icon only when segments is an explicit change', () => {
    expect(planPatchCaptionTone({ changes: ['segments'], remove: false }).icon).toBe(
      'phase-segments'
    );
  });

  it('marks a date move with an arrow', () => {
    expect(planPatchCaptionTone({ changes: ['schedule', 'duration'], remove: false }).icon).toBe(
      'arrow-right'
    );
  });
});
