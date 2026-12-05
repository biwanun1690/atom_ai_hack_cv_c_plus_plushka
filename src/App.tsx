import React, { useState, useCallback, useEffect } from 'react';
import { ImageUpload } from './components/ImageUpload';
import { DetectionCanvas } from './components/DetectionCanvas';
import { DetectionResults } from './components/DetectionResults';
import { HistoryPanel } from './components/HistoryPanel';
import { DetectionResult, saveDetection } from './db/database';
import {
  detectFruitsAPI,
  detectFruitsTensorFlow,
  detectFruitsDemo,
  getDetectionCounts,
  checkApiAvailability,
  DetectionMode,
  CLASS_NAMES,
} from './detection/detector';
import { Detection } from './db/database';
import {
  Scan,
  Save,
  History,
  Camera,
  Server,
  Cpu,
  FlaskConical,
  CheckCircle2,
  XCircle,
  Loader2,
  Info,
} from 'lucide-react';

type AppView = 'detect' | 'history' | 'result';
type DetectionEngine = 'api' | 'tensorflow' | 'demo';

function App() {
  const [view, setView] = useState<AppView>('detect');
  const [engine, setEngine] = useState<DetectionEngine>('demo');
  const [apiAvailable, setApiAvailable] = useState(false);
  const [checkingApi, setCheckingApi] = useState(true);

  // Detection state
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [currentImageElement, setCurrentImageElement] = useState<HTMLImageElement | null>(null);
  const [currentFilename, setCurrentFilename] = useState<string>('');
  const [detections, setDetections] = useState<Detection[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [processingTime, setProcessingTime] = useState<number | undefined>();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // History
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [selectedResult, setSelectedResult] = useState<DetectionResult | null>(null);

  // Check API availability on mount
  useEffect(() => {
    checkApiAvailability().then(available => {
      setApiAvailable(available);
      setCheckingApi(false);
      if (available) {
        setEngine('api');
      }
    });
  }, []);

  const handleImageLoad = useCallback(async (
    imageData: string,
    imageElement: HTMLImageElement,
    filename: string
  ) => {
    setCurrentImage(imageData);
    setCurrentImageElement(imageElement);
    setCurrentFilename(filename);
    setDetections([]);
    setCounts({});
    setProcessingTime(undefined);
    setError(null);
    setSaved(false);
    setSelectedResult(null);
  }, []);

  const handleDetect = useCallback(async () => {
    if (!currentImage || !currentImageElement) return;

    setIsProcessing(true);
    setError(null);

    try {
      let result: { detections: Detection[]; processingTime: number };

      switch (engine) {
        case 'api':
          result = await detectFruitsAPI(currentImage);
          break;
        case 'tensorflow':
          result = await detectFruitsTensorFlow(currentImageElement);
          break;
        case 'demo':
          result = detectFruitsDemo(
            currentImageElement.naturalWidth,
            currentImageElement.naturalHeight
          );
          break;
      }

      setDetections(result.detections);
      setCounts(getDetectionCounts(result.detections));
      setProcessingTime(result.processingTime);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка детекции');
    } finally {
      setIsProcessing(false);
    }
  }, [currentImage, currentImageElement, engine]);

  const handleSave = useCallback(async () => {
    if (!currentImage || detections.length === 0 && !currentImage) return;

    try {
      await saveDetection({
        image: currentImage!,
        imageFilename: currentFilename,
        date: new Date().toISOString(),
        detections,
        counts,
        totalObjects: detections.length,
        modelUsed: engine === 'api' ? 'YOLOv8 (API)' : engine === 'tensorflow' ? 'COCO-SSD (TF.js)' : 'Демо',
        processingTime,
      });
      setSaved(true);
      setHistoryRefresh(prev => prev + 1);
    } catch (err) {
      setError('Ошибка сохранения');
    }
  }, [currentImage, currentFilename, detections, counts, engine, processingTime]);

  const handleSelectResult = useCallback((result: DetectionResult) => {
    setSelectedResult(result);
    setCurrentImage(result.image);
    setCurrentFilename(result.imageFilename);
    setDetections(result.detections);
    setCounts(result.counts);
    setProcessingTime(result.processingTime);
    setView('result');
  }, []);

  const engineOptions: { value: DetectionEngine; label: string; icon: React.ReactNode; available: boolean }[] = [
    {
      value: 'api',
      label: 'YOLOv8 (Python API)',
      icon: <Server className="w-4 h-4" />,
      available: apiAvailable,
    },
    {
      value: 'tensorflow',
      label: 'COCO-SSD (TensorFlow.js)',
      icon: <Cpu className="w-4 h-4" />,
      available: true,
    },
    {
      value: 'demo',
      label: 'Демо-режим',
      icon: <FlaskConical className="w-4 h-4" />,
      available: true,
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-blue-500 rounded-xl flex items-center justify-center">
                <Camera className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">FruitDetect</h1>
                <p className="text-xs text-gray-500">Детекция фруктов на изображениях</p>
              </div>
            </div>

            <nav className="flex gap-1">
              <button
                onClick={() => setView('detect')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                  view === 'detect' || view === 'result'
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Scan className="w-4 h-4" />
                Детекция
              </button>
              <button
                onClick={() => setView('history')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                  view === 'history'
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <History className="w-4 h-4" />
                История
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Detection View */}
        {(view === 'detect' || view === 'result') && (
          <div className="space-y-6">
            {/* Engine selector */}
            <div className="bg-white rounded-xl p-4 shadow-sm border">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-gray-700">Модель детекции:</span>
                {engineOptions.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => opt.available && setEngine(opt.value)}
                    disabled={!opt.available}
                    className={`px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5 transition-all ${
                      engine === opt.value
                        ? 'bg-blue-500 text-white shadow-sm'
                        : opt.available
                        ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        : 'bg-gray-50 text-gray-300 cursor-not-allowed'
                    }`}
                  >
                    {opt.icon}
                    {opt.label}
                    {opt.value === 'api' && checkingApi && (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    )}
                    {opt.value === 'api' && !checkingApi && apiAvailable && (
                      <CheckCircle2 className="w-3 h-3 text-green-300" />
                    )}
                    {opt.value === 'api' && !checkingApi && !apiAvailable && (
                      <XCircle className="w-3 h-3 text-red-300" />
                    )}
                  </button>
                ))}
              </div>
              {!apiAvailable && engine === 'api' && (
                <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                  <Info className="w-3 h-3" />
                  Python API недоступен. Запустите бэкенд: <code className="bg-gray-100 px-1 rounded">python backend/server.py</code>
                </p>
              )}
            </div>

            {/* Upload */}
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <ImageUpload onImageLoad={handleImageLoad} isProcessing={isProcessing} />
            </div>

            {/* Detect button */}
            {currentImage && (
              <div className="flex gap-3">
                <button
                  onClick={handleDetect}
                  disabled={isProcessing}
                  className="flex-1 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium
                    hover:from-blue-600 hover:to-blue-700 transition-all shadow-sm
                    disabled:opacity-50 disabled:cursor-not-allowed
                    flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Обработка...
                    </>
                  ) : (
                    <>
                      <Scan className="w-5 h-5" />
                      Обнаружить фрукты
                    </>
                  )}
                </button>

                {detections.length > 0 && !saved && (
                  <button
                    onClick={handleSave}
                    className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-medium
                      hover:from-green-600 hover:to-green-700 transition-all shadow-sm
                      flex items-center justify-center gap-2"
                  >
                    <Save className="w-5 h-5" />
                    Сохранить
                  </button>
                )}
                {saved && (
                  <div className="px-6 py-3 bg-green-100 text-green-700 rounded-xl font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    Сохранено
                  </div>
                )}
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Results */}
            {(detections.length > 0 || selectedResult) && currentImage && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border">
                  <DetectionCanvas
                    imageData={currentImage}
                    detections={detections}
                    imageElement={currentImageElement || (selectedResult ? (() => {
                      const img = new Image();
                      img.src = selectedResult.image;
                      return img;
                    })() : null)}
                  />
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border">
                  <h3 className="font-semibold text-gray-800 mb-4">Результаты</h3>
                  <DetectionResults
                    detections={detections}
                    counts={counts}
                    processingTime={processingTime}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* History View */}
        {view === 'history' && (
          <div className="bg-white rounded-xl p-6 shadow-sm border">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <History className="w-5 h-5" />
              История детекций
            </h2>
            <HistoryPanel
              onSelectResult={handleSelectResult}
              refreshTrigger={historyRefresh}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t bg-white">
        <div className="max-w-6xl mx-auto px-4 py-4 text-center text-sm text-gray-500">
          FruitDetect — Хакатон «Еда и напитки» • Детекция яблок, бананов, груш и апельсинов
        </div>
      </footer>
    </div>
  );
}

export default App;
