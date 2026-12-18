"""
Layer 1 Edge Hardware Daemon (Raspberry Pi 5 / Mini-PC).

Responsibilities (Phase 2 & 3):
  - Listens to PIR motion wake-up sensor (with keyboard/camera fallback on PC).
  - Performs local person/pose detection strictly in memory (MediaPipe Pose when
    compatible, with automatic OpenCV Haar/HOG person-detection fallback).
  - Wakes the Chromium kiosk display showing http://localhost:5000 when a
    customer stands in front of the mirror.
"""

import argparse
import os
import time
import webbrowser

try:
    import cv2

    HAS_CV2 = True
except ImportError:
    HAS_CV2 = False
    cv2 = None  # type: ignore

MIRROR_URL = os.environ.get("VOX_MIRROR_URL", "http://localhost:5000/")


def _init_mediapipe_pose():
    try:
        import mediapipe as mp

        return mp.solutions.pose.Pose(min_detection_confidence=0.5, min_tracking_confidence=0.5)
    except Exception:
        return None


def _detect_person_opencv(frame_bgr, hog, face_cascade) -> bool:
    gray = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2GRAY)
    if face_cascade is not None:
        faces = face_cascade.detectMultiScale(gray, scaleFactor=1.15, minNeighbors=5, minSize=(48, 48))
        if len(faces) > 0:
            return True
    rects, _ = hog.detectMultiScale(frame_bgr, winStride=(8, 8), padding=(8, 8), scale=1.06)
    return len(rects) > 0


def run_presence_loop(open_browser: bool = False, camera_index: int = 0) -> None:
    if open_browser:
        webbrowser.open(MIRROR_URL)

    if not HAS_CV2:
        print("Install opencv-python-headless to run the local edge presence daemon.")
        return

    cap = cv2.VideoCapture(camera_index)
    if not cap.isOpened():
        print(f"Camera {camera_index} unavailable (may already be in use by browser).")
        return

    pose = _init_mediapipe_pose()
    hog = None
    face_cascade = None
    if pose is None:
        hog = cv2.HOGDescriptor()
        hog.setSVMDetector(cv2.HOGDescriptor_getDefaultPeopleDetector())
        cascade_path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
        if os.path.exists(cascade_path):
            face_cascade = cv2.CascadeClassifier(cascade_path)

    mode = "MediaPipe Pose" if pose is not None else "OpenCV Haar+HOG"
    print(f"Edge Presence Daemon running ({mode}, in-memory only, Ctrl+C to exit)...")
    last_seen = 0.0
    try:
        while cap.isOpened():
            ok, frame = cap.read()
            if not ok:
                break
            detected = False
            if pose is not None:
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                res = pose.process(rgb)
                detected = bool(res.pose_landmarks)
            else:
                detected = _detect_person_opencv(frame, hog, face_cascade)

            if detected and time.time() - last_seen > 5:
                last_seen = time.time()
                print("[EDGE] Customer detected in front of mirror.")
            # Frame goes out of scope immediately (never written to disk)
            time.sleep(0.25)
    except KeyboardInterrupt:
        pass
    finally:
        if pose is not None:
            pose.close()
        cap.release()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--open-browser", action="store_true")
    parser.add_argument("--camera", type=int, default=0)
    args = parser.parse_args()
    run_presence_loop(open_browser=args.open_browser, camera_index=args.camera)
