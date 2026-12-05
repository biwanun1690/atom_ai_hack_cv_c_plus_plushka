import React from 'react';
import { Detection } from '../db/database';
import { CLASS_COLORS, CLASS_NAMES } from '../detection/detector';

interface DetectionResultsProps {
  detections: Detection[];
  counts: Record<string, number>;
  processingTime?: number;
}

export function DetectionResults({ detections, counts, processingTime }: DetectionResultsProps) {
  const classes = ['apple', 'banana', 'pear', 'orange'];

  return (
    <div className="space-y-6">
      {/* Summary counts */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {classes.map(cls => (
          <div
            key={cls}
            className="rounded-lg p-4 text-center border-2 transition-all"
            style={{
              borderColor: counts[cls] ? CLASS_COLORS[cls] : '#e5e7eb',
              backgroundColor: counts[cls] ? `${CLASS_COLORS[cls]}10` : '#f9fafb',
            }}
          >
            <div
              className="text-3xl font-bold"
              style={{ color: counts[cls] ? CLASS_COLORS[cls] : '#9ca3af' }}
            >
              {counts[cls] || 0}
            </div>
            <div className="text-sm font-medium text-gray-600 mt-1">
              {CLASS_NAMES[cls]}
            </div>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="bg-gray-50 rounded-lg p-4 flex items-center justify-between">
        <span className="text-gray-600 font-medium">Всего объектов:</span>
        <span className="text-2xl font-bold text-gray-800">
          {detections.length}
        </span>
      </div>

      {/* Processing time */}
      {processingTime !== undefined && (
        <div className="text-sm text-gray-500 text-right">
          Время обработки: {(processingTime / 1000).toFixed(2)} сек
        </div>
      )}

      {/* Detailed list */}
      {detections.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium text-gray-700">Детали детекции:</h3>
          <div className="max-h-64 overflow-y-auto space-y-1">
            {detections.map((det, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-2 rounded-lg bg-gray-50 text-sm"
              >
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: CLASS_COLORS[det.class] }}
                />
                <span className="font-medium text-gray-700 min-w-[80px]">
                  {det.className}
                </span>
                <span className="text-gray-500">
                  {(det.confidence * 100).toFixed(1)}%
                </span>
                <span className="text-gray-400 text-xs ml-auto">
                  [{Math.round(det.bbox[0])}, {Math.round(det.bbox[1])}, {Math.round(det.bbox[2])}, {Math.round(det.bbox[3])}]
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
