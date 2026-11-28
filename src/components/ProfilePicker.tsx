import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "../lib/api";
import { INDUSTRIES, ROLES } from "../lib/content";
import { colors, radius, space, type } from "../lib/theme";
import type { Profile, Role } from "../lib/types";
import { Button, Chip, ErrorText } from "./ui";

/** Industry picker with the typed "Other" option, validated server-side. */
export function IndustryPicker({ value, onPicked }: { value: Profile | null; onPicked: (industry: string, label: string) => void }) {
  const [otherOpen, setOtherOpen] = useState(value?.industry === "other");
  const [other, setOther] = useState(value?.industry === "other" ? value.industryLabel : "");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkOther = async () => {
    setError(null);
    setChecking(true);
    try {
      const v = await api.validateIndustry(other.trim());
      if (v.ok) onPicked("other", v.label);
      else setError(v.reason);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={{ gap: space.md }}>
      <View style={styles.wrap}>
        {INDUSTRIES.map((i) => (
          <Chip key={i.key} label={i.label} selected={value?.industry === i.key && !otherOpen} onPress={() => { setOtherOpen(false); onPicked(i.key, i.label); }} />
        ))}
        <Chip label="Other" selected={otherOpen} onPress={() => setOtherOpen(true)} />
      </View>
      {otherOpen ? (
        <View style={{ gap: space.sm }}>
          <TextInput
            value={other}
            onChangeText={setOther}
            placeholder="e.g. gutter cleaning"
            placeholderTextColor={colors.faint}
            maxLength={60}
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={checkOther}
            style={styles.input}
            accessibilityLabel="Your industry"
          />
          <ErrorText message={error} />
          <Button label={value?.industry === "other" && value.industryLabel === other ? "Saved" : "Use this industry"} variant="secondary" onPress={checkOther} loading={checking} disabled={!other.trim()} />
        </View>
      ) : null}
    </View>
  );
}

export function RolePicker({ value, onPicked }: { value: Role | undefined; onPicked: (r: Role) => void }) {
  return (
    <View style={{ gap: space.sm }}>
      {ROLES.map((r) => (
        <View key={r.key} style={{ gap: 4 }}>
          <Chip label={r.label} selected={value === r.key} onPress={() => onPicked(r.key)} />
          <Text style={[type.small, { marginLeft: space.sm }]}>{r.hint}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  input: { backgroundColor: colors.surface2, color: colors.text, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.md, fontSize: 16 },
});
