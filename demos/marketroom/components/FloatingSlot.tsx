// Places a floating action button (create post, Add Assets, Start Discussion)
// in the bottom-right corner, clear of the tab bar, and gives screens the
// bottom padding they need so their last item can scroll out from under it.
import React from "react";
import { Platform, View } from "react-native";

const isWeb = Platform.OS === "web";

// Height of the web tab bar in app/navBar.tsx: pt-2 + 56px pill + pb-5.
export const TAB_BAR_HEIGHT = 84;
const GAP = 16;

/**
 * Bottom padding for a scroll view on a screen with a floating button
 * (`fabHeight`) and/or the tab bar, so the last item can be scrolled clear of
 * both. On web the tab bar has an in-flow spacer (app/navBar.tsx), so scroll
 * views already end at the top of the bar and only the button needs room.
 */
export function bottomInset({ tabBar = true, fabHeight = 0 }: { tabBar?: boolean; fabHeight?: number }) {
  return (tabBar && !isWeb ? TAB_BAR_HEIGHT : 0) + (fabHeight ? fabHeight + GAP : 0) + GAP * 2;
}

export default function FloatingSlot({
  children,
  height,
  tabBar = true,
  nativeClassName,
}: {
  children: React.ReactNode;
  /** The button's full height, including its pressed offset. */
  height: number;
  /** Whether the screen shows the tab bar under the button. */
  tabBar?: boolean;
  /** Placement on iOS / Android, where the tab bar is laid out differently. */
  nativeClassName?: string;
}) {
  if (!isWeb && nativeClassName) {
    return (
      <View className={nativeClassName} pointerEvents="box-none" testID="floating-action">
        {children}
      </View>
    );
  }
  return (
    <View
      testID="floating-action"
      pointerEvents="box-none"
      style={{
        position: "absolute",
        right: GAP,
        bottom: (tabBar ? TAB_BAR_HEIGHT : 0) + GAP,
        height,
        zIndex: 50,
      }}
    >
      {children}
    </View>
  );
}
