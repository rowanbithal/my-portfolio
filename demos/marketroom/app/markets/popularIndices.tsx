import React from "react";
import { View, Text } from "react-native";
import MarketCard, { MarketCardItem } from "./MarketCard";

const POPULAR_INDICES: MarketCardItem[] = [
  {
    id: "idx-1",
    symbol: "FTSE 100",
    name: "UK Large Cap",
    price: "£9,138.90",
    change: "+0.9%",
    isPositive: true,
  },
  {
    id: "idx-2",
    symbol: "S&P 500",
    name: "US Large Cap",
    price: "£6,452.49",
    change: "-0.24%",
    isPositive: false,
  },
  {
    id: "idx-3",
    symbol: "NASDAQ",
    name: "US Tech",
    price: "£2,988.10",
    change: "-0.4%",
    isPositive: false,
  },
];

export default function PopularIndices() {
  return (
    <View className="w-full">
      <Text className="text-xl font-semibold text-text dark:text-text-secondary font-serif mb-3 py-2">
        Popular indices
      </Text>
      <View className="gap-3">
        {POPULAR_INDICES.map((item) => (
          <MarketCard key={item.id} item={item} />
        ))}
      </View>
    </View>
  );
}
