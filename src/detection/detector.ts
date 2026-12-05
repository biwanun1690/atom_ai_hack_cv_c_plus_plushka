import { Detection } from '../db/database';
export type { Detection } from '../db/database';

// Mapping from COCO-SSD classes to our fruit classes
const COCO_TO_FRUIT: Record<string, string> = {
  'apple': 'apple',
  'banana': 'banana',
  'orange': 'orange',
};

// Class display names in Russian
export const CLASS_NAMES: Record<string, string> = {
  'apple': 'Яблоко',
  'banana': 'Банан',
  'pear': 'Груша',
  'orange': 'Апельсин',
};

// Class colors for bounding boxes
export const CLASS_COLORS: Record<string, string> = {
  'apple': '#e74c3c',
  'banana': '#f1c40f',
  'pear': '#27ae60',
  'orange': '#e67e22',
};

export interface DetectionMode {
  type: 'api' | 'tensorflow' | 'demo';
  available: boolean;
  name: string;
}

const API_URL = 'http://localhost:8000';

export async function checkApiAvailability(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/health`, { 
      method: 'GET',
      signal: AbortSignal.timeout(3000)
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function detectFruitsAPI(imageData: string): Promise<{
  detections: Detection[];
  processingTime: number;
}> {
  const startTime = performance.now();
  
  const response = await fetch(`${API_URL}/detect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: imageData }),
  });

  if (!response.ok) {
    throw new Error('API detection failed');
  }

  const data = await response.json();
  const processingTime = performance.now() - startTime;

  const detections: Detection[] = data.detections.map((d: any) => ({
    class: d.class,
    className: CLASS_NAMES[d.class] || d.class,
    confidence: d.confidence,
    bbox: d.bbox,
  }));

  return { detections, processingTime };
}

export async function detectFruitsTensorFlow(imageElement: HTMLImageElement): Promise<{
  detections: Detection[];
  processingTime: number;
}> {
  const cocoSsd = await import('@tensorflow-models/coco-ssd');
  const tf = await import('@tensorflow/tfjs');
  
  // Suppress TF warnings
  tf.disableDeprecationWarnings();
  
  const model = await cocoSsd.load({
    base: 'lite_mobilenet_v2',
  });

  const startTime = performance.now();
  const predictions = await model.detect(imageElement);
  const processingTime = performance.now() - startTime;

  const detections: Detection[] = predictions
    .filter(p => COCO_TO_FRUIT[p.class])
    .map(p => ({
      class: COCO_TO_FRUIT[p.class],
      className: CLASS_NAMES[COCO_TO_FRUIT[p.class]],
      confidence: p.score,
      bbox: p.bbox as [number, number, number, number],
    }));

  model.dispose();

  return { detections, processingTime };
}

export function detectFruitsDemo(imageWidth: number, imageHeight: number): {
  detections: Detection[];
  processingTime: number;
} {
  const classes = ['apple', 'banana', 'pear', 'orange'];
  const numDetections = Math.floor(Math.random() * 6) + 1;
  const detections: Detection[] = [];

  for (let i = 0; i < numDetections; i++) {
    const cls = classes[Math.floor(Math.random() * classes.length)];
    const w = Math.random() * 100 + 50;
    const h = Math.random() * 100 + 50;
    const x = Math.random() * (imageWidth - w);
    const y = Math.random() * (imageHeight - h);

    detections.push({
      class: cls,
      className: CLASS_NAMES[cls],
      confidence: Math.random() * 0.4 + 0.6,
      bbox: [x, y, w, h],
    });
  }

  return { detections, processingTime: Math.random() * 500 + 200 };
}

export function getDetectionCounts(detections: Detection[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const d of detections) {
    counts[d.class] = (counts[d.class] || 0) + 1;
  }
  return counts;
}
