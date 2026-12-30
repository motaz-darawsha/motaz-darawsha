// Monochrome, zero-hue palette. Every colour is a pure grey (R = G = B).
export const THEMES = {
  dark: {
    name: "dark",
    card: "#0A0A0A",
    border: "#262626",
    text: "#F5F5F5",
    subtext: "#9A9A9A",
    accent: "#FFFFFF",
    tileBg: "#121212",
    tileBorder: "#2A2A2A",
    empty: "#121212",
    // 5-step data ramp: low -> high contrast on the card background.
    ramp: ["#151515", "#3A3A3A", "#616161", "#9C9C9C", "#E0E0E0"],
    // 7-step avatar ramp: dark -> light.
    avatarShades: ["#1F1F1F", "#343434", "#4C4C4C", "#696969", "#8B8B8B", "#B5B5B5", "#E6E6E6"],
  },
  light: {
    name: "light",
    card: "#FAFAFA",
    border: "#DBDBDB",
    text: "#111111",
    subtext: "#6B6B6B",
    accent: "#111111",
    tileBg: "#F1F1F1",
    tileBorder: "#E2E2E2",
    empty: "#F1F1F1",
    ramp: ["#EDEDED", "#CFCFCF", "#A6A6A6", "#6E6E6E", "#2C2C2C"],
    avatarShades: ["#1E1E1E", "#424242", "#636363", "#858585", "#A8A8A8", "#C9C9C9", "#E8E8E8"],
  },
};

export const THEME_ORDER = ["dark", "light"];

// Physical easings shared by every card.
export const EASE = {
  gravity: "cubic-bezier(0.55,0,1,0.45)",
  spring: "cubic-bezier(0.34,1.56,0.64,1)",
  momentum: "cubic-bezier(0.22,1,0.36,1)",
};
