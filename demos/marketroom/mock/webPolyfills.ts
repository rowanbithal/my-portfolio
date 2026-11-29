// Web-only shims for React Native APIs that are no-ops in react-native-web.
import { Alert, Platform } from "react-native";

type AlertButton = { text?: string; onPress?: () => void; style?: "default" | "cancel" | "destructive" };

if (Platform.OS === "web" && typeof window !== "undefined") {
  // react-native-web's Alert.alert does nothing, which silently breaks
  // confirm dialogs (delete post / delete folder) and error messages.
  (Alert as any).alert = (title: string, message?: string, buttons?: AlertButton[]) => {
    const text = [title, message].filter(Boolean).join("\n\n");
    const actions = (buttons ?? []).filter((b) => b.style !== "cancel");
    const cancel = (buttons ?? []).find((b) => b.style === "cancel");
    if (!buttons || buttons.length <= 1 || actions.length === 0) {
      window.alert(text);
      (buttons?.[0] ?? actions[0])?.onPress?.();
      return;
    }
    // Two-choice dialogs map onto confirm(); pick the first non-cancel action.
    if (window.confirm(text)) actions[0].onPress?.();
    else cancel?.onPress?.();
  };
}

export {};
