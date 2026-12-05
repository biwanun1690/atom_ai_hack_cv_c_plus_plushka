import { openDB, IDBPDatabase } from 'idb';

export interface DetectionResult {
  id?: number;
  image: string; // base64
  imageFilename: string;
  date: string;
  detections: Detection[];
  counts: Record<string, number>;
  totalObjects: number;
  modelUsed: string;
  processingTime?: number;
}

export interface Detection {
  class: string;
  className: string;
  confidence: number;
  bbox: [number, number, number, number]; // [x, y, width, height]
}

const DB_NAME = 'fruit-detection-db';
const DB_VERSION = 1;
const STORE_NAME = 'detections';

let dbInstance: IDBPDatabase | null = null;

export async function getDB(): Promise<IDBPDatabase> {
  if (dbInstance) return dbInstance;
  
  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('date', 'date');
      }
    },
  });
  
  return dbInstance;
}

export async function saveDetection(result: Omit<DetectionResult, 'id'>): Promise<number> {
  const db = await getDB();
  const id = await db.add(STORE_NAME, result);
  return id as number;
}

export async function getAllDetections(): Promise<DetectionResult[]> {
  const db = await getDB();
  const results = await db.getAll(STORE_NAME);
  return results.reverse(); // newest first
}

export async function getDetectionById(id: number): Promise<DetectionResult | undefined> {
  const db = await getDB();
  return db.get(STORE_NAME, id);
}

export async function deleteDetection(id: number): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_NAME, id);
}

export async function deleteAllDetections(): Promise<void> {
  const db = await getDB();
  await db.clear(STORE_NAME);
}
