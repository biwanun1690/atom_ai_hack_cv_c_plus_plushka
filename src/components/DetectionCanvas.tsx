import React, { useRef, useEffect } from 'react';
import { Detection } from '../db/database';
import { CLASS_COLORS } from '../detection/detector';

interface DetectionCanvasProps {
  imageData: string;
  detections: Detection[];
  imageElement: HTMLImageElement | null;
}

export function DetectionCanvas({ imageData, detections, imageElement }: DetectionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageElement) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size to image size (scaled for display)
    const maxWidth = 800;
    const maxHeight = 600;
    let width = imageElement.naturalWidth;
    let height = imageElement.naturalHeight;

    const scale = Math.min(maxWidth / width, maxHeight / height, 1);
    width = Math.round(width * scale);
    height = Math.round(height * scale);

    canvas.width = width;
    canvas.height = height;

    // Draw image
    ctx.drawImage(imageElement, 0, 0, width, height);

    // Draw detections
    const scaleX = width / imageElement.naturalWidth;
    const scaleY = height / imageElement.naturalHeight;

    for (const det of detections) {
      const [x, y, w, h] = det.bbox;
      const dx = x * scaleX;
      const dy = y * scaleY;
      const dw = w * scaleX;
      const dh = h * scaleY;
      const color = CLASS_COLORS[det.class] || '#3498db';

      // Draw bounding box
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(dx, dy, dw, dh);

      // Draw label background
      const label = `${det.className} ${(det.confidence * 100).toFixed(0)}%`;
      ctx.font = 'bold 14px Arial';
      const textMetrics = ctx.measureText(label);
      const textHeight = 20;
      const textWidth = textMetrics.width + 10;

      ctx.fillStyle = color;
      ctx.fillRect(dx, dy - textHeight, textWidth, textHeight);

      // Draw label text
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, dx + 5, dy - 5);
    }
  }, [imageData, detections, imageElement]);

  if (!imageElement) return null;

  return (
    <div className="flex justify-center">
      <canvas
        ref={canvasRef}
        className="rounded-lg shadow-lg max-w-full border border-gray-200"
      />
    </div>
  );
}
