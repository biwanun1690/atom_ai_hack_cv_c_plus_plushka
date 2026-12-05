/**
 * Tests for the export utility functions.
 * Run with: npx vitest run src/__tests__/export.test.ts
 */

import { describe, it, expect } from 'vitest';
import { exportToJSON, exportToCSV } from '../utils/export';
import { DetectionResult } from '../db/database';

const mockResult: DetectionResult = {
  id: 1,
  image: 'data:image/jpeg;base64,test',
  imageFilename: 'test_photo.jpg',
  date: '2026-12-05T10:00:00.000Z',
  detections: [
    {
      class: 'apple',
      className: 'Яблоко',
      confidence: 0.95,
      bbox: [100, 200, 150, 150],
    },
    {
      class: 'banana',
      className: 'Банан',
      confidence: 0.87,
      bbox: [300, 100, 80, 200],
    },
  ],
  counts: { apple: 1, banana: 1 },
  totalObjects: 2,
  modelUsed: 'YOLOv8 (API)',
  processingTime: 250.5,
};

const mockEmptyResult: DetectionResult = {
  id: 2,
  image: 'data:image/jpeg;base64,test2',
  imageFilename: 'empty_photo.jpg',
  date: '2026-12-05T11:00:00.000Z',
  detections: [],
  counts: {},
  totalObjects: 0,
  modelUsed: 'COCO-SSD (TF.js)',
  processingTime: 500,
};

describe('exportToJSON', () => {
  it('should export valid JSON', () => {
    const json = exportToJSON([mockResult]);
    const parsed = JSON.parse(json);
    
    expect(parsed).toHaveLength(1);
    expect(parsed[0].imageFilename).toBe('test_photo.jpg');
    expect(parsed[0].totalObjects).toBe(2);
    expect(parsed[0].detections).toHaveLength(2);
  });

  it('should include all detection details', () => {
    const json = exportToJSON([mockResult]);
    const parsed = JSON.parse(json);
    const det = parsed[0].detections[0];
    
    expect(det.class).toBe('apple');
    expect(det.confidence).toBe(0.95);
    expect(det.bbox).toHaveProperty('x');
    expect(det.bbox).toHaveProperty('y');
    expect(det.bbox).toHaveProperty('width');
    expect(det.bbox).toHaveProperty('height');
  });

  it('should handle empty results', () => {
    const json = exportToJSON([mockEmptyResult]);
    const parsed = JSON.parse(json);
    
    expect(parsed[0].totalObjects).toBe(0);
    expect(parsed[0].detections).toHaveLength(0);
  });

  it('should handle multiple results', () => {
    const json = exportToJSON([mockResult, mockEmptyResult]);
    const parsed = JSON.parse(json);
    
    expect(parsed).toHaveLength(2);
  });
});

describe('exportToCSV', () => {
  it('should export valid CSV with headers', () => {
    const csv = exportToCSV([mockResult]);
    const lines = csv.split('\n');
    
    expect(lines.length).toBeGreaterThan(1);
    expect(lines[0]).toContain('record_id');
    expect(lines[0]).toContain('date');
    expect(lines[0]).toContain('detection_class');
  });

  it('should have one row per detection', () => {
    const csv = exportToCSV([mockResult]);
    const lines = csv.split('\n');
    
    // Header + 2 detections
    expect(lines.length).toBe(3);
  });

  it('should include empty results', () => {
    const csv = exportToCSV([mockEmptyResult]);
    const lines = csv.split('\n');
    
    // Header + 1 row for empty result
    expect(lines.length).toBe(2);
  });

  it('should contain correct class names', () => {
    const csv = exportToCSV([mockResult]);
    
    expect(csv).toContain('apple');
    expect(csv).toContain('banana');
  });
});
