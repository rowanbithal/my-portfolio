import { View, TouchableOpacity, useColorScheme, Platform } from "react-native";
import { Home, LineChart, Book, Briefcase } from "lucide-react-native";
import { Link, usePathname } from "expo-router";

export default function Navbar() {
  const pathname = usePathname();
  const colorScheme = useColorScheme(); // "light" | "dark"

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
    <View
      className={
        isWeb ? "absolute bottom-0 left-0 right-0 z-40" : "absolute top-full left-0 right-0"
      }
    >
      <View
        className={
          isWeb
            ? "bg-background dark:bg-background-dark flex-row justify-around items-center pt-2 pb-5 px-4 shadow-lg dark:shadow-black"
            : "bg-background dark:bg-background-dark flex-row justify-around items-center py-2 h-[8rem] px-4 mb-12 pb-14 shadow-lg dark:shadow-black"
        }
      >
        {tabs.map(({ href, icon: Icon }) => {
          const isActive = pathname === href;

          const activeColor =
            colorScheme === "dark"
              ? "#353535" // text-secondary-dark
              : "#ffffff"; // text-secondary

          const inactiveColor =
            colorScheme === "dark"
              ? "#999999" // text-dark
              : "#999999"; // text

          const iconColor = isActive ? activeColor : inactiveColor;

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
  );
}