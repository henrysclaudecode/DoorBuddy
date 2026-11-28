// White, tactile system after Duolingo, run through unslop: one graphite
// ramp, front-door blue as the single accent, green/red only for outcomes.
// Nunito (rounded) carries the friendly, coachy character.
export const colors = {
  bg: "#FFFFFF",
  surface: "#FFFFFF",
  sunken: "#F4F5F7", // tracks, inputs, quiet fills
  border: "#E3E5E8",
  borderStrong: "#D2D5DA", // bottom edge of tactile controls
  text: "#1E2227",
  secondary: "#555D68",
  muted: "#7D8692",
  accent: "#1A6FD1", // front-door blue, 4.95:1 with white
  accentEdge: "#1458A8",
  accentSoft: "#E8F1FC",
  onAccent: "#FFFFFF",
  win: "#2E8540",
  winEdge: "#226A32",
  winSoft: "#E7F5EA",
  loss: "#C62F2F",
  lossEdge: "#9F2424",
  lossSoft: "#FCEBEB",
  okay: "#8A5A00",
  okaySoft: "#FFF3D9",
};

export const font = {
  regular: "Nunito_500Medium",
  bold: "Nunito_700Bold",
  heavy: "Nunito_800ExtraBold", // big numerals only
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 14, lg: 18, pill: 999 };

export const type = {
  hero: { fontFamily: font.bold, fontSize: 30, lineHeight: 36, color: colors.text, letterSpacing: -0.4 },
  title: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, color: colors.text, letterSpacing: -0.2 },
  h2: { fontFamily: font.bold, fontSize: 18, lineHeight: 24, color: colors.text },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 23, color: colors.text },
  bodyBold: { fontFamily: font.bold, fontSize: 16, lineHeight: 23, color: colors.text },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.secondary },
  meta: { fontFamily: font.bold, fontSize: 13, lineHeight: 18, color: colors.muted },
  number: { fontFamily: font.heavy, color: colors.text, fontVariant: ["tabular-nums" as const] },
};
