import express, { Request, Response } from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import cors from "cors";
import { createEmgGenerator } from "./utils/emgSimulator";


interface EMGSample {
  value: number;
  t: number;
}

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const PORT = process.env.PORT || 4000;

// Fatigue detection parameters
const SAMPLE_RATE = 50; // Hz
const BUFFER_SECONDS = 3;
const BUFFER_SIZE = SAMPLE_RATE * BUFFER_SECONDS;
const RMS_THRESHOLD = 0.6;
const MIN_CONSECUTIVE = SAMPLE_RATE * 2; // e.g., 2 seconds above threshold

const emgGen = createEmgGenerator({ sampleRate: SAMPLE_RATE });
let buffer: number[] = [];
let consecutiveAbove = 0;
let fatigueOn = false;

function computeRMS(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sumSq = arr.reduce((sum, x) => sum + x * x, 0);
  return Math.sqrt(sumSq / arr.length);
}

io.on("connection", (socket: Socket) => {
  console.log("✅ Client connected:", socket.id);
  socket.emit("config", { sampleRate: SAMPLE_RATE });

  const interval = setInterval(() => {
    const sample: EMGSample = emgGen();
    buffer.push(sample.value);
    if (buffer.length > BUFFER_SIZE) buffer.shift();

    const rms = computeRMS(buffer);

    // fatigue logic
    if (rms >= RMS_THRESHOLD) consecutiveAbove++;
    else consecutiveAbove = 0;

    if (!fatigueOn && consecutiveAbove >= MIN_CONSECUTIVE) {
      fatigueOn = true;
      socket.emit("fatigueAlert", { when: Date.now(), rms });
      console.log("⚠️ Fatigue detected — emitted");
    }

    // fatigue cleared
    if (fatigueOn && rms < RMS_THRESHOLD * 0.8) {
      fatigueOn = false;
      consecutiveAbove = 0;
      socket.emit("fatigueClear", { when: Date.now(), rms });
      console.log("✅ Fatigue cleared");
    }

    // stream EMG sample
    socket.emit("emgSample", { sample: sample.value, ts: sample.t, rms });
  }, 1000 / SAMPLE_RATE);

  socket.on("disconnect", () => {
    clearInterval(interval);
    console.log("❌ Client disconnected:", socket.id);
  });
});

app.get("/", (_req: Request, res: Response) =>
  res.send("EMG server running 🚀")
);

server.listen(PORT, () => console.log(`⚙️ Server running on port ${PORT}`));
