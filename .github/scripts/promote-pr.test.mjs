import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateCheckRuns, hasPromotableDiff } from './promote-pr.mjs';

describe('CI/CD branch promotion helpers', () => {
  it('marks checks as passed only when latest required runs succeeded', () => {
    const checks = [
      { id: 1, name: 'Lint, Typecheck, Tests & Build', status: 'completed', conclusion: 'failure' },
      { id: 2, name: 'Lint, Typecheck, Tests & Build', status: 'completed', conclusion: 'success' },
      { id: 3, name: 'Verify QA Staging Bundle', status: 'completed', conclusion: 'success' },
    ];
    const res = evaluateCheckRuns(checks, [
      'Lint, Typecheck, Tests & Build',
      'Verify QA Staging Bundle',
    ]);
    assert.equal(res.state, 'passed');
  });

  it('detects pending and failing check runs accurately', () => {
    const pending = evaluateCheckRuns(
      [{ id: 1, name: 'Lint, Typecheck, Tests & Build', status: 'in_progress', conclusion: null }],
      ['Lint, Typecheck, Tests & Build'],
    );
    assert.equal(pending.state, 'pending');

    const failed = evaluateCheckRuns(
      [{ id: 1, name: 'Verify QA Staging Bundle', status: 'completed', conclusion: 'failure' }],
      ['Verify QA Staging Bundle'],
    );
    assert.equal(failed.state, 'failed');
  });

  it('skips promotion when compare has zero file changes', () => {
    assert.equal(hasPromotableDiff({ ahead_by: 0, files: [] }), false);
    assert.equal(hasPromotableDiff({ ahead_by: 2, files: [] }), false);
    assert.equal(hasPromotableDiff({ ahead_by: 1, files: [{ filename: 'README.md' }] }), true);
  });
});
