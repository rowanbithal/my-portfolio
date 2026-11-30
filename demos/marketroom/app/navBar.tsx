import { useThemeColors } from "../theme/colors";
import { View, TouchableOpacity, Platform } from "react-native";
import { Home, LineChart, Book, Briefcase } from "lucide-react-native";
import { Link, usePathname } from "expo-router";
import { TAB_BAR_HEIGHT } from "../components/FloatingSlot";

export default function Navbar() {
  const pathname = usePathname();
  const colors = useThemeColors();

  const tabs = [
    { href: "/home/home", icon: Home },
    { href: "/news/news", icon: Book },
    { href: "/markets/markets", icon: LineChart },
    { href: "/portfolio/portfolio", icon: Briefcase },
  ];

  // On web, `top-full` puts the bar just below the screen (CSS positions
  // absolute children against the padding box, unlike the native layout this
  // was tuned for), so pin it to the bottom of the screen instead.
  const isWeb = Platform.OS === "web";

  return (
    <>
      {/* Web: an in-flow spacer the height of the bar, so the screen's scroll
          view ends at the top of the bar instead of running underneath it. When
          the scroll view ran to the bottom of the window, the feed showed
          through as a thin strip along the bar's bottom edge in the scaled
          phone frame, where that edge falls on a fractional device pixel. */}
      {isWeb ? <View style={{ height: TAB_BAR_HEIGHT }} pointerEvents="none" /> : null}
      <View
        testID="tab-bar"
        className={
          isWeb ? "absolute bottom-0 left-0 right-0 z-40" : "absolute top-full left-0 right-0"
        }
      >
        <View
          className={
            isWeb
              ? "bg-background dark:bg-background-dark flex-row justify-around items-center pt-2 pb-5 px-4 shadow-lg dark:shadow-black dark:border-t-[0.7px] dark:border-border-dark"
              : "bg-background dark:bg-background-dark flex-row justify-around items-center py-2 h-[8rem] px-4 mb-12 pb-14 shadow-lg dark:shadow-black"
          }
          style={isWeb ? { height: TAB_BAR_HEIGHT } : undefined}
        >
          {tabs.map(({ href, icon: Icon }) => {
            const isActive = pathname === href;
  
            // Active: contrasting icon on the filled pill. Inactive: muted grey.
            const iconColor = isActive ? colors.onPrimary : colors.inactiveIcon;
  
            return (
              <Link href={href} asChild key={href}>
                <TouchableOpacity
                  className={`items-center justify-center w-14 h-14 rounded-full ${
                    isActive
                      ? "bg-primary dark:bg-primary-dark"
                      : "bg-transparent"
                  }`}
                >
                  <Icon
                    size={24}
                    color={iconColor}
                    strokeWidth={isActive ? 3 : 2.5}
                  />
                </TouchableOpacity>
              </Link>
            );
          })}
        </View>
      </View>
    </>
  );
}