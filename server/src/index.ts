// import express, { Request, Response } from "express";
// import http from "http";
// import { Server, Socket } from "socket.io";
// import cors from "cors";
// import { createEmgGenerator } from "./utils/emgSimulator";


// interface EMGSample {
//   value: number;
//   t: number;
// }

// const app = express();
// app.use(cors());

// const server = http.createServer(app);
// const io = new Server(server, { cors: { origin: "*" } });

// const PORT = process.env.PORT || 4000;

// // Fatigue detection parameters
// const SAMPLE_RATE = 50; // Hz
// const BUFFER_SECONDS = 3;
// const BUFFER_SIZE = SAMPLE_RATE * BUFFER_SECONDS;
// const RMS_THRESHOLD = 0.6;
// const MIN_CONSECUTIVE = SAMPLE_RATE * 2; // e.g., 2 seconds above threshold

// const emgGen = createEmgGenerator({ sampleRate: SAMPLE_RATE });
// let buffer: number[] = [];
// let consecutiveAbove = 0;
// let fatigueOn = false;

// function computeRMS(arr: number[]): number {
//   if (arr.length === 0) return 0;
//   const sumSq = arr.reduce((sum, x) => sum + x * x, 0);
//   return Math.sqrt(sumSq / arr.length);
// }

// io.on("connection", (socket: Socket) => {
//   console.log("✅ Client connected:", socket.id);
//   socket.emit("config", { sampleRate: SAMPLE_RATE });

//   const interval = setInterval(() => {
//     const sample: EMGSample = emgGen();
//     buffer.push(sample.value);
//     if (buffer.length > BUFFER_SIZE) buffer.shift();

//     const rms = computeRMS(buffer);

//     // fatigue logic
//     if (rms >= RMS_THRESHOLD) consecutiveAbove++;
//     else consecutiveAbove = 0;

//     if (!fatigueOn && consecutiveAbove >= MIN_CONSECUTIVE) {
//       fatigueOn = true;
//       socket.emit("fatigueAlert", { when: Date.now(), rms });
//       console.log("⚠️ Fatigue detected — emitted");
//     }

//     // fatigue cleared
//     if (fatigueOn && rms < RMS_THRESHOLD * 0.8) {
//       fatigueOn = false;
//       consecutiveAbove = 0;
//       socket.emit("fatigueClear", { when: Date.now(), rms });
//       console.log("✅ Fatigue cleared");
//     }

//     // stream EMG sample
//     socket.emit("emgSample", { sample: sample.value, ts: sample.t, rms });
//   }, 1000 / SAMPLE_RATE);

//   socket.on("disconnect", () => {
//     clearInterval(interval);
//     console.log("❌ Client disconnected:", socket.id);
//   });
// });

// app.get("/", (_req: Request, res: Response) =>
//   res.send("EMG server running 🚀")
// );

// server.listen(PORT, () => console.log(`⚙️ Server running on port ${PORT}`));









// server.ts

import express, { Request, Response } from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import cors from "cors";
import { createEmgGenerator } from "./utils/emgSimulator";

interface EMGSample {
  values: number[];
  t: number;
}

const app = express();
app.use(cors());


const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const PORT = process.env.PORT || 4000;

// constants
const CHANNELS = 4;
const SAMPLE_RATE = 50;
const BUFFER_SECONDS = 3;
const BUFFER_SIZE = SAMPLE_RATE * BUFFER_SECONDS;

const RMS_THRESHOLD = 0.6;
const CLEAR_THRESHOLD = RMS_THRESHOLD * 0.8;
const MIN_CONSECUTIVE = SAMPLE_RATE * 2;

const GLOBAL_FATIGUE_VOTE = 2;

let streaming = true;


// EMG generator
const emgGen = createEmgGenerator({
  sampleRate: SAMPLE_RATE,
  channels: CHANNELS,
});

// STATE
let buffers: number[][] = Array.from({ length: CHANNELS }, () => []);
let consecutiveAbove: number[] = Array(CHANNELS).fill(0);
let fatigueOn: boolean[] = Array(CHANNELS).fill(false);

// helper
function computeRMS(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sumSq = arr.reduce((s, x) => s + x * x, 0);
  return Math.sqrt(sumSq / arr.length);
}

io.on("connection", (socket: Socket) => {
  console.log("Client connected:", socket.id);

  socket.emit("config", { sampleRate: SAMPLE_RATE, channels: CHANNELS });
  socket.data.globalFatigue = false;

  const interval = setInterval(() => {
    if (!streaming) return; // do nothing

    const { values, t }: EMGSample = emgGen();

    const rmsArray: number[] = [];

    // ─────────────────────────────────────────────
    // PER-CHANNEL FATIGUE
    // ─────────────────────────────────────────────
    values.forEach((val, ch) => {
      buffers[ch].push(val);
      if (buffers[ch].length > BUFFER_SIZE) buffers[ch].shift();

      const rms = computeRMS(buffers[ch]);
      rmsArray[ch] = rms;

      // fatigue start logic
      if (rms >= RMS_THRESHOLD) {
        consecutiveAbove[ch]++;
      } else {
        consecutiveAbove[ch] = 0;
      }

      if (!fatigueOn[ch] && consecutiveAbove[ch] >= MIN_CONSECUTIVE) {
        fatigueOn[ch] = true;
        socket.emit("fatigueAlert", {
          channel: ch,
          when: Date.now(),
          rms,
        });
        console.log(`⚠️ CH${ch} fatigue detected`);
      }

      // fatigue clear logic
      if (fatigueOn[ch] && rms < CLEAR_THRESHOLD) {
        fatigueOn[ch] = false;
        consecutiveAbove[ch] = 0;

        socket.emit("fatigueClear", {
          channel: ch,
          when: Date.now(),
          rms,
        });
        console.log(`✅ CH${ch} fatigue cleared`);
      }
    });

    // ─────────────────────────────────────────────
    // GLOBAL FATIGUE VOTING
    // ─────────────────────────────────────────────
    const fatiguedCount = fatigueOn.filter(f => f).length;
    const globalFatigueNow = fatiguedCount >= GLOBAL_FATIGUE_VOTE;

    // trigger global fatigue ON
    if (!socket.data.globalFatigue && globalFatigueNow) {
      socket.data.globalFatigue = true;
      socket.emit("fatigueAlertGlobal", {
        when: Date.now(),
        channels: fatiguedCount,
      });
      console.log(`🔥 GLOBAL FATIGUE START (${fatiguedCount} channels)`);
    }

    // trigger global fatigue CLEAR
    if (socket.data.globalFatigue && !globalFatigueNow) {
      socket.data.globalFatigue = false;
      socket.emit("fatigueClearGlobal", {
        when: Date.now(),
      });
      console.log("🌿 GLOBAL FATIGUE CLEARED");
    }

    // ─────────────────────────────────────────────
    // STREAM RAW DATA
    // ─────────────────────────────────────────────
    socket.emit("emgSample", {
      samples: values, // [ch0, ch1, ch2, ch3]
      ts: t,
      rms: rmsArray, // [rms0, rms1, rms2, rms3]
    });


socket.on("startStream", () => {
  streaming = true;
  console.log("▶️ EMG Streaming started");
});

socket.on("stopStream", () => {
  streaming = false;
  console.log("⏸️ EMG Streaming stopped");
});



  }, 1000 / SAMPLE_RATE);

  socket.on("disconnect", () => {
    clearInterval(interval);
    console.log("Client disconnected:", socket.id);
  });
});

app.get("/", (_req: Request, res: Response) =>
  res.send("EMG server (4-channel) running 🚀")
);

server.listen(PORT, () =>
  console.log(`⚙️ Server running on port ${PORT}`)
);
