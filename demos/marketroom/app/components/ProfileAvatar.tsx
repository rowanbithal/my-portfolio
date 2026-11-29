import React, { useCallback, useEffect, useRef, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { Link } from "expo-router";
import { useColorScheme } from "nativewind";
import { fetchProfileImageUrl, invalidateProfileImageCache } from "../../api";

const PLACEHOLDER_LIGHT = require("./light.png");
const PLACEHOLDER_DARK = require("./dark.png");

const RETRY_DELAY_MS = 1000;
const IMAGE_ERROR_RETRY_DELAY_MS = 1000;

type ProfileAvatarProps = {
  userId: number | string | null | undefined;
  size: number;
  imageUri?: string | null;
  className?: string;
  /**
   * Override where the avatar navigates when tapped.
   * Defaults to linking to the user's profile page (`/profilePage/[id]`).
   */
  linkHref?: any;
};

export default function ProfileAvatar({
  userId,
  size,
  imageUri,
  className,
  linkHref,
}: ProfileAvatarProps) {
  const [resolvedUri, setResolvedUri] = useState<string | null>(
    imageUri ?? null
  );
  const [loading, setLoading] = useState(true);
  const [retryTrigger, setRetryTrigger] = useState(0);
  const [imageUriFailed, setImageUriFailed] = useState(false);
  const { colorScheme } = useColorScheme();
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const imageErrorRetryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const effectRunIdRef = useRef(0);
  const imageErrorCountRef = useRef(0);

  // Only use parent's imageUri if it's a non-empty string (avoids objects or bad data)
  const validPropUri =
    typeof imageUri === "string" && imageUri.trim() ? imageUri.trim() : null;

  // Reset "imageUri failed" when we're showing a different user or prop
  useEffect(() => {
    setImageUriFailed(false);
    imageErrorCountRef.current = 0;
  }, [userId, validPropUri]);

  // When the Image fails to load: retry at most once, then show placeholder (no infinite loop when user has no picture)
  const handleImageError = useCallback(() => {
    if (userId == null) return;
    imageErrorCountRef.current += 1;
    invalidateProfileImageCache(userId);
    setResolvedUri(null);
    setImageUriFailed(true);
    if (imageErrorCountRef.current >= 2) return;
    if (imageErrorRetryRef.current != null) clearTimeout(imageErrorRetryRef.current);
    imageErrorRetryRef.current = setTimeout(() => {
      imageErrorRetryRef.current = null;
      setRetryTrigger((t) => t + 1);
    }, IMAGE_ERROR_RETRY_DELAY_MS);
  }, [userId]);

  useEffect(() => {
    if (validPropUri && !imageUriFailed) {
      setResolvedUri(validPropUri);
      setLoading(false);
      return;
    }

    if (!userId) {
      setResolvedUri(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const myRunId = ++effectRunIdRef.current;
    const retryTimeout = retryTimeoutRef;

    const tryLoad = async (): Promise<"has-image" | "no-image" | "error"> => {
      try {
        const uri = await fetchProfileImageUrl(userId);
        if (effectRunIdRef.current !== myRunId) return "error";
        setLoading(false);
        if (uri && uri.trim()) {
          setResolvedUri(uri.trim());
          return "has-image";
        }
        setResolvedUri(null);
        return "no-image";
      } catch {
        if (effectRunIdRef.current === myRunId) {
          setLoading(false);
          setResolvedUri(null);
        }
        return "error";
      }
    };

    const scheduleRetry = () => {
      retryTimeout.current = setTimeout(() => {
        retryTimeout.current = null;
        tryLoad().then((result) => {
          if (result === "error") scheduleRetry();
        });
      }, RETRY_DELAY_MS);
    };

    tryLoad().then((result) => {
      if (result === "error") scheduleRetry();
    });

    return () => {
      if (retryTimeout.current != null) {
        clearTimeout(retryTimeout.current);
        retryTimeout.current = null;
      }
    };
  }, [userId, retryTrigger, validPropUri, imageUriFailed]);

  // Clear image-error retry timeout on unmount
  useEffect(() => {
    return () => {
      if (imageErrorRetryRef.current != null) {
        clearTimeout(imageErrorRetryRef.current);
        imageErrorRetryRef.current = null;
      }
    };
  }, []);

  const containerStyle = {
    width: size,
    height: size,
  };

  const placeholderSource =
    colorScheme === "dark" ? PLACEHOLDER_DARK : PLACEHOLDER_LIGHT;
  const placeholder = (
    <Image
      source={placeholderSource}
      style={[containerStyle, { borderRadius: size / 2 }]}
      className={className ?? ""}
      resizeMode="cover"
    />
  );

  const content =
    resolvedUri ? (
      <Image
        key={resolvedUri}
        source={{ uri: resolvedUri }}
        className="h-full w-full"
        onError={handleImageError}
        style={[containerStyle, { borderRadius: size / 2 }]}
      />
    ) : (
      placeholder
    );

  if (!userId) {
    return (
      <View
        className={`rounded-full overflow-hidden ${className ?? ""}`}
        style={containerStyle}
      >
        {content}
      </View>
    );
  }

  return (
    <Link
      href={
        linkHref ?? { pathname: "/profilePage/[id]", params: { id: userId } }
      }
      asChild
    >
      <Pressable>
        <View
          className={`rounded-full overflow-hidden ${className ?? ""}`}
          style={containerStyle}
        >
          {loading ? placeholder : content}
        </View>
      </Pressable>
    </Link>
  );
}
