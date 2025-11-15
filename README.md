# Fatigue Detection App (Expo + Node.js + Socket.IO)

A real-time fatigue detection system built using **Expo React Native**
and **Node.js + Socket.IO**.\
The app receives real‑time RMS muscle signals, detects fatigue on the
backend, and triggers constant vibration alerts on the mobile device.

------------------------------------------------------------------------

## 🚀 Features

### 📱 Frontend (Expo React Native)

-   Expo App Router (v3+).
-   Real-time RMS data display.
-   Connects to backend via Socket.IO.
-   Continuous vibration during fatigue.
-   Auto-stop vibration when recovered.

### 🧠 Backend (Node.js + Express + Socket.IO)

-   Handles real-time RMS data from sensors.
-   Calculates fatigue using:
    -   Baseline RMS calibration (first few seconds).
    -   Fatigue = RMS drops **20--30% below baseline** continuously for
        a few seconds.
-   Emits `fatigue_detected` and `fatigue_recovered` events.
-   Fully real-time workflow.

### 🔄 System Workflow

1.  Sensor sends RMS values to backend.
2.  Backend processes values in a sliding window.
3.  If RMS drops below threshold → backend sends fatigue event.
4.  App vibrates until recovery signal arrives.
5.  Smooth, reliable detection.

------------------------------------------------------------------------

## 📂 Project Structure

    project/
    ├── backend/
    │   ├── server.js
    │   └── utils/
    │       └── fatigueCalculator.js
    └── app/
        ├── (app router files)
        ├── hooks/
        │   └── useRealtimeFatigue.js
        └── components/
            └── RMSDisplay.js

------------------------------------------------------------------------

## ▶️ Running the Backend

    cd backend
    npm install
    node server.js

------------------------------------------------------------------------

## ▶️ Running the Expo App

    npm install
    npx expo start

------------------------------------------------------------------------

## 📡 Socket Events

### From backend → app

  Event                 Description
  --------------------- ----------------------------------
  `rms_update`          Send new RMS value
  `fatigue_detected`    RMS below threshold continuously
  `fatigue_recovered`   RMS returned to normal

### From app → backend

*(Optional)* --- Not required for basic version.

------------------------------------------------------------------------

## 📊 Fatigue Algorithm (Simple Version)

-   Backend reads RMS values in a sliding window.
-   First **3--5 seconds** → baseline RMS.
-   Fatigue threshold = baseline \* **0.7** (30% drop).
-   If RMS stays below threshold for **3 seconds**, fatigue is
    triggered.

------------------------------------------------------------------------

## 📱 Vibration Logic (Expo)

-   When `fatigue_detected` event arrives → constant vibration using
    `expo-haptics`.
-   When `fatigue_recovered` event arrives → vibration stops.

------------------------------------------------------------------------

## 🧪 Testing Without Hardware

Send test values from Postman or CLI:

    POST http://localhost:3000/send-rms
    {
      "value": 12.3
    }

------------------------------------------------------------------------

## 📘 License

MIT
