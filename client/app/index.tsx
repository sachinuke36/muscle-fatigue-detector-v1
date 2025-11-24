import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Vibration,
  Button,
} from "react-native";
import { socket } from "../services/socket";
import EmgGraph from "../components/EmgGraph";
import { Image } from "react-native";

interface EmgSampleEvent {
  samples: number[];
  rms: number[];
}

const VIBRATION_PATTERN = [0, 500, 300];

export default function HomeScreen() {
  const [connected, setConnected] = useState<boolean>(false);
  const [streaming, setStreaming] = useState(true);


  // 4-channel RMS
  const [rms, setRms] = useState<number[]>([0, 0, 0, 0]);

  // channel fatigue flags
  const [channelFatigue, setChannelFatigue] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);

  // global fatigue
  const [globalFatigue, setGlobalFatigue] = useState<boolean>(false);

  // graph buffers
  const [graphData, setGraphData] = useState<number[][]>([
    Array(200).fill(0),
    Array(200).fill(0),
    Array(200).fill(0),
    Array(200).fill(0),
  ]);

  useEffect(() => {
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("emgSample", (data: EmgSampleEvent) => {
      setRms(data.rms);

      // update graph buffers
      setGraphData((prev) =>
        prev.map((arr, ch) => {
          const updated = [...arr.slice(1), data.samples[ch]];
          return updated;
        })
      );
    });

    socket.on("fatigueAlert", ({ channel }: { channel: number }) => {
      setChannelFatigue((prev) => {
        const updated = [...prev];
        updated[channel] = true;
        return updated;
      });
    });

    socket.on("fatigueClear", ({ channel }: { channel: number }) => {
      setChannelFatigue((prev) => {
        const updated = [...prev];
        updated[channel] = false;
        return updated;
      });
    });

    socket.on("fatigueAlertGlobal", () => {
      setGlobalFatigue(true);
      Vibration.vibrate(VIBRATION_PATTERN, true);
    });

    socket.on("fatigueClearGlobal", () => {
      setGlobalFatigue(false);
      Vibration.cancel();
    });

    return () => {
      socket.removeAllListeners();
      Vibration.cancel();
    };
  }, []);

  
  return (
    <ScrollView style={{ flex: 1 }}>
      <View style={styles.container}>
        <Image source={require("../assets/logo.png")} style={{height: 100, width: 100, marginHorizontal:"auto"}} />
        <Text style={styles.subheading}>AICRP on ESAAS</Text>
        <Text style={styles.kgp}>IIT Kharagpur Center</Text>
        <Text style={styles.heading}>💪 Muscle Fatigue Monitor</Text>

        <Text style={styles.connection}>
          {connected ? "🟢 Connected" : "🔴 Disconnected"}
        </Text>

        <Text
          style={[
            styles.globalStatus,
            { color: globalFatigue ? "red" : "green" },
          ]}
        >
          {globalFatigue ? "🔥 GLOBAL FATIGUE DETECTED" : "Normal"}
        </Text>

       <Button
  title={streaming ? "⏸ Stop Readings" : "▶ Start Readings"}
  onPress={() => {
    if (streaming) {
      // ---- STOP ----
      socket.emit("stopStream");
      setStreaming(false);

      // STOP vibration + reset fatigue
      Vibration.cancel();
      setGlobalFatigue(false);
      setChannelFatigue([false, false, false, false]);
    } else {
      // ---- START ----
      socket.emit("startStream");
      setStreaming(true);
    }
  }}
/>



        {graphData.map((data, index) => (
          <EmgGraph
            key={index}
            data={data}
            channel={index}
            fatigued={channelFatigue[index]}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 10,
    paddingHorizontal: 15,
    backgroundColor:"white"
  },
  heading: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  connection: {
    textAlign: "center",
    fontSize: 16,
    marginBottom: 10,
  },
  globalStatus: {
    textAlign: "center",
    fontSize: 22,
    fontWeight: "900",
    marginBottom: 20,
  },
  subheading:{
    textAlign: "center",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 5,
    color:"red"
  },
  kgp:{
    textAlign: "center",
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 15,
    color:"#240e84"
  }
});
