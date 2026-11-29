import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { Link } from "expo-router";

export type MarketCardItem = {
  id: string;
  symbol: string;
  name?: string;
  price?: string;
  change?: string;
  isPositive?: boolean;
};

type Props = {
  item: MarketCardItem;
};

export default function MarketCard({ item }: Props) {
  return (
    <Link
      href={{ pathname: "/asset/[ticker]", params: { ticker: item.symbol } }}
      asChild
    >
      <TouchableOpacity
        activeOpacity={0.85}
        className="flex-row items-center py-4 px-4 rounded-2xl border border-border dark:border-border-dark bg-[#F5F5F5] dark:bg-[#1a1a1a]"
      >
        <View className="flex-1 min-w-0">
          <View className="flex-row items-center gap-2">
            <Text className="text-lg font-semibold text-text dark:text-text-secondary font-serif">
              {item.symbol}
            </Text>
            {item.name ? (
              <Text
                className="text-sm text-text dark:text-text-secondary opacity-80 flex-1"
                numberOfLines={1}
              >
                {item.name}
              </Text>
            ) : null}
          </View>
          {(item.price != null || item.change != null) && (
            <View className="flex-row items-baseline gap-3 mt-1">
              <Text className="text-base font-trispace font-semibold text-text dark:text-text-secondary">
                {item.price ?? "—"}
              </Text>
              {item.change != null && (
                <Text
                  className={`font-trispace text-sm ${
                    item.isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {item.change}
                </Text>
              )}
            </View>
          )}
        </View>
        <ChevronRight size={20} color="#888" />
      </TouchableOpacity>
    </Link>
  );
}
