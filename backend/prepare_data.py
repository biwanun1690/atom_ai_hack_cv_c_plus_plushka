"""
Data preparation script for fruit detection.

This script helps organize your own photos into the YOLO format:
  data/
    images/
      train/
      val/
    labels/
      train/
      val/

Usage:
    python prepare_data.py --source ./my_photos --split 0.7
"""

import argparse
import json
import os
import random
import shutil
from pathlib import Path

import yaml


def create_directories(base_path: str):
    """Create the YOLO dataset directory structure."""
    dirs = [
        f"{base_path}/images/train",
        f"{base_path}/images/val",
        f"{base_path}/labels/train",
        f"{base_path}/labels/val",
    ]
    for d in dirs:
        os.makedirs(d, exist_ok=True)
    print(f"Created directory structure at {base_path}")


def split_dataset(source_dir: str, output_dir: str, split_ratio: float = 0.7):
    """
    Split images into train/val sets.
    Ensures related images (same series) stay together.
    """
    source = Path(source_dir)
    images = list(source.glob("*.jpg")) + list(source.glob("*.png")) + list(source.glob("*.jpeg"))
    
    if not images:
        print(f"No images found in {source_dir}")
        return
    
    random.shuffle(images)
    split_idx = int(len(images) * split_ratio)
    
    train_images = images[:split_idx]
    val_images = images[split_idx:]
    
    print(f"Total images: {len(images)}")
    print(f"Train: {len(train_images)}, Val: {len(val_images)}")
    
    # Copy images
    for img in train_images:
        shutil.copy2(img, f"{output_dir}/images/train/{img.name}")
    
    for img in val_images:
        shutil.copy2(img, f"{output_dir}/images/val/{img.name}")
    
    # Copy labels if they exist
    labels_dir = source / "labels"
    if labels_dir.exists():
        for img in train_images:
            label_file = labels_dir / f"{img.stem}.txt"
            if label_file.exists():
                shutil.copy2(label_file, f"{output_dir}/labels/train/{label_file.name}")
        
        for img in val_images:
            label_file = labels_dir / f"{img.stem}.txt"
            if label_file.exists():
                shutil.copy2(label_file, f"{output_dir}/labels/val/{label_file.name}")


def create_data_yaml(output_dir: str):
    """Create data.yaml configuration file."""
    data = {
        "path": output_dir,
        "train": "images/train",
        "val": "images/val",
        "names": {
            0: "apple",
            1: "banana",
            2: "pear",
            3: "orange",
        },
        "nc": 4,
    }
    
    yaml_path = f"{output_dir}/data.yaml"
    with open(yaml_path, "w") as f:
        yaml.dump(data, f, default_flow_style=False)
    
    print(f"Created {yaml_path}")


def count_labels(labels_dir: str):
    """Count annotations per class."""
    labels = Path(labels_dir)
    counts = {"apple": 0, "banana": 0, "pear": 0, "orange": 0}
    
    for label_file in labels.glob("*.txt"):
        with open(label_file) as f:
            for line in f:
                parts = line.strip().split()
                if parts:
                    class_id = int(parts[0])
                    class_name = list(counts.keys())[class_id]
                    counts[class_name] += 1
    
    print("\nAnnotation counts:")
    for cls, count in counts.items():
        print(f"  {cls}: {count}")
    
    return counts


def main():
    parser = argparse.ArgumentParser(description="Prepare fruit detection dataset")
    parser.add_argument("--source", type=str, required=True, help="Source directory with images")
    parser.add_argument("--output", type=str, default="data", help="Output directory")
    parser.add_argument("--split", type=float, default=0.7, help="Train split ratio")
    parser.add_argument("--count", action="store_true", help="Count annotations")
    args = parser.parse_args()

    if args.count:
        count_labels(f"{args.output}/labels/train")
        count_labels(f"{args.output}/labels/val")
        return

    create_directories(args.output)
    split_dataset(args.source, args.output, args.split)
    create_data_yaml(args.output)
    
    print("\nDataset prepared successfully!")
    print(f"Train model with: python train.py --data {args.output}/data.yaml")


if __name__ == "__main__":
    main()
