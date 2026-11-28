import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { colors } from "../../lib/theme";

type IconName = keyof typeof Ionicons.glyphMap;

/** Active tab sits in a tinted rounded square (Duolingo tab bar). */
function icon(name: IconName) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return (
      <View style={{ paddingHorizontal: 14, paddingVertical: 4, borderRadius: 12, borderWidth: 2, borderColor: focused ? "#BFD6F3" : "transparent", backgroundColor: focused ? colors.accentSoft : "transparent" }}>
        <Ionicons name={name} size={26} color={focused ? colors.accent : colors.muted} />
      </View>
    );
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        // Icon-only like Duolingo; the title is still the accessibility label.
        tabBarShowLabel: false,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border, borderTopWidth: 2 },
        tabBarItemStyle: { paddingTop: 4 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Street", tabBarIcon: icon("home") }} />
      <Tabs.Screen name="drills" options={{ title: "Drills", tabBarIcon: icon("albums") }} />
      <Tabs.Screen name="history" options={{ title: "Progress", tabBarIcon: icon("stats-chart") }} />
      <Tabs.Screen name="settings" options={{ title: "Settings", tabBarIcon: icon("settings-sharp") }} />
    </Tabs>
  );
}
