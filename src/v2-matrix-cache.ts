export const DEFAULT_HOST_MATRIX = ['0.2.3', '0.3.0-rc.3'] as const;

export interface TestDriveCachePolicy {
  useCache: boolean;
  slaSeconds: number;
  hostBaselines: readonly string[];
  reason: string;
}

/**
 * Cold/Warm tiered CI SLA policy:
 * - Pull Requests use warm cache (<35s SLA) for fast developer feedback.
 * - `main` branch enforces cold uncached install (<90s SLA) to prevent cache pollution masking install bugs.
 */
export function resolveTestDriveCachePolicy(input: {
  branch: string;
  eventName?: string;
}): TestDriveCachePolicy {
  const isMain = input.branch === 'main' || input.branch === 'refs/heads/main';
  if (isMain || input.eventName === 'schedule') {
    return {
      useCache: false,
      slaSeconds: 90,
      hostBaselines: DEFAULT_HOST_MATRIX,
      reason: 'main_or_scheduled_cold_install_gate',
    };
  }
  return {
    useCache: true,
    slaSeconds: 35,
    hostBaselines: DEFAULT_HOST_MATRIX,
    reason: 'pr_warm_cache_fast_feedback',
  };
}
