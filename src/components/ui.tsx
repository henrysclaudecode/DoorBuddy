import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View, type ViewStyle } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, gradient, radius, space, type } from "../lib/theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

/** Slate gradient screen. `footer` stays pinned above the home indicator (Insight Timer / Cal AI). */
export function Screen({ children, scroll = true, footer, edges = ["top", "left", "right"] }: {
  children: ReactNode; scroll?: boolean; footer?: ReactNode; edges?: ("top" | "left" | "right" | "bottom")[];
}) {
  return (
    <LinearGradient colors={gradient} locations={[0, 0.45]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={edges}>
        {scroll ? (
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>{children}</ScrollView>
        ) : (
          <View style={[styles.content, { flex: 1 }]}>{children}</View>
        )}
        {footer ? <Footer>{footer}</Footer> : null}
      </SafeAreaView>
    </LinearGradient>
  );
}

function Footer({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>{children}</View>;
}

export function Button({
  label, onPress, variant = "primary", disabled, loading, icon, style,
}: { label: string; onPress: () => void; variant?: "primary" | "secondary" | "ghost" | "accent"; disabled?: boolean; loading?: boolean; icon?: IconName; style?: ViewStyle }) {
  const v = { primary: styles.primary, secondary: styles.secondary, ghost: styles.ghost, accent: styles.accentBtn }[variant];
  const textColor = variant === "primary" ? colors.ctaText : variant === "accent" ? "#1A1207" : variant === "ghost" ? colors.muted : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [styles.button, v, (disabled || loading) && { opacity: 0.35 }, pressed && { opacity: 0.75 }, style]}
    >
      {loading ? <ActivityIndicator color={textColor} /> : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Ionicons name={icon} size={18} color={textColor} /> : null}
          <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Card({ children, style, onPress, label }: { children: ReactNode; style?: ViewStyle; onPress?: () => void; label?: string }) {
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Label({ children, color, center }: { children: ReactNode; color?: string; center?: boolean }) {
  return <Text style={[type.label, color ? { color } : null, center ? { textAlign: "center" } : null]}>{children}</Text>;
}

/** Back arrow + segmented progress bar (Insight Timer onboarding). */
export function TopProgress({ step, total, onBack }: { step: number; total: number; onBack?: () => void }) {
  return (
    <View style={styles.topProgress}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} disabled={!onBack} hitSlop={12} style={{ opacity: onBack ? 1 : 0 }}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </Pressable>
      <View style={styles.segments} accessibilityLabel={`Step ${step + 1} of ${total}`}>
        {Array.from({ length: total }).map((_, i) => (
          <View key={i} style={[styles.segmentBar, { backgroundColor: i <= step ? colors.accent : colors.border }]} />
        ))}
      </View>
    </View>
  );
}

/** Option row with title + description + radio (Wealthfront / Cal AI "Set intensity"). */
export function OptionRow({ title, description, selected, onPress, icon }: { title: string; description?: string; selected: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionOn]}
    >
      {icon ? <View style={styles.optionIcon}><Ionicons name={icon} size={20} color={selected ? colors.accent : colors.muted} /></View> : null}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[type.body, { fontWeight: "700" }]}>{title}</Text>
        {description ? <Text style={type.small}>{description}</Text> : null}
      </View>
      <View style={[styles.radio, selected && { borderColor: colors.accent }]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
    </Pressable>
  );
}

/** Square choice tile with an icon (Brilliant). */
export function Tile({ title, icon, selected, onPress }: { title: string; icon: IconName; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={onPress} style={[styles.tile, selected && styles.optionOn]}>
      <Ionicons name={icon} size={26} color={selected ? colors.accent : colors.text} />
      <Text style={[type.body, { fontWeight: "700", textAlign: "center" }]}>{title}</Text>
    </Pressable>
  );
}

/** Small stat tile: label over a big number (Brilliant "Lesson complete"). */
export function StatTile({ label, value, suffix, color }: { label: string; value: string; suffix?: string; color?: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}${suffix ?? ""}`}>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[type.number, { fontSize: 20, color: color ?? colors.text }]}>{value}<Text style={{ fontSize: 14, color: colors.muted }}>{suffix}</Text></Text>
      <Label>{label}</Label>
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { key: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => (
        <Pressable
          key={o.key}
          accessibilityRole="button"
          accessibilityState={{ selected: o.key === value }}
          onPress={() => onChange(o.key)}
          style={[styles.segment, o.key === value && styles.segmentOn]}
        >
          <Text style={[styles.segmentText, o.key === value && { color: colors.ctaText }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Inset grouped list (Jomo / iOS settings). */
export function ListGroup({ title, children, footer }: { title?: string; children: ReactNode; footer?: string }) {
  return (
    <View style={{ gap: space.sm }}>
      {title ? <View style={{ paddingHorizontal: space.xs }}><Label>{title}</Label></View> : null}
      <View style={styles.group}>{children}</View>
      {footer ? <Text style={[type.small, { paddingHorizontal: space.xs }]}>{footer}</Text> : null}
    </View>
  );
}

export function ListRow({ icon, label, value, onPress, right, hint, last, destructive }: {
  icon?: IconName; label: string; value?: string; onPress?: () => void; right?: ReactNode; hint?: string; last?: boolean; destructive?: boolean;
}) {
  const body = (
    <View style={[styles.row, !last && styles.rowDivider]}>
      {icon ? <View style={styles.rowIcon}><Ionicons name={icon} size={17} color={destructive ? colors.loss : colors.text} /></View> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.body, destructive && { color: colors.loss }]}>{label}</Text>
        {hint ? <Text style={type.small}>{hint}</Text> : null}
      </View>
      {value ? <Text style={[type.body, { color: colors.muted }]} numberOfLines={1}>{value}</Text> : null}
      {right}
      {onPress && !right ? <Ionicons name="chevron-forward" size={18} color={colors.faint} /> : null}
    </View>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.7 }}>{body}</Pressable>
  ) : body;
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.border }} thumbColor={colors.text} ios_backgroundColor={colors.border} {...({ activeThumbColor: colors.text } as object)} />;
}

export function StepperControl({ value, onChange, min, max, step = 1, format = String, label }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step?: number; format?: (v: number) => string; label: string;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
      <Pressable accessibilityLabel={`Decrease ${label}`} onPress={() => onChange(Math.max(min, value - step))} style={styles.stepBtn} hitSlop={6}><Ionicons name="remove" size={18} color={colors.text} /></Pressable>
      <Text style={[type.body, { minWidth: 44, textAlign: "center", fontWeight: "700" }]}>{format(value)}</Text>
      <Pressable accessibilityLabel={`Increase ${label}`} onPress={() => onChange(Math.min(max, value + step))} style={styles.stepBtn} hitSlop={6}><Ionicons name="add" size={18} color={colors.text} /></Pressable>
    </View>
  );
}

export function Progress({ value, color = colors.accent }: { value: number; color?: string }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

/** Bottom sheet (Cal AI pickers). */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <View style={styles.grabber} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={type.h2}>{title}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}><Ionicons name="close" size={22} color={colors.muted} /></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ gap: space.sm, paddingTop: space.md }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return <Text accessibilityRole="alert" style={{ color: colors.loss, fontSize: 14, lineHeight: 19 }}>{message}</Text>;
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.lg, paddingBottom: space.xxl * 2 },
  footer: { paddingHorizontal: space.lg, paddingTop: space.md, gap: space.sm, backgroundColor: colors.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  button: { minHeight: 54, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: space.xl },
  primary: { backgroundColor: colors.cta },
  accentBtn: { backgroundColor: colors.accent },
  secondary: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.border },
  ghost: { backgroundColor: "transparent", minHeight: 44 },
  buttonText: { fontSize: 16, fontWeight: "700", letterSpacing: 0.2 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  topProgress: { flexDirection: "row", alignItems: "center", gap: space.lg, paddingVertical: space.xs },
  segments: { flex: 1, flexDirection: "row", gap: 6 },
  segmentBar: { flex: 1, height: 4, borderRadius: 2 },
  option: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  optionOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  optionIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.faint, alignItems: "center", justifyContent: "center" },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  tile: { flexBasis: "47%", flexGrow: 1, aspectRatio: 1.25, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", gap: space.sm, padding: space.md },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, gap: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  segmented: { flexDirection: "row", backgroundColor: colors.surface2, borderRadius: radius.pill, padding: 3, gap: 3 },
  segment: { flex: 1, paddingVertical: 9, borderRadius: radius.pill, alignItems: "center" },
  segmentOn: { backgroundColor: colors.cta },
  segmentText: { color: colors.muted, fontWeight: "700", fontSize: 13 },
  group: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14, minHeight: 52 },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowIcon: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" },
  stepBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: "hidden" },
  progressFill: { height: 6, borderRadius: 3 },
  scrim: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)" },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: space.lg, gap: space.sm, maxHeight: "85%", borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  grabber: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: space.sm },
});
