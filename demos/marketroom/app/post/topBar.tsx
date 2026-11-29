import { useColorScheme } from "nativewind";
import { View, Text, TouchableOpacity, Alert } from "react-native";
import { Trash, Settings } from "lucide-react-native";
import { Link, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { fetchMe, deletePost } from "../../api";
import ProfileAvatar from "../components/ProfileAvatar";
import Notifications from "../notifications";

type TopBarProps = {
  postId?: number;
  postCreatorId?: number;
};

export default function TopBar({ postId, postCreatorId }: TopBarProps) {
  const [me, setMe] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const { colorScheme } = useColorScheme();
  const router = useRouter();
  const iconColour =
    colorScheme === "dark" ? "#ffffff" : "#353535";
  const isCreator = me?.id != null && postCreatorId != null && me.id === postCreatorId;

  useEffect(() => {
    (async () => {
      try {
        const localUser = await fetchMe();
        setMe(localUser ?? null);
      } catch (e) {
        console.warn("Failed to load profile in topBar:", e);
        setMe(null);
      }
    })();
  }, []);

  const handleDelete = () => {
    if (postId == null) return;
    Alert.alert(
      "Delete post",
      "Are you sure you want to delete this post?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setDeleting(true);
              await deletePost(postId);
              router.back();
            } catch (e: any) {
              Alert.alert("Error", e?.message ?? "Failed to delete post");
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View className="border-b-[0.7px] border-border dark:border-border-dark bg-background dark:bg-background-dark z-10 p-4 pt-0">
      {/* Top Row */}
      <View className="flex-row items-center justify-between h-min pb-2">
        {/* Avatar + Portfolio */}
        <View className="flex-row items-center space-x-2">
          {me ? (
            <ProfileAvatar
              userId={me.id}
              size={50}
              className="bg-primary dark:bg-primary-dark mr-3"
            />
          ) : (
            <View
              style={{ width: 50, height: 50, borderRadius: 50 / 2 }}
              className="bg-primary dark:bg-primary-dark mr-3"
            />
          )}


        </View>

        {/* Icons */}
        <View className="flex-row gap-3">
          {isCreator && (
            <TouchableOpacity
              onPress={handleDelete}
              disabled={deleting}
              hitSlop={8}
            >
              <Trash size={26} color={iconColour} strokeWidth={2.5} />
            </TouchableOpacity>
          )}
          <Link href="/settings/settings">
            <Settings size={26} color={iconColour} strokeWidth={2.5} />
          </Link>
        </View>
      </View>
    </View>
  );
}