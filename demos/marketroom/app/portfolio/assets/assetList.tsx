import { ChevronDown } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import React, { useState } from "react";
import { View, Text, TouchableOpacity, Pressable } from "react-native";
import { Link } from "expo-router";

type AssetItem = {
  ticker: string;
  name: string;
  value: string;
  price: string;
  change: string | number;
  /** Null in percentage portfolio mode */
  quantity: number | null;
  changeColor?: string;
  barColor?: string;
};

type AssetsProps = {
  title?: string;
  /** Label for the quantity row (e.g. "Shares" vs "Units" for crypto) */
  quantityLabel?: string;
  assets: AssetItem[];
};

function formatQuantity(q: number | null): string {
  if (q == null || Number.isNaN(q)) return "—";
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 8,
  }).format(q);
}

function inferIsNegative(change: string | number) {
  if (typeof change === "number") return change < 0;
  const trimmed = change.trim();
  return trimmed.startsWith("-") || trimmed.includes("-");
}

export default function Assets({
  title = "Assets",
  quantityLabel = "Shares",
  assets,
}: AssetsProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const [open, setOpen] = useState(true);

  return (
    <View className="bg-background dark:bg-background-dark pt-1 border-y-[0.7px] border-border dark:border-border-dark px-6">
      {/* Header */}
      <Pressable
        onPress={() => setOpen(!open)}
        className="flex-row items-center py-6"
      >
        <Text className="flex-1 text-2xl font-bold text-text dark:text-text-dark leading-none">
          {title}
        </Text>

        <ChevronDown
          size={18}
          color={isDark ? "#e5e5e5" : "gray"}
          style={{
            transform: [{ rotate: open ? "0deg" : "-180deg" }],
            alignSelf: "center",
          }}
        />
      </Pressable>

      {/* Asset List (Hide/Show) */}
      {open && (
        <View>
          {assets.map((item, idx) => {
            const neg = inferIsNegative(item.change);
            const changeColor =
              item.changeColor ?? (neg ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400");
            const barColor =
              item.barColor ?? (neg ? "bg-red-600" : "bg-green-600");

            return (
              <Link
                key={`${item.ticker}-${idx}`}
                asChild
                href={{
                  pathname: "/asset/[ticker]",
                  params: { ticker: item.ticker },
                }}
              >
                <TouchableOpacity
                  className={`pb-4 ${
                    idx !== assets.length - 1
                      ? "mb-4 border-b border-border dark:border-border-dark"
                      : ""
                  }`}
                  activeOpacity={0.7}
                >
                  <View className="flex-row gap-2">
                    <View className={`${barColor} h-full rounded-xl w-[2px] mr-1`} />
                    <View className="flex-col flex-1 justify-between">
                      {/* Ticker + name + value */}
                      <View className="flex-row items-center">
                        <View className="flex-1">
                          <Text className="text-2xl font-bold text-text dark:text-text-dark">
                            {item.ticker}
                          </Text>
                          <Text className="text-text dark:text-text-dark">
                            {item.name}
                          </Text>
                          {item.quantity != null && (
                            <Text className="text-sm text-text dark:text-text-dark mt-1">
                              {formatQuantity(item.quantity)}{" "}
                              <Text className="text-[#6b6b6b] dark:text-muted-dark">
                                {quantityLabel.toLowerCase()}
                              </Text>
                            </Text>
                          )}
                        </View>
                        <View className="items-end">
                          <Text className="text-sm text-[#6b6b6b] dark:text-muted-dark">Value</Text>
                          <Text className="text-lg text-text dark:text-text-dark">
                            {item.value}
                          </Text>
                        </View>
                      </View>

                      {/* Price + change */}
                      <View className="flex-row items-end justify-between mt-2">
                        <View>
                          <Text className="text-sm text-[#6b6b6b] dark:text-muted-dark">Price</Text>
                          <Text className="text-xl font-semibold text-text dark:text-text-dark">
                            {item.price}
                          </Text>
                        </View>
                        <View className="items-end">
                          <Text className={`${changeColor}`}>
                            {item.change}{" "}
                            <Text className="text-[#6b6b6b] dark:text-muted-dark">Today</Text>
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              </Link>
            );
          })}
        </View>
      )}
    </View>
  );
}