"""Real-time face-recognition attendance runner for AttendX.

Usage:
1) Prepare known face encodings (see train_faces.py).
2) Run backend API.
3) Run this script:
   python face_attendance.py
"""

import os
import pickle
import time
from dataclasses import dataclass
from datetime import datetime

import cv2
import face_recognition
import requests
from dotenv import load_dotenv


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))


BACKEND_URL = os.getenv("FACE_ATTENDANCE_API", "http://127.0.0.1:8000")
ENCODINGS_FILE = os.getenv("FACE_ENCODINGS_FILE", os.path.join(BASE_DIR, "face_encodings.pkl"))
FRAME_SKIP = int(os.getenv("FACE_FRAME_SKIP", "3"))
CONFIDENCE_THRESHOLD = float(os.getenv("FACE_CONFIDENCE_THRESHOLD", "0.70"))
MIN_MOVEMENT_PIXELS = int(os.getenv("FACE_MIN_MOVEMENT_PIXELS", "15"))


@dataclass
class KnownFaces:
    encodings: list
    student_ids: list


def load_known_faces(path: str) -> KnownFaces:
    if not os.path.exists(path):
        raise FileNotFoundError(
            f"Encodings file not found at {path}. Run train_faces.py first."
        )

    with open(path, "rb") as handle:
        data = pickle.load(handle)

    return KnownFaces(
        encodings=data.get("encodings", []),
        student_ids=data.get("student_ids", []),
    )


def mark_attendance(student_id: str, confidence_pct: int):
    url = f"{BACKEND_URL}/attendance/mark-recognition"
    payload = {
        "student_id": student_id,
        "confidence": confidence_pct,
    }

    try:
        response = requests.post(url, json=payload, timeout=8)
        if response.ok:
            return response.json()
        return {
            "updated": False,
            "notification": f"API error {response.status_code}",
            "event": None,
        }
    except Exception as exc:
        return {
            "updated": False,
            "notification": f"API unreachable: {exc}",
            "event": None,
        }


def put_status_banner(frame, text: str, ok: bool = True):
    color = (0, 180, 0) if ok else (0, 70, 220)
    cv2.rectangle(frame, (0, 0), (frame.shape[1], 42), color, -1)
    cv2.putText(frame, text[:90], (12, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.62, (255, 255, 255), 2)


def main():
    known = load_known_faces(ENCODINGS_FILE)
    if not known.encodings:
        raise RuntimeError("No encodings found in face_encodings.pkl")

    video = cv2.VideoCapture(0)
    if not video.isOpened():
        raise RuntimeError("Could not open webcam")

    process_counter = 0
    previous_centers = {}
    cooldown = {}
    cooldown_seconds = 8

    print("Starting real-time face attendance. Press 'q' to quit.")

    while True:
        ok, frame = video.read()
        if not ok:
            break

        process_counter += 1
        rgb_small = None
        face_locations = []
        face_encodings = []

        if process_counter % FRAME_SKIP == 0:
            small = cv2.resize(frame, (0, 0), fx=0.25, fy=0.25)
            rgb_small = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)
            face_locations = face_recognition.face_locations(rgb_small)
            face_encodings = face_recognition.face_encodings(rgb_small, face_locations)

        display_message = "Scanning faces..."
        display_ok = True

        now = time.time()
        for encoding, (top, right, bottom, left) in zip(face_encodings, face_locations):
            distances = face_recognition.face_distance(known.encodings, encoding)
            if len(distances) == 0:
                continue

            best_idx = distances.argmin()
            confidence = max(0.0, 1.0 - float(distances[best_idx]))
            student_id = known.student_ids[best_idx]

            # Anti-spoof movement check: require small motion between frames.
            center = ((left + right) // 2, (top + bottom) // 2)
            prev = previous_centers.get(student_id)
            previous_centers[student_id] = center

            moved = True
            if prev is not None:
                moved = abs(center[0] - prev[0]) + abs(center[1] - prev[1]) >= MIN_MOVEMENT_PIXELS

            if confidence < CONFIDENCE_THRESHOLD:
                display_message = f"Low confidence: {int(confidence * 100)}%"
                display_ok = False
                continue

            if not moved:
                display_message = "Spoof check: move face slightly"
                display_ok = False
                continue

            if cooldown.get(student_id, 0) > now:
                continue

            cooldown[student_id] = now + cooldown_seconds
            result = mark_attendance(student_id, int(confidence * 100))
            display_message = result.get("notification", "Attendance event processed")
            display_ok = bool(result.get("updated", False))

            event = result.get("event") or {}
            if event:
                time_text = datetime.now().strftime("%H:%M:%S")
                print(
                    f"[{time_text}] student={student_id} | subject={event.get('subject')} | "
                    f"slot={event.get('slot')} | result={event.get('result')}"
                )

        put_status_banner(frame, display_message, ok=display_ok)
        cv2.imshow("AttendX Face Attendance", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    video.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
