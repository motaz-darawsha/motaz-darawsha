import subsetFont from "subset-font";

export function escText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function escAttr(value) {
  return escText(value).replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

// Compact number formatting for SVG coordinates.
export function fmt(value) {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace(/^(-?)0\./, "$1.");
}

// Compact seconds for CSS custom properties, e.g. 0.025 -> ".025s", 0 -> "0s".
export function sec(value) {
  if (!value) return "0s";
  const rounded = Math.round(value * 1000) / 1000;
  return `${String(rounded).replace(/^(-?)0\./, "$1.")}s`;
}

// Every animated element carries style="--d:<seconds>". All motion is 12s.
export function delayStyle(seconds) {
  return `style="--d:${sec(seconds)}"`;
}

/**
 * Build a <text> element. font-size, fill, font-weight, text-anchor and
 * letter-spacing stay as attributes so the QA audits can measure them without
 * evaluating CSS.
 */
export function text(x, y, value, opts = {}) {
  const {
    size = 14,
    fill,
    weight,
    anchor,
    spacing,
    opacity,
    cls,
    dy,
    delay,
  } = opts;
  let attrs = `x="${fmt(x)}" y="${fmt(y)}" font-size="${fmt(size)}" fill="${fill}"`;
  if (weight) attrs += ` font-weight="${weight}"`;
  if (anchor) attrs += ` text-anchor="${anchor}"`;
  if (spacing) attrs += ` letter-spacing="${fmt(spacing)}"`;
  if (opacity != null) attrs += ` opacity="${fmt(opacity)}"`;
  if (cls) attrs += ` class="${cls}"`;
  if (dy != null) attrs += ` dy="${fmt(dy)}"`;
  if (delay != null) attrs += ` style="--d:${sec(delay)}"`;
  return `<text ${attrs}>${escText(value)}</text>`;
}

/**
 * Extract the characters that are actually rendered by <text> elements in the
 * final card body. CSS, attributes and markup never enter the subset.
 */
export function renderedChars(body) {
  const chars = new Set();
  const re = /<text\b[^>]*>([\s\S]*?)<\/text>/g;
  let match;
  while ((match = re.exec(body))) {
    const raw = match[1].replace(/<[^>]+>/g, "");
    const decoded = raw
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
      .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
      .replace(/&amp;/g, "&");
    for (const ch of decoded) chars.add(ch);
  }
  return [...chars].sort((a, b) => a.codePointAt(0) - b.codePointAt(0)).join("");
}

export async function subsetFontBase64(fontBuffer, chars) {
  if (!chars) throw new Error("Card renders no text; refusing to embed an unsubsetted font");
  const woff2 = await subsetFont(fontBuffer, chars, { targetFormat: "woff2" });
  return woff2.toString("base64");
}

export const REDUCED_MOTION =
  "@media (prefers-reduced-motion: reduce){.scene,.scene [style]{animation:none !important;opacity:1 !important;transform:none !important}}";

/**
 * Strip comments, newlines and whitespace between tags; trim animation delays.
 * Never touches text content (no double spaces are emitted in card copy).
 */
export function minifySvg(svg) {
  return svg
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\r?\n/g, "")
    .replace(/>\s+</g, "><")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/animation-delay:\s*\+?([0-9.]+)s/g, "animation-delay:$1s")
    .replace(/\s+\/>/g, "/>")
    .trim();
}

export function assembleSvg({ width, height, theme, css, body, fontBase64, label }) {
  const font = `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:100 900;src:url(data:font/woff2;base64,${fontBase64}) format('woff2')}`;
  const base = `text{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace}`;
  const style = `<style>${font}${base}${css}${REDUCED_MOTION}</style>`;
  const frame = `<rect width="${width}" height="${height}" rx="16" fill="${theme.card}" stroke="${theme.border}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escAttr(label)}">${style}${frame}${body}</svg>`;
  return minifySvg(svg);
}

export function textWidth(value, size, spacing = 0) {
  const n = [...value].length;
  if (!n) return 0;
  return n * 0.6 * size + Math.max(0, n - 1) * spacing;
}

export function wrapText(value, maxWidth, size) {
  const maxChars = Math.max(1, Math.floor(maxWidth / (0.6 * size)));
  const words = String(value).replace(/\s+/g, " ").trim().split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      // Hard-split a single word that is longer than the line.
      let rest = word;
      while (rest.length > maxChars) {
        lines.push(rest.slice(0, maxChars));
        rest = rest.slice(maxChars);
      }
      line = rest;
    }
  }
  if (line) lines.push(line);
  return lines;
}
