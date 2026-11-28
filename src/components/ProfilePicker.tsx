import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { api } from "../lib/api";
import { INDUSTRIES, ROLES } from "../lib/content";
import { colors, radius, space } from "../lib/theme";
import type { Profile, Role } from "../lib/types";
import { Button, ErrorText, type IconName, OptionRow, Tile } from "./ui";

export const INDUSTRY_ICONS: Record<string, IconName> = {
  solar: "sunny-outline",
  pest: "bug-outline",
  roofing: "home-outline",
  cleaning: "sparkles-outline",
  pressure: "water-outline",
  windows: "grid-outline",
  other: "add-circle-outline",
};

const ROLE_ICONS: Record<Role, IconName> = { company: "briefcase-outline", owner: "storefront-outline" };

/** 2-column icon tiles (Brilliant) plus a typed "Something else", validated server-side. */
export function IndustryPicker({ value, onPicked }: { value: Profile | null; onPicked: (industry: string, label: string) => void }) {
  const [otherOpen, setOtherOpen] = useState(value?.industry === "other");
  const [other, setOther] = useState(value?.industry === "other" ? value.industryLabel : "");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = value?.industry === "other" && value.industryLabel.toLowerCase() === other.trim().toLowerCase();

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
      <View style={styles.grid}>
        {INDUSTRIES.map((i) => (
          <Tile
            key={i.key}
            title={i.label}
            icon={INDUSTRY_ICONS[i.key]}
            selected={value?.industry === i.key && !otherOpen}
            onPress={() => { setOtherOpen(false); onPicked(i.key, i.label); }}
          />
        ))}
      </View>
      <OptionRow
        icon={INDUSTRY_ICONS.other}
        title="Something else"
        description={value?.industry === "other" ? value.industryLabel : "Gutters, lawn care, security, fencing…"}
        selected={otherOpen}
        onPress={() => setOtherOpen(true)}
      />
      {otherOpen ? (
        <View style={{ gap: space.sm }}>
          <TextInput
            value={other}
            onChangeText={setOther}
            placeholder="e.g. gutter cleaning"
            placeholderTextColor={colors.faint}
            maxLength={60}
            autoCapitalize="none"
            autoFocus={!value || value.industry !== "other"}
            returnKeyType="done"
            onSubmitEditing={checkOther}
            style={styles.input}
            accessibilityLabel="Your industry"
          />
          <ErrorText message={error} />
          <Button label={saved ? "Saved" : "Use this industry"} variant="secondary" onPress={checkOther} loading={checking} disabled={!other.trim() || saved} />
        </View>
      ) : null}
    </View>
  );
}

export function RolePicker({ value, onPicked }: { value: Role | undefined; onPicked: (r: Role) => void }) {
  return (
    <View style={{ gap: space.sm }}>
      {ROLES.map((r) => (
        <OptionRow key={r.key} icon={ROLE_ICONS[r.key]} title={r.label} description={r.hint} selected={value === r.key} onPress={() => onPicked(r.key)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  input: { backgroundColor: colors.surface, color: colors.text, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.lg, fontSize: 16 },
});
