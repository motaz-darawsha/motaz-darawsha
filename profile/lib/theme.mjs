// Aurora palette: deep ink + teal/violet/amber/rose/blue accents (dark),
// warm cream + saturated jewel tones (light). Full colour, high contrast.
export const THEMES = {
  dark: {
    name: "dark",
    card: "#0B1020",
    border: "#223054",
    text: "#E8EEF9",
    subtext: "#93A4C8",
    accent: "#5EEAD4",
    accent2: "#A78BFA",
    accent3: "#FBBF24",
    accent4: "#FB7185",
    accent5: "#60A5FA",
    seg: ["#5EEAD4", "#60A5FA", "#A78BFA", "#FBBF24", "#FB7185"],
    tileBg: "#111A33",
    tileBorder: "#2C3D66",
    empty: "#182544",
    // 5-step activity ramp: empty -> brightest teal.
    ramp: ["#16213D", "#1B3B5E", "#0E6F82", "#22B8CF", "#5EEAD4"],
    // 7-step avatar ramp: dark teal -> ice.
    avatarShades: ["#123047", "#155E75", "#0E7490", "#0891B2", "#22D3EE", "#67E8F9", "#CFFAFE"],
  },
  light: {
    name: "light",
    card: "#FFFDF8",
    border: "#E4D9C6",
    text: "#1E2433",
    subtext: "#6E6A7C",
    accent: "#0F766E",
    accent2: "#6D28D9",
    accent3: "#B45309",
    accent4: "#BE123C",
    accent5: "#1D4ED8",
    seg: ["#0F766E", "#1D4ED8", "#6D28D9", "#B45309", "#BE123C"],
    tileBg: "#F7F1E6",
    tileBorder: "#DACDB7",
    empty: "#F0E7D8",
    ramp: ["#EFE6D8", "#BFE3DE", "#5FC2B8", "#0E9388", "#0F766E"],
    avatarShades: ["#0B3B4A", "#115E6E", "#0E7490", "#0891B2", "#22D3EE", "#7DD3FC", "#E0F2FE"],
  },
};

export const THEME_ORDER = ["dark", "light"];

// Physical easings shared by every card.
export const EASE = {
  gravity: "cubic-bezier(0.55,0,1,0.45)",
  spring: "cubic-bezier(0.34,1.56,0.64,1)",
  momentum: "cubic-bezier(0.22,1,0.36,1)",
};
