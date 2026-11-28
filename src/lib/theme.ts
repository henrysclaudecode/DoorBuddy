// Dark slate system after WHOOP / Claude voice: near-black slate gradient,
// tracked uppercase labels, big numerals, white pill CTAs. Amber is the
// porch light: the one brand accent, used for progress and highlights.
export const colors = {
  bg: "#0A0C0F",
  bgTop: "#18222C", // top of the screen gradient
  surface: "#14171B",
  surface2: "#1D2126",
  border: "#262B32",
  text: "#F4F5F7",
  muted: "#9BA3AE",
  faint: "#5F6773",
  accent: "#F2A33A",
  accentSoft: "rgba(242,163,58,0.14)",
  cta: "#F4F5F7",
  ctaText: "#0A0C0F",
  win: "#30C48D",
  loss: "#E5484D",
  door: "#6B3E26",
  doorDark: "#4E2C1B",
};

export const gradient = [colors.bgTop, colors.bg] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 14, lg: 22, pill: 999 };
export const type = {
  hero: { fontSize: 34, fontWeight: "800" as const, color: colors.text, letterSpacing: -0.8 },
  title: { fontSize: 28, fontWeight: "800" as const, color: colors.text, letterSpacing: -0.5 },
  h2: { fontSize: 19, fontWeight: "700" as const, color: colors.text, letterSpacing: -0.2 },
  body: { fontSize: 16, color: colors.text, lineHeight: 22 },
  small: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  label: { fontSize: 11, fontWeight: "700" as const, color: colors.muted, letterSpacing: 1.6, textTransform: "uppercase" as const },
  number: { fontWeight: "800" as const, color: colors.text, fontVariant: ["tabular-nums" as const], letterSpacing: -1 },
};
