import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Easing,
} from "react-native";

export default function LoginSheet({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (email: string, password: string) => Promise<void>;
}) {
  const slideY = useRef(new Animated.Value(400)).current;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    Animated.timing(slideY, {
      toValue: visible ? 0 : 400,
      duration: 550,
      useNativeDriver: true,
    }).start();
  }, [visible, slideY]);

  const handleContinue = async () => {
    setErr(null);
    setLoading(true);
    try {
      await onSubmit(email.trim(), password);
      onClose(); // close on success
    } catch (e: any) {
      setErr(e?.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const OFFSET = 7;
  const BASE_HEIGHT = 50;

  const pressAnim = useRef(new Animated.Value(0)).current;

  const animateIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 50,
      easing: Easing.out(Easing.cubic), // ease-in feel for press
      useNativeDriver: false, // needed because we animate height
    }).start();
  };

  const animateOut = (cb?: () => void) => {
    Animated.timing(pressAnim, {
      toValue: 0,
      duration: 85,
      easing: Easing.out(Easing.cubic), // ease-out release
      useNativeDriver: false,
    }).start(() => cb?.());
  };

  const animatedHeight = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [BASE_HEIGHT, BASE_HEIGHT + OFFSET],
  });

  const contentTranslateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, OFFSET / 1.65],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
    >
      {/* Keyboard-aware full screen */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={-5}
      >
        {/* Container that always hugs the bottom */}
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          {/* Dim background */}
          <Pressable
            className="absolute inset-0 bg-black/40"
            onPress={onClose}
          />

          {/* Bottom sheet */}
          <Animated.View
            className="rounded-t-3xl bg-white p-6"
            style={{
              transform: [{ translateY: slideY }],
            }}
          >
            <Text className="text-2xl font-semibold text-gray-900 mb-3">
              Log in
            </Text>

            <View className="gap-3 pb-4">
              <TextInput
                placeholder="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
                className="border border-gray-200 rounded-xl px-4 py-3 text-base"
              />
              <TextInput
                placeholder="Password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                className="border border-gray-200 rounded-xl px-4 py-3 text-base"
              />

              {err ? <Text className="text-red-500">{err}</Text> : null}

              <View className="w-full z-50 items-center">
                {/* offset copy */}
                <View
                  className="w-full"
                  style={{ transform: [{ translateY: OFFSET }] }}
                >
                  <View
                    className="rounded-2xl bg-[#222222]"
                    style={{ height: BASE_HEIGHT }}
                  />
                </View>
                <View style={{ position: "absolute", width: "100%" }}>
                  <Pressable
                    onPressIn={animateIn}
                    onPressOut={() => animateOut()}
                    onPress={handleContinue}
                    disabled={loading}
                  >
                    <Animated.View
                      className="rounded-2xl border-black/80 bg-primary"
                      style={{ height: animatedHeight }}
                    >
                      <Animated.View
                        className="flex-row items-center justify-center"
                        style={{
                          height: BASE_HEIGHT,
                          transform: [{ translateY: contentTranslateY }],
                        }}
                      >
                        <Text className="text-white text-center text-xl font-semibold">
                          {loading ? "Signing in..." : "Continue"}
                        </Text>
                      </Animated.View>
                    </Animated.View>
                  </Pressable>
                </View>
              </View>
              <Pressable onPress={onClose}>
                <Text className="text-center text-gray-500 mt-2">Cancel</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
