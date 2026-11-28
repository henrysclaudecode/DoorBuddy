import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View, type ViewStyle } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, font, radius, space, type } from "../lib/theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

/** White screen. `footer` stays pinned above the home indicator. */
export function Screen({ children, scroll = true, footer, header }: { children: ReactNode; scroll?: boolean; footer?: ReactNode; header?: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      {header ? <View style={styles.header}>{header}</View> : null}
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }]}>{children}</View>
      )}
      {footer ? <Footer>{footer}</Footer> : null}
    </SafeAreaView>
  );
}

export function Footer({ children, tint }: { children: ReactNode; tint?: string }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, tint ? { backgroundColor: tint, borderTopColor: tint } : null, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>{children}</View>;
}

type Variant = "primary" | "success" | "danger" | "secondary" | "ghost";
const VARIANTS: Record<Variant, { bg: string; edge: string; text: string }> = {
  primary: { bg: colors.accent, edge: colors.accentEdge, text: colors.onAccent },
  success: { bg: colors.win, edge: colors.winEdge, text: "#FFFFFF" },
  danger: { bg: colors.loss, edge: colors.lossEdge, text: "#FFFFFF" },
  secondary: { bg: colors.surface, edge: colors.borderStrong, text: colors.accent },
  ghost: { bg: "transparent", edge: "transparent", text: colors.accent },
};

/** Tactile button: solid face over a darker bottom edge that compresses on press (Duolingo). */
export function Button({ label, onPress, variant = "primary", disabled, loading, icon, style }: {
  label: string; onPress: () => void; variant?: Variant; disabled?: boolean; loading?: boolean; icon?: IconName; style?: ViewStyle;
}) {
  const v = VARIANTS[variant];
  const off = disabled && !loading;
  const ghost = variant === "ghost";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off || loading }}
      onPress={onPress}
      disabled={off || loading}
      style={({ pressed }) => [
        styles.button,
        ghost ? styles.ghost : { backgroundColor: off ? colors.sunken : v.bg, borderColor: variant === "secondary" ? colors.border : off ? colors.sunken : v.bg, borderBottomColor: off ? colors.border : v.edge },
        pressed && !ghost && { borderBottomWidth: 2, transform: [{ translateY: 2 }] },
        pressed && ghost && { opacity: 0.6 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.text} /> : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={18} color={off ? colors.muted : v.text} /> : null}
          <Text style={[styles.buttonText, { color: off ? colors.muted : v.text }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Card({ children, style, onPress, label }: { children: ReactNode; style?: ViewStyle; onPress?: () => void; label?: string }) {
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [styles.card, styles.cardTappable, pressed && { borderBottomWidth: 2, transform: [{ translateY: 2 }] }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Section label: sentence case, bold, muted. */
export function Label({ children, color, center }: { children: ReactNode; color?: string; center?: boolean }) {
  return <Text style={[type.meta, color ? { color } : null, center ? { textAlign: "center" } : null]}>{children}</Text>;
}

/**
 * Lesson bar (Duolingo): a thick rounded track with a fill that carries a light
 * highlight stripe. Optional checkpoints mark milestones along it.
 */
export function LessonBar({ value, color = colors.accent, checkpoints = 0, label }: { value: number; color?: string; checkpoints?: number; label?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={styles.barTrack} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}>
      {v > 0 ? (
        <View style={[styles.barFill, { width: `${Math.max(v * 100, 8)}%`, backgroundColor: color }]}>
          <View style={styles.barShine} />
        </View>
      ) : null}
      {Array.from({ length: checkpoints }).map((_, i) => {
        const at = (i + 1) / (checkpoints + 1);
        return <View key={i} style={[styles.checkpoint, { left: `${at * 100}%`, backgroundColor: v >= at ? "rgba(255,255,255,0.75)" : colors.borderStrong }]} />;
      })}
    </View>
  );
}

/** Close (X) + lesson bar, the top of every lesson-like flow. */
export function LessonHeader({ onClose, closeIcon = "close", value, color, checkpoints, right, label }: {
  onClose?: () => void; closeIcon?: IconName; value: number; color?: string; checkpoints?: number; right?: ReactNode; label?: string;
}) {
  return (
    <View style={styles.lessonHeader}>
      <Pressable accessibilityRole="button" accessibilityLabel={closeIcon === "close" ? "Close" : "Back"} onPress={onClose} disabled={!onClose} hitSlop={12} style={{ opacity: onClose ? 1 : 0 }}>
        <Ionicons name={closeIcon} size={26} color={colors.muted} />
      </Pressable>
      <View style={{ flex: 1 }}><LessonBar value={value} color={color} checkpoints={checkpoints} label={label} /></View>
      {right}
    </View>
  );
}

/** Speech bubble with a tail on the left, like a character speaking (Duolingo). */
export function Bubble({ children, onSpeaker, tail = "left", style }: { children: ReactNode; onSpeaker?: () => void; tail?: "left" | "bottom"; style?: ViewStyle }) {
  return (
    <View style={[styles.bubble, style]}>
      {onSpeaker ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Hear it again" onPress={onSpeaker} hitSlop={10}>
          <Ionicons name="volume-high" size={22} color={colors.accent} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>{children}</View>
      <View style={[styles.tailOuter, tail === "left" ? styles.tailLeft : styles.tailBottom]} />
      <View style={[styles.tailInner, tail === "left" ? styles.tailLeftInner : styles.tailBottomInner]} />
    </View>
  );
}

/** Tactile option row with a leading icon and description (Duolingo / Wealthfront). */
export function OptionRow({ title, description, selected, onPress, icon }: { title: string; description?: string; selected: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.option, selected && styles.optionOn, pressed && { borderBottomWidth: 2, transform: [{ translateY: 2 }] }]}
    >
      {icon ? <Ionicons name={icon} size={22} color={selected ? colors.accent : colors.secondary} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.bodyBold, selected && { color: colors.accent }]}>{title}</Text>
        {description ? <Text style={type.small}>{description}</Text> : null}
      </View>
    </Pressable>
  );
}

export function Tile({ title, icon, selected, onPress }: { title: string; icon: IconName; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, selected && styles.optionOn, pressed && { borderBottomWidth: 2, transform: [{ translateY: 2 }] }]}
    >
      <Ionicons name={icon} size={30} color={selected ? colors.accent : colors.secondary} />
      <Text style={[type.bodyBold, { textAlign: "center" }, selected && { color: colors.accent }]}>{title}</Text>
    </Pressable>
  );
}

/** Stat tile with a colored header strip (Duolingo "Lesson complete"). */
export function StatTile({ label, value, suffix, color = colors.accent, icon }: { label: string; value: string; suffix?: string; color?: string; icon?: IconName }) {
  return (
    <View style={[styles.stat, { borderColor: color, backgroundColor: color }]} accessible accessibilityLabel={`${label}: ${value}${suffix ?? ""}`}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.statBody}>
        {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
        <Text numberOfLines={1} style={[type.number, { fontSize: 20, color }]}>{value}<Text style={{ fontSize: 14 }}>{suffix}</Text></Text>
      </View>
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
          <Text style={[type.meta, { color: o.key === value ? colors.accent : colors.muted }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Inset grouped list. */
export function ListGroup({ title, children, footer }: { title?: string; children: ReactNode; footer?: string }) {
  return (
    <View style={{ gap: space.sm }}>
      {title ? <View style={{ paddingHorizontal: space.xs }}><Label>{title}</Label></View> : null}
      <View style={styles.group}>{children}</View>
      {footer ? <Text style={[type.small, { paddingHorizontal: space.xs, color: colors.muted }]}>{footer}</Text> : null}
    </View>
  );
}

export function ListRow({ icon, label, value, onPress, right, hint, last, destructive }: {
  icon?: IconName; label: string; value?: string; onPress?: () => void; right?: ReactNode; hint?: string; last?: boolean; destructive?: boolean;
}) {
  const body = (
    <View style={[styles.row, !last && styles.rowDivider]}>
      {icon ? <Ionicons name={icon} size={20} color={destructive ? colors.loss : colors.secondary} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.bodyBold, destructive && { color: colors.loss }]}>{label}</Text>
        {hint ? <Text style={[type.small, { color: colors.muted }]}>{hint}</Text> : null}
      </View>
      {value ? <Text style={[type.body, { color: colors.muted }]} numberOfLines={1}>{value}</Text> : null}
      {right}
      {onPress && !right ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null}
    </View>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} onPress={onPress} style={({ pressed }) => pressed && { backgroundColor: colors.sunken }}>{body}</Pressable>
  ) : body;
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={onChange}
      trackColor={{ true: colors.accent, false: colors.border }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={colors.border}
      {...({ activeThumbColor: "#FFFFFF" } as object)}
    />
  );
}

export function StepperControl({ value, onChange, min, max, step = 1, format = String, label }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step?: number; format?: (v: number) => string; label: string;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} onPress={() => onChange(Math.max(min, value - step))} style={styles.stepBtn} hitSlop={6}>
        <Ionicons name="remove" size={18} color={value <= min ? colors.border : colors.accent} />
      </Pressable>
      <Text style={[type.bodyBold, { minWidth: 44, textAlign: "center", fontVariant: ["tabular-nums"] }]}>{format(value)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label}`} onPress={() => onChange(Math.min(max, value + step))} style={styles.stepBtn} hitSlop={6}>
        <Ionicons name="add" size={18} color={value >= max ? colors.border : colors.accent} />
      </Pressable>
    </View>
  );
}

/** Bottom sheet. */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <View style={styles.grabber} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={type.h2}>{title}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}><Ionicons name="close" size={24} color={colors.muted} /></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ gap: space.sm, paddingTop: space.md }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
    </Modal>
  );
}

const FEEDBACK = {
  win: { bg: colors.winSoft, fg: colors.win, icon: "checkmark-circle" as const, button: "success" as const },
  loss: { bg: colors.lossSoft, fg: colors.loss, icon: "close-circle" as const, button: "danger" as const },
  okay: { bg: colors.okaySoft, fg: colors.okay, icon: "remove-circle" as const, button: "primary" as const },
};

/** Tinted result panel that rises from the bottom (Duolingo "Correct"). */
export function FeedbackPanel({ tone, title, children, action, onAction, loading }: {
  tone: keyof typeof FEEDBACK; title: string; children?: ReactNode; action: string; onAction: () => void; loading?: boolean;
}) {
  const f = FEEDBACK[tone];
  return (
    <Footer tint={f.bg}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }} accessibilityLiveRegion="assertive">
        <Ionicons name={f.icon} size={28} color={f.fg} />
        <Text style={[type.title, { color: f.fg, flex: 1 }]}>{title}</Text>
      </View>
      {children}
      <Button label={action} variant={f.button} onPress={onAction} loading={loading} style={{ marginTop: space.xs }} />
    </Footer>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return <Text accessibilityRole="alert" style={[type.small, { color: colors.loss }]}>{message}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: space.lg, paddingTop: space.sm },
  content: { padding: space.lg, gap: space.lg, paddingBottom: space.xxl * 2 },
  footer: { paddingHorizontal: space.lg, paddingTop: space.lg, gap: space.sm, backgroundColor: colors.bg, borderTopWidth: 2, borderTopColor: colors.border },
  button: { minHeight: 52, borderRadius: radius.md, alignItems: "center", justifyContent: "center", paddingHorizontal: space.xl, borderWidth: 2, borderBottomWidth: 4 },
  ghost: { minHeight: 44, borderWidth: 0, borderBottomWidth: 0 },
  buttonInner: { flexDirection: "row", alignItems: "center", gap: space.sm },
  buttonText: { fontFamily: font.bold, fontSize: 16, letterSpacing: 0.2 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md, borderWidth: 2, borderColor: colors.border },
  cardTappable: { borderBottomWidth: 4 },
  barTrack: { height: 16, borderRadius: 8, backgroundColor: colors.sunken, overflow: "hidden", justifyContent: "center" },
  barFill: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 8 },
  barShine: { position: "absolute", left: 8, right: 8, top: 4, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.35)" },
  checkpoint: { position: "absolute", width: 4, height: 8, borderRadius: 2, marginLeft: -2 },
  lessonHeader: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 44 },
  bubble: { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: space.md },
  tailOuter: { position: "absolute", width: 0, height: 0, borderStyle: "solid" },
  tailInner: { position: "absolute", width: 0, height: 0, borderStyle: "solid" },
  tailLeft: { left: -12, top: 18, borderTopWidth: 9, borderBottomWidth: 9, borderRightWidth: 12, borderTopColor: "transparent", borderBottomColor: "transparent", borderRightColor: colors.border },
  tailLeftInner: { left: -8, top: 20, borderTopWidth: 7, borderBottomWidth: 7, borderRightWidth: 9, borderTopColor: "transparent", borderBottomColor: "transparent", borderRightColor: colors.surface },
  tailBottom: { bottom: -12, left: 36, borderLeftWidth: 9, borderRightWidth: 9, borderTopWidth: 12, borderLeftColor: "transparent", borderRightColor: "transparent", borderTopColor: colors.border },
  tailBottomInner: { bottom: -8, left: 38, borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 9, borderLeftColor: "transparent", borderRightColor: "transparent", borderTopColor: colors.surface },
  option: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 2, borderBottomWidth: 4, borderColor: colors.border },
  optionOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  tile: { flexBasis: "47%", flexGrow: 1, aspectRatio: 1.3, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 2, borderBottomWidth: 4, borderColor: colors.border, alignItems: "center", justifyContent: "center", gap: space.sm, padding: space.md },
  stat: { flex: 1, borderWidth: 2, borderRadius: radius.md, overflow: "hidden" },
  statLabel: { fontFamily: font.bold, fontSize: 12, color: "#FFFFFF", textAlign: "center", paddingVertical: 4 },
  statBody: { backgroundColor: colors.surface, borderRadius: radius.md - 4, paddingVertical: space.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  segmented: { flexDirection: "row", borderBottomWidth: 2, borderBottomColor: colors.border },
  segment: { flex: 1, paddingVertical: space.md, alignItems: "center", marginBottom: -2, borderBottomWidth: 2, borderBottomColor: "transparent" },
  segmentOn: { borderBottomColor: colors.accent },
  group: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.border, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, minHeight: 56 },
  rowDivider: { borderBottomWidth: 2, borderBottomColor: colors.border },
  stepper: { flexDirection: "row", alignItems: "center", gap: space.xs, borderWidth: 2, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: space.xs },
  stepBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  scrim: { flex: 1, backgroundColor: "rgba(20,24,30,0.4)" },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: space.lg, gap: space.sm, maxHeight: "88%" },
  grabber: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: space.sm },
});
