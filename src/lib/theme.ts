// Night-on-the-porch palette: warm porch light against a dark doorstep.
export const colors = {
  bg: "#14110F",
  surface: "#211C18",
  surface2: "#2C2621",
  border: "#3A322B",
  text: "#F5EFE6",
  muted: "#A89B8C",
  faint: "#6E6359",
  accent: "#F2A33A",
  accentText: "#1A1207",
  win: "#5DBB83",
  loss: "#E0624F",
  door: "#6B3E26",
  doorDark: "#4E2C1B",
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 20, pill: 999 };
export const type = {
  title: { fontSize: 28, fontWeight: "800" as const, color: colors.text, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: "700" as const, color: colors.text },
  body: { fontSize: 16, color: colors.text, lineHeight: 22 },
  small: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: "700" as const, color: colors.muted, letterSpacing: 1, textTransform: "uppercase" as const },
};
