import { createHash } from "node:crypto";
import { EASE } from "./theme.mjs";
import { fmt, sec, text, textWidth, wrapText } from "./svg.mjs";

// ---------------------------------------------------------------------------
// Motion — calm, continuous, visible.
// No entrance fade, no fade-out, no opacity animation. Every animated group
// runs a seamless 12s infinite transform loop, started at frame 0 via a
// negative phase offset, so motion begins immediately and never hides content.
// ---------------------------------------------------------------------------
const K = {
  drift: `@keyframes drift{0%{transform:translate(0,0);animation-timing-function:${EASE.momentum}}33%{transform:translate(3px,-2px);animation-timing-function:${EASE.spring}}66%{transform:translate(-2px,-4px);animation-timing-function:${EASE.gravity}}100%{transform:translate(0,0)}}`,
  float: `@keyframes float{0%{transform:translateY(0);animation-timing-function:${EASE.momentum}}25%{transform:translateY(-4px);animation-timing-function:${EASE.spring}}50%{transform:translateY(0);animation-timing-function:${EASE.gravity}}75%{transform:translateY(3px);animation-timing-function:${EASE.momentum}}100%{transform:translateY(0)}}`,
  glide: `@keyframes glide{0%{transform:translateX(0);animation-timing-function:${EASE.gravity}}30%{transform:translateX(4px);animation-timing-function:${EASE.spring}}65%{transform:translateX(-2px);animation-timing-function:${EASE.momentum}}100%{transform:translateX(0)}}`,
  tilt: `@keyframes tilt{0%{transform:rotate(-3deg);animation-timing-function:${EASE.gravity}}50%{transform:rotate(3deg);animation-timing-function:${EASE.spring}}100%{transform:rotate(-3deg)}}`,
  breathe: `@keyframes breathe{0%{transform:scale(1);animation-timing-function:${EASE.momentum}}50%{transform:scale(1.04);animation-timing-function:${EASE.gravity}}100%{transform:scale(1)}}`,
};

const LOOP_RULE = {
  drift: `.drift{animation:drift 12s infinite;animation-delay:var(--l,0s)}`,
  float: `.float{animation:float 12s infinite;animation-delay:var(--l,0s)}`,
  glide: `.glide{animation:glide 12s infinite;animation-delay:var(--l,0s)}`,
  tilt: `.tilt{transform-box:fill-box;transform-origin:center;animation:tilt 12s infinite;animation-delay:var(--l,0s)}`,
  breathe: `.breathe{transform-box:fill-box;transform-origin:center;animation:breathe 12s infinite;animation-delay:var(--l,0s)}`,
};

function scene(loops, css = "") {
  const unique = [...new Set(loops)];
  const rules = unique.map((name) => LOOP_RULE[name]).join("");
  const keyframes = unique.map((name) => K[name]).join("");
  return `${rules}${css}${keyframes}`;
}

function loop(loopClass, phase, content) {
  return `<g class="${loopClass}" style="--l:${sec(-phase)}">${content}</g>`;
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

function esc(v) {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function defs(theme, id) {
  return (
    `<defs>` +
    `<linearGradient id="${id}-glass" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="${theme.glassBorder}" stop-opacity="${theme.glassTop}"/>` +
    `<stop offset="100%" stop-color="${theme.glassBorder}" stop-opacity="${theme.glassBottom}"/>` +
    `</linearGradient>` +
    `<linearGradient id="${id}-accent" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0%" stop-color="${theme.accent}"/>` +
    `<stop offset="100%" stop-color="${theme.secondary}"/>` +
    `</linearGradient>` +
    `</defs>`
  );
}

function bg(theme, w, h) {
  return (
    `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="23" fill="${theme.card}"/>` +
    `<circle cx="${w - 140}" cy="70" r="120" fill="${theme.blobA}" fill-opacity="${theme.blobAOpacity}"/>` +
    `<circle cx="120" cy="${h - 40}" r="100" fill="${theme.blobB}" fill-opacity="${theme.blobBOpacity}"/>`
  );
}

function panel(theme, x, y, w, h, r = 18) {
  return (
    `<rect x="${x + 1}" y="${y + 2}" width="${w}" height="${h}" rx="${r}" fill="${theme.shadow}" fill-opacity="${theme.shadowOpacity}"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#g-glass)" stroke="${theme.glassBorder}" stroke-opacity="${theme.glassBorderOpacity}" stroke-width="1"/>` +
    `<line x1="${x + 18}" y1="${y + 1}" x2="${x + w - 18}" y2="${y + 1}" stroke="${theme.glassBorder}" stroke-opacity="0.35" stroke-width="1"/>`
  );
}

function section(theme, x, rightX, label, right) {
  return (
    `<rect x="${x}" y="28" width="4" height="16" rx="2" fill="${theme.accent}"/>` +
    text(x + 14, 42, label, { size: 12, weight: 800, fill: theme.text, spacing: 1.2 }) +
    (right ? text(rightX, 42, right, { size: 11, fill: theme.subtext, anchor: "end" }) : "")
  );
}

function avatarFillCss(theme) {
  return theme.avatarShades.map((color, i) => `.a${i}{fill:${color}}`).join("");
}
function rampFillCss(theme) {
  return `${theme.ramp.map((color, i) => `.f${i}{fill:${color}}`).join("")}.fe{fill:${theme.empty}}`;
}

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------
export function headerCard(theme, { config, avatar }) {
  const W = 1280;
  const H = 300;
  const cell = 4;
  const avatarX = 1048;
  const avatarY = 76;

  const avatarRows = [];
  for (let y = 0; y < 40; y++) {
    const cells = [];
    for (let x = 0; x < 40; x++) cells.push(`<rect x="${x * cell}" class="a${avatar[y][x]}"/>`);
    avatarRows.push(`<g transform="translate(0,${y * cell})">${cells.join("")}</g>`);
  }

  const chips = [
    [config.location, theme.secondary],
    [config.site, theme.secondaryMid],
    ["open source", theme.accent],
  ];
  let chipX = 56;
  const chipSvg = chips
    .map(([value, color]) => {
      const w = Math.ceil(24 + textWidth(value, 12) + 14);
      const out =
        panel(theme, chipX, 214, w, 34, 17) +
        `<circle cx="${chipX + 14}" cy="231" r="3.5" fill="${color}"/>` +
        text(chipX + 24, 236, value, { size: 12, weight: 600, fill: theme.text });
      chipX += w + 10;
      return out;
    })
    .join("");

  const css = scene(["drift", "float", "glide", "breathe"], `.av rect{width:${cell}px;height:${cell}px}` + avatarFillCss(theme));
  const body =
    `<g class="scene">` +
    defs(theme, "g") +
    bg(theme, W, H) +
    panel(theme, 32, 28, 1216, 244, 22) +
    text(56, 62, "motaz@darawsha:~$", { size: 12, fill: theme.subtext }) +
    text(214, 62, "whoami", { size: 12, fill: theme.secondary }) +
    loop("drift", 0.1, text(56, 132, config.fullName, { size: 60, weight: 800, fill: "url(#g-accent)" })) +
    loop("float", 0.28, text(58, 176, config.role, { size: 20, weight: 600, fill: theme.text })) +
    loop("glide", 0.42, chipSvg) +
    panel(theme, 1038, 66, 180, 180, 28) +
    `<g class="av" transform="translate(${avatarX},${avatarY})">` +
    loop("float", 0.2, avatarRows.join("")) +
    `</g>` +
    loop("breathe", 0.55, `<circle cx="1028" cy="58" r="5" fill="${theme.accent}"/>`) +
    `</g>`;

  return card("header", W, H, `${config.fullName} — ${config.role}. ${config.location} · ${config.site}`, css, body);
}

// ---------------------------------------------------------------------------
// About
// ---------------------------------------------------------------------------
export function aboutCard(theme, { config }) {
  const W = 1280;
  const H = 248;
  const rows = (config.about || []).slice(0, 4);
  const x0 = 32;
  const y0 = 68;
  const gap = 14;
  const tileW = (1216 - gap) / 2;
  const tileH = 70;

  const tiles = rows
    .map((entry, i) => {
      const x = x0 + (i % 2) * (tileW + gap);
      const y = y0 + Math.floor(i / 2) * (tileH + gap);
      const color = i === 0 ? theme.accent : theme.secondary;
      const content =
        panel(theme, 0, 0, tileW, tileH, 16) +
        `<rect x="18" y="18" width="4" height="34" rx="2" fill="${color}"/>` +
        text(36, 31, entry.tag.toUpperCase(), { size: 10, weight: 800, fill: color, spacing: 1 }) +
        text(36, 52, entry.text, { size: 14, fill: theme.text });
      return `<g transform="translate(${x},${y})">${loop("drift", i * 0.18, content)}</g>`;
    })
    .join("");

  const css = scene(["drift"]);
  const body =
    `<g class="scene">` +
    defs(theme, "g") +
    bg(theme, W, H) +
    section(theme, 32, 1248, "ABOUT", "// notes") +
    tiles +
    `</g>`;

  return card("about", W, H, `About ${config.fullName} — ${rows.length} notes`, css, body);
}

// ---------------------------------------------------------------------------
// Stack
// ---------------------------------------------------------------------------
export function stackCard(theme, { config, icons }) {
  const W = 1280;
  const H = 336;
  const tools = (config.stack || []).slice(0, 16);
  const x0 = 32;
  const y0 = 70;
  const chipW = 295;
  const chipH = 52;
  const gapX = 12;
  const gapY = 10;

  const rowSvg = [];
  for (let row = 0; row < 4; row++) {
    const chips = [];
    for (let col = 0; col < 4; col++) {
      const i = row * 4 + col;
      const tool = tools[i];
      if (!tool) continue;
      const x = col * (chipW + gapX);
      const color = i % 4 === 0 ? theme.accent : theme.secondary;
      chips.push(
        `<g transform="translate(${x},0)">` +
          panel(theme, 0, 0, chipW, chipH, 14) +
          `<rect x="12" y="9" width="34" height="34" rx="10" fill="${theme.card}" fill-opacity="0.35" stroke="${theme.tileBorder}"/>` +
          icon(tool.slug, icons, 17, 14, 24, color) +
          text(58, 31, tool.label, { size: 13, weight: 600, fill: theme.text }) +
          `</g>`,
      );
    }
    rowSvg.push(`<g transform="translate(0,${y0 + row * (chipH + gapY)})">${loop("glide", 0.05 + row * 0.2, chips.join(""))}</g>`);
  }

  const css = scene(["glide"]);
  const body =
    `<g class="scene">` +
    defs(theme, "g") +
    bg(theme, W, H) +
    section(theme, 32, 1248, "STACK", `${tools.length} tools`) +
    rowSvg.join("") +
    `</g>`;

  return card("stack", W, H, `Stack: ${tools.map((t) => t.label).join(", ")}`, css, body);
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------
export function statsCard(theme, { data }) {
  const W = 630;
  const H = 340;
  const stats = data.stats || {};
  const entries = [
    { label: "Commits", alt: "commits", value: Number(stats.commits) || 0 },
    { label: "Pull requests", alt: "pull requests", value: Number(stats.prs) || 0 },
    { label: "Issues", alt: "issues", value: Number(stats.issues) || 0 },
    { label: "Stars", alt: "stars", value: Number(stats.stars) || 0 },
    { label: "Repos", alt: "repos", value: Number(stats.repos) || 0 },
  ];
  const maxVal = Math.max(1, ...entries.map((e) => e.value));
  const trackW = 582;

  const rows = entries
    .map((entry, i) => {
      const color = i === 0 ? theme.accent : theme.secondary;
      const barW = entry.value > 0 ? Math.max(16, (trackW * Math.log10(entry.value + 1)) / Math.log10(maxVal + 1)) : 0;
      const content =
        text(24, 14, entry.label, { size: 12, weight: 600, fill: theme.subtext }) +
        text(606, 14, String(entry.value), { size: 14, weight: 800, fill: color, anchor: "end" }) +
        `<rect x="24" y="24" width="${trackW}" height="10" rx="5" fill="${theme.empty}"/>` +
        (barW > 0 ? `<rect x="24" y="24" width="${fmt(barW)}" height="10" rx="5" fill="${color}"/>` : "");
      return `<g transform="translate(0,${76 + i * 50})">${loop("drift", i * 0.14, content)}</g>`;
    })
    .join("");

  const css = scene(["drift"]);
  const body =
    `<g class="scene">` +
    defs(theme, "g") +
    bg(theme, W, H) +
    panel(theme, 16, 16, 598, 308, 20) +
    section(theme, 32, 598, "STATS", "log scale") +
    rows +
    `</g>`;

  return card("stats", W, H, `Stats: ${entries.map((e) => `${e.value} ${e.alt}`).join(", ")} (log scale)`, css, body);
}

// ---------------------------------------------------------------------------
// Languages
// ---------------------------------------------------------------------------
export function languagesCard(theme, { data }) {
  const W = 630;
  const H = 340;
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
    item.color = theme.seg[i % theme.seg.length];
    item.percent = total ? (item.bytes / total) * 100 : 0;
  });

  const cx = 154;
  const cy = 190;
  const r = 74;
  const C = 2 * Math.PI * r;
  const rings = [`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.empty}" stroke-width="22"/>`];
  let offset = 0;
  for (const item of items) {
    const len = (item.percent / 100) * C;
    rings.push(
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${item.color}" stroke-width="22" ` +
        `stroke-dasharray="${fmt(len)} ${fmt(C - len)}" stroke-dashoffset="${fmt(-offset)}" transform="rotate(-90 ${cx} ${cy})"/>`,
    );
    offset += len;
  }

  const legend = [];
  if (items.length === 0) {
    legend.push(text(322, 126, "No language data yet", { size: 13, fill: theme.subtext }));
  } else {
    items.forEach((item, i) => {
      const y = 116 + i * 42;
      const row =
        `<circle cx="306" cy="${y - 4}" r="5" fill="${item.color}"/>` +
        text(322, y, item.name, { size: 14, weight: 700, fill: theme.text }) +
        text(598, y, `${item.percent.toFixed(1)}%`, { size: 13, weight: 800, fill: item.color, anchor: "end" }) +
        text(322, y + 16, formatBytes(item.bytes), { size: 11, fill: theme.subtext });
      legend.push(loop("drift", 0.08 + i * 0.12, row));
    });
  }

  const css = scene(["drift", "tilt", "breathe"]);
  const body =
    `<g class="scene">` +
    defs(theme, "g") +
    bg(theme, W, H) +
    panel(theme, 16, 16, 598, 308, 20) +
    section(theme, 32, 598, "LANGUAGES", "by bytes") +
    loop("tilt", 0.2, rings.join("")) +
    loop(
      "breathe",
      0.35,
      text(cx, 186, formatBytes(total), { size: 18, weight: 800, fill: theme.text, anchor: "middle" }) +
        text(cx, 204, "total", { size: 10, fill: theme.subtext, anchor: "middle" }),
    ) +
    legend.join("") +
    `</g>`;

  const alt =
    items.length > 0
      ? `Languages by bytes: ${items.map((it) => `${it.name} ${it.percent.toFixed(1)}%`).join(", ")}`
      : "Languages by bytes: no language data yet";
  return card("languages", W, H, alt, css, body);
}

// ---------------------------------------------------------------------------
// Activity
// ---------------------------------------------------------------------------
export function streakCard(theme, { data }) {
  const W = 1280;
  const H = 340;
  const contrib = data.contributions || {};
  const stats = data.stats || {};
  const rawWeeks = Array.isArray(contrib.weeks) ? contrib.weeks : [];
  const weeks = rawWeeks.slice(-52).map((w) => (Array.isArray(w.days) ? w.days : []).reduce((sum, day) => sum + (Number(day.count) || 0), 0));
  while (weeks.length < 52) weeks.unshift(0);
  const maxWeek = Math.max(1, ...weeks);
  const x0 = 44;
  const areaW = 1192;
  const slot = areaW / 52;
  const barW = 12;
  const baselineY = 200;
  const maxH = 108;

  const barGroups = [];
  for (let g = 0; g < 4; g++) {
    const rects = [];
    for (let i = g * 13; i < g * 13 + 13; i++) {
      const count = weeks[i] || 0;
      const h = count > 0 ? Math.max(6, Math.round((count / maxWeek) * maxH)) : 4;
      const x = x0 + i * slot + (slot - barW) / 2;
      const cls = count <= 0 ? "fe" : count <= 1 ? "f1" : count <= 3 ? "f2" : count <= 6 ? "f3" : "f4";
      rects.push(`<rect x="${fmt(x)}" y="${baselineY - h}" width="${barW}" height="${h}" rx="5" class="${cls}"/>`);
    }
    barGroups.push(loop("glide", g * 0.15, rects.join("")));
  }

  const total = Number(contrib.total) || 0;
  const pillData = [
    ["Contributions", String(total), theme.accent],
    ["Commits", String(Number(stats.commits) || 0), theme.secondary],
    ["Pull requests", String(Number(stats.prs) || 0), theme.secondary],
    ["Active days", String(Number(contrib.activeDays) || 0), theme.secondary],
    ["Longest streak", `${Number(contrib.longestStreak) || 0} days`, theme.accent],
  ];
  const pillW = (1192 - 4 * 12) / 5;
  const pills = pillData
    .map(([label, value, color], i) => {
      const x = 44 + i * (pillW + 12);
      return (
        panel(theme, x, 228, pillW, 76, 16) +
        text(x + 18, 256, label, { size: 11, weight: 600, fill: theme.subtext }) +
        text(x + 18, 286, value, { size: 24, weight: 800, fill: color })
      );
    })
    .join("");

  const css = scene(["glide", "drift"], `.sk rect{}` + rampFillCss(theme));
  const body =
    `<g class="scene">` +
    defs(theme, "g") +
    bg(theme, W, H) +
    section(theme, 32, 1248, "ACTIVITY", "last 52 weeks") +
    `<g class="sk">${barGroups.join("")}</g>` +
    `<line x1="44" y1="${baselineY}" x2="1236" y2="${baselineY}" stroke="${theme.border}" stroke-width="1.2"/>` +
    loop("drift", 0.2, pills) +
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
// Projects
// ---------------------------------------------------------------------------
export function projectSlug(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function projectCards(theme, { data }) {
  const W = 630;
  const H = 250;
  const projects = Array.isArray(data.projects) ? data.projects : [];
  return projects.slice(0, 4).map((project, i) => {
    const base = i * 0.12;
    const stars = Number(project.stars) || 0;
    const allLines = wrapText(project.description || "", 560, 13);
    const descLines = allLines.slice(0, 3);
    if (allLines.length > 3) descLines[2] = `${descLines[2].slice(0, -1)}…`;

    const mainText =
      text(40, 56, project.name, { size: 22, weight: 800, fill: theme.text }) +
      descLines.map((line, li) => text(40, 92 + li * 20, line, { size: 13, fill: theme.subtext })).join("");
    const mainGroup = loop("drift", base, mainText);

    const starText = String(stars);
    const starW = textWidth(starText, 13);
    const pillW = 32 + starW + 12;
    const pillX = 598 - pillW;
    const starSvg = loop(
      "tilt",
      base + 0.15,
      panel(theme, pillX, 30, pillW, 28, 14) +
        `<g transform="translate(${fmt(pillX + 12)},37) scale(${fmt(14 / 24)})"><path d="${STAR_PATH}" fill="${theme.accent}"/></g>` +
        text(pillX + 32, 49, starText, { size: 13, weight: 700, fill: theme.text }),
    );

    let tagX = 40;
    const tagParts = [];
    (project.tags || []).slice(0, 4).forEach((tag, ti) => {
      const w = Math.ceil(textWidth(tag, 11) + 22);
      if (tagX + w > 598) return;
      const color = ti === 0 ? theme.accent : theme.secondary;
      tagParts.push(
        panel(theme, tagX, 186, w, 28, 14) +
          text(tagX + w / 2, 204, tag, { size: 11, fill: color, anchor: "middle" }),
      );
      tagX += w + 8;
    });
    const tagsSvg = tagParts.length ? loop("glide", base + 0.3, tagParts.join("")) : "";

    const loops = tagParts.length ? ["float", "drift", "tilt", "glide"] : ["float", "drift", "tilt"];
    const css = scene(loops);
    const body =
      `<g class="scene">` +
      defs(theme, "g") +
      bg(theme, W, H) +
      panel(theme, 16, 16, 598, 218, 20) +
      loop("float", 0.05, `<rect x="28" y="30" width="4" height="190" rx="2" fill="url(#g-accent)"/>`) +
      mainGroup +
      starSvg +
      tagsSvg +
      `</g>`;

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
// Links
// ---------------------------------------------------------------------------
export function linkCards(theme, { config, icons }) {
  const W = 305;
  const H = 112;
  return (config.links || []).map((link, i) => {
    const color = i % 2 === 0 ? theme.secondary : theme.accent;
    const tile = loop(
      "breathe",
      i * 0.16,
      panel(theme, 22, 30, 48, 48, 14) +
        `<rect x="29" y="37" width="34" height="34" rx="10" fill="${theme.card}" fill-opacity="0.35"/>` +
        icon(link.slug, icons, 34, 42, 24, color),
    );
    const label =
      text(84, 52, link.label, { size: 15, weight: 700, fill: theme.text }) +
      text(84, 74, link.value, { size: 12, fill: theme.subtext });
    const arrow = loop(
      "glide",
      i * 0.16 + 0.12,
      `<path d="M2 12L12 2M5 2h7v7" fill="none" stroke="${theme.subtext}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
    const css = scene(["breathe", "glide"]);
    const body =
      `<g class="scene">` +
      defs(theme, "g") +
      bg(theme, W, H) +
      panel(theme, 10, 10, 285, 92, 18) +
      tile +
      label +
      `<g transform="translate(258,42)">${arrow}</g>` +
      `</g>`;
    return card(`link-${link.slug}`, W, H, `${link.label}: ${link.value}`, css, body);
  });
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------
export function footerCard(theme, { config }) {
  const W = 1280;
  const H = 150;
  const startX = 96;
  const step = 40;
  const groups = [];
  for (let g = 0; g < 7; g++) {
    const rects = [];
    for (let j = 0; j < 4; j++) {
      const i = g * 4 + j;
      const color = i % 5 === 0 ? theme.accent : theme.secondary;
      rects.push(`<rect x="${startX + i * step}" y="28" width="10" height="10" rx="3" fill="${color}" fill-opacity="${i % 2 ? "0.55" : "0.9"}"/>`);
    }
    groups.push(loop("float", g * 0.12, rects.join("")));
  }

  const css = scene(["float", "drift"]);
  const body =
    `<g class="scene">` +
    defs(theme, "g") +
    bg(theme, W, H) +
    panel(theme, 32, 18, 1216, 114, 20) +
    groups.join("") +
    loop("drift", 0.25, text(640, 84, `${config.fullName} · ${config.site}`, { size: 18, weight: 800, fill: theme.text, anchor: "middle" })) +
    loop("float", 0.4, text(640, 110, `${config.location} · ${config.role}`, { size: 12, fill: theme.subtext, anchor: "middle" })) +
    `</g>`;

  return card("footer", W, H, `${config.fullName} · ${config.site} · ${config.location}`, css, body);
}
