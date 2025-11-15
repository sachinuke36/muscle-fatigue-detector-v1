import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Button, Vibration } from "react-native";
import { socket } from "../services/socket";

const VIBRATION_PATTERN = [0, 500, 300]; // vibrate 500ms, pause 300ms, repeat

export default function HomeScreen() {
  const [rms, setRms] = useState(0);
  const [fatigue, setFatigue] = useState(false);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("emgSample", (data) => setRms(data.rms));

    socket.on("fatigueAlert", () => {
      setFatigue(true);
      Vibration.vibrate(VIBRATION_PATTERN, true); // 🔥 start infinite vibration
    });

    socket.on("fatigueClear", () => {
      setFatigue(false);
      Vibration.cancel(); // 🛑 stop vibration
    });

    return () => {
      socket.off("emgSample");
      socket.off("fatigueAlert");
      socket.off("fatigueClear");
      Vibration.cancel();
    };
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>💪 EMG Fatigue Monitor</Text>

      <Text style={{ fontSize: 16 }}>
        Socket: {connected ? "🟢 Connected" : "🔴 Disconnected"}
      </Text>

      <Text style={styles.metric}>RMS: {rms.toFixed(3)}</Text>

      <Text style={[styles.status, { color: fatigue ? "red" : "green" }]}>
        {fatigue ? "⚠️ Fatigue Detected" : "Normal"}
      </Text>

      <Button title="Disconnect" onPress={() => socket.disconnect()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  metric: {
    marginTop: 20,
    fontSize: 20,
    fontWeight: "500",
  },
  status: {
    marginTop: 10,
    fontSize: 22,
    fontWeight: "600",
  },
});
