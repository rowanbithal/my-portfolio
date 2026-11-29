import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import WebDateInput from "../../web/WebDateInput";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { createTransaction, fetchMe, invalidatePortfolioCache } from "../../api";

type TradeSide = "BUY" | "SELL";

export default function NewHolding() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColor = isDark ? "#ffffff" : "#353535";
  const { ticker } = useLocalSearchParams<{ ticker: string }>();
  const router = useRouter();

  // Minimal required fields for a transaction
  const [side, setSide] = useState<TradeSide | null>("BUY");
  const [quantity, setQuantity] = useState<string>("");
  const [price, setPrice] = useState<string>("0");
  const [tradeDate, setTradeDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);

    useEffect(() => {
      (async () => {
        try {
          const me = await fetchMe(); // reads from SecureStore
          if (me) {
            setUser(me);
          }
        } catch {
          setUser(null);
        }
      })();
    }, []);

  const onChangeDate = (_: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setTradeDate(selectedDate);
    }
  };

  const formattedDate = tradeDate.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const parsedQty = Number(quantity || "0");
  const parsedPrice = Number(price || "0");
  const buttonDisabled =
    submitting ||
    !ticker ||
    !side ||
    isNaN(parsedQty) ||
    parsedQty <= 0 ||
    isNaN(parsedPrice) ||
    parsedPrice <= 0;

  const handleConfirm = async () => {
    if (!ticker || !side) return;

    try {
      setSubmitting(true);

      const payload = {
        symbol: ticker as string,
        side,
        quantity: parsedQty,
        pricePerUnit: parsedPrice,
        executedAt: tradeDate.toISOString(), // Instant-friendly
      };

      // 🔗 Send to backend
      await createTransaction(user?.id, payload);

      // Invalidate portfolio cache so overview/assets show fresh data (avoids full AsyncStorage.clear() which can error on simulator)
      if (user?.id != null) await invalidatePortfolioCache(user.id);

      // Navigate back (or to a summary page)
      router.back();
    } catch (e: any) {
      console.error("Failed to save transaction:", e?.message ?? e);
      Alert.alert(
        "Error",
        e?.response?.data?.message ??
          e?.message ??
          "Failed to save transaction. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      edges={["top"]}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View className="relative px-6 border-b-[0.7px] border-border dark:border-border-dark pb-3">
          <Pressable
            className="absolute left-6 top-3 z-10"
            onPress={() => router.back()}
            hitSlop={12}
          >
            <ArrowLeft size={24} color={iconColor} strokeWidth={2.5} />
          </Pressable>

          <Text className="text-text dark:text-text-dark text-center text-2xl font-medium mt-2">
            New Transaction
          </Text>
        </View>

        {/* Main content */}
        <View className="flex-1 items-center justify-center px-6">
          {/* Ticker + side question */}
          <Text className="text-xl text-text dark:text-text-dark mb-3 text-center">
            What did you do with{" "}
            <Text className="font-bold">{ticker}</Text>?
          </Text>

          {/* BUY / SELL toggle */}
          <View className="flex-row mb-8 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark overflow-hidden">
            <Pressable
              onPress={() => setSide("BUY")}
              className={`flex-1 py-3 items-center ${
                side === "BUY"
                  ? "bg-primary dark:bg-primary-dark"
                  : "bg-transparent"
              }`}
            >
              <Text
                className={`text-lg font-semibold ${
                  side === "BUY"
                    ? "text-text-secondary dark:text-text-secondary-dark"
                    : "text-text dark:text-text-dark"
                }`}
              >
                Buy
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSide("SELL")}
              className={`flex-1 py-3 items-center ${
                side === "SELL"
                  ? "bg-primary dark:bg-primary-dark"
                  : "bg-transparent"
              }`}
            >
              <Text
                className={`text-lg font-semibold ${
                  side === "SELL"
                    ? "text-text-secondary dark:text-text-secondary-dark"
                    : "text-text dark:text-text-dark"
                }`}
              >
                Sell
              </Text>
            </Pressable>
          </View>

          {/* Quantity */}
          <View className="w-full mb-8">
            <Text className="text-lg text-text dark:text-text-dark mb-2">
              How many <Text className="font-bold">{ticker}</Text> shares?
            </Text>
            <View className="flex-row items-center px-4 py-3 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
              <TextInput
                value={quantity}
                onChangeText={(val) => {
                  if (/^\d*\.?\d*$/.test(val)) setQuantity(val);
                }}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={isDark ? "#888" : "#999"}
                className="flex-1 text-xl text-text dark:text-text-dark"
              />
              <Text className="text-lg text-text dark:text-text-dark ml-2">
                shares
              </Text>
            </View>
          </View>

          {/* Price per share */}
          <View className="w-full mb-8">
            <Text className="text-lg text-text dark:text-text-dark mb-2">
              Price per share
            </Text>
            <View className="flex-row items-center px-4 py-3 rounded-2xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark">
              <Text className="text-xl mr-2 text-text dark:text-text-dark">
                $
              </Text>
              <TextInput
                value={price}
                onChangeText={(val) => {
                  if (/^\d*\.?\d*$/.test(val)) setPrice(val);
                }}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={isDark ? "#888" : "#999"}
                className="flex-1 text-xl text-text dark:text-text-dark"
              />
            </View>
          </View>

          {/* Trade date */}
          <View className="mt-2 w-full items-center">
            <Text className="text-lg text-text dark:text-text-dark mb-2">
              Trade date
            </Text>

            {Platform.OS === "web" ? (
              <WebDateInput
                value={tradeDate}
                maximumDate={new Date()}
                onChange={setTradeDate}
                dark={isDark}
              />
            ) : (
            <Pressable
              onPress={() => setShowDatePicker(true)}
              className="px-6 py-3 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark"
            >
              <Text className="text-lg text-text dark:text-text-dark">
                {formattedDate}
              </Text>
            </Pressable>
            )}

            {showDatePicker && Platform.OS !== "web" && (
              <DateTimePicker
                value={tradeDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={onChangeDate}
                maximumDate={new Date(Date.now())}
              />
            )}
          </View>
        </View>

        {/* Confirm button */}
        <View className="px-6 pb-8">
          <Pressable
            onPress={handleConfirm}
            disabled={buttonDisabled}
            className={`w-full py-4 rounded-full items-center justify-center ${
              buttonDisabled
                ? "bg-primary/30 dark:bg-primary-dark/30"
                : "bg-primary dark:bg-primary-dark"
            }`}
          >
            <Text className="text-xl font-semibold text-text-secondary dark:text-text-secondary-dark">
              {submitting ? "Saving…" : "Confirm"}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}