import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useModelComparison } from '../useModelComparison';

const mockNavigateTo = vi.fn();
vi.stubGlobal('navigateTo', mockNavigateTo);

const mockModels = [
  {
    id: '1',
    name: 'iPhone 15',
    brand: 'Apple',
    price: 999,
    year: 2023,
    ram: 8,
    battery: 4000,
    screen: 6.1,
  },
  {
    id: '2',
    name: 'Samsung S24',
    brand: 'Samsung',
    price: 899,
    year: 2024,
    ram: 12,
    battery: 4500,
    screen: 6.2,
  },
];

describe('useModelComparison', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with empty models array', () => {
    const comparison = useModelComparison();

    expect(comparison.models.value).toEqual([]);
    expect(comparison.canAddMore.value).toBe(true);
  });

  it('should add model to comparison', () => {
    const comparison = useModelComparison();
    comparison.addModel(mockModels[0]!);

    expect(comparison.models.value).toHaveLength(1);
    expect(comparison.models.value[0]).toEqual(mockModels[0]!);
  });

  it('should not add duplicate models', () => {
    const comparison = useModelComparison();
    comparison.addModel(mockModels[0]!);
    comparison.addModel(mockModels[0]!);

    expect(comparison.models.value).toHaveLength(1);
  });

  it('should cap at maxModels and drop the oldest', () => {
    const comparison = useModelComparison();
    for (let i = 0; i < comparison.maxModels + 1; i++) {
      comparison.addModel({ ...mockModels[0]!, id: String(i) });
    }

    expect(comparison.models.value).toHaveLength(comparison.maxModels);
    expect(comparison.models.value[0]!.id).toBe('1');
    expect(comparison.canAddMore.value).toBe(false);
  });

  it('should remove model by index', () => {
    const comparison = useModelComparison();
    comparison.addModel(mockModels[0]!);
    comparison.addModel(mockModels[1]!);
    comparison.removeModel(0);

    expect(comparison.models.value).toHaveLength(1);
    expect(comparison.models.value[0]).toEqual(mockModels[1]);
  });

  it('should not remove model if index is out of bounds', () => {
    const comparison = useModelComparison();
    comparison.addModel(mockModels[0]!);
    comparison.addModel(mockModels[1]!);
    comparison.removeModel(10);

    expect(comparison.models.value).toHaveLength(2);
  });

  it('should clear all models', () => {
    const comparison = useModelComparison();
    comparison.addModel(mockModels[0]!);
    comparison.addModel(mockModels[1]!);
    comparison.clearComparison();

    expect(comparison.models.value).toHaveLength(0);
  });

  it('should update canAddMore when models are added', () => {
    const comparison = useModelComparison();
    expect(comparison.canAddMore.value).toBe(true);

    comparison.addModel(mockModels[0]!);
    comparison.addModel(mockModels[1]!);
    comparison.addModel({ ...mockModels[0]!, id: '3' });
    comparison.addModel({ ...mockModels[0]!, id: '4' });

    expect(comparison.canAddMore.value).toBe(false);
  });

  it('should report whether a model is in comparison', () => {
    const comparison = useModelComparison();
    comparison.addModel(mockModels[0]!);

    expect(comparison.isInComparison('1')).toBe(true);
    expect(comparison.isInComparison('999')).toBe(false);
  });

  it('should return comparison data for charts', () => {
    const comparison = useModelComparison();
    comparison.addModel(mockModels[0]!);

    const data = comparison.getComparisonData();
    expect(data.models).toHaveLength(1);
    expect(data.metrics).toContain('price');
    expect(data.data[0]).toMatchObject({ name: 'iPhone 15', price: 999 });
  });

  it('should navigate to comparison page when models exist', () => {
    const comparison = useModelComparison();
    comparison.addModel(mockModels[0]!);
    comparison.navigateToComparison();

    expect(mockNavigateTo).toHaveBeenCalledWith('/compare');
  });

  it('should not navigate when comparison is empty', () => {
    const comparison = useModelComparison();
    comparison.navigateToComparison();

    expect(mockNavigateTo).not.toHaveBeenCalled();
  });
});
