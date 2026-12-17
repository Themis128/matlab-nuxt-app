import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useModelPredictions } from '../useModelPredictions';

// Mock useApiConfig
const mockUseApiConfig = vi.fn(() => ({
  pythonApiUrl: 'http://localhost:8000',
}));

vi.mock('~/composables/useApiConfig', () => ({
  useApiConfig: () => mockUseApiConfig(),
}));

// Mock useFetch
const mockUseFetch = vi.fn();

vi.mock('nuxt/app', () => ({
  useFetch: (...args: any[]) => mockUseFetch(...args),
}));

describe('useModelPredictions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseFetch.mockReturnValue({
      data: { value: { price: 999, model_used: 'distilled' } },
      error: { value: null },
    });
  });

  it('should return all prediction methods', () => {
    const predictions = useModelPredictions();

    expect(predictions).toHaveProperty('predictPrice');
    expect(predictions).toHaveProperty('predictRam');
    expect(predictions).toHaveProperty('predictBattery');
    expect(predictions).toHaveProperty('predictBrand');
    expect(predictions).toHaveProperty('compareModels');
    expect(predictions).toHaveProperty('getModelInfo');
    expect(predictions).toHaveProperty('getAvailableModels');
    expect(predictions).toHaveProperty('getRecommendedModels');
  });

  it('should get available models', () => {
    const predictions = useModelPredictions();
    const models = predictions.getAvailableModels();

    expect(models.length).toBeGreaterThan(0);
    expect(models[0]).toHaveProperty('type');
    expect(models[0]).toHaveProperty('name');
  });

  it('should get recommended models', () => {
    const predictions = useModelPredictions();
    const models = predictions.getRecommendedModels();

    expect(models.every((m) => m.recommended)).toBe(true);
  });

  it('should predict price with distilled model', async () => {
    const predictions = useModelPredictions();
    const request = {
      ram: 8,
      battery: 4000,
      screen: 6.1,
      weight: 200,
      year: 2023,
      company: 'Apple',
    };

    const result = await predictions.predictPrice(request, 'distilled');

    expect(mockUseFetch).toHaveBeenCalled();
    expect(result.price).toBe(999);
  });

  it('should predict price with other models', async () => {
    const predictions = useModelPredictions();
    const request = {
      ram: 8,
      battery: 4000,
      screen: 6.1,
      weight: 200,
      year: 2023,
      company: 'Apple',
    };

    await predictions.predictPrice(request, 'ensemble_stacking');

    const call = mockUseFetch.mock.calls[0]![0];
    expect(call).toContain('/api/advanced/predict');
  });

  it('should handle prediction errors', async () => {
    mockUseFetch.mockReturnValue({
      data: { value: null },
      error: { value: { message: 'API Error' } },
    });

    const predictions = useModelPredictions();
    const request = {
      ram: 8,
      battery: 4000,
      screen: 6.1,
      weight: 200,
      year: 2023,
      company: 'Apple',
    };

    await expect(predictions.predictPrice(request)).rejects.toThrow();
  });

  it('should compare multiple models', async () => {
    const predictions = useModelPredictions();
    const request = {
      ram: 8,
      battery: 4000,
      screen: 6.1,
      weight: 200,
      year: 2023,
      company: 'Apple',
    };

    const result = await predictions.compareModels(request, ['distilled', 'ensemble_stacking']);

    expect(Object.keys(result)).toHaveLength(2);
  });

  it('should normalize distilled-shaped responses (predicted_price -> price)', async () => {
    // The distilled endpoint returns `predicted_price` instead of `price`.
    // Without normalization, consumers reading `.price` silently got undefined
    // and fell back to client-side heuristics even when the API succeeded.
    mockUseFetch.mockReturnValue({
      data: {
        value: {
          predicted_price: 799,
          model: 'distilled_decision_tree_clean',
        },
      },
      error: { value: null },
    });

    const predictions = useModelPredictions();
    const result = await predictions.predictPrice(
      {
        ram: 8,
        battery: 4000,
        screen: 6.1,
        weight: 200,
        year: 2023,
        company: 'Apple',
      },
      'distilled'
    );

    expect(result.price).toBe(799);
    expect(result.model_used).toBe('distilled_decision_tree_clean');
  });

  it('should preserve mock and scale_warning flags from the backend', async () => {
    mockUseFetch.mockReturnValue({
      data: {
        value: {
          price: 17706.85,
          model_used: 'distilled',
          mock: false,
          scale_warning: 'implausible USD price',
        },
      },
      error: { value: null },
    });

    const predictions = useModelPredictions();
    const result = await predictions.predictPrice(
      {
        ram: 8,
        battery: 4000,
        screen: 6.1,
        weight: 200,
        year: 2023,
        company: 'Apple',
      },
      'distilled'
    );

    expect(result.scale_warning).toBe('implausible USD price');
  });

  it('should throw on empty prediction responses instead of passing null through', async () => {
    mockUseFetch.mockReturnValue({
      data: { value: null },
      error: { value: null },
    });

    const predictions = useModelPredictions();
    await expect(
      predictions.predictPrice({
        ram: 8,
        battery: 4000,
        screen: 6.1,
        weight: 200,
        year: 2023,
        company: 'Apple',
      })
    ).rejects.toThrow();
  });
});
