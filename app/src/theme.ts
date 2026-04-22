// ABOUTME: Design tokens for the co-design capture app.
// ABOUTME: Two-layer system: raw palette (reference) → semantic tokens (daily use).

// ── Raw Palette ──────────────────────────────────────────────
// A17-derived monochrome grey scale. Reference only —
// components should use the semantic tokens below.
const palette = {
  black: '#000000',
  grey90: '#1A1A1A',
  grey80: '#333333',
  grey60: '#666666',
  grey40: '#999999',
  grey30: '#B3B3B3',
  grey10: '#E5E5E5',
  grey05: '#F2F2F2',
  grey03: '#F7F7F7',
  white: '#FFFFFF',
} as const

// ── Semantic Tokens ──────────────────────────────────────────
// Grouped by function (A17 principle: organize by role, not hue).

export const theme = {
  // ── Text ──
  text: {
    primary: palette.grey90,
    secondary: palette.grey80,
    muted: palette.grey60,
    placeholder: palette.grey40,
    disabled: palette.grey30,
    inverse: palette.white,
  },

  // ── Backgrounds ──
  bg: {
    primary: palette.white,
    surface: palette.grey03,
    input: palette.grey05,
    pressed: palette.grey10,
    inverse: palette.black,
  },

  // ── Separators ──
  separator: {
    color: palette.grey10,
    height: 1,
  },

  // ── Buttons ──
  button: {
    primary: {
      bg: palette.black,
      text: palette.white,
    },
    secondary: {
      bg: palette.grey05,
      text: palette.grey90,
    },
    tertiary: {
      bg: 'transparent' as const,
      text: palette.grey60,
    },
    height: 48,
    radius: 8,
    pressedOpacity: 0.7,
  },

  // ── Spacing (8px grid) ──
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
    xxxl: 64,
  },

  // ── Typography ──
  font: {
    family: 'ComicNeue_400Regular',
    familyBold: 'ComicNeue_700Bold',
    sizes: {
      caption: 12,
      label: 14,
      body: 16,
      subtitle: 20,
      heading: 24,
      title: 32,
    },
    lineHeights: {
      tight: 1.2,
      normal: 1.5,
      relaxed: 1.75,
    },
  },

  // ── Input Fields ──
  input: {
    height: 48,
    paddingHorizontal: 16,
    fontSize: 16,
    bg: palette.grey05,
    text: palette.grey90,
    placeholder: palette.grey40,
  },

  // ── Constraints ──
  touchTarget: 44,

  // ── Raw palette (escape hatch) ──
  palette,
} as const

export type Theme = typeof theme
