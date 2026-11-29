import React from "react";
import { View } from "react-native";
import Svg, { G, Path, Text as SvgText, Rect } from "react-native-svg";
import * as d3Shape from "d3-shape";
import { useThemeColors } from "../theme/colors";

export type HoldingSliceInput = {
  symbol: string;        // e.g. "AAPL"
  totalValue: number;    // e.g. 1234.56
};

type Slice = {
  label: string;
  value: number;   // percentage (0–100)
  color: string;
};

type Props = {
  holdings: HoldingSliceInput[];
};

const COLOR_PALETTE = [
  "#F4A261",
  "#E76F51",
  "#2A9D8F",
  "#264653",
  "#E9C46A",
  "#A855F7",
  "#FB7185",
  "#22C55E",
];

export default function PolygonPie({ holdings }: Props) {
  const colors = useThemeColors();
  const radius = 100;
  const innerRadius = 55;

  // If no holdings, don't render the chart
  if (!holdings || holdings.length === 0) {
    return <View className="items-center justify-center h-[200px]" />;
  }

  const total = holdings.reduce(
    (sum, h) => sum + (isFinite(h.totalValue) ? h.totalValue : 0),
    0
  );

  const slices: Slice[] =
    total > 0
      ? holdings.map((h, idx) => ({
          label: h.symbol,
          value: (h.totalValue / total) * 100,
          color: COLOR_PALETTE[idx % COLOR_PALETTE.length],
        }))
      : [];

  const pieGenerator = d3Shape.pie<Slice>().value((d) => d.value).sort(null);
  const arcGenerator = d3Shape
    .arc<d3Shape.PieArcDatum<Slice>>()
    .outerRadius(radius)
    .innerRadius(innerRadius)
    .cornerRadius(4);

  const arcs = pieGenerator(slices);

  return (
    <View className="items-center justify-center h-[350px]">
      <Svg viewBox="-150 -150 350 350">
        <G>
          {arcs.map((arc, i) => {
            const [x, y] = arcGenerator.centroid(arc).map((v) => v * 1.4);
            const pct = arc.data.value.toFixed(1);
            const label = `${arc.data.label} ${pct}%`;

            const fontSize = 12;
            const paddingX = 6;
            const paddingY = 4;
            const boxWidth = label.length * (fontSize * 0.6) + paddingX * 2;
            const boxHeight = fontSize + paddingY * 2;

            return (
              <G key={i}>
                {/* Slice */}
                <Path
                  d={arcGenerator(arc)!}
                  fill={arc.data.color}
                  stroke={colors.background}
                  strokeWidth={3}
                />

                {/* Label background */}
                <Rect
                  x={x - boxWidth / 2 - 5}
                  y={y - boxHeight / 2 - 3}
                  rx={10}
                  ry={10}
                  width={boxWidth + 10}
                  height={boxHeight + 5}
                  fill="#353535"
                />

                {/* Label text */}
                <SvgText
                  x={x}
                  y={y}
                  fill="white"
                  fontSize={fontSize}
                  fontWeight="bold"
                  textAnchor="middle"
                  alignmentBaseline="middle"
                >
                  {label}
                </SvgText>
              </G>
            );
          })}
        </G>
      </Svg>
    </View>
  );
}