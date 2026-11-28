import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { track } from "../lib/analytics";
import { StoreProvider } from "../lib/store";
import { colors } from "../lib/theme";

export default function RootLayout() {
  useEffect(() => track("app_opened"), []);
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="knock" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
          <Stack.Screen name="scorecard/[id]" options={{ presentation: "card" }} />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
