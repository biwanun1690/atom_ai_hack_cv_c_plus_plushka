import React, { useRef, useCallback, useState } from 'react';
import { Upload, Image as ImageIcon, AlertCircle } from 'lucide-react';

interface ImageUploadProps {
  onImageLoad: (imageData: string, imageElement: HTMLImageElement, filename: string) => void;
  isProcessing: boolean;
}

export function ImageUpload({ onImageLoad, isProcessing }: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const processFile = useCallback((file: File) => {
    setError(null);
    
    if (!file.type.match(/^image\/(jpeg|png)$/)) {
      setError('Поддерживаются только файлы JPEG и PNG');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError('Размер файла не должен превышать 20 МБ');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const imageData = e.target?.result as string;
      setPreview(imageData);
      
      const img = new Image();
      img.onload = () => {
        onImageLoad(imageData, img, file.name);
      };
      img.onerror = () => {
        setError('Не удалось загрузить изображение');
      };
      img.src = imageData;
    };
    reader.readAsDataURL(file);
  }, [onImageLoad]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  return (
    <div className="w-full">
      <div
        className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer
          ${dragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'}
          ${isProcessing ? 'opacity-50 pointer-events-none' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png"
          onChange={handleFileChange}
          className="hidden"
        />
        
        {preview ? (
          <div className="space-y-4">
            <img 
              src={preview} 
              alt="Предпросмотр" 
              className="max-h-64 mx-auto rounded-lg shadow-md"
            />
            <p className="text-sm text-gray-500">
              Нажмите или перетащите другое изображение для замены
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              {dragOver ? (
                <ImageIcon className="w-8 h-8 text-blue-500" />
              ) : (
                <Upload className="w-8 h-8 text-blue-500" />
              )}
            </div>
            <div>
              <p className="text-lg font-medium text-gray-700">
                {dragOver ? 'Отпустите файл' : 'Загрузите изображение'}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Перетащите файл сюда или нажмите для выбора
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Поддерживаются JPEG и PNG, до 20 МБ
              </p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 text-red-600 text-sm">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
