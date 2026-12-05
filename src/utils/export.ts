import { DetectionResult } from '../db/database';

export function exportToJSON(results: DetectionResult[]): string {
  const exportData = results.map(r => ({
    id: r.id,
    date: r.date,
    imageFilename: r.imageFilename,
    totalObjects: r.totalObjects,
    counts: r.counts,
    modelUsed: r.modelUsed,
    processingTime: r.processingTime,
    detections: r.detections.map(d => ({
      class: d.class,
      className: d.className,
      confidence: Math.round(d.confidence * 1000) / 1000,
      bbox: {
        x: Math.round(d.bbox[0]),
        y: Math.round(d.bbox[1]),
        width: Math.round(d.bbox[2]),
        height: Math.round(d.bbox[3]),
      },
    })),
  }));
  
  return JSON.stringify(exportData, null, 2);
}

export function exportToCSV(results: DetectionResult[]): string {
  const headers = [
    'record_id',
    'date',
    'image_filename',
    'total_objects',
    'apple_count',
    'banana_count',
    'pear_count',
    'orange_count',
    'model_used',
    'processing_time_ms',
    'detection_class',
    'detection_class_name',
    'confidence',
    'bbox_x',
    'bbox_y',
    'bbox_width',
    'bbox_height',
  ];

  const rows: string[] = [headers.join(',')];

  for (const r of results) {
    if (r.detections.length === 0) {
      rows.push([
        r.id,
        r.date,
        `"${r.imageFilename}"`,
        r.totalObjects,
        r.counts.apple || 0,
        r.counts.banana || 0,
        r.counts.pear || 0,
        r.counts.orange || 0,
        r.modelUsed,
        r.processingTime || '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
      ].join(','));
    } else {
      for (const d of r.detections) {
        rows.push([
          r.id,
          r.date,
          `"${r.imageFilename}"`,
          r.totalObjects,
          r.counts.apple || 0,
          r.counts.banana || 0,
          r.counts.pear || 0,
          r.counts.orange || 0,
          r.modelUsed,
          r.processingTime || '',
          d.class,
          `"${d.className}"`,
          (Math.round(d.confidence * 1000) / 1000).toFixed(3),
          Math.round(d.bbox[0]),
          Math.round(d.bbox[1]),
          Math.round(d.bbox[2]),
          Math.round(d.bbox[3]),
        ].join(','));
      }
    }
  }

  return rows.join('\n');
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
