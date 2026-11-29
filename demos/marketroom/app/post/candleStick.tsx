import React from "react";
import { View } from "react-native";
import {
  VictoryChart,
  VictoryTheme,
  VictoryCandlestick,
  VictoryAxis,
  VictoryLine,
  VictoryScatter,
  VictoryLabel,
} from "victory-native";

export default function CandleChart() {
  // Candle data
  const candleData = [
    { x: new Date(2016, 6, 1), open: 5, close: 10, high: 15, low: 0 },
    { x: new Date(2016, 6, 2), open: 10, close: 15, high: 20, low: 5 },
    { x: new Date(2016, 6, 3), open: 15, close: 20, high: 22, low: 10 },
    { x: new Date(2016, 6, 4), open: 20, close: 10, high: 25, low: 7 },
    { x: new Date(2016, 6, 5), open: 10, close: 8, high: 15, low: 5 },
    { x: new Date(2016, 6, 6), open: 12, close: 8, high: 15, low: 5 },
    { x: new Date(2016, 6, 7), open: 24, close: 21, high: 25, low: 20 },
    { x: new Date(2016, 6, 8), open: 19, close: 21, high: 25, low: 18 },
  ];

  // Mock moving average data (use your SMA calc later)
  const movingAverage = [
    { x: new Date(2016, 6, 1), y: 8 },
    { x: new Date(2016, 6, 2), y: 12 },
    { x: new Date(2016, 6, 3), y: 15 },
    { x: new Date(2016, 6, 4), y: 14 },
    { x: new Date(2016, 6, 5), y: 11 },
    { x: new Date(2016, 6, 6), y: 10 },
    { x: new Date(2016, 6, 7), y: 20 },
    { x: new Date(2016, 6, 8), y: 19 },
  ];

  // Resistance line (flat at y=18)
  const resistanceLine = [
    { x: new Date(2016, 6, 1), y: 18 },
    { x: new Date(2016, 6, 8), y: 18 },
  ];

  // Event marker
  const eventPoint = [{ x: new Date(2016, 6, 5), y: 15 }];

  return (
    <View className="rounded-xl pl-3 justify-center items-center bg-gray-100 dark:bg-surface-dark">
      <VictoryChart
        theme={VictoryTheme.material}
        scale={{ x: "time" }}
        width={250}
        height={250}
      >
        {/* Axes */}
        <VictoryAxis dependentAxis />
        <VictoryAxis style={{ tickLabels: { fill: "none" } }} />

        {/* Main candlesticks */}
        <VictoryCandlestick
          candleColors={{ positive: "#86C961", negative: "#F85E5E" }}
          data={candleData}
        />

        {/* Moving average line */}
        <VictoryLine
          data={movingAverage}
          style={{ data: { stroke: "#2563eb", strokeWidth: 2 } }}
        />

        {/* Resistance line */}
        <VictoryLine
          data={resistanceLine}
          style={{
            data: { stroke: "#f59e0b", strokeWidth: 2, strokeDasharray: "6,4" },
          }}
        />

        {/* Event marker (dot + label) */}
        <VictoryScatter
          data={eventPoint}
          size={5}
          style={{ data: { fill: "#ef4444" } }}
          labelComponent={
            <VictoryLabel dy={-15} style={{ fill: "#ef4444", fontSize: 10 }} />
          }
        />
      </VictoryChart>
    </View>
  );
}
