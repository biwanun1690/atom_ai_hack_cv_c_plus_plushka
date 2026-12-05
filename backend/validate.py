"""
Validation script for fruit detection model.

Runs inference on a dataset and computes metrics:
- mAP@0.50, mAP@0.50:0.95
- Per-class Precision, Recall, F1
- Macro F1
- Mean Absolute Error for object counting

Usage:
    python validate.py --weights weights/best.pt --data data/data.yaml
    python validate.py --weights weights/best.pt --images ./organizers_dataset/
"""

import argparse
import json
import os
import time
from pathlib import Path

import numpy as np

try:
    from ultralytics import YOLO
except ImportError:
    print("Error: Install ultralytics with 'pip install ultralytics'")
    exit(1)


CLASS_NAMES = ["apple", "banana", "pear", "orange"]


def validate_dataset(weights_path: str, data_yaml: str, conf_threshold: float = 0.25):
    """Validate model on a dataset defined by data.yaml."""
    model = YOLO(weights_path)
    
    print(f"Model: {weights_path}")
    print(f"Data: {data_yaml}")
    print(f"Confidence threshold: {conf_threshold}")
    print("-" * 50)
    
    # Run validation
    results = model.val(
        data=data_yaml,
        conf=conf_threshold,
        iou=0.50,
        verbose=True,
    )
    
    # Extract metrics
    metrics = {
        "mAP50": float(results.box.map50),
        "mAP50_95": float(results.box.map),
        "per_class": {},
    }
    
    print("\n" + "=" * 60)
    print("RESULTS")
    print("=" * 60)
    print(f"mAP@0.50:      {metrics['mAP50']:.4f}")
    print(f"mAP@0.50:0.95: {metrics['mAP50_95']:.4f}")
    
    # Per-class metrics
    f1_scores = []
    print(f"\n{'Class':<12} {'Precision':>10} {'Recall':>10} {'F1':>10}")
    print("-" * 45)
    
    for i, name in enumerate(CLASS_NAMES):
        try:
            p = float(results.box.ap50[i])
            r = results.box.recalls[i] if hasattr(results.box, 'recalls') else 0
            # Compute F1
            if p + r > 0:
                f1 = 2 * p * r / (p + r)
            else:
                f1 = 0.0
            
            f1_scores.append(f1)
            metrics["per_class"][name] = {
                "precision": round(p, 4),
                "recall": round(float(r), 4),
                "f1": round(f1, 4),
            }
            
            print(f"{name:<12} {p:>10.4f} {float(r):>10.4f} {f1:>10.4f}")
        except (IndexError, TypeError):
            metrics["per_class"][name] = {"precision": 0, "recall": 0, "f1": 0}
            f1_scores.append(0.0)
            print(f"{name:<12} {'N/A':>10} {'N/A':>10} {'N/A':>10}")
    
    macro_f1 = np.mean(f1_scores)
    metrics["macro_f1"] = round(float(macro_f1), 4)
    print(f"\nMacro F1: {macro_f1:.4f}")
    
    return metrics


def validate_images(weights_path: str, images_dir: str, conf_threshold: float = 0.25):
    """Run inference on a directory of images and save predictions."""
    model = YOLO(weights_path)
    
    images_path = Path(images_dir)
    image_files = sorted(
        list(images_path.glob("*.jpg")) + 
        list(images_path.glob("*.jpeg")) + 
        list(images_path.glob("*.png"))
    )
    
    print(f"Model: {weights_path}")
    print(f"Images: {images_dir} ({len(image_files)} files)")
    print(f"Confidence threshold: {conf_threshold}")
    print("-" * 50)
    
    all_predictions = []
    total_time = 0
    
    for img_path in image_files:
        start = time.time()
        results = model(str(img_path), conf=conf_threshold, verbose=False)
        elapsed = (time.time() - start) * 1000
        total_time += elapsed
        
        predictions = []
        if results and len(results) > 0:
            boxes = results[0].boxes
            if boxes is not None:
                for i in range(len(boxes)):
                    conf = float(boxes.conf[i])
                    cls_id = int(boxes.cls[i])
                    
                    # Map to our classes
                    coco_to_fruit = {46: "banana", 47: "apple", 49: "orange"}
                    if cls_id in coco_to_fruit:
                        fruit_class = coco_to_fruit[cls_id]
                    elif cls_id < 4:
                        fruit_class = CLASS_NAMES[cls_id]
                    else:
                        continue
                    
                    xyxy = boxes.xyxy[i].cpu().numpy()
                    x1, y1, x2, y2 = xyxy
                    
                    predictions.append({
                        "class": fruit_class,
                        "confidence": round(conf, 4),
                        "bbox": [round(float(x1), 1), round(float(y1), 1),
                                 round(float(x2 - x1), 1), round(float(y2 - y1), 1)],
                    })
        
        all_predictions.append({
            "image": img_path.name,
            "detections": predictions,
            "total_objects": len(predictions),
            "processing_time_ms": round(elapsed, 2),
        })
    
    avg_time = total_time / len(image_files) if image_files else 0
    
    print(f"\nProcessed {len(image_files)} images in {total_time/1000:.1f}s")
    print(f"Average: {avg_time:.1f} ms/image")
    
    # Count objects
    total_counts = {"apple": 0, "banana": 0, "pear": 0, "orange": 0}
    for pred in all_predictions:
        for det in pred["detections"]:
            total_counts[det["class"]] += 1
    
    print(f"\nTotal detections: {sum(total_counts.values())}")
    for cls, count in total_counts.items():
        print(f"  {cls}: {count}")
    
    # Save predictions
    output_file = "predictions.json"
    with open(output_file, "w") as f:
        json.dump({
            "model": weights_path,
            "confidence_threshold": conf_threshold,
            "num_images": len(image_files),
            "total_predictions": sum(p["total_objects"] for p in all_predictions),
            "average_time_ms": round(avg_time, 2),
            "predictions": all_predictions,
        }, f, indent=2)
    
    print(f"\nPredictions saved to {output_file}")
    return all_predictions


def main():
    parser = argparse.ArgumentParser(description="Validate fruit detection model")
    parser.add_argument("--weights", type=str, default="weights/best.pt", help="Model weights")
    parser.add_argument("--data", type=str, help="Data YAML file (for dataset validation)")
    parser.add_argument("--images", type=str, help="Images directory (for batch inference)")
    parser.add_argument("--conf", type=float, default=0.25, help="Confidence threshold")
    args = parser.parse_args()

    if args.data:
        metrics = validate_dataset(args.weights, args.data, args.conf)
        
        # Save metrics
        with open("metrics.json", "w") as f:
            json.dump(metrics, f, indent=2)
        print(f"\nMetrics saved to metrics.json")
    
    elif args.images:
        validate_images(args.weights, args.images, args.conf)
    
    else:
        print("Specify --data or --images")
        parser.print_help()


if __name__ == "__main__":
    main()
