"""Build face encodings from student image folders.

Expected structure:
backend/faces_dataset/
  324506402408/
    img1.jpg
    img2.jpg
  324506402409/
    img1.jpg

Run:
  python train_faces.py
"""

import os
import pickle

import cv2
import face_recognition


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "faces_dataset")
OUTPUT_FILE = os.path.join(BASE_DIR, "face_encodings.pkl")


def iter_student_images(dataset_dir: str):
    for student_id in os.listdir(dataset_dir):
        student_path = os.path.join(dataset_dir, student_id)
        if not os.path.isdir(student_path):
            continue
        for file_name in os.listdir(student_path):
            if file_name.lower().endswith((".jpg", ".jpeg", ".png")):
                yield student_id, os.path.join(student_path, file_name)


def main():
    if not os.path.isdir(DATASET_DIR):
        raise FileNotFoundError(f"Dataset folder not found: {DATASET_DIR}")

    encodings = []
    student_ids = []
    processed = 0

    for student_id, image_path in iter_student_images(DATASET_DIR):
        image_bgr = cv2.imread(image_path)
        if image_bgr is None:
            continue

        image_rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
        locations = face_recognition.face_locations(image_rgb)
        if len(locations) != 1:
            # Skip images with no face or multiple faces for cleaner training data.
            continue

        embedding = face_recognition.face_encodings(image_rgb, locations)[0]
        encodings.append(embedding)
        student_ids.append(student_id)
        processed += 1

    if not encodings:
        raise RuntimeError("No valid face encodings found. Check dataset images.")

    with open(OUTPUT_FILE, "wb") as handle:
        pickle.dump({"encodings": encodings, "student_ids": student_ids}, handle)

    print(f"Saved {len(encodings)} encodings to {OUTPUT_FILE}")
    print(f"Processed images: {processed}")


if __name__ == "__main__":
    main()
