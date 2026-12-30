import { createHash } from "node:crypto";
import { EASE } from "./theme.mjs";
import { fmt, sec, text, textWidth, wrapText } from "./svg.mjs";

// ---------------------------------------------------------------------------
// Motion v3 — "aurora drift".
// Cards are fully visible from frame 0: no entrance fade, no fade-out, no
// opacity animation anywhere. Every animated group runs a seamless 12s
// infinite transform loop, started at frame 0 via a negative phase offset, so
// motion begins immediately and content never disappears or resets.
// ---------------------------------------------------------------------------
const K = {
  drift: `@keyframes drift{0%{transform:translate(0,0);animation-timing-function:${EASE.momentum}}33%{transform:translate(4px,-3px);animation-timing-function:${EASE.spring}}66%{transform:translate(-3px,-5px);animation-timing-function:${EASE.gravity}}100%{transform:translate(0,0)}}`,
  float: `@keyframes float{0%{transform:translateY(0);animation-timing-function:${EASE.momentum}}25%{transform:translateY(-5px);animation-timing-function:${EASE.spring}}50%{transform:translateY(0);animation-timing-function:${EASE.gravity}}75%{transform:translateY(4px);animation-timing-function:${EASE.momentum}}100%{transform:translateY(0)}}`,
  glide: `@keyframes glide{0%{transform:translateX(0);animation-timing-function:${EASE.gravity}}30%{transform:translateX(5px);animation-timing-function:${EASE.spring}}65%{transform:translateX(-3px);animation-timing-function:${EASE.momentum}}100%{transform:translateX(0)}}`,
  tilt: `@keyframes tilt{0%{transform:rotate(-4deg);animation-timing-function:${EASE.gravity}}50%{transform:rotate(4deg);animation-timing-function:${EASE.spring}}100%{transform:rotate(-4deg)}}`,
  breathe: `@keyframes breathe{0%{transform:scale(1);animation-timing-function:${EASE.momentum}}50%{transform:scale(1.06);animation-timing-function:${EASE.gravity}}100%{transform:scale(1)}}`,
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

// A single group with a negative phase offset: motion is already underway at
// frame 0 and staggered against neighbours, with no wrapper and no wait.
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

function grad(id, stops, x1 = "0", y1 = "0", x2 = "1", y2 = "0") {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`)
    .join("")}</linearGradient>`;
}

// Fill colours live in tiny shared classes so dense pixel cells do not repeat
// hex values in attributes.
function avatarFillCss(theme) {
  return theme.avatarShades.map((color, i) => `.a${i}{fill:${color}}`).join("");
}

function rampFillCss(theme) {
  return `${theme.ramp.map((color, i) => `.f${i}{fill:${color}}`).join("")}.fe{fill:${theme.empty}}`;
}

function sectionHeader(theme, x, rightX, label, right, color = theme.accent) {
  return (
    `<rect x="${x}" y="27" width="5" height="17" rx="2.5" fill="${color}"/>` +
    text(x + 16, 41, label, { size: 12, weight: 800, fill: theme.text, spacing: 1.5 }) +
    (right ? text(rightX, 41, right, { size: 11, fill: theme.subtext, anchor: "end" }) : "")
  );
}

// ---------------------------------------------------------------------------
// Header — terminal prompt, gradient name, chips, pixel avatar in a frame
// ---------------------------------------------------------------------------
export function headerCard(theme, { config, avatar }) {
  const W = 1280;
  const H = 300;
  const avatarX = 1064;
  const avatarY = 70;
  const cell = 4;

  // Dense 40x40 avatar stays one group: 1,600 cells, one compositor layer.
  const avatarRows = [];
  for (let y = 0; y < 40; y++) {
    const cells = [];
    for (let x = 0; x < 40; x++) {
      cells.push(`<rect x="${x * cell}" class="a${avatar[y][x]}"/>`);
    }
    avatarRows.push(`<g transform="translate(0,${y * cell})">${cells.join("")}</g>`);
  }

  const chips = [];
  const chipData = [
    [config.location, theme.accent],
    [config.site, theme.accent5],
    ["open source", theme.accent2],
  ];
  let chipX = 64;
  for (const [value, color] of chipData) {
    const w = Math.ceil(24 + textWidth(value, 12) + 12);
    chips.push(
      `<rect x="${chipX}" y="208" width="${w}" height="34" rx="17" fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
        `<circle cx="${chipX + 14}" cy="225" r="3.5" fill="${color}"/>` +
        text(chipX + 24, 230, value, { size: 12, weight: 600, fill: theme.text }),
    );
    chipX += w + 10;
  }

  const defs =
    `<defs>` +
    `<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">` +
    `<circle cx="2" cy="2" r="1.2" fill="${theme.border}"/>` +
    `</pattern>` +
    grad("hg", [
      ["0", theme.accent],
      ["0.55", theme.accent5],
      ["1", theme.accent2],
    ]) +
    `</defs>`;

  const css = scene(
    ["drift", "float", "glide", "breathe"],
    `.av rect{width:${cell}px;height:${cell}px}` + avatarFillCss(theme),
  );

  const body =
    `<g class="scene">` +
    defs +
    `<rect x="1" y="1" width="1278" height="298" rx="21" fill="url(#dots)"/>` +
    `<rect x="34" y="42" width="4" height="216" rx="2" fill="url(#hg)"/>` +
    loop(
      "glide",
      0.15,
      `<circle cx="66" cy="44" r="5" fill="${theme.accent4}"/>` +
        `<circle cx="84" cy="44" r="5" fill="${theme.accent3}"/>` +
        `<circle cx="102" cy="44" r="5" fill="${theme.accent}"/>`,
    ) +
    text(122, 48, "motaz@darawsha:~$ whoami", { size: 12, fill: theme.subtext }) +
    loop(
      "drift",
      0.1,
      text(62, 132, config.fullName, { size: 64, weight: 800, fill: "url(#hg)" }),
    ) +
    loop("float", 0.3, text(64, 178, config.role, { size: 20, weight: 600, fill: theme.text })) +
    loop("glide", 0.45, chips.join("")) +
    `<rect x="1054" y="60" width="180" height="180" rx="30" fill="${theme.tileBg}" stroke="${theme.tileBorder}" stroke-width="2"/>` +
    `<g class="av" transform="translate(${avatarX},${avatarY})">` +
    loop("float", 0.25, avatarRows.join("")) +
    `</g>` +
    loop("breathe", 0.5, `<circle cx="1044" cy="54" r="5" fill="${theme.accent2}"/>`) +
    loop("breathe", 0.7, `<circle cx="1238" cy="246" r="4" fill="${theme.accent3}"/>`) +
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
// About — 2x2 bento notes
// ---------------------------------------------------------------------------
export function aboutCard(theme, { config }) {
  const W = 1280;
  const H = 248;
  const rows = (config.about || []).slice(0, 4);
  const x0 = 32;
  const y0 = 64;
  const gap = 14;
  const tileW = (1216 - gap) / 2;
  const tileH = 70;

  const tiles = rows
    .map((entry, i) => {
      const x = x0 + (i % 2) * (tileW + gap);
      const y = y0 + Math.floor(i / 2) * (tileH + gap);
      const color = theme.seg[i % theme.seg.length];
      const content =
        `<rect width="${tileW}" height="${tileH}" rx="16" fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
        `<rect x="18" y="17" width="4" height="36" rx="2" fill="${color}"/>` +
        text(36, 29, entry.tag.toUpperCase(), { size: 11, weight: 800, fill: color, spacing: 1 }) +
        text(36, 52, entry.text, { size: 14, fill: theme.text });
      return `<g transform="translate(${x},${y})">${loop("drift", i * 0.18, content)}</g>`;
    })
    .join("");

  const css = scene(["drift"]);
  const body =
    `<g class="scene">` +
    sectionHeader(theme, 32, 1248, "ABOUT", "// notes") +
    tiles +
    `</g>`;

  return card("about", W, H, `About ${config.fullName} — ${rows.length} notes`, css, body);
}

// ---------------------------------------------------------------------------
// Stack — 4x4 rounded tool chips, one drifting row group each
// ---------------------------------------------------------------------------
export function stackCard(theme, { config, icons }) {
  const W = 1280;
  const H = 340;
  const tools = (config.stack || []).slice(0, 16);
  const x0 = 32;
  const y0 = 68;
  const chipW = 295;
  const chipH = 54;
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
      const color = theme.seg[i % theme.seg.length];
      chips.push(
        `<g transform="translate(${x},0)">` +
          `<rect width="${chipW}" height="${chipH}" rx="14" fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
          `<rect x="12" y="9" width="36" height="36" rx="11" fill="${theme.card}"/>` +
          icon(tool.slug, icons, 18, 15, 24, color) +
          text(60, 32, tool.label, { size: 13, weight: 600, fill: theme.text }) +
          `</g>`,
      );
    }
    rowSvg.push(
      `<g transform="translate(0,${y0 + row * (chipH + gapY)})">` +
        loop("glide", 0.05 + row * 0.2, chips.join("")) +
        `</g>`,
    );
  }

  const css = scene(["glide"]);
  const body =
    `<g class="scene">` +
    sectionHeader(theme, 32, 1248, "STACK", `${tools.length} tools`) +
    rowSvg.join("") +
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
// Stats — five coloured log-scale bars
// ---------------------------------------------------------------------------
export function statsCard(theme, { data }) {
  const W = 630;
  const H = 340;
  const stats = data.stats || {};
  const entries = [
    { label: "Commits", alt: "commits", value: Number(stats.commits) || 0 },
    { label: "PRs", alt: "pull requests", value: Number(stats.prs) || 0 },
    { label: "Issues", alt: "issues", value: Number(stats.issues) || 0 },
    { label: "Stars", alt: "stars", value: Number(stats.stars) || 0 },
    { label: "Repos", alt: "repos", value: Number(stats.repos) || 0 },
  ];
  const maxVal = Math.max(1, ...entries.map((e) => e.value));
  const trackW = 582;

  const rows = entries
    .map((entry, i) => {
      const color = theme.seg[i % theme.seg.length];
      const barW =
        entry.value > 0
          ? Math.max(16, (trackW * Math.log10(entry.value + 1)) / Math.log10(maxVal + 1))
          : 0;
      const content =
        text(24, 12, entry.label, { size: 12, weight: 600, fill: theme.subtext }) +
        text(606, 12, String(entry.value), { size: 14, weight: 800, fill: color, anchor: "end" }) +
        `<rect x="24" y="24" width="${trackW}" height="10" rx="5" fill="${theme.empty}"/>` +
        (barW > 0
          ? `<rect x="24" y="24" width="${fmt(barW)}" height="10" rx="5" fill="${color}"/>`
          : "");
      return `<g transform="translate(0,${74 + i * 50})">${loop("drift", i * 0.14, content)}</g>`;
    })
    .join("");

  const css = scene(["drift"]);
  const body =
    `<g class="scene">` +
    sectionHeader(theme, 24, 606, "STATS", "log scale") +
    rows +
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
// Languages — donut chart + coloured legend
// ---------------------------------------------------------------------------
function allocateItems(data) {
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
    item.color = i;
    item.percent = total ? (item.bytes / total) * 100 : 0;
  });
  return { items, total };
}

export function languagesCard(theme, { data }) {
  const W = 630;
  const H = 340;
  const { items, total } = allocateItems(data);
  const cx = 150;
  const cy = 184;
  const r = 76;
  const C = 2 * Math.PI * r;

  const rings = [`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.empty}" stroke-width="24"/>`];
  let offset = 0;
  for (const item of items) {
    const len = (item.percent / 100) * C;
    rings.push(
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.seg[item.color]}" stroke-width="24" ` +
        `stroke-dasharray="${fmt(len)} ${fmt(C - len)}" stroke-dashoffset="${fmt(-offset)}" ` +
        `transform="rotate(-90 ${cx} ${cy})"/>`,
    );
    offset += len;
  }

  const legend = [];
  if (items.length === 0) {
    legend.push(text(322, 120, "No language data yet", { size: 13, fill: theme.subtext }));
  } else {
    items.forEach((item, i) => {
      const y = 110 + i * 42;
      const color = theme.seg[item.color];
      const row =
        `<rect x="300" y="${y - 11}" width="12" height="12" rx="3" fill="${color}"/>` +
        text(322, y, item.name, { size: 14, weight: 700, fill: theme.text }) +
        text(606, y, `${item.percent.toFixed(1)}%`, { size: 13, weight: 800, fill: color, anchor: "end" }) +
        text(322, y + 16, formatBytes(item.bytes), { size: 11, fill: theme.subtext });
      legend.push(loop("drift", 0.08 + i * 0.12, row));
    });
  }

  const css = scene(["drift", "tilt", "breathe"]);
  const body =
    `<g class="scene">` +
    sectionHeader(theme, 24, 606, "LANGUAGES", "by bytes") +
    loop("tilt", 0.2, rings.join("")) +
    loop(
      "breathe",
      0.35,
      text(cx, 180, formatBytes(total), { size: 19, weight: 800, fill: theme.text, anchor: "middle" }) +
        text(cx, 197, "total", { size: 10, fill: theme.subtext, anchor: "middle" }),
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
// Activity — 52 weekly bars + five coloured total pills
// ---------------------------------------------------------------------------
export function streakCard(theme, { data }) {
  const W = 1280;
  const H = 340;
  const contrib = data.contributions || {};
  const stats = data.stats || {};
  const rawWeeks = Array.isArray(contrib.weeks) ? contrib.weeks : [];
  const weeks = rawWeeks.slice(-52).map((w) =>
    (Array.isArray(w.days) ? w.days : []).reduce((sum, day) => sum + (Number(day.count) || 0), 0),
  );
  while (weeks.length < 52) weeks.unshift(0);

  const maxWeek = Math.max(1, ...weeks);
  const x0 = 32;
  const areaW = 1216;
  const slot = areaW / 52;
  const barW = 14;
  const baselineY = 200;
  const maxH = 112;

  const barGroups = [];
  for (let g = 0; g < 4; g++) {
    const rects = [];
    for (let i = g * 13; i < g * 13 + 13; i++) {
      const count = weeks[i] || 0;
      const h = count > 0 ? Math.max(6, Math.round((count / maxWeek) * maxH)) : 4;
      const x = x0 + i * slot + (slot - barW) / 2;
      const cls = count <= 0 ? "fe" : count <= 1 ? "f2" : count <= 3 ? "f3" : "f4";
      rects.push(`<rect x="${fmt(x)}" y="${baselineY - h}" width="${barW}" height="${h}" rx="5" class="${cls}"/>`);
    }
    barGroups.push(loop("glide", g * 0.15, rects.join("")));
  }

  const total = Number(contrib.total) || 0;
  const pillData = [
    ["Contributions", String(total), theme.accent],
    ["Commits", String(Number(stats.commits) || 0), theme.accent5],
    ["Pull requests", String(Number(stats.prs) || 0), theme.accent2],
    ["Active days", String(Number(contrib.activeDays) || 0), theme.accent3],
    ["Longest streak", `${Number(contrib.longestStreak) || 0} days`, theme.accent4],
  ];
  const pillW = (1216 - 4 * 12) / 5;
  const pills = pillData
    .map(([label, value, color], i) => {
      const x = x0 + i * (pillW + 12);
      return (
        `<rect x="${fmt(x)}" y="232" width="${fmt(pillW)}" height="76" rx="18" fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
        text(x + 18, 260, label, { size: 11, weight: 600, fill: theme.subtext }) +
        text(x + 18, 290, value, { size: 24, weight: 800, fill: color })
      );
    })
    .join("");

  const css = scene(["glide", "drift"], `.sk rect{width:${barW}px}` + rampFillCss(theme));
  const body =
    `<g class="scene">` +
    sectionHeader(theme, 32, 1248, "ACTIVITY", "last 52 weeks") +
    `<g class="sk">${barGroups.join("")}</g>` +
    `<line x1="32" y1="${baselineY}" x2="1248" y2="${baselineY}" stroke="${theme.border}" stroke-width="1.5"/>` +
    loop("drift", 0.25, pills) +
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
  const H = 250;
  const projects = Array.isArray(data.projects) ? data.projects : [];
  return projects.slice(0, 4).map((project, i) => {
    const base = i * 0.12;
    const stars = Number(project.stars) || 0;
    const allLines = wrapText(project.description || "", 564, 13);
    const descLines = allLines.slice(0, 3);
    if (allLines.length > 3) descLines[2] = `${descLines[2].slice(0, -1)}…`;

    const defs = `<defs>${grad("pg", [["0", theme.accent], ["1", theme.accent2]])}</defs>`;
    const accentBar = loop(
      "float",
      0.05,
      `<rect x="22" y="26" width="5" height="198" rx="2.5" fill="url(#pg)"/>`,
    );

    const mainText =
      text(42, 54, project.name, { size: 22, weight: 800, fill: "url(#pg)" }) +
      descLines
        .map((line, li) => text(42, 90 + li * 20, line, { size: 13, fill: theme.subtext }))
        .join("");
    const mainGroup = loop("drift", base, mainText);

    const starText = String(stars);
    const starW = textWidth(starText, 13);
    const pillW = 32 + starW + 12;
    const pillX = 606 - pillW;
    const starSvg = loop(
      "tilt",
      base + 0.15,
      `<rect x="${fmt(pillX)}" y="28" width="${fmt(pillW)}" height="28" rx="14" fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
        `<g transform="translate(${fmt(pillX + 12)},35) scale(${fmt(14 / 24)})"><path d="${STAR_PATH}" fill="${theme.accent3}"/></g>` +
        text(pillX + 32, 47, starText, { size: 13, weight: 700, fill: theme.text }),
    );

    let tagX = 42;
    const tagParts = [];
    (project.tags || []).slice(0, 4).forEach((tag, ti) => {
      const w = Math.ceil(textWidth(tag, 11) + 22);
      if (tagX + w > 606) return;
      const color = theme.seg[ti % theme.seg.length];
      tagParts.push(
        `<g transform="translate(${fmt(tagX)},184)">` +
          `<rect width="${w}" height="28" rx="14" fill="${theme.tileBg}" stroke="${color}"/>` +
          text(w / 2, 18, tag, { size: 11, fill: theme.text, anchor: "middle" }) +
          `</g>`,
      );
      tagX += w + 8;
    });
    const tagsSvg = tagParts.length ? loop("glide", base + 0.3, tagParts.join("")) : "";

    const loops = tagParts.length ? ["float", "drift", "tilt", "glide"] : ["float", "drift", "tilt"];
    const css = scene(loops);

    const body = `<g class="scene">${defs}${accentBar}${mainGroup}${starSvg}${tagsSvg}</g>`;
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
// Links — 305-wide colour tiles with breathing icons
// ---------------------------------------------------------------------------
export function linkCards(theme, { config, icons }) {
  const W = 305;
  const H = 112;
  return (config.links || []).map((link, i) => {
    const color = theme.seg[i % theme.seg.length];
    const tile = loop(
      "breathe",
      i * 0.16,
      `<rect x="18" y="34" width="44" height="44" rx="14" fill="${color}"/>` +
        icon(link.slug, icons, 28, 44, 24, theme.card),
    );
    const label =
      text(78, 54, link.label, { size: 15, weight: 700, fill: theme.text }) +
      text(78, 76, link.value, { size: 12, fill: theme.subtext });
    const arrow = loop(
      "glide",
      i * 0.16 + 0.12,
      `<path d="M2 12L12 2M5 2h7v7" fill="none" stroke="${theme.subtext}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
    const css = scene(["breathe", "glide"]);
    const body =
      `<g class="scene">` +
      tile +
      label +
      `<g transform="translate(264,42)">${arrow}</g>` +
      `</g>`;
    return card(`link-${link.slug}`, W, H, `${link.label}: ${link.value}`, css, body);
  });
}

// ---------------------------------------------------------------------------
// Footer — 28 coloured blocks in 7 drifting groups + gradient signature
// ---------------------------------------------------------------------------
export function footerCard(theme, { config }) {
  const W = 1280;
  const H = 150;
  const startX = 94;
  const step = 40;
  const groups = [];
  for (let g = 0; g < 7; g++) {
    const rects = [];
    for (let j = 0; j < 4; j++) {
      const i = g * 4 + j;
      const color = theme.seg[i % theme.seg.length];
      rects.push(
        `<rect x="${startX + i * step}" y="26" width="12" height="12" rx="3" fill="${color}"/>`,
      );
    }
    groups.push(loop("float", g * 0.12, rects.join("")));
  }

  const defs = `<defs>${grad("fg", [["0", theme.accent], ["0.5", theme.accent5], ["1", theme.accent2]])}</defs>`;
  const css = scene(["float", "drift"]);
  const body =
    `<g class="scene">` +
    defs +
    groups.join("") +
    loop(
      "drift",
      0.25,
      text(640, 84, `${config.fullName} · ${config.site}`, {
        size: 18,
        weight: 800,
        fill: "url(#fg)",
        anchor: "middle",
      }),
    ) +
    loop(
      "float",
      0.4,
      text(640, 112, `${config.location} · ${config.role}`, {
        size: 12,
        fill: theme.subtext,
        anchor: "middle",
      }),
    ) +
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
