import { describe, expect, it } from 'vitest';
import { resolveTestDriveCachePolicy, DEFAULT_HOST_MATRIX } from '../src/v2-matrix-cache.js';

describe('dsh-test-drive v2 dual-baseline matrix and cold/warm cache SLA', () => {
  it('enforces uncached cold install gate (<90s) on main branch', () => {
    const policy = resolveTestDriveCachePolicy({ branch: 'main', eventName: 'push' });
    expect(policy.useCache).toBe(false);
    expect(policy.slaSeconds).toBe(90);
    expect(policy.hostBaselines).toEqual(DEFAULT_HOST_MATRIX);
  });

  it('uses warm cache (<35s) on feature PRs', () => {
    const policy = resolveTestDriveCachePolicy({ branch: 'feat/v2', eventName: 'pull_request' });
    expect(policy.useCache).toBe(true);
    expect(policy.slaSeconds).toBe(35);
  });
});
