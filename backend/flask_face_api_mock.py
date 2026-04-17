"""Mock Flask Face Recognition API for testing (when face-recognition library not available).
This simulates face recognition responses for the Rohit student profile.
"""

from datetime import datetime
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from urllib.parse import urljoin
import json
import os

app = Flask(__name__)
CORS(app)

# Demo student profile for testing
DEMO_STUDENT = {
    "student_id": "324506402473",
    "roll_no": "324506402473",
    "student_name": "P.Rohit sai sampath",
    "section": "CSE-6",
}

# Monday schedule
MONDAY_SCHEDULE = [
    {"start": "09:00", "end": "10:40", "subject": "ALC LAB"},
    {"start": "10:50", "end": "12:30", "subject": "ME"},
]

# Track marked attendance to avoid duplicate marks
marked_attendance = set()


def get_current_slot():
    """Get the current time slot for Monday."""
    now = datetime.now()
    # Format: HH:MM
    current_time = now.strftime("%H:%M")
    current_day = now.strftime("%A")

    # If not Monday, use Monday schedule for demo purposes
    if current_day != "Monday":
        # For demo, just return the first slot
        slot = MONDAY_SCHEDULE[0]
        return {
            "day": "Monday",
            "subject": slot["subject"],
            "start_time": slot["start"],
            "end_time": slot["end"],
            "slot": f"{slot['start']}-{slot['end']}",
            "time": slot["start"],
        }

    # Check which slot we're in
    for slot in MONDAY_SCHEDULE:
        start = slot["start"]
        end = slot["end"]
        # Simple time comparison (assumes HH:MM format)
        if start <= current_time <= end:
            return {
                "day": "Monday",
                "subject": slot["subject"],
                "start_time": start,
                "end_time": end,
                "slot": f"{start}-{end}",
                "time": current_time,
            }

    # If no exact match, return the first slot as fallback for testing
    slot = MONDAY_SCHEDULE[0]
    return {
        "day": "Monday",
        "subject": slot["subject"],
        "start_time": slot["start"],
        "end_time": slot["end"],
        "slot": f"{slot['start']}-{slot['end']}",
        "time": slot["start"],
    }


@app.route("/health", methods=["GET"])
def health():
    """Health check endpoint."""
    return jsonify({
        "status": "ok",
        "known_faces": 1,  # Rohit's face
        "dataset_dir": "backend/student_images",
        "mode": "mock_demo"
    }), 200


@app.route("/reload-encodings", methods=["POST"])
def reload_encodings():
    """Mock reload encodings endpoint."""
    return jsonify({
        "status": "ok",
        "known_faces": 1,
        "message": "Mock service - encodings reloaded"
    }), 200


@app.route("/recognize", methods=["POST"])
def recognize():
    """Mock face recognition endpoint."""
    if "image" not in request.files:
        return jsonify({
            "status": "error",
            "message": "No image provided"
        }), 400

    file = request.files["image"]
    if file.filename == "":
        return jsonify({
            "status": "error",
            "message": "No image selected"
        }), 400

    # Mock recognition - always recognize Rohit with 95% confidence
    slot_info = get_current_slot()

    # Check if already marked (prevent duplicate marks)
    mark_key = f"{DEMO_STUDENT['student_id']}-{slot_info['subject']}-{datetime.now().strftime('%Y-%m-%d')}"
    
    is_already_marked = mark_key in marked_attendance
    marked_attendance.add(mark_key)

    response = {
        **DEMO_STUDENT,
        "status": "already_marked" if is_already_marked else "success",
        "subject": slot_info["subject"],
        "day": slot_info["day"],
        "time": slot_info["time"],
        "slot": slot_info["slot"],
        "confidence": 95,
        "message": f"Attendance updated for {slot_info['subject']}" if not is_already_marked else f"Attendance already marked for {slot_info['subject']} on {datetime.now().strftime('%A')}",
        "face_box": {
            "top": 50,
            "right": 200,
            "bottom": 250,
            "left": 100,
        },
        "image_width": 1280,
        "image_height": 720,
    }

    return jsonify(response), 200


@app.route("/", methods=["GET"])
def index():
    """Root endpoint."""
    return jsonify({
        "message": "Mock Face Recognition API (Demo Mode)",
        "endpoints": {
            "GET /health": "Check service health",
            "POST /recognize": "Recognize face from image",
            "POST /reload-encodings": "Reload face encodings",
        },
        "demo_student": DEMO_STUDENT,
        "monday_schedule": MONDAY_SCHEDULE,
    }), 200


if __name__ == "__main__":
    print("=" * 60)
    print("🎭 MOCK FACE RECOGNITION API (DEMO MODE)")
    print("=" * 60)
    print(f"Student Profile: {DEMO_STUDENT['student_name']} ({DEMO_STUDENT['student_id']})")
    print(f"Section: {DEMO_STUDENT['section']}")
    print("\nMonday Schedule:")
    for slot in MONDAY_SCHEDULE:
        print(f"  {slot['start']}-{slot['end']}: {slot['subject']}")
    print("\n📝 Note: This is a MOCK service for testing without face-recognition library")
    print("   In production, use flask_face_api.py with real face recognition")
    print("\n🚀 Starting server at http://127.0.0.1:5001")
    print("=" * 60)
    print()
    
    app.run(host="127.0.0.1", port=5001, debug=False)
