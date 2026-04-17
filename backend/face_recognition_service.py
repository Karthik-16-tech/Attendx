import os
from datetime import datetime
from typing import Any

import cv2
import face_recognition
import numpy as np
from sqlalchemy import create_engine, text


DAY_TIMETABLE = {
    "Monday": [("09:00", "10:40", "ALC LAB"), ("10:50", "12:30", "ME")],
    "Tuesday": [("09:00", "10:40", "DBMS"), ("10:50", "12:30", "DAA")],
    "Wednesday": [("09:00", "10:40", "MP"), ("10:50", "12:30", "FLAT")],
    "Thursday": [("09:00", "10:40", "DAA"), ("10:50", "12:30", "DBMS")],
    "Friday": [("09:00", "10:40", "ME"), ("10:50", "12:30", "MP")],
    "Saturday": [("09:00", "10:40", "LAB")],
}


class FaceRecognitionService:
    def __init__(self, db_url: str, dataset_dir: str, threshold: float = 0.6):
        self.engine = create_engine(db_url, pool_pre_ping=True)
        self.dataset_dir = dataset_dir
        self.threshold = threshold
        self.known_encodings: list[np.ndarray] = []
        self.known_student_ids: list[str] = []
        self.student_profiles: dict[str, dict[str, str]] = {}
        self.load_known_faces()

    def load_known_faces(self):
        self.known_encodings = []
        self.known_student_ids = []

        if not os.path.isdir(self.dataset_dir):
            os.makedirs(self.dataset_dir, exist_ok=True)

        for file_name in os.listdir(self.dataset_dir):
            if not file_name.lower().endswith((".jpg", ".jpeg", ".png")):
                continue

            student_id = os.path.splitext(file_name)[0]
            image_path = os.path.join(self.dataset_dir, file_name)
            image = cv2.imread(image_path)
            if image is None:
                continue

            rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            locations = face_recognition.face_locations(rgb)
            if len(locations) != 1:
                continue

            encoding = face_recognition.face_encodings(rgb, locations)[0]
            self.known_encodings.append(encoding)
            self.known_student_ids.append(student_id)

        self.student_profiles = self._fetch_student_profiles()

    def _fetch_student_profiles(self) -> dict[str, dict[str, str]]:
        if not self.known_student_ids:
            return {}

        placeholders = ",".join([":id" + str(i) for i in range(len(self.known_student_ids))])
        params = {"id" + str(i): sid for i, sid in enumerate(self.known_student_ids)}

        query = text(
            f"SELECT student_id, roll_no, class_name, name FROM students WHERE student_id IN ({placeholders}) OR roll_no IN ({placeholders})"
        )

        with self.engine.connect() as conn:
            rows = conn.execute(query, params).fetchall()

        out: dict[str, dict[str, str]] = {}
        for row in rows:
            sid = str(row[0])
            out[sid] = {
                "roll_no": str(row[1] or sid),
                "class_name": str(row[2] or "CSE-6"),
                "name": str(row[3] or f"Student {sid}"),
            }
        return out

    @staticmethod
    def current_subject_slot(now: datetime):
        day = now.strftime("%A")
        current = now.time()

        slots = DAY_TIMETABLE.get(day, [])
        if not slots:
            return day, None, None

        for start, end, subject in slots:
            start_t = datetime.strptime(start, "%H:%M").time()
            end_t = datetime.strptime(end, "%H:%M").time()
            if start_t <= current <= end_t:
                return day, subject, f"{start}-{end}"

        # Fallback for attendance capture outside exact range: pick nearest day slot.
        first_start, first_end, first_subject = slots[0]
        if current < datetime.strptime(first_start, "%H:%M").time():
            return day, first_subject, f"{first_start}-{first_end}"

        last_start, last_end, last_subject = slots[-1]
        if current > datetime.strptime(last_end, "%H:%M").time():
            return day, last_subject, f"{last_start}-{last_end}"

        return day, first_subject, f"{first_start}-{first_end}"

    def recognize(self, image_bgr: np.ndarray) -> dict[str, Any]:
        if image_bgr is None:
            return {"status": "error", "message": "Invalid image"}

        rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
        locations = face_recognition.face_locations(rgb)
        if not locations:
            return {"status": "no_face", "message": "No face detected"}

        encodings = face_recognition.face_encodings(rgb, locations)
        if not encodings:
            return {"status": "no_face", "message": "No face encoding extracted"}

        best_response = {
            "status": "error",
            "message": "Face not recognized",
            "image_width": int(image_bgr.shape[1]),
            "image_height": int(image_bgr.shape[0]),
        }

        for encoding, box in zip(encodings, locations):
            distances = face_recognition.face_distance(self.known_encodings, encoding)
            if len(distances) == 0:
                continue

            best_idx = int(np.argmin(distances))
            best_distance = float(distances[best_idx])
            confidence = int(max(0.0, (1.0 - best_distance) * 100))

            if best_distance > self.threshold:
                continue

            student_id = self.known_student_ids[best_idx]
            profile = self.student_profiles.get(student_id, {
                "name": f"Student {student_id}",
                "roll_no": student_id,
                "class_name": "CSE-6",
            })
            student_name = profile["name"]
            now = datetime.now()
            day, subject, slot = self.current_subject_slot(now)

            if not subject:
                return {
                    "status": "error",
                    "student_id": student_id,
                    "student_name": student_name,
                    "roll_no": profile["roll_no"],
                    "section": profile["class_name"],
                    "confidence": confidence,
                    "day": day,
                    "time": now.strftime("%H:%M"),
                    "message": "No active timetable slot",
                    "face_box": {
                        "top": int(box[0]),
                        "right": int(box[1]),
                        "bottom": int(box[2]),
                        "left": int(box[3]),
                    },
                    "image_width": int(image_bgr.shape[1]),
                    "image_height": int(image_bgr.shape[0]),
                }

            attendance_response = self._mark_attendance(student_id, subject, now)

            return {
                "status": attendance_response["status"],
                "student_id": student_id,
                "student_name": student_name,
                "roll_no": profile["roll_no"],
                "section": profile["class_name"],
                "subject": subject,
                "day": day,
                "time": now.strftime("%H:%M"),
                "slot": slot,
                "confidence": confidence,
                "message": attendance_response["message"],
                "face_box": {
                    "top": int(box[0]),
                    "right": int(box[1]),
                    "bottom": int(box[2]),
                    "left": int(box[3]),
                },
                "image_width": int(image_bgr.shape[1]),
                "image_height": int(image_bgr.shape[0]),
            }

        return best_response

    def _mark_attendance(self, student_id: str, subject: str, now: datetime) -> dict[str, str]:
        today = now.date()
        subject_for_db = "DBMS/ALC" if subject == "ALC LAB" else subject

        with self.engine.begin() as conn:
            exists = conn.execute(
                text(
                    """
                    SELECT id FROM attendance
                    WHERE student_id = :student_id
                      AND date = :date
                      AND subject = :subject
                      AND status = 1
                    LIMIT 1
                    """
                ),
                {"student_id": student_id, "date": today, "subject": subject_for_db},
            ).fetchone()

            if exists:
                return {
                    "status": "already_marked",
                    "message": "Attendance already marked",
                }

            conn.execute(
                text(
                    """
                    INSERT INTO attendance (student_id, date, subject, status, updated_at)
                    VALUES (:student_id, :date, :subject, 1, :updated_at)
                    """
                ),
                {
                    "student_id": student_id,
                    "date": today,
                    "subject": subject_for_db,
                    "updated_at": now,
                },
            )

        return {
            "status": "success",
            "message": "Attendance marked successfully",
        }
