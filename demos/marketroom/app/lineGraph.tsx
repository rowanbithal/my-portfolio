import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  LayoutChangeEvent,
  Image,
  Pressable,
  StyleSheet,
} from "react-native";
import {
  VictoryChart,
  VictoryTheme,
  VictoryLine,
  VictoryScatter,
} from "victory-native";
import type { PortfolioSeriesPoint } from "../api";
import { useThemeColors } from "../theme/colors";

// VictoryTheme.material with axis, grid and tick-label colours for a dark
// background. Light mode keeps the material theme as it was.
const AXIS_KEYS = ["axis", "dependentAxis", "independentAxis"] as const;
const darkChartTheme: any = (() => {
  const base: any = VictoryTheme.material;
  const theme: any = { ...base };
  for (const key of AXIS_KEYS) {
    const axis = base[key];
    if (!axis?.style) continue;
    const s = axis.style;
    theme[key] = {
      ...axis,
      style: {
        ...s,
        axis: { ...(s.axis || {}), stroke: "#6b7280" },
        grid: { ...(s.grid || {}), stroke: "#3a3a3a" },
        ticks: { ...(s.ticks || {}), stroke: "#6b7280" },
        tickLabels: { ...(s.tickLabels || {}), fill: "#a3a3a3" },
        axisLabel: { ...(s.axisLabel || {}), fill: "#a3a3a3" },
      },
    };
  }
  return theme;
})();

export type ArticleMarkerInput = {
  title: string;
  date: string;
  imageUrl: string;
  url?: string;
};

type Props = {
  data: PortfolioSeriesPoint[];
  articleMarkers?: ArticleMarkerInput[];
};

type ActiveArticle = {
  title: string;
  date: string;
  imageUrl: string;
};

// URLs that are placeholders and won't load a real image
function isPlaceholderImageUrl(url: string): boolean {
  if (!url || typeof url !== "string") return true;
  return (
    url.includes("example.com") ||
    url.toLowerCase().includes("placeholder")
  );
}

// Interpolate y on the line at given time (x)
function interpolateYAt(
  sorted: { x: Date; y: number }[],
  xDate: Date
): number | null {
  if (sorted.length === 0) return null;
  const t = xDate.getTime();
  const first = sorted[0].x.getTime();
  const last = sorted[sorted.length - 1].x.getTime();
  if (t < first || t > last) return null;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    const ta = a.x.getTime();
    const tb = b.x.getTime();
    if (t >= ta && t <= tb) {
      const frac = (t - ta) / (tb - ta);
      return a.y + frac * (b.y - a.y);
    }
  }
  return sorted[sorted.length - 1].y;
}

function ArticleTooltipOverlay({
  activeArticle,
  onClose,
}: {
  activeArticle: ActiveArticle;
  onClose: () => void;
}) {
  const [imageError, setImageError] = useState(false);
  const { isDark } = useThemeColors();
  const showImage =
    activeArticle.imageUrl &&
    !isPlaceholderImageUrl(activeArticle.imageUrl) &&
    !imageError;

  return (
    <Pressable style={styles.overlay} onPress={onClose}>
      <View style={[styles.tooltipCard, isDark && styles.tooltipCardDark]}>
        {showImage ? (
          <Image
            source={{ uri: activeArticle.imageUrl }}
            style={styles.tooltipImage}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : null}
        <View style={[styles.tooltipTextWrap, !showImage && styles.tooltipTextWrapNoImage]}>
          <Text style={[styles.tooltipTitle, isDark && styles.tooltipTitleDark]} numberOfLines={3}>
            {activeArticle.title || "Article"}
          </Text>
          <Text style={[styles.tooltipDate, isDark && styles.tooltipDateDark]}>{activeArticle.date}</Text>
        </View>
      </View>
      <Text style={[styles.tapHint, isDark && styles.tapHintDark]}>Tap to close</Text>
    </Pressable>
  );
}

export default function LineGraph({ data, articleMarkers }: Props) {
  const colors = useThemeColors();
  if (!data || data.length === 0) {
    return (
      <View className="flex-1 items-center justify-center">
        <Text className="text-text dark:text-text-secondary text-sm">
          Not enough data to display.
        </Text>
      </View>
    );
  }

  const [size, setSize] = useState({ width: 0, height: 0 });
  const [activeArticle, setActiveArticle] = useState<ActiveArticle | null>(null);

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  // Maps backend { t, value } to Victory charts { x, y }; sorted by time
  const victoryData = useMemo((): { x: Date; y: number }[] => {
    const points: { x: Date; y: number }[] = data
      .map((p) => {
        const x =
          (p.t as any) instanceof Date ? p.t : new Date(p.t);
        const y =
          typeof p.value === "number" ? p.value : Number(p.value as any);
        return { x: x as Date, y };
      })
      .filter(
        (p): p is { x: Date; y: number } =>
          Number.isFinite(p.y) &&
          p.x instanceof Date &&
          !Number.isNaN((p.x as Date).getTime())
      );
    return points.sort(
      (a, b) => a.x.getTime() - b.x.getTime()
    );
  }, [data]);

  const scatterData = useMemo(() => {
    if (!articleMarkers || articleMarkers.length === 0) return [];
    const sorted = victoryData;
    const points: { x: Date; y: number; title: string; date: string; imageUrl: string }[] = [];
    for (const art of articleMarkers) {
      const xDate = new Date(art.date);
      const y = interpolateYAt(sorted, xDate);
      if (y != null) {
        points.push({
          x: xDate,
          y,
          title: art.title,
          date: art.date,
          imageUrl: art.imageUrl,
        });
      }
    }
    return points;
  }, [articleMarkers, victoryData]);

  if (victoryData.length === 0) {
    return (
      <View className="flex-1 items-center justify-center">
        <Text className="text-text dark:text-text-secondary text-sm">
          Not enough valid data to display.
        </Text>
      </View>
    );
  }

  const isNegativeChange =
    victoryData.length >= 2 &&
    victoryData[victoryData.length - 1].y < victoryData[0].y;
  const lineColour = colors.isDark
    ? isNegativeChange ? "#f87171" : "#4ade80"
    : isNegativeChange ? "#e53e3e" : "#16a34a";

  return (
    <View
      className="rounded-xl justify-center items-center h-full w-full"
      onLayout={handleLayout}
      style={styles.chartWrapper}
    >
      {size.width > 0 && (
        <VictoryChart
          theme={colors.isDark ? darkChartTheme : VictoryTheme.material}
          scale={{ x: "time" }}
          width={size.width}
          height={size.height}
          padding={{ top: 10, bottom: 30, left: 50, right: 20 }}
        >
          <VictoryLine
            data={victoryData}
            interpolation="monotoneX"
            style={{ data: { stroke: lineColour, strokeWidth: 2 } }}
          />
          {scatterData.length > 0 && (
            <VictoryScatter
              data={scatterData}
              size={8}
              style={{
                data: {
                  fill: "#2563eb",
                  stroke: colors.background,
                  strokeWidth: 2,
                },
              }}
              events={[
                {
                  target: "data",
                  eventHandlers: {
                    onPressIn: (_evt: any, props: { datum: ActiveArticle }) => {
                      setActiveArticle(props.datum);
                      return [];
                    },
                    onPressOut: () => {
                      setActiveArticle(null);
                      return [];
                    },
                  },
                },
              ]}
            />
          )}
        </VictoryChart>
      )}

      {/* Article tooltip overlay – stays inside graph area, above chart */}
      {activeArticle && (
        <ArticleTooltipOverlay
          activeArticle={activeArticle}
          onClose={() => setActiveArticle(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chartWrapper: {
    overflow: "visible",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-start",
    alignItems: "center",
    paddingTop: 8,
    paddingHorizontal: 12,
    zIndex: 100,
    elevation: 100,
  },
  tooltipCard: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 12,
    maxWidth: "100%",
    width: 280,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  tooltipCardDark: {
    backgroundColor: "#1f1f1f",
    borderColor: "#3a3a3a",
  },
  tooltipTitleDark: { color: "#f2f2f2" },
  tooltipDateDark: { color: "#a3a3a3" },
  tapHintDark: { color: "#8f8f8f" },
  tooltipImage: {
    width: 64,
    height: 64,
    borderRadius: 8,
    marginRight: 12,
  },
  tooltipTextWrap: {
    flex: 1,
    justifyContent: "center",
    minWidth: 0,
  },
  tooltipTextWrapNoImage: {
    marginRight: 0,
  },
  tooltipTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111",
    marginBottom: 4,
  },
  tooltipDate: {
    fontSize: 11,
    color: "#666",
  },
  tapHint: {
    fontSize: 10,
    color: "#999",
    marginTop: 6,
  },
});