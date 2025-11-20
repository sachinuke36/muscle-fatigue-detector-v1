import React from "react";
import { View, Text } from "react-native";
import Svg, { Polyline } from "react-native-svg";

interface EmgGraphProps {
  data: number[];
  channel: number | string;
  fatigued?: boolean;
}

export default function EmgGraph({ data, channel, fatigued }: EmgGraphProps) {
  const width = 320;
  const height = 100;

  // auto-scale based on live data
  const maxVal = Math.max(...data, 0.01);  // avoid divide by zero
  const minVal = Math.min(...data, 0);

  // vertical padding
  const topPad = 5;
  const bottomPad = 5;

  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;

      // normalize value between 0–1
      const norm = (v - minVal) / (maxVal - minVal);

      // invert axis because SVG starts at top-left
      const y = height - bottomPad - norm * (height - topPad - bottomPad);

      return `${x},${y}`;
    })
    .join(" ");

  return (
    <View style={{ marginBottom: 20 }}>
      <Text
        style={{
          fontSize: 18,
          fontWeight: "600",
          marginBottom: 6,
          color: fatigued ? "red" : "black",
        }}
      >
        CH{channel} {fatigued ? "⚠️" : ""}
      </Text>

      <Svg height={height} width={width} style={{ borderRadius: 8 }}>
        <Polyline
          points={points}
          fill="none"
          stroke={fatigued ? "red" : "#3b82f6"}
          strokeWidth={1}
        />
      </Svg>
    </View>
  );
}
