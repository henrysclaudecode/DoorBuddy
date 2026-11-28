import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useStore } from "../lib/store";
import { colors } from "../lib/theme";

export default function Index() {
  const { ready, state } = useStore();
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  return <Redirect href={state.onboarded ? "/(tabs)" : "/onboarding"} />;
}
