import React, { useState, useEffect } from 'react';
import { DetectionResult, getAllDetections, deleteDetection, deleteAllDetections } from '../db/database';
import { CLASS_NAMES, CLASS_COLORS } from '../detection/detector';
import { exportToJSON, exportToCSV, downloadFile } from '../utils/export';
import { Trash2, Download, Eye, Clock, Database, AlertTriangle } from 'lucide-react';

interface HistoryPanelProps {
  onSelectResult: (result: DetectionResult) => void;
  refreshTrigger: number;
}

export function HistoryPanel({ onSelectResult, refreshTrigger }: HistoryPanelProps) {
  const [results, setResults] = useState<DetectionResult[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    loadResults();
  }, [refreshTrigger]);

  const loadResults = async () => {
    setLoading(true);
    try {
      const data = await getAllDetections();
      setResults(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    }
    setLoading(false);
  };

  const toggleSelect = (id: number) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === results.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(results.map(r => r.id!)));
    }
  };

  const handleDeleteSelected = async () => {
    for (const id of selected) {
      await deleteDetection(id);
    }
    setSelected(new Set());
    await loadResults();
  };

  const handleDeleteAll = async () => {
    await deleteAllDetections();
    setSelected(new Set());
    await loadResults();
    setConfirmDelete(false);
  };

  const handleExport = (format: 'json' | 'csv') => {
    const toExport = selected.size > 0
      ? results.filter(r => selected.has(r.id!))
      : results;

    if (toExport.length === 0) return;

    if (format === 'json') {
      downloadFile(exportToJSON(toExport), 'fruit-detections.json', 'application/json');
    } else {
      downloadFile(exportToCSV(toExport), 'fruit-detections.csv', 'text/csv');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <Database className="w-12 h-12 mx-auto mb-3 text-gray-300" />
        <p className="text-lg">История пуста</p>
        <p className="text-sm mt-1">Результаты детекции будут сохраняться здесь</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Actions bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={selectAll}
          className="px-3 py-1.5 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
        >
          {selected.size === results.length ? 'Снять выделение' : 'Выбрать все'}
        </button>
        
        {selected.size > 0 && (
          <button
            onClick={handleDeleteSelected}
            className="px-3 py-1.5 text-sm rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Удалить ({selected.size})
          </button>
        )}

        <div className="ml-auto flex gap-2">
          <button
            onClick={() => handleExport('json')}
            disabled={results.length === 0}
            className="px-3 py-1.5 text-sm rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors flex items-center gap-1 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
          <button
            onClick={() => handleExport('csv')}
            disabled={results.length === 0}
            className="px-3 py-1.5 text-sm rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors flex items-center gap-1 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
        </div>
      </div>

      {/* Results list */}
      <div className="space-y-2 max-h-[500px] overflow-y-auto">
        {results.map(result => (
          <div
            key={result.id}
            className={`border rounded-lg p-3 transition-all cursor-pointer hover:shadow-md ${
              selected.has(result.id!) ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-white'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selected.has(result.id!)}
                onChange={() => toggleSelect(result.id!)}
                onClick={(e) => e.stopPropagation()}
                className="mt-1 w-4 h-4 rounded"
              />
              
              <img
                src={result.image}
                alt={result.imageFilename}
                className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-800 truncate">
                    {result.imageFilename}
                  </span>
                  <span className="text-xs text-gray-400 flex items-center gap-1 flex-shrink-0">
                    <Clock className="w-3 h-3" />
                    {new Date(result.date).toLocaleString('ru-RU')}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 mt-1.5">
                  {Object.entries(result.counts).map(([cls, count]) => (
                    <span
                      key={cls}
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{
                        backgroundColor: `${CLASS_COLORS[cls]}20`,
                        color: CLASS_COLORS[cls],
                      }}
                    >
                      {CLASS_NAMES[cls]}: {count}
                    </span>
                  ))}
                  {Object.keys(result.counts).length === 0 && (
                    <span className="text-xs text-gray-400">Объектов не обнаружено</span>
                  )}
                </div>

                <div className="flex items-center gap-3 mt-2">
                  <span className="text-xs text-gray-500">
                    Модель: {result.modelUsed}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectResult(result);
                    }}
                    className="text-xs text-blue-500 hover:text-blue-700 flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    Подробнее
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Delete all */}
      <div className="pt-2 border-t">
        {confirmDelete ? (
          <div className="flex items-center gap-2 text-sm">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span className="text-red-600">Удалить всю историю?</span>
            <button
              onClick={handleDeleteAll}
              className="px-3 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-600"
            >
              Да, удалить
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-1 bg-gray-200 rounded text-xs hover:bg-gray-300"
            >
              Отмена
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="text-sm text-red-500 hover:text-red-700 flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Очистить всю историю
          </button>
        )}
      </div>
    </div>
  );
}
