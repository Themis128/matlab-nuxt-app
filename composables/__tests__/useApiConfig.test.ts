import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Nuxt composables before import
const mockRuntimeConfig = {
  public: {
    apiBase: 'http://localhost:8000',
    pyApiDisabled: false,
  },
};

// Mock useRuntimeConfig globally
vi.mock('#app', () => ({
  useRuntimeConfig: () => mockRuntimeConfig,
}));

// Make useRuntimeConfig available globally
vi.stubGlobal('useRuntimeConfig', () => mockRuntimeConfig);

// Mock process.client
vi.stubGlobal('process', {
  ...process,
  client: false,
});

// Import after mocking
import { useApiConfig } from '../useApiConfig';

describe('useApiConfig', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset config
    mockRuntimeConfig.public.apiBase = 'http://localhost:8000';
    mockRuntimeConfig.public.pyApiDisabled = false;
  });

  it('should return empty base URL on client (same-origin Nitro proxy)', () => {
    // import.meta.client is true under vitest, so the composable returns ''
    // and callers hit the same-origin /api/* proxy (avoids CORS).
    const { pythonApiUrl } = useApiConfig();
    expect(pythonApiUrl).toBe('');
  });

  it('should return isPythonApiDisabled flag', () => {
    const { isPythonApiDisabled } = useApiConfig();
    expect(typeof isPythonApiDisabled).toBe('boolean');
    expect(isPythonApiDisabled).toBe(false);
  });

  it('should ignore apiBase on client (proxy takes precedence)', () => {
    // apiBase is only consulted during SSR; on the client the same-origin
    // proxy wins regardless of the configured value.
    mockRuntimeConfig.public.apiBase = 'https://api.example.com';
    const { pythonApiUrl } = useApiConfig();
    expect(pythonApiUrl).toBe('');
    // Reset
    mockRuntimeConfig.public.apiBase = 'http://localhost:8000';
  });
});
