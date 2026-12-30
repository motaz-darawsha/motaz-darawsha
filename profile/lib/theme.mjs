// Calm glass palette, 70/20/10:
//   70% deep ink / warm paper (dominant surfaces)
//   20% misty teal (secondary text, icons, bars, glass tint)
//   10% soft sand / copper (accent highlights only)
export const THEMES = {
  dark: {
    name: "dark",
    card: "#0B161B",
    border: "#1D2E34",
    text: "#E6EFEC",
    subtext: "#8FA7A4",
    accent: "#E3B587",
    secondary: "#7FA8A4",
    secondaryMid: "#5D8582",
    secondaryDim: "#3C5B5B",
    seg: ["#E3B587", "#8FB3AE", "#6E9994", "#527B78", "#3F6361"],
    tileBg: "#122329",
    tileBorder: "#263C42",
    empty: "#14252B",
    // 5-step activity ramp: quiet mist -> warm accent peak.
    ramp: ["#1B3036", "#2D4B4D", "#456D6B", "#6E9994", "#E3B587"],
    // 7-step avatar ramp: deep ink -> mist -> soft ice.
    avatarShades: ["#13272D", "#1E3B40", "#2C5558", "#427574", "#669B97", "#A3C7C2", "#E4EFEC"],
    glassTop: "0.10",
    glassBottom: "0.03",
    glassBorder: "#FFFFFF",
    glassBorderOpacity: "0.16",
    shadow: "#000000",
    shadowOpacity: "0.28",
    blobA: "#4F8F89",
    blobAOpacity: "0.30",
    blobB: "#B9865B",
    blobBOpacity: "0.20",
  },
  light: {
    name: "light",
    card: "#F5F2EC",
    border: "#E1DACF",
    text: "#1E2C2F",
    subtext: "#566B6B",
    accent: "#A9682F",
    secondary: "#5F8B86",
    secondaryMid: "#7FA8A4",
    secondaryDim: "#A7C3BE",
    seg: ["#A9682F", "#5F8B86", "#7FA8A4", "#9CBAB5", "#B9D0CC"],
    tileBg: "#FBF9F4",
    tileBorder: "#DDD5C8",
    empty: "#E9E3D8",
    ramp: ["#E8E1D5", "#C9DDD8", "#A2C3BD", "#6F9B96", "#A9682F"],
    avatarShades: ["#163036", "#23494E", "#356568", "#4E8584", "#78A9A5", "#B4D2CD", "#E8F0EE"],
    glassTop: "0.78",
    glassBottom: "0.48",
    glassBorder: "#FFFFFF",
    glassBorderOpacity: "0.9",
    shadow: "#4A3A2A",
    shadowOpacity: "0.10",
    blobA: "#A9CFC8",
    blobAOpacity: "0.55",
    blobB: "#EFD2AE",
    blobBOpacity: "0.55",
  },
};

export const THEME_ORDER = ["dark", "light"];

// Physical easings shared by every card.
export const EASE = {
  gravity: "cubic-bezier(0.55,0,1,0.45)",
  spring: "cubic-bezier(0.34,1.56,0.64,1)",
  momentum: "cubic-bezier(0.22,1,0.36,1)",
};
