import os

import cv2
import numpy as np
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

from face_recognition_service import FaceRecognitionService


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

app = Flask(__name__)
CORS(app)

DATABASE_URL = os.getenv("DATABASE_URL", "")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL missing in backend .env")

DATASET_DIR = os.getenv("FACE_DATASET_DIR", os.path.join(BASE_DIR, "student_images"))
CONFIDENCE_THRESHOLD = float(os.getenv("FACE_DISTANCE_THRESHOLD", "0.60"))

service = FaceRecognitionService(
    db_url=DATABASE_URL,
    dataset_dir=DATASET_DIR,
    threshold=CONFIDENCE_THRESHOLD,
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "known_faces": len(service.known_student_ids),
        "dataset_dir": DATASET_DIR,
    }


@app.post("/reload-encodings")
def reload_encodings():
    service.load_known_faces()
    return {
        "status": "ok",
        "known_faces": len(service.known_student_ids),
    }


@app.post("/recognize")
def recognize():
    if "image" not in request.files:
        return jsonify({"status": "error", "message": "image file is required"}), 400

    file = request.files["image"]
    file_bytes = np.frombuffer(file.read(), np.uint8)
    image = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)

    result = service.recognize(image)
    code = 200 if result.get("status") != "error" else 400
    return jsonify(result), code


if __name__ == "__main__":
    port = int(os.getenv("FACE_FLASK_PORT", "5001"))
    app.run(host="0.0.0.0", port=port, debug=True)
