// app/settings/profilePicture.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, UploadCloud } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useColorScheme } from "nativewind";

import { fetchMe, fetchProfileUploadUrl, uploadProfileImageToS3 } from "../../api";

export default function ProfilePictureScreen() {
  const [user, setUser] = useState<any>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [uploading, setUploading] = useState(false);

  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColor = isDark ? "#ffffff" : "#353535";
  const router = useRouter();

  // Load current user to get ID
  useEffect(() => {
    (async () => {
      try {
        const me = await fetchMe();
        setUser(me);
      } catch (e) {
        setUser(null);
      } finally {
        setLoadingUser(false);
      }
    })();
  }, []);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "We need access to your photos to upload a profile picture."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1], // square crop for avatar
      quality: 0.9,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleUpload = async () => {
    if (!user?.id) {
      Alert.alert("Error", "Could not determine current user.");
      return;
    }
    if (!imageUri) {
      Alert.alert("No image selected", "Please choose an image first.");
      return;
    }

    try {
      setUploading(true);

      // 1) get pre-signed URL from backend
      const uploadUrl = await fetchProfileUploadUrl(user.id);

      // 2) PUT the image to S3
      await uploadProfileImageToS3(uploadUrl, imageUri);

      Alert.alert("Success", "Your profile picture has been uploaded.");
      router.back();
    } catch (e: any) {
      Alert.alert("Upload failed", e?.message ?? "Something went wrong.");
    } finally {
      setUploading(false);
    }
  };

  if (loadingUser) {
    return (
      <SafeAreaView className="flex-1 bg-background dark:bg-background-dark items-center justify-center">
        <ActivityIndicator size="large" />
        <Text className="mt-2 text-text dark:text-text-dark">
          Loading profile…
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-border dark:border-border-dark">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={iconColor} strokeWidth={2.5} />
        </Pressable>
        <View className="flex-1 items-center">
          <Text className="text-xl font-semibold text-text dark:text-text-dark">
            Upload Profile Picture
          </Text>
        </View>
        <View style={{ width: 24 }} />{/* spacer */}
      </View>

      {/* Content */}
      <View className="flex-1 items-center justify-center px-6">
        {/* Preview */}
        <View className="w-40 h-40 rounded-full overflow-hidden mb-6 bg-surface dark:bg-surface-dark items-center justify-center">
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              className="w-40 h-40"
              resizeMode="cover"
            />
          ) : (
            <Text className="text-sm text-text dark:text-text-dark text-center px-4">
              No image selected
            </Text>
          )}
        </View>

        {/* Pick image button */}
        <Pressable
          onPress={pickImage}
          className="flex-row items-center justify-center px-6 py-3 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark mb-4"
        >
          <UploadCloud
            size={20}
            color={isDark ? "#ffffff" : "#353535"}
            style={{ marginRight: 8 }}
          />
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Choose Photo
          </Text>
        </Pressable>

        {/* Upload button */}
        <Pressable
          onPress={handleUpload}
          disabled={uploading || !imageUri}
          className={`w-full py-4 rounded-full items-center justify-center ${
            uploading || !imageUri
              ? "bg-primary/30 dark:bg-primary-dark/30"
              : "bg-primary dark:bg-primary-dark"
          }`}
        >
          {uploading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-xl font-semibold text-text-secondary dark:text-text-secondary-dark">
              Upload
            </Text>
          )}
        </Pressable>

        <Text className="mt-4 text-xs text-center text-text dark:text-text-dark opacity-60">
          Your photo is uploaded securely to Amazon S3 using a temporary
          upload link. Only your account can update this profile picture.
        </Text>
      </View>
    </SafeAreaView>
  );
}