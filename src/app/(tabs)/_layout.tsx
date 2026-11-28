import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { colors } from "../../lib/theme";

type IconName = keyof typeof Ionicons.glyphMap;

// Home is the starting tab even though it sits in the middle.
export const unstable_settings = { initialRouteName: "index" };

/** Side tabs: active one sits in a tinted rounded square. */
function icon(name: IconName) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return (
      <View style={{ paddingHorizontal: 14, paddingVertical: 4, borderRadius: 12, borderWidth: 2, borderColor: focused ? "#BFD6F3" : "transparent", backgroundColor: focused ? colors.accentSoft : "transparent" }}>
        <Ionicons name={name} size={26} color={focused ? colors.accent : colors.muted} />
      </View>
    );
  };
}

/** Home sits in the middle, bigger and raised: the way back to the Knock button. */
function HomeIcon({ focused }: { focused: boolean }) {
  return (
    <View
      style={{
        width: 68, height: 68, borderRadius: 34, marginTop: -26,
        backgroundColor: colors.accent, borderBottomWidth: 5, borderBottomColor: colors.accentEdge,
        borderWidth: 4, borderColor: "#FFFFFF",
        alignItems: "center", justifyContent: "center",
        shadowColor: "#1E2227", shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4,
        opacity: focused ? 1 : 0.92,
      }}
    >
      <Ionicons name={focused ? "home" : "home-outline"} size={30} color="#FFFFFF" />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        // Icon-only like Duolingo; each title is still the accessibility label.
        tabBarShowLabel: false,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border, borderTopWidth: 2, overflow: "visible" },
        tabBarItemStyle: { paddingTop: 4, overflow: "visible" },
      }}
    >
      {/* Order sets position: Progress · Home · Settings. */}
      <Tabs.Screen name="history" options={{ title: "Progress", tabBarIcon: icon("stats-chart") }} />
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: HomeIcon }} />
      <Tabs.Screen name="settings" options={{ title: "Settings", tabBarIcon: icon("settings-sharp") }} />
    </Tabs>
  );
}
