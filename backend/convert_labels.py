"""
Label conversion utilities.

Converts between different annotation formats:
- LabelMe JSON -> YOLO TXT
- COCO JSON -> YOLO TXT  
- Custom CSV -> YOLO TXT
"""

import json
import os
from pathlib import Path
from PIL import Image


# Class name to ID mapping
CLASS_MAP = {
    "apple": 0,
    "banana": 1,
    "pear": 2,
    "orange": 3,
}


def labelme_to_yolo(labelme_file: str, output_dir: str):
    """Convert LabelMe JSON annotation to YOLO format."""
    with open(labelme_file) as f:
        data = json.load(f)
    
    image_path = data.get("imagePath", "")
    image_file = Path(labelme_file).parent / image_path
    
    if not image_file.exists():
        print(f"Image not found: {image_file}")
        return
    
    img = Image.open(image_file)
    img_w, img_h = img.size
    
    yolo_lines = []
    
    for shape in data.get("shapes", []):
        label = shape.get("label", "").lower()
        if label not in CLASS_MAP:
            continue
        
        class_id = CLASS_MAP[label]
        points = shape.get("points", [])
        
        if shape.get("shape_type") == "rectangle" and len(points) == 2:
            x1, y1 = points[0]
            x2, y2 = points[1]
        elif shape.get("shape_type") == "polygon":
            xs = [p[0] for p in points]
            ys = [p[1] for p in points]
            x1, y1 = min(xs), min(ys)
            x2, y2 = max(xs), max(ys)
        else:
            continue
        
        # Convert to YOLO format (center_x, center_y, width, height) normalized
        cx = ((x1 + x2) / 2) / img_w
        cy = ((y1 + y2) / 2) / img_h
        w = (x2 - x1) / img_w
        h = (y2 - y1) / img_h
        
        yolo_lines.append(f"{class_id} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}")
    
    # Save YOLO label
    stem = Path(labelme_file).stem
    output_file = Path(output_dir) / f"{stem}.txt"
    
    with open(output_file, "w") as f:
        f.write("\n".join(yolo_lines))
    
    return len(yolo_lines)


def coco_to_yolo(coco_file: str, images_dir: str, output_dir: str):
    """Convert COCO JSON annotations to YOLO format."""
    with open(coco_file) as f:
        coco_data = json.load(f)
    
    # Build mappings
    image_map = {img["id"]: img for img in coco_data["images"]}
    
    # Map category names to our classes
    cat_map = {}
    for cat in coco_data["categories"]:
        name = cat["name"].lower()
        if name in CLASS_MAP:
            cat_map[cat["id"]] = CLASS_MAP[name]
    
    # Process annotations
    annotations_by_image = {}
    for ann in coco_data["annotations"]:
        img_id = ann["image_id"]
        cat_id = ann["category_id"]
        
        if cat_id not in cat_map:
            continue
        
        if img_id not in annotations_by_image:
            annotations_by_image[img_id] = []
        annotations_by_image[img_id].append((ann, cat_map[cat_id]))
    
    os.makedirs(output_dir, exist_ok=True)
    
    count = 0
    for img_id, anns in annotations_by_image.items():
        img_info = image_map[img_id]
        img_w = img_info["width"]
        img_h = img_info["height"]
        
        yolo_lines = []
        for ann, class_id in anns:
            x, y, w, h = ann["bbox"]  # COCO format: [x, y, width, height]
            
            # Convert to YOLO format
            cx = (x + w / 2) / img_w
            cy = (y + h / 2) / img_h
            nw = w / img_w
            nh = h / img_h
            
            yolo_lines.append(f"{class_id} {cx:.6f} {cy:.6f} {nw:.6f} {nh:.6f}")
        
        # Save label file
        filename = Path(img_info["file_name"]).stem
        output_file = Path(output_dir) / f"{filename}.txt"
        
        with open(output_file, "w") as f:
            f.write("\n".join(yolo_lines))
        
        count += len(yolo_lines)
    
    print(f"Converted {count} annotations for {len(annotations_by_image)} images")
    return count


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Convert annotations to YOLO format")
    parser.add_argument("--format", choices=["labelme", "coco"], required=True)
    parser.add_argument("--input", required=True, help="Input file or directory")
    parser.add_argument("--output", required=True, help="Output directory")
    parser.add_argument("--images", help="Images directory (for COCO format)")
    args = parser.parse_args()
    
    if args.format == "labelme":
        input_path = Path(args.input)
        if input_path.is_file():
            labelme_to_yolo(str(input_path), args.output)
        else:
            for f in input_path.glob("*.json"):
                labelme_to_yolo(str(f), args.output)
    
    elif args.format == "coco":
        coco_to_yolo(args.input, args.images or "", args.output)
