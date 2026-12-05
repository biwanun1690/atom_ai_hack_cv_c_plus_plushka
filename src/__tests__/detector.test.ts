/**
 * Tests for detection utility functions.
 */

import { describe, it, expect } from 'vitest';
import { getDetectionCounts, CLASS_NAMES, CLASS_COLORS } from '../detection/detector';
import { Detection } from '../db/database';

describe('getDetectionCounts', () => {
  it('should count detections by class', () => {
    const detections: Detection[] = [
      { class: 'apple', className: 'Яблоко', confidence: 0.9, bbox: [0, 0, 10, 10] },
      { class: 'apple', className: 'Яблоко', confidence: 0.8, bbox: [20, 20, 10, 10] },
      { class: 'banana', className: 'Банан', confidence: 0.7, bbox: [40, 40, 10, 10] },
    ];

    const counts = getDetectionCounts(detections);
    
    expect(counts.apple).toBe(2);
    expect(counts.banana).toBe(1);
    expect(counts.pear).toBeUndefined();
    expect(counts.orange).toBeUndefined();
  });

  it('should return empty object for no detections', () => {
    const counts = getDetectionCounts([]);
    expect(Object.keys(counts)).toHaveLength(0);
  });

  it('should handle all classes', () => {
    const detections: Detection[] = [
      { class: 'apple', className: 'Яблоко', confidence: 0.9, bbox: [0, 0, 10, 10] },
      { class: 'banana', className: 'Банан', confidence: 0.8, bbox: [0, 0, 10, 10] },
      { class: 'pear', className: 'Груша', confidence: 0.7, bbox: [0, 0, 10, 10] },
      { class: 'orange', className: 'Апельсин', confidence: 0.6, bbox: [0, 0, 10, 10] },
    ];

    const counts = getDetectionCounts(detections);
    
    expect(counts.apple).toBe(1);
    expect(counts.banana).toBe(1);
    expect(counts.pear).toBe(1);
    expect(counts.orange).toBe(1);
  });
});

describe('CLASS_NAMES', () => {
  it('should have all 4 classes', () => {
    expect(CLASS_NAMES).toHaveProperty('apple');
    expect(CLASS_NAMES).toHaveProperty('banana');
    expect(CLASS_NAMES).toHaveProperty('pear');
    expect(CLASS_NAMES).toHaveProperty('orange');
  });

  it('should have Russian names', () => {
    expect(CLASS_NAMES.apple).toBe('Яблоко');
    expect(CLASS_NAMES.banana).toBe('Банан');
    expect(CLASS_NAMES.pear).toBe('Груша');
    expect(CLASS_NAMES.orange).toBe('Апельсин');
  });
});

describe('CLASS_COLORS', () => {
  it('should have colors for all classes', () => {
    expect(CLASS_COLORS).toHaveProperty('apple');
    expect(CLASS_COLORS).toHaveProperty('banana');
    expect(CLASS_COLORS).toHaveProperty('pear');
    expect(CLASS_COLORS).toHaveProperty('orange');
  });

  it('should have valid hex colors', () => {
    for (const color of Object.values(CLASS_COLORS)) {
      expect(color).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });
});
