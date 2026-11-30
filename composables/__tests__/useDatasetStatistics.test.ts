import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useDatasetStatistics } from '../useDatasetStatistics';

const mockFetch = vi.fn();
vi.stubGlobal('$fetch', mockFetch);

const payload = {
  totalPhones: 914,
  totalRecords: 914,
  totalModels: 914,
  columns: ['modelName'],
  companies: ['Apple', 'Samsung'],
  brands: ['Apple', 'Samsung'],
  priceRange: { min: 100, max: 2000, avg: 600 },
  ramOptions: [4, 6, 8],
  ramDistribution: { '6': 300, '8': 400 },
  batteryRange: { min: 3000, max: 6000, avg: 4500 },
  yearRange: { min: 2015, max: 2025 },
  yearDistribution: { '2024': 100, '2025': 80 },
  topBrands: [{ name: 'Apple', count: 200, percentage: 21.9 }],
  averageSpecs: { price: 600, ram: 6.5, battery: 4500, screen: 6.4 },
};

describe('useDatasetStatistics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return statistics interface', () => {
    const stats = useDatasetStatistics();

    expect(stats).toHaveProperty('statistics');
    expect(stats).toHaveProperty('isLoading');
    expect(stats).toHaveProperty('error');
    expect(stats).toHaveProperty('refreshStatistics');
    expect(stats).toHaveProperty('getStatistics');
  });

  it('should fetch /api/dataset/statistics and cache the result', async () => {
    mockFetch.mockResolvedValue(payload);
    const stats = useDatasetStatistics();

    const result = await stats.fetchStatistics();

    expect(mockFetch).toHaveBeenCalledWith('/api/dataset/statistics');
    expect(result?.totalRecords).toBe(914);
    expect(stats.statistics.value?.brands).toEqual(['Apple', 'Samsung']);

    // Second call returns the cached value without refetching
    await stats.fetchStatistics();
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('should expose real ram and year distributions', async () => {
    mockFetch.mockResolvedValue(payload);
    const stats = useDatasetStatistics();
    await stats.fetchStatistics();

    expect(stats.getRamDistribution()).toEqual([
      { ram: 6, count: 300 },
      { ram: 8, count: 400 },
    ]);
    expect(stats.getYearDistribution()).toEqual([
      { year: 2024, count: 100 },
      { year: 2025, count: 80 },
    ]);
    expect(stats.getBrandDistribution()).toEqual(payload.topBrands);
    expect(stats.getPriceStats()).toEqual(payload.priceRange);
  });

  it('should surface fetch errors', async () => {
    mockFetch.mockRejectedValue(new Error('boom'));
    const stats = useDatasetStatistics();

    const result = await stats.fetchStatistics();

    expect(result).toBeNull();
    expect(stats.error.value).toBe('boom');
    expect(stats.isLoading.value).toBe(false);
  });
});
