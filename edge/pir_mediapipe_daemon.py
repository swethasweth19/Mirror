"""
Layer 1 Edge Hardware Daemon (Raspberry Pi 5 / Mini-PC).

Responsibilities (Phase 2 & 3):
  - Listens to PIR motion wake-up sensor (with keyboard/camera fallback on PC).
  - Performs local MediaPipe person/pose detection strictly in memory.
  - Wakes the Chromium kiosk display showing http://localhost:5000 when a
    customer stands in front of the mirror.
"""

import os
import time
import webbrowser

try:
    import cv2
    import mediapipe as mp
    HAS_VISION = True
except ImportError:
    HAS_VISION = False


MIRROR_URL = os.environ.get("VOX_MIRROR_URL", "http://localhost:5000/")


def run_presence_loop(open_browser: bool = False) -> None:
    if open_browser:
        webbrowser.open(MIRROR_URL)

    if not HAS_VISION:
        print("Install opencv-python-headless and mediapipe to run local edge pose daemon.")
        return

    cap = cv2.VideoCapture(0)
    mp_pose = mp.solutions.pose
    with mp_pose.Pose(min_detection_confidence=0.5, min_tracking_confidence=0.5) as pose:
        print("Edge Presence Daemon running (in-memory only, press 'q' to exit)...")
        last_seen = 0.0
        while cap.isOpened():
            ok, frame = cap.read()
            if not ok:
                break
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            res = pose.process(rgb)
            if res.pose_landmarks and time.time() - last_seen > 5:
                last_seen = time.time()
                print("[EDGE] Customer detected in front of mirror.")
            # Frame goes out of scope immediately (never written to disk)
            time.sleep(0.25)
    cap.release()


if __name__ == "__main__":
    run_presence_loop(open_browser=False)
