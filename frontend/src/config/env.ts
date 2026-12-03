const DEFAULT_API_URL = 'http://localhost:5000/api/v1';
const DEFAULT_POLL_INTERVAL_MS = 2500;

function parseBooleanEnv(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return fallback;
}

function parsePollInterval(value: string | undefined): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1000) {
    return DEFAULT_POLL_INTERVAL_MS;
  }
  return Math.min(parsed, 10000);
}

export const env = {
  apiUrl: (import.meta.env.VITE_API_URL as string | undefined)?.trim() || DEFAULT_API_URL,
  useMockApi: parseBooleanEnv(
    import.meta.env.VITE_USE_MOCK_API as string | undefined,
    false,
  ),
  pollIntervalMs: parsePollInterval(
    import.meta.env.VITE_POLL_INTERVAL_MS as string | undefined,
  ),
  isDev: import.meta.env.DEV,
} as const;
