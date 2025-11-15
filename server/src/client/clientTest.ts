import { io } from "socket.io-client";

const socket = io("http://localhost:4000", { transports: ["websocket"] });

socket.on("connect", () => console.log("connected"));
interface EmgSample {
    samples: number[];        // EMG readings per channel/sample
    sampleRateHz: number;     // sampling rate in Hz
    channels: number;         // number of channels
    timestamp: number;        // milliseconds since epoch
}

socket.on("emgSample", (data: EmgSample) => console.log("sample", data));
interface FatigueAlertData {
    score?: number;
    severity?: "low" | "medium" | "high" | number;
    timestamp?: number; // milliseconds since epoch
    channels?: number[]; // affected channel indices
    details?: Record<string, any>;
}

interface FatigueClearData {
    timestamp?: number; // milliseconds since epoch
    reason?: string;
    details?: Record<string, any>;
}

socket.on("fatigueAlert", (data: FatigueAlertData) => console.log("⚠️ fatigue detected", data));
socket.on("fatigueClear", (data: FatigueClearData) => console.log("✅ fatigue cleared", data));
