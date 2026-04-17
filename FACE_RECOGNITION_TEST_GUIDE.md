# 🎓 Face Recognition Attendance System - Test Guide

## ✅ System Status: READY FOR TESTING

### 📡 Services Running:
- **Flask Mock Face API**: ✅ Running on `http://127.0.0.1:5001`
  - Returns demo responses for student **P.Rohit sai sampath** (ID: 324506402473)
  - Monday Schedule:
    - **09:00-10:40**: ALC LAB
    - **10:50-12:30**: ME

---

## 🧪 How to Test End-to-End Face Recognition Attendance

### Step 1: Navigate to Login Page
1. Open the application in your browser
2. Go to the **Login** page

### Step 2: Select Face Recognition Mode
1. You should see **5 login mode tabs**:
   - Student
   - Admin
   - Faculty
   - HOD
   - **Face** ← Select this tab with the 🔍 **ScanFace** icon

### Step 3: Review Student Details Panel
When you open the Face tab, you should see:
```
Student Detected: P.Rohit sai sampath
Roll No: 324506402473
Section: CSE-6
Subject: DBMS
Status: Waiting for camera detection...
```

### Step 4: Start Camera
1. Click the **"Start"** button to enable your webcam
2. Allow camera permissions when prompted
3. The video feed will appear showing what your camera sees

### Step 5: Face Recognition (Simulated)
1. The system will **automatically capture frames** every 4 seconds
2. **Show your face to the camera** (or any face/object - the mock service recognizes all as Rohit for testing)
3. A **green bounding box** will appear around detected faces with **95% confidence**

### Step 6: Watch for Updates
When a face is detected, you'll see:

**✅ Updated Panel Display:**
```
Student Detected: P.Rohit sai sampath
Roll No: 324506402473
Section: CSE-6
Subject: ALC LAB (or ME, depending on current time)
Status: Present ← Shows success status
```

**🔔 Toast Notification Popup:**
```
Title: "Attendance Updated" ✓
Message: "Attendance updated for ALC LAB | Monday | 09:00-10:40"
```

### Step 7: Verify Attendance Updates
After marking attendance:
1. **Stop** the camera
2. **Login as Rohit** (use Student login with ID: 324506402473)
3. View the **Dashboard**
4. Check **Attendance Table** - should show:
   - **ALC LAB**: Green badge saying **"Present"**
   - **ME**: Green badge saying **"Present"** (if detected during that time)
5. Check **Labs Table** - should show updated attendance with **"Present"** status

---

## 📊 Expected Behavior Summary

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click "Face" tab | See default Rohit profile displayed |
| 2 | Click "Start" | Camera activates, video feed shows |
| 3 | Show face | Green bounding box appears (95% confidence) |
| 4 | Wait 4 sec | Frame auto-captures and sends to API |
| 5 | API responds | Student details populate on screen |
| 6 | Toast appears | "Attendance Updated for [SUBJECT]" |
| 7 | Check dashboard | Attendance table shows "Present" badge |

---

## 🔧 Technical Details

### Frontend Components:
- **Login.tsx**: Has 5-tab toggle including Face mode
- **FaceRecognitionPanel.tsx**: 
  - Captures video from webcam every 4 seconds
  - Sends frames to Flask API at `http://127.0.0.1:5001/recognize`
  - Displays detected student details (name, roll, section, subject)
  - Shows green/amber bounding box around faces
  - Displays 95% confidence score
  - Prevents duplicate attendance marks with session key tracking

### Backend Service:
- **flask_face_api_mock.py** (currently running):
  - Mock service returns Rohit's profile
  - Returns success with attendance status
  - Tracks marked attendance to prevent duplicates
  - Monday schedule: ALC LAB (09:00-10:40), ME (10:50-12:30)
  - All responses include proper day, slot, and subject info

### Timetable Configuration (Monday):
```python
MONDAY_SCHEDULE = [
    {"start": "09:00", "end": "10:40", "subject": "ALC LAB"},
    {"start": "10:50", "end": "12:30", "subject": "ME"},
]
```

---

## 🎯 What Gets Marked When?

**Automatic Time-Based Detection:**
- **09:00-10:40**: Marks attendance for **ALC LAB**
- **10:50-12:30**: Marks attendance for **ME**
- **Outside these times**: Falls back to first slot (ALC LAB) for demo

**Prevents duplicates:** Same student + subject + date won't be marked twice (session tracking)

---

## 📝 Test Scenarios

### Scenario 1: Morning Class (09:00-10:40)
1. Test during morning hours
2. Face appears → Attendance marked for **ALC LAB**
3. Toast shows: "Attendance updated for ALC LAB | Monday | 09:00-10:40"

### Scenario 2: Late Morning Class (10:50-12:30)
1. Test during late morning
2. Face appears → Attendance marked for **ME**
3. Toast shows: "Attendance updated for ME | Monday | 10:50-12:30"

### Scenario 3: Prevent Duplicates
1. Show face → Attendance marked
2. Show face again immediately → Toast shows: "Attendance already marked for [SUBJECT] on Monday"
3. Clears on page reload (session key resets)

### Scenario 4: Offline Mode
1. Stop Flask service
2. Open face panel
3. Still shows: "Student Detected: P.Rohit sai sampath..." (fallback display)
4. Toast shows: "Recognition service unavailable"

---

## 🚀 To Run Frontend Development Server:

```bash
npm run dev
# or
npx vite
```

Application will be available at `http://localhost:5173`

---

## 📋 Checklist Before Going to Production

- [ ] Backend service running (Flask or FastAPI)
- [ ] Face encodings loaded for all students
- [ ] Daily timetable configured correctly
- [ ] Database connection verified
- [ ] Attendance table schema validated
- [ ] Toast notifications working
- [ ] Dashboard attendance display accurate
- [ ] Duplicate detection working

---

## 🔗 Important File Locations

```
src/
  pages/
    Login.tsx                    ← Face panel integration
  components/
    face/
      FaceRecognitionPanel.tsx  ← Main face recognition UI
    dashboard/
      AttendanceTable.tsx       ← Shows attendance with badges
      LabsTable.tsx            ← Shows lab attendance
      
backend/
  flask_face_api_mock.py        ← Demo service (currently running)
  flask_face_api.py            ← Real service (needs face-recognition lib)
  face_recognition_service.py  ← Core recognition logic
  main.py                      ← FastAPI backend
```

---

## 💡 Notes

- **Mock Mode**: Currently using mock Flask service that returns simulated results
- **Production**: On Linux servers, you can use the real `flask_face_api.py` with the `face-recognition` library
- **Student Profile**: Rohit's profile is pre-configured with roll number, section, and Monday schedule
- **Day-wise Attendance**: System automatically tracks which subject based on current time
- **Fallback Mechanism**: If any error occurs, system gracefully displays student info instead of errors

---

## ❓ Troubleshooting

| Issue | Solution |
|-------|----------|
| Camera permission denied | Allow webcam access in browser settings |
| "Recognition service unavailable" | Check if Flask service is running on port 5001 |
| Attendance not updating | Check network connection between frontend and Flask API |
| No student details showing | Ensure mock Flask service is started |
| Duplicate attendance showing | Clear browser localStorage and reload |

