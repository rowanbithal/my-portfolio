import React from "react";
import { View, Text } from "react-native";
import MarketCard, { MarketCardItem } from "./MarketCard";

const POPULAR_ETFS: MarketCardItem[] = [
  {
    id: "etf-1",
    symbol: "VUSA",
    name: "Vanguard S&P 500 UCITS",
    price: "£85.42",
    change: "+0.32%",
    isPositive: true,
  },
  {
    id: "etf-2",
    symbol: "VWRL",
    name: "Vanguard FTSE All-World",
    price: "£102.18",
    change: "-0.15%",
    isPositive: false,
  },
  {
    id: "etf-3",
    symbol: "EQQQ",
    name: "Invesco NASDAQ 100",
    price: "£42.56",
    change: "+0.89%",
    isPositive: true,
  },
];

export default function PopularETFs() {
  return (
    <View className="w-full">
      <Text className="text-xl font-semibold text-text dark:text-text-secondary font-serif mb-3 py-2">
        Popular ETFs
      </Text>
      <View className="gap-3">
        {POPULAR_ETFS.map((item) => (
          <MarketCard key={item.id} item={item} />
        ))}
      </View>
    </View>
  );
}
