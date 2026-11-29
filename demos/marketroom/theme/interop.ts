// NativeWind only turns `className` into styles for the components it has
// registered (View, Text, Pressable, ...). React Native's Animated components
// are separate components, so `className` on Animated.View / Animated.Text was
// silently dropped. Every pressable "offset" button in the app (create, Add
// Assets, Start Discussion, Continue, the segmented tabs) draws its fill,
// rounding and padding with className on an Animated.View, which is why those
// buttons rendered without padding or background. Register them once here.
import { Animated } from "react-native";
import { cssInterop } from "nativewind";

cssInterop(Animated.View, { className: "style" });
cssInterop(Animated.Text, { className: "style" });
cssInterop(Animated.ScrollView, {
  className: "style",
  contentContainerClassName: "contentContainerStyle",
});
cssInterop(Animated.Image, { className: "style" });
