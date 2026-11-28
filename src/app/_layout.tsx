import { Nunito_500Medium, Nunito_700Bold, Nunito_800ExtraBold, useFonts } from "@expo-google-fonts/nunito";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { track } from "../lib/analytics";
import { StoreProvider } from "../lib/store";
import { colors } from "../lib/theme";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Nunito_500Medium, Nunito_700Bold, Nunito_800ExtraBold });
  useEffect(() => track("app_opened"), []);
  // Render with system fonts if loading fails rather than blocking the app.
  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="knock" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
          <Stack.Screen name="scorecard/[id]" options={{ presentation: "card" }} />
          <Stack.Screen name="drills" options={{ presentation: "card" }} />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
