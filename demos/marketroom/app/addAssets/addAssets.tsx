import React, { useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import AssetSearchList, { AssetItem } from "./assetSearchList";
import Tabs from "../tabsEvenlySpread";

const mockAssets: AssetItem[] = [
  { id: 1, ticker: "GOOGL", name: "Alphabet Inc. Class A Common Stock" },
  { id: 2, ticker: "GOOG", name: "Alphabet Inc. Class C Capital Stock" },

  // Tech Giants
  { id: 4, ticker: "AAPL", name: "Apple Inc." },
  { id: 5, ticker: "MSFT", name: "Microsoft Corporation" },
  { id: 6, ticker: "NVDA", name: "NVIDIA Corporation" },
  { id: 7, ticker: "AMZN", name: "Amazon.com Inc." },
  { id: 8, ticker: "META", name: "Meta Platforms Inc." },
  { id: 9, ticker: "TSLA", name: "Tesla Inc." },

  // AI / Semiconductors
  { id: 10, ticker: "AMD", name: "Advanced Micro Devices" },
  { id: 11, ticker: "AVGO", name: "Broadcom Inc." },
  { id: 12, ticker: "INTC", name: "Intel Corporation" },
  { id: 13, ticker: "ARM", name: "Arm Holdings plc" },

  // Financials
  { id: 14, ticker: "JPM", name: "JPMorgan Chase & Co." },
  { id: 15, ticker: "V", name: "Visa Inc." },
  { id: 16, ticker: "MA", name: "Mastercard Incorporated" },

  // Energy
  { id: 17, ticker: "XOM", name: "Exxon Mobil Corporation" },
  { id: 18, ticker: "CVX", name: "Chevron Corporation" },

  // Pharma / Healthcare
  { id: 19, ticker: "PFE", name: "Pfizer Inc." },
  { id: 20, ticker: "JNJ", name: "Johnson & Johnson" },
  { id: 21, ticker: "LLY", name: "Eli Lilly and Company" },

  // Popular ETFs
  { id: 22, ticker: "SPY", name: "SPDR S&P 500 ETF Trust" },
  { id: 23, ticker: "QQQ", name: "Invesco QQQ Trust" },
  { id: 24, ticker: "VTI", name: "Vanguard Total Stock Market ETF" },

  // Crypto
  { id: 25, ticker: "BTC-USD", name: "Bitcoin" },
  { id: 26, ticker: "ETH-USD", name: "Ethereum" },
];

export default function AddAssets() {
  const router = useRouter();
  const { colorScheme, setColorScheme } = useColorScheme();

  const isDark = colorScheme === "dark";
  const iconColor = isDark ? "#ffffff" : "#353535";
  const tabs = ["Stocks/ETFs", "Crypto"];
  type PostTab = (typeof tabs)[number];
  const [selected, setSelected] = useState<PostTab>(tabs[0]);
  const handleSelectAsset = (asset: AssetItem) => {
    router.push({
      pathname: "./newHoldings",
      params: { ticker: asset.ticker },
    });
  };

  return (
    <SafeAreaView className="bg-background dark:bg-background-dark flex-1">
      <View className="relative px-6 border-b-[0.7px] border-border dark:border-border-dark pb-3">
        <Pressable
          className="absolute left-6 top-3 z-10"
          onPress={() => router.back()}
          hitSlop={12}
        >
          <ArrowLeft size={24} color={iconColor} strokeWidth={2.5} />
        </Pressable>

        <Text className="text-text dark:text-text-dark text-center text-2xl font-medium mt-2">
          Add Assets
        </Text>
      </View>
      <Tabs<PostTab> tabs={tabs} selected={selected} onChange={setSelected} />

      <AssetSearchList assets={mockAssets} onSelect={handleSelectAsset} />
    </SafeAreaView>
  );
}
