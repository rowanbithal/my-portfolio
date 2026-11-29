import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { signup, fetchUserNews } from "../../api";

export default function SignupScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSignUp = async () => {
    setErr(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErr("Email is required");
      return;
    }
    if (!password) {
      setErr("Password is required");
      return;
    }
    if (password.length < 6) {
      setErr("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      const me = await signup(
        trimmedEmail,
        password,
        name.trim() || undefined,
        username.trim() || undefined,
      );
      fetchUserNews(me.id, 30, true);
      router.replace("/home/home");
    } catch (e: any) {
      setErr(e?.message ?? "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 16 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable onPress={() => router.back()} className="self-start mb-6">
            <Text className="text-primary text-lg font-semibold">Back</Text>
          </Pressable>

          <Text className="text-2xl font-semibold text-gray-900 mb-2">
            Create an account
          </Text>
          <Text className="text-gray-500 mb-6">
            Enter your details to get started.
          </Text>

          <View className="gap-3 mb-4">
            <TextInput
              placeholder="Email *"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
              className="border border-gray-200 rounded-xl px-4 py-3 text-base"
            />
            <TextInput
              placeholder="Password * (min 6 characters)"
              secureTextEntry
              autoComplete="new-password"
              value={password}
              onChangeText={setPassword}
              className="border border-gray-200 rounded-xl px-4 py-3 text-base"
            />
            <TextInput
              placeholder="Name (optional)"
              autoCapitalize="words"
              value={name}
              onChangeText={setName}
              className="border border-gray-200 rounded-xl px-4 py-3 text-base"
            />
            <TextInput
              placeholder="Username (optional)"
              autoCapitalize="none"
              autoComplete="username"
              value={username}
              onChangeText={setUsername}
              className="border border-gray-200 rounded-xl px-4 py-3 text-base"
            />

            {err ? (
              <Text className="text-red-500 text-sm">{err}</Text>
            ) : null}

            <Pressable
              onPress={handleSignUp}
              disabled={loading}
              className="rounded-2xl bg-primary py-4 items-center mt-2"
            >
              <Text className="text-white text-xl font-semibold">
                {loading ? "Creating account…" : "Sign up"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
