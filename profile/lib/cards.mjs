import { createHash } from "node:crypto";
import { EASE } from "./theme.mjs";
import { delayStyle, escText, fmt, text, textWidth, wrapText } from "./svg.mjs";

// ---------------------------------------------------------------------------
// Motion. Every animation is 12s, infinite and uses one of the three physical
// easings. Enter keyframes start at 14%, settle before 44%, and hold until the
// scene fades out between 82% and 100%. Per-element delays are non-negative.
// ---------------------------------------------------------------------------
const OUT = `@keyframes out{0%,14%{opacity:0}15%,82%{opacity:1}100%{opacity:0}}`;

// Every keyframe has three acts: hidden start (0-14%), a physical entrance
// that settles by 40%, then a continuous secondary oscillation through 100%.
// Because every element keeps moving, staggered delays read as an endless
// wave instead of a one-shot entrance followed by a static hold.
const K = {
  avFall: `@keyframes avFall{0%,14%{transform:translateY(-30px);opacity:0;animation-timing-function:${EASE.gravity}}26%{transform:translateY(0);opacity:1;animation-timing-function:${EASE.spring}}32%{transform:translateY(-8px);animation-timing-function:${EASE.gravity}}38%{transform:translateY(0);animation-timing-function:${EASE.spring}}46%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}54%{transform:translateY(0);animation-timing-function:${EASE.spring}}62%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}70%{transform:translateY(0);animation-timing-function:${EASE.spring}}78%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}86%{transform:translateY(0);animation-timing-function:${EASE.spring}}94%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}100%{transform:translateY(0);opacity:1}}`,
  nmIn: `@keyframes nmIn{0%,14%{transform:translateY(0) scale(.4);opacity:0;animation-timing-function:${EASE.spring}}26%{transform:translateY(0) scale(1.25);opacity:1;animation-timing-function:${EASE.spring}}34%{transform:translateY(0) scale(.92);animation-timing-function:${EASE.spring}}40%{transform:translateY(0) scale(1);animation-timing-function:${EASE.spring}}48%{transform:translateY(-5px) scale(1.03);animation-timing-function:${EASE.gravity}}56%{transform:translateY(0) scale(1);animation-timing-function:${EASE.spring}}64%{transform:translateY(-5px) scale(1.03);animation-timing-function:${EASE.gravity}}72%{transform:translateY(0) scale(1);animation-timing-function:${EASE.spring}}80%{transform:translateY(-5px) scale(1.03);animation-timing-function:${EASE.gravity}}88%{transform:translateY(0) scale(1);animation-timing-function:${EASE.spring}}96%{transform:translateY(-3px) scale(1.02);animation-timing-function:${EASE.gravity}}100%{transform:translateY(0) scale(1);opacity:1}}`,
  abIn: `@keyframes abIn{0%,14%{transform:translateX(-24px);opacity:0;animation-timing-function:${EASE.momentum}}28%{transform:translateX(5px);opacity:1;animation-timing-function:${EASE.momentum}}36%{transform:translateX(0);animation-timing-function:${EASE.momentum}}44%{transform:translateX(4px);animation-timing-function:${EASE.momentum}}54%{transform:translateX(0);animation-timing-function:${EASE.momentum}}64%{transform:translateX(4px);animation-timing-function:${EASE.momentum}}74%{transform:translateX(0);animation-timing-function:${EASE.momentum}}84%{transform:translateX(3px);animation-timing-function:${EASE.momentum}}94%{transform:translateX(0);animation-timing-function:${EASE.momentum}}100%{transform:translateX(0);opacity:1}}`,
  stIn: `@keyframes stIn{0%,14%{transform:translateY(0) scaleY(.1);opacity:0;animation-timing-function:${EASE.spring}}26%{transform:translateY(0) scaleY(1.12);opacity:1;animation-timing-function:${EASE.spring}}34%{transform:translateY(0) scaleY(1);animation-timing-function:${EASE.spring}}44%{transform:translateY(-5px) scaleY(1);animation-timing-function:${EASE.gravity}}52%{transform:translateY(0) scaleY(1);animation-timing-function:${EASE.spring}}60%{transform:translateY(-5px) scaleY(1);animation-timing-function:${EASE.gravity}}68%{transform:translateY(0) scaleY(1);animation-timing-function:${EASE.spring}}76%{transform:translateY(-5px) scaleY(1);animation-timing-function:${EASE.gravity}}84%{transform:translateY(0) scaleY(1);animation-timing-function:${EASE.spring}}92%{transform:translateY(-4px) scaleY(1);animation-timing-function:${EASE.gravity}}100%{transform:translateY(0) scaleY(1);opacity:1}}`,
  sbIn: `@keyframes sbIn{0%,14%{transform:translateY(-48px);opacity:0;animation-timing-function:${EASE.gravity}}26%{transform:translateY(0);opacity:1;animation-timing-function:${EASE.spring}}32%{transform:translateY(-6px);animation-timing-function:${EASE.gravity}}38%{transform:translateY(0);animation-timing-function:${EASE.spring}}46%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}54%{transform:translateY(0);animation-timing-function:${EASE.spring}}62%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}70%{transform:translateY(0);animation-timing-function:${EASE.spring}}78%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}86%{transform:translateY(0);animation-timing-function:${EASE.spring}}94%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}100%{transform:translateY(0);opacity:1}}`,
  lgIn: `@keyframes lgIn{0%,14%{transform:scale(.2);opacity:0;animation-timing-function:${EASE.spring}}26%{transform:scale(1.12);opacity:1;animation-timing-function:${EASE.spring}}34%{transform:scale(1);animation-timing-function:${EASE.spring}}44%{transform:scale(1.08);animation-timing-function:${EASE.gravity}}52%{transform:scale(1);animation-timing-function:${EASE.spring}}60%{transform:scale(1.08);animation-timing-function:${EASE.gravity}}68%{transform:scale(1);animation-timing-function:${EASE.spring}}76%{transform:scale(1.08);animation-timing-function:${EASE.gravity}}84%{transform:scale(1);animation-timing-function:${EASE.spring}}92%{transform:scale(1.05);animation-timing-function:${EASE.gravity}}100%{transform:scale(1);opacity:1}}`,
  skIn: `@keyframes skIn{0%,14%{transform:translateY(-8px);opacity:0;animation-timing-function:${EASE.gravity}}24%{transform:translateY(2px);opacity:1;animation-timing-function:${EASE.spring}}32%{transform:translateY(0);animation-timing-function:${EASE.spring}}42%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}52%{transform:translateY(0);animation-timing-function:${EASE.spring}}62%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}72%{transform:translateY(0);animation-timing-function:${EASE.spring}}82%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}92%{transform:translateY(0);animation-timing-function:${EASE.spring}}100%{transform:translateY(0);opacity:1}}`,
  lkIn: `@keyframes lkIn{0%,14%{transform:translateY(-16px);opacity:0;animation-timing-function:${EASE.gravity}}26%{transform:translateY(0);opacity:1;animation-timing-function:${EASE.spring}}32%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}38%{transform:translateY(0);animation-timing-function:${EASE.spring}}48%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}58%{transform:translateY(0);animation-timing-function:${EASE.spring}}68%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}78%{transform:translateY(0);animation-timing-function:${EASE.spring}}88%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}100%{transform:translateY(0);opacity:1}}`,
  ftIn: `@keyframes ftIn{0%,14%{transform:translateY(-40px);opacity:0;animation-timing-function:${EASE.gravity}}26%{transform:translateY(0);opacity:1;animation-timing-function:${EASE.spring}}32%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}38%{transform:translateY(0);animation-timing-function:${EASE.spring}}46%{transform:translateY(-8px);animation-timing-function:${EASE.gravity}}54%{transform:translateY(0);animation-timing-function:${EASE.spring}}62%{transform:translateY(-8px);animation-timing-function:${EASE.gravity}}70%{transform:translateY(0);animation-timing-function:${EASE.spring}}78%{transform:translateY(-8px);animation-timing-function:${EASE.gravity}}86%{transform:translateY(0);animation-timing-function:${EASE.spring}}94%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}100%{transform:translateY(0);opacity:1}}`,
  txIn: `@keyframes txIn{0%,14%{transform:translateY(10px);opacity:0;animation-timing-function:${EASE.momentum}}26%{transform:translateY(0);opacity:1;animation-timing-function:${EASE.momentum}}32%{transform:translateY(-2px);animation-timing-function:${EASE.spring}}38%{transform:translateY(0);animation-timing-function:${EASE.spring}}46%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}54%{transform:translateY(0);animation-timing-function:${EASE.spring}}62%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}70%{transform:translateY(0);animation-timing-function:${EASE.spring}}78%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}86%{transform:translateY(0);animation-timing-function:${EASE.spring}}94%{transform:translateY(-2px);animation-timing-function:${EASE.gravity}}100%{transform:translateY(0);opacity:1}}`,
  spIn: `@keyframes spIn{0%,14%{transform:rotate(-45deg) scale(.3);opacity:0;animation-timing-function:${EASE.spring}}26%{transform:rotate(10deg) scale(1.15);opacity:1;animation-timing-function:${EASE.spring}}36%{transform:rotate(0) scale(1);animation-timing-function:${EASE.spring}}48%{transform:rotate(16deg) scale(1.1);animation-timing-function:${EASE.spring}}60%{transform:rotate(0) scale(1);animation-timing-function:${EASE.spring}}72%{transform:rotate(-12deg) scale(1.06);animation-timing-function:${EASE.spring}}84%{transform:rotate(0) scale(1);animation-timing-function:${EASE.spring}}96%{transform:rotate(6deg) scale(1.03);animation-timing-function:${EASE.spring}}100%{transform:rotate(0) scale(1);opacity:1}}`,
};

const SCENE = `.scene{animation:out 12s ${EASE.momentum} both infinite}`;

function scene(css, keyframes) {
  return `${SCENE}${css}${OUT}${keyframes}`;
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------
const STAR_PATH =
  "M12 2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.2 5.9 20.4 7.2 13.7 2.2 9l6.8-.8z";

function icon(slug, icons, x, y, size, fill) {
  const d = icons[slug];
  if (!d) throw new Error(`Missing simple-icons path for "${slug}"`);
  return `<path d="${d}" fill="${fill}" transform="translate(${fmt(x)},${fmt(y)}) scale(${fmt(size / 24)})"/>`;
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function pseudoHash(value) {
  return createHash("sha1").update(String(value)).digest("hex").slice(0, 7);
}

function card(name, width, height, label, css, body) {
  return { name, width, height, label, css, body };
}

// Fill colours live in tiny shared classes so thousands of pixel cells do not
// repeat hex values in attributes. Geometry stays static; only transforms and
// opacity ever animate.
function avatarFillCss(theme) {
  return theme.avatarShades.map((color, i) => `.a${i}{fill:${color}}`).join("");
}

function rampFillCss(theme) {
  return `${theme.ramp.map((color, i) => `.f${i}{fill:${color}}`).join("")}.fe{fill:${theme.empty}}`;
}

// ---------------------------------------------------------------------------
// Header — 40x40 pixel avatar + 5x7 pixel-font MOTAZ
// ---------------------------------------------------------------------------
const PIXEL_FONT = {
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
};

export function headerCard(theme, { config, avatar }) {
  const W = 1280;
  const H = 280;
  const avatarX = 40;
  const avatarY = 40;
  const cell = 5;

  // Group the 40x40 avatar by its (x + y) diagonal. Each diagonal is one
  // animated group, so 1,600 pixels cost 79 animations instead of 1,600.
  const avatarDiagonals = Array.from({ length: 79 }, () => []);
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      avatarDiagonals[x + y].push(`<rect x="${x * cell}" y="${y * cell}" class="a${avatar[y][x]}"/>`);
    }
  }
  const avatarRows = avatarDiagonals
    .map((cells, d) => `<g class="avd" ${delayStyle(Math.min(1.6, d * 0.025))}>${cells.join("")}</g>`)
    .join("");

  const pixelName = config.fullName.trim().split(/\s+/)[0].toUpperCase();
  for (const ch of pixelName) {
    if (!PIXEL_FONT[ch]) throw new Error(`No 5x7 pixel glyph for "${ch}" in "${pixelName}"`);
  }
  const nameX = 292;
  const nameY = 44;
  const nameCell = 16;
  const nameStep = 19;
  // Group the pixel letters by column: 29 spring animations instead of one
  // per lit cell, while preserving the left-to-right column wave.
  const nameColumns = Array.from({ length: [...pixelName].length * 6 - 1 }, () => []);
  [...pixelName].forEach((ch, li) => {
    for (let r = 0; r < 7; r++) {
      const glyph = PIXEL_FONT[ch][r];
      for (let c = 0; c < 5; c++) {
        if (glyph[c] !== "1") continue;
        const col = li * 6 + c;
        nameColumns[col].push(`<rect x="${col * nameStep}" y="${r * nameStep}"/>`);
      }
    }
  });
  const nameRows = nameColumns
    .map((cells, col) => (cells.length ? `<g class="nmc" ${delayStyle(col * 0.04)}>${cells.join("")}</g>` : ""))
    .join("");

  const css = scene(
    `.av rect{width:${cell}px;height:${cell}px}` +
      `.avd{animation:avFall 12s both infinite;animation-delay:var(--d,0s)}` +
      `.nm rect{width:${nameCell}px;height:${nameCell}px;rx:2px;fill:${theme.accent}}` +
      `.nmc{transform-box:fill-box;transform-origin:center;animation:nmIn 12s both infinite;animation-delay:var(--d,0s)}` +
      `.hr,.hl{animation:txIn 12s both infinite;animation-delay:var(--d,0s)}` +
      avatarFillCss(theme),
    K.avFall + K.nmIn + K.txIn,
  );

  const body =
    `<g class="scene">` +
    `<g class="av" transform="translate(${avatarX},${avatarY})">${avatarRows}</g>` +
    `<g class="nm" transform="translate(${nameX},${nameY})">${nameRows}</g>` +
    text(nameX, 212, config.role, { size: 22, weight: 700, fill: theme.accent, cls: "hr", delay: 0.45 }) +
    text(nameX, 246, `${config.location} · ${config.site}`, { size: 15, fill: theme.subtext, cls: "hl", delay: 0.6 }) +
    `</g>`;

  return card(
    "header",
    W,
    H,
    `${config.fullName} — ${config.role}. ${config.location} · ${config.site}`,
    css,
    body,
  );
}

// ---------------------------------------------------------------------------
// About — four git-log entries
// ---------------------------------------------------------------------------
export function aboutCard(theme, { config }) {
  const W = 1280;
  const H = 232;
  const rows = (config.about || []).slice(0, 4);
  const firstBaseline = 88;
  const step = 36;

  const rowSvg = rows
    .map((entry, i) => {
      const y = firstBaseline + i * step;
      const hash = pseudoHash(`${entry.tag}:${entry.text}`);
      return (
        `<g transform="translate(0,${y})">` +
        `<g class="ab" ${delayStyle(i * 0.16)}>` +
        `<circle cx="38" cy="-4" r="4" fill="${i === 0 ? theme.accent : theme.subtext}"/>` +
        text(58, 0, hash, { size: 13, weight: 700, fill: theme.accent }) +
        text(128, 0, entry.tag, { size: 12, fill: theme.subtext }) +
        text(200, 0, entry.text, { size: 15, fill: theme.text }) +
        `</g></g>`
      );
    })
    .join("");

  const css = scene(
    `.ab{animation:abIn 12s both infinite;animation-delay:var(--d,0s)}`,
    K.abIn,
  );

  const lastY = firstBaseline + Math.max(0, rows.length - 1) * step;
  const body =
    `<g class="scene">` +
    text(32, 42, "ABOUT", { size: 12, weight: 700, fill: theme.subtext, spacing: 2 }) +
    text(1248, 42, "git log --about", { size: 11, fill: theme.subtext, anchor: "end" }) +
    `<line x1="38" y1="${firstBaseline - 14}" x2="38" y2="${lastY + 6}" stroke="${theme.border}" stroke-width="2"/>` +
    rowSvg +
    `</g>`;

  return card("about", W, H, `About ${config.fullName} — git log with ${rows.length} entries`, css, body);
}

// ---------------------------------------------------------------------------
// Stack — 8x2 tiles, 16 tools
// ---------------------------------------------------------------------------
export function stackCard(theme, { config, icons }) {
  const W = 1280;
  const H = 288;
  const tileW = 144;
  const tileH = 92;
  const gap = 12;
  const x0 = 22;
  const y0 = 64;
  const tools = (config.stack || []).slice(0, 16);

  const tiles = tools
    .map((tool, i) => {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const x = x0 + col * (tileW + gap);
      const y = y0 + row * (tileH + gap);
      return (
        `<g transform="translate(${x},${y})">` +
        `<g class="st" ${delayStyle(i * 0.065)}>` +
        `<rect fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
        icon(tool.slug, icons, 58, 16, 28, theme.accent) +
        text(72, 72, tool.label, { size: 12, weight: 500, fill: theme.text, anchor: "middle" }) +
        `</g></g>`
      );
    })
    .join("");

  const css = scene(
    `.st{transform-box:fill-box;transform-origin:center;animation:stIn 12s both infinite;animation-delay:var(--d,0s)}` +
      `.st rect{width:${tileW}px;height:${tileH}px;rx:12px}`,
    K.stIn,
  );

  const body =
    `<g class="scene">` +
    text(32, 42, "STACK", { size: 12, weight: 700, fill: theme.subtext, spacing: 2 }) +
    text(1248, 42, `${tools.length} tools`, { size: 11, fill: theme.subtext, anchor: "end" }) +
    tiles +
    `</g>`;

  return card(
    "stack",
    W,
    H,
    `Stack: ${tools.map((t) => t.label).join(", ")}`,
    css,
    body,
  );
}

// ---------------------------------------------------------------------------
// Stats — log-scale block towers (Commits / PRs / Issues / Stars / Repos)
// ---------------------------------------------------------------------------
export function statsCard(theme, { data }) {
  const W = 630;
  const H = 326;
  const stats = data.stats || {};
  const entries = [
    { label: "Commits", alt: "commits", value: Number(stats.commits) || 0 },
    { label: "PRs", alt: "pull requests", value: Number(stats.prs) || 0 },
    { label: "Issues", alt: "issues", value: Number(stats.issues) || 0 },
    { label: "Stars", alt: "stars", value: Number(stats.stars) || 0 },
    { label: "Repos", alt: "repos", value: Number(stats.repos) || 0 },
  ];
  const maxBlocks = 8;
  const maxVal = Math.max(1, ...entries.map((e) => e.value));
  const blocksFor = (v) => {
    if (v <= 0) return 0;
    return Math.max(1, Math.min(maxBlocks, Math.round((maxBlocks * Math.log10(v + 1)) / Math.log10(maxVal + 1))));
  };
  const baselineY = 246;
  const blockH = 15;
  const blockGap = 4;
  const towerW = 38;
  const xLeft = 24;
  const xRight = 606;
  const slot = (xRight - xLeft) / entries.length;

  const towers = entries
    .map((entry, i) => {
      const center = xLeft + slot * (i + 0.5);
      const tx = center - towerW / 2;
      const n = blocksFor(entry.value);
      const colorIdx = Math.min(4, Math.max(1, 4 - i));
      const blocks = [];
      // b = 0 is the bottom block: bottom lands first, so the tower builds upward.
      for (let b = 0; b < n; b++) {
        const y = -(b + 1) * blockH - b * blockGap;
        const delay = i * 0.16 + b * 0.09;
        blocks.push(`<rect y="${y}" class="f${colorIdx}" ${delayStyle(delay)}/>`);
      }
      return (
        `<g class="sb" transform="translate(${fmt(tx)},${baselineY})">${blocks.join("")}</g>` +
        text(center, 282, String(entry.value), { size: 22, weight: 700, fill: theme.accent, anchor: "middle" }) +
        text(center, 304, entry.label, { size: 12, fill: theme.subtext, anchor: "middle" })
      );
    })
    .join("");

  const css = scene(
    `.sb rect{width:${towerW}px;height:${blockH}px;rx:3px;animation:sbIn 12s both infinite;animation-delay:var(--d,0s)}` +
      rampFillCss(theme),
    K.sbIn,
  );

  const body =
    `<g class="scene">` +
    text(24, 42, "STATS", { size: 12, weight: 700, fill: theme.subtext, spacing: 2 }) +
    text(606, 42, "log scale", { size: 11, fill: theme.subtext, anchor: "end" }) +
    `<line x1="${xLeft}" y1="${baselineY}" x2="${xRight}" y2="${baselineY}" stroke="${theme.border}"/>` +
    towers +
    `</g>`;

  return card(
    "stats",
    W,
    H,
    `Stats: ${entries.map((e) => `${e.value} ${e.alt}`).join(", ")} (log scale)`,
    css,
    body,
  );
}

// ---------------------------------------------------------------------------
// Languages — 100-square waffle grid + legend
// ---------------------------------------------------------------------------
function allocateCells(items, total) {
  if (!items.length || !total) return [];
  const exact = items.map((it) => (it.bytes / total) * 100);
  const counts = exact.map((v) => Math.floor(v));
  let remaining = 100 - counts.reduce((a, b) => a + b, 0);
  const order = exact
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  let k = 0;
  while (remaining > 0) {
    counts[order[k % order.length].i] += 1;
    remaining -= 1;
    k += 1;
  }
  const cells = [];
  counts.forEach((n, i) => {
    for (let j = 0; j < n; j++) cells.push(i);
  });
  return cells;
}

export function languagesCard(theme, { data }) {
  const W = 630;
  const H = 372;
  const all = (data.languages || [])
    .map((l) => ({ name: l.name, bytes: Number(l.bytes) || 0 }))
    .filter((l) => l.bytes > 0)
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));
  const total = all.reduce((sum, l) => sum + l.bytes, 0);
  const top = all.slice(0, 4);
  const otherBytes = all.slice(4).reduce((sum, l) => sum + l.bytes, 0);
  const items = top.map((l) => ({ ...l }));
  if (otherBytes > 0) items.push({ name: "Other", bytes: otherBytes });
  items.forEach((item, i) => {
    item.colorIndex = Math.min(4, Math.max(0, 4 - i));
    item.percent = total ? (item.bytes / total) * 100 : 0;
  });

  // Group the 10x10 waffle by anti-diagonal: 19 scale groups instead of 100
  // individually animated cells, keeping the same diagonal ripple delay.
  const cells = allocateCells(items, total);
  const diagonals = Array.from({ length: 19 }, () => []);
  for (let idx = 0; idx < 100; idx++) {
    const r = Math.floor(idx / 10);
    const c = idx % 10;
    const cls = cells[idx] == null ? "fe" : `f${items[cells[idx]].colorIndex}`;
    diagonals[r + c].push(`<rect x="${c * 28}" y="${r * 28}" class="${cls}"/>`);
  }
  const grid = diagonals
    .map((rects, d) => `<g class="lgd" ${delayStyle(d * 0.05)}>${rects.join("")}</g>`)
    .join("");

  const legend = [];
  if (items.length === 0) {
    legend.push(text(332, 116, "No language data yet", { size: 13, fill: theme.subtext }));
  } else {
    items.forEach((item, i) => {
      const y = 112 + i * 42;
      legend.push(
        `<rect x="332" y="${y - 11}" width="12" height="12" rx="3" class="f${item.colorIndex}"/>` +
          text(354, y, item.name, { size: 14, weight: 700, fill: theme.text }) +
          text(606, y, `${item.percent.toFixed(1)}%`, { size: 12, weight: 700, fill: theme.accent, anchor: "end" }) +
          text(354, y + 16, formatBytes(item.bytes), { size: 11, fill: theme.subtext }),
      );
    });
  }

  const css = scene(
    `.lg rect{width:24px;height:24px;rx:4px}` +
      `.lgd{transform-box:fill-box;transform-origin:center;animation:lgIn 12s both infinite;animation-delay:var(--d,0s)}` +
      rampFillCss(theme),
    K.lgIn,
  );

  const body =
    `<g class="scene">` +
    text(24, 42, "LANGUAGES", { size: 12, weight: 700, fill: theme.subtext, spacing: 2 }) +
    text(606, 42, "by bytes", { size: 11, fill: theme.subtext, anchor: "end" }) +
    `<g class="lg" transform="translate(24,68)">${grid}</g>` +
    text(332, 76, `${formatBytes(total)} total`, { size: 11, fill: theme.subtext }) +
    legend.join("") +
    `</g>`;

  const alt =
    items.length > 0
      ? `Languages by bytes: ${items.map((it) => `${it.name} ${it.percent.toFixed(1)}%`).join(", ")}`
      : "Languages by bytes: no language data yet";

  return card("languages", W, H, alt, css, body);
}

// ---------------------------------------------------------------------------
// Streak — 52x7 contribution calendar + totals column
// ---------------------------------------------------------------------------
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function streakCard(theme, { data }) {
  const W = 1280;
  const H = 292;
  const contrib = data.contributions || {};
  const stats = data.stats || {};
  const rawWeeks = Array.isArray(contrib.weeks) ? contrib.weeks : [];
  const weeks = rawWeeks.slice(-52).map((w) => (Array.isArray(w.days) ? w.days : []));
  while (weeks.length < 52) weeks.unshift([]);

  // Group the 52x7 calendar by diagonal (c + r): 58 ripple groups instead
  // of 364 individual cells, with the same sequential delay curve.
  const diagonals = Array.from({ length: 58 }, () => []);
  const monthLabels = [];
  let prevMonth = -1;
  for (let c = 0; c < 52; c++) {
    const days = weeks[c];
    for (let r = 0; r < 7; r++) {
      const day = days.find((d) => d.weekday === r) || days[r];
      const count = day ? Number(day.count) || 0 : 0;
      let cls;
      if (count <= 0) cls = "fe";
      else if (count === 1) cls = "f1";
      else if (count === 2) cls = "f2";
      else if (count === 3) cls = "f3";
      else cls = "f4";
      diagonals[c + r].push(`<rect x="${c * 18}" y="${r * 18}" class="${cls}"/>`);
    }
    if (days.length > 0) {
      const first = days[0];
      const month = Number(String(first.date).slice(5, 7)) - 1;
      if (month >= 0 && month < 12 && month !== prevMonth) {
        monthLabels.push(text(64 + c * 18, 84, MONTHS[month], { size: 10, fill: theme.subtext }));
        prevMonth = month;
      }
    }
  }
  const grid = diagonals
    .map((rects, d) => `<g class="skd" ${delayStyle(d * 0.012)}>${rects.join("")}</g>`)
    .join("");

  const weekdayLabels = [
    text(54, 96 + 1 * 18 + 11, "Mon", { size: 10, fill: theme.subtext, anchor: "end" }),
    text(54, 96 + 3 * 18 + 11, "Wed", { size: 10, fill: theme.subtext, anchor: "end" }),
    text(54, 96 + 5 * 18 + 11, "Fri", { size: 10, fill: theme.subtext, anchor: "end" }),
  ];

  const total = Number(contrib.total) || 0;
  const rows = [
    ["Commits", Number(stats.commits) || 0],
    ["Pull requests", Number(stats.prs) || 0],
    ["Issues", Number(stats.issues) || 0],
    ["Active days", Number(contrib.activeDays) || 0],
    ["Longest streak", `${Number(contrib.longestStreak) || 0} days`],
  ];
  const totalsSvg = rows
    .map(([label, value], i) => {
      const y = 170 + i * 24;
      return (
        `<g class="str" ${delayStyle(0.3 + i * 0.06)}>` +
        text(1040, y, label, { size: 12, fill: theme.subtext }) +
        text(1248, y, String(value), { size: 12, weight: 700, fill: theme.text, anchor: "end" }) +
        `</g>`
      );
    })
    .join("");

  const css = scene(
    `.sk rect{width:14px;height:14px;rx:3px}` +
      `.skd{animation:skIn 12s both infinite;animation-delay:var(--d,0s)}` +
      `.stt{transform-box:fill-box;transform-origin:center;animation:nmIn 12s both infinite;animation-delay:var(--d,0s)}` +
      `.str{animation:txIn 12s both infinite;animation-delay:var(--d,0s)}` +
      rampFillCss(theme),
    K.skIn + K.nmIn + K.txIn,
  );

  const body =
    `<g class="scene">` +
    text(32, 42, "STREAK", { size: 12, weight: 700, fill: theme.subtext, spacing: 2 }) +
    text(996, 42, "last 52 weeks", { size: 11, fill: theme.subtext, anchor: "end" }) +
    monthLabels.join("") +
    weekdayLabels.join("") +
    `<g class="sk" transform="translate(64,96)">${grid}</g>` +
    `<line x1="1018" y1="64" x2="1018" y2="252" stroke="${theme.border}"/>` +
    `<g class="stt" ${delayStyle(0.2)}>` +
    text(1040, 116, String(total), { size: 56, weight: 700, fill: theme.accent }) +
    text(1040, 138, "contributions", { size: 12, fill: theme.subtext }) +
    `</g>` +
    totalsSvg +
    `</g>`;

  return card(
    "streak",
    W,
    H,
    `${total} contributions in the last 52 weeks. Longest streak ${Number(contrib.longestStreak) || 0} days.`,
    css,
    body,
  );
}

// ---------------------------------------------------------------------------
// Projects — one 630-wide card per live open project
// ---------------------------------------------------------------------------
export function projectSlug(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function projectCards(theme, { data }) {
  const W = 630;
  const H = 236;
  const projects = Array.isArray(data.projects) ? data.projects : [];
  return projects.slice(0, 4).map((project, i) => {
    const base = i * 0.14;
    const stars = Number(project.stars) || 0;
    const allLines = wrapText(project.description || "", 582, 13);
    const descLines = allLines.slice(0, 3);
    if (allLines.length > 3) descLines[2] = `${descLines[2].slice(0, -1)}…`;

    const starText = String(stars);
    const starW = textWidth(starText, 13);
    const starX = 606 - starW - 17;

    const nameSvg = `<text x="24" y="48" font-size="22" font-weight="700" fill="${theme.accent}" class="pj" ${delayStyle(base)}>${escText(project.name)}</text>`;
    const starSvg =
      `<g transform="translate(${fmt(starX)},34)"><g class="sp" ${delayStyle(base + 0.06)}>` +
      `<path d="${STAR_PATH}" fill="${theme.subtext}" transform="scale(${fmt(14 / 24)})"/>` +
      `</g></g>` +
      text(606, 46, starText, { size: 13, weight: 700, fill: theme.text, anchor: "end", cls: "pj", delay: base + 0.06 });
    const descSvg = descLines
      .map(
        (line, li) =>
          `<text x="24" y="${86 + li * 20}" font-size="13" fill="${theme.subtext}" class="pj" ${delayStyle(base + 0.12 + li * 0.05)}>${escText(line)}</text>`,
      )
      .join("");

    let tagX = 24;
    const tags = (project.tags || [])
      .slice(0, 4)
      .map((tag, ti) => {
        const w = textWidth(tag, 11) + 20;
        if (tagX + w > 606) return "";
        const x = tagX;
        tagX += w + 8;
        return (
          `<g transform="translate(${fmt(x)},176)">` +
          `<g class="tg" ${delayStyle(base + 0.24 + ti * 0.05)}>` +
          `<rect width="${fmt(w)}" fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
          text(w / 2, 17, tag, { size: 11, fill: theme.text, anchor: "middle" }) +
          `</g></g>`
        );
      })
      .join("");

    const css = scene(
      `.pj{animation:abIn 12s both infinite;animation-delay:var(--d,0s)}` +
        `.tg{transform-box:fill-box;transform-origin:center;animation:lgIn 12s both infinite;animation-delay:var(--d,0s)}` +
        `.tg rect{height:26px;rx:13px}` +
        `.sp{transform-box:fill-box;transform-origin:center;animation:spIn 12s both infinite;animation-delay:var(--d,0s)}`,
      K.abIn + K.lgIn + K.spIn,
    );

    const body = `<g class="scene">${nameSvg}${starSvg}${descSvg}${tags}</g>`;
    return card(
      `project-${projectSlug(project.name)}`,
      W,
      H,
      `${project.name} — ${project.description || "open source project"} (${stars} stars)`,
      css,
      body,
    );
  });
}

// ---------------------------------------------------------------------------
// Links — 305-wide cards, sequential drop across cards
// ---------------------------------------------------------------------------
export function linkCards(theme, { config, icons }) {
  const W = 305;
  const H = 104;
  return (config.links || []).map((link, i) => {
    const base = i * 0.2;
    const css = scene(
      `.lk{animation:lkIn 12s both infinite;animation-delay:var(--d,0s)}` +
      `.lk rect{width:48px;height:48px;rx:12px}`,
      K.lkIn,
    );
    const body =
      `<g class="scene">` +
      `<g transform="translate(18,28)">` +
      `<g class="lk" ${delayStyle(base)}>` +
      `<rect fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
      icon(link.slug, icons, 11, 11, 26, theme.accent) +
      `</g></g>` +
      `<text x="80" y="49" font-size="15" font-weight="700" fill="${theme.accent}" class="lk" ${delayStyle(base + 0.08)}>${escText(link.label)}</text>` +
      `<text x="80" y="71" font-size="12" fill="${theme.subtext}" class="lk" ${delayStyle(base + 0.16)}>${escText(link.value)}</text>` +
      `<g transform="translate(266,36)">` +
      `<path d="M3 13L13 3M6 3h7v7" fill="none" stroke="${theme.subtext}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" class="lk" ${delayStyle(base + 0.24)}/>` +
      `</g></g>`;
    return card(`link-${link.slug}`, W, H, `${link.label}: ${link.value}`, css, body);
  });
}

// ---------------------------------------------------------------------------
// Footer — 40 blocks land assembly-line
// ---------------------------------------------------------------------------
export function footerCard(theme, { config }) {
  const W = 1280;
  const H = 150;
  const n = 40;
  const blocks = [];
  for (let i = 0; i < n; i++) {
    const wave = Math.round(2 * Math.sin((i / (n - 1)) * Math.PI));
    const colorIdx = 2 + Math.min(2, Math.max(0, wave));
    // 40 steps over 1.56s: every block still restarts inside the hidden
    // 0-14% scene window, so loops never pop in visibly.
    blocks.push(`<rect x="${i * 30}" class="f${colorIdx}" ${delayStyle(i * 0.04)}/>`);
  }

  const css = scene(
    `.ft rect{width:16px;height:16px;rx:3px;animation:ftIn 12s both infinite;animation-delay:var(--d,0s)}` +
      rampFillCss(theme),
    K.ftIn,
  );

  const body =
    `<g class="scene">` +
    `<g class="ft" transform="translate(47,32)">${blocks.join("")}</g>` +
    text(640, 98, `${config.fullName} · ${config.site}`, { size: 18, weight: 700, fill: theme.accent, anchor: "middle" }) +
    text(640, 124, `${config.location} · ${config.role}`, { size: 12, fill: theme.subtext, anchor: "middle" }) +
    `</g>`;

  return card(
    "footer",
    W,
    H,
    `${config.fullName} · ${config.site} · ${config.location}`,
    css,
    body,
  );
}
