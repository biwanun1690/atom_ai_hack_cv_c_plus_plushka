"""
Fruit Detection Backend Server
==============================
FastAPI server with YOLOv8 for fruit detection.

Requirements:
    pip install fastapi uvicorn ultralytics pillow numpy

Usage:
    python server.py
    
The server will start on http://localhost:8000
"""

import base64
import io
import time
import logging
from pathlib import Path
from typing import Optional

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Try to import ultralytics (YOLOv8)
try:
    from ultralytics import YOLO
    YOLO_AVAILABLE = True
except ImportError:
    YOLO_AVAILABLE = False
    logger.warning("Ultralytics not installed. Install with: pip install ultralytics")

app = FastAPI(title="Fruit Detection API", version="1.0.0")

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Class mapping for our 4 fruit classes
FRUIT_CLASSES = {
    0: "apple",
    1: "banana", 
    2: "pear",
    3: "orange",
}

# Reverse mapping
CLASS_TO_ID = {v: k for k, v in FRUIT_CLASSES.items()}

# Global model variable
model = None
MODEL_PATH = "weights/best.pt"  # Path to trained weights


class DetectionRequest(BaseModel):
    image: str  # base64 encoded image


class DetectionItem(BaseModel):
    class_id: int
    class_name: str
    confidence: float
    bbox: list  # [x, y, width, height]


class DetectionResponse(BaseModel):
    detections: list
    total_objects: int
    processing_time_ms: float


def load_model():
    """Load the YOLOv8 model."""
    global model
    
    if not YOLO_AVAILABLE:
        logger.error("Ultralytics (YOLOv8) is not installed")
        return False
    
    model_path = Path(MODEL_PATH)
    if model_path.exists():
        logger.info(f"Loading model from {MODEL_PATH}")
        model = YOLO(MODEL_PATH)
        return True
    else:
        logger.warning(f"Model weights not found at {MODEL_PATH}")
        logger.info("Using pretrained yolov8n model (demo mode)")
        try:
            model = YOLO("yolov8n.pt")  # Use pretrained model as fallback
            return True
        except Exception as e:
            logger.error(f"Failed to load pretrained model: {e}")
            return False


def decode_image(image_data: str) -> Image.Image:
    """Decode base64 image data to PIL Image."""
    # Remove data URL prefix if present
    if "," in image_data:
        image_data = image_data.split(",", 1)[1]
    
    image_bytes = base64.b64decode(image_data)
    image = Image.open(io.BytesIO(image_bytes))
    
    # Convert to RGB if necessary
    if image.mode != "RGB":
        image = image.convert("RGB")
    
    return image


def filter_detections(results, conf_threshold: float = 0.25) -> list:
    """Filter and format detections from YOLO results."""
    detections = []
    
    if results is None or len(results) == 0:
        return detections
    
    result = results[0]
    boxes = result.boxes
    
    if boxes is None:
        return detections
    
    for i in range(len(boxes)):
        conf = float(boxes.conf[i])
        if conf < conf_threshold:
            continue
        
        cls_id = int(boxes.cls[i])
        
        # Map COCO class IDs to our fruit classes
        # COCO: apple=47, banana=46, orange=49
        # We need to map these to our 4-class system
        coco_to_fruit = {
            46: "banana",   # COCO banana
            47: "apple",    # COCO apple
            49: "orange",   # COCO orange
        }
        
        # Check if this is a fruit class we care about
        fruit_class = None
        
        if cls_id in coco_to_fruit:
            fruit_class = coco_to_fruit[cls_id]
        elif cls_id < 4:
            # Already in our class space (custom trained model)
            fruit_class = FRUIT_CLASSES.get(cls_id)
        
        if fruit_class is None:
            continue
        
        # Get bounding box in xywh format
        xyxy = boxes.xyxy[i].cpu().numpy()
        x1, y1, x2, y2 = xyxy
        w = x2 - x1
        h = y2 - y1
        
        detections.append({
            "class": fruit_class,
            "class_id": CLASS_TO_ID[fruit_class],
            "confidence": round(conf, 4),
            "bbox": [round(float(x1), 1), round(float(y1), 1), 
                     round(float(w), 1), round(float(h), 1)],
        })
    
    return detections


@app.on_event("startup")
async def startup():
    """Load model on startup."""
    success = load_model()
    if success:
        logger.info("Model loaded successfully")
    else:
        logger.error("Failed to load model. API will return errors.")


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "yolo_available": YOLO_AVAILABLE,
    }


@app.post("/detect", response_model=DetectionResponse)
async def detect(request: DetectionRequest):
    """Detect fruits in an image."""
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    try:
        start_time = time.time()
        
        # Decode image
        image = decode_image(request.image)
        
        # Run inference
        results = model(image, verbose=False)
        
        # Filter and format detections
        detections = filter_detections(results)
        
        processing_time = (time.time() - start_time) * 1000
        
        return DetectionResponse(
            detections=detections,
            total_objects=len(detections),
            processing_time_ms=round(processing_time, 2),
        )
    
    except Exception as e:
        logger.error(f"Detection error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/detect-batch")
async def detect_batch(images: list[str]):
    """Detect fruits in multiple images."""
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    results = []
    for i, image_data in enumerate(images):
        try:
            image = decode_image(image_data)
            yolo_results = model(image, verbose=False)
            detections = filter_detections(yolo_results)
            results.append({
                "index": i,
                "detections": detections,
                "total_objects": len(detections),
            })
        except Exception as e:
            results.append({
                "index": i,
                "error": str(e),
                "detections": [],
                "total_objects": 0,
            })
    
    return {"results": results}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
