import { createHash } from "node:crypto";
import { EASE } from "./theme.mjs";
import { escText, fmt, sec, text, textWidth, wrapText } from "./svg.mjs";

// ---------------------------------------------------------------------------
// Motion. Cards are visible from the first frame: no entrance fade and no
// fade-out. Every animated group runs a seamless 12s infinite transform loop,
// starting at frame 0 via a negative phase offset, and never touches opacity,
// so nothing waits and nothing hides or resets.
const K = {
  bob: `@keyframes bob{0%{transform:translateY(0);animation-timing-function:${EASE.momentum}}25%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}50%{transform:translateY(0);animation-timing-function:${EASE.momentum}}75%{transform:translateY(-5px);animation-timing-function:${EASE.gravity}}100%{transform:translateY(0)}}`,
  bobS: `@keyframes bobS{0%{transform:translateY(0);animation-timing-function:${EASE.momentum}}25%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}50%{transform:translateY(0);animation-timing-function:${EASE.momentum}}75%{transform:translateY(-3px);animation-timing-function:${EASE.gravity}}100%{transform:translateY(0)}}`,
  sway: `@keyframes sway{0%{transform:translateX(0);animation-timing-function:${EASE.gravity}}25%{transform:translateX(4px);animation-timing-function:${EASE.spring}}50%{transform:translateX(0);animation-timing-function:${EASE.gravity}}75%{transform:translateX(4px);animation-timing-function:${EASE.spring}}100%{transform:translateX(0)}}`,
  swayS: `@keyframes swayS{0%{transform:translateX(0);animation-timing-function:${EASE.gravity}}25%{transform:translateX(2.5px);animation-timing-function:${EASE.spring}}50%{transform:translateX(0);animation-timing-function:${EASE.gravity}}75%{transform:translateX(2.5px);animation-timing-function:${EASE.spring}}100%{transform:translateX(0)}}`,
  spin: `@keyframes spin{0%{transform:rotate(0);animation-timing-function:${EASE.gravity}}25%{transform:rotate(14deg);animation-timing-function:${EASE.spring}}50%{transform:rotate(0);animation-timing-function:${EASE.gravity}}75%{transform:rotate(-14deg);animation-timing-function:${EASE.spring}}100%{transform:rotate(0)}}`,
};

const LOOP_RULE = {
  bob: `.bob{animation:bob 12s infinite;animation-delay:var(--l,0s)}`,
  bobS: `.bobS{animation:bobS 12s infinite;animation-delay:var(--l,0s)}`,
  sway: `.sway{animation:sway 12s infinite;animation-delay:var(--l,0s)}`,
  swayS: `.swayS{animation:swayS 12s infinite;animation-delay:var(--l,0s)}`,
  spin: `.spin{transform-box:fill-box;transform-origin:center;animation:spin 12s infinite;animation-delay:var(--l,0s)}`,
};

function scene(loops, css = "") {
  const unique = [...new Set(loops)];
  const rules = unique.map((name) => LOOP_RULE[name]).join("");
  const keyframes = unique.map((name) => K[name]).join("");
  return `${rules}${css}${keyframes}`;
}

// A single group with a negative phase offset: motion begins immediately and
// is already staggered against its neighbours, with no wrapper or delay wait.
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

// Fill colours live in tiny shared classes so thousands of pixel cells do not
// repeat hex values in attributes.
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

  // The dense 40x40 avatar stays static: it is the heaviest raster region, so
  // keeping it out of the animation loop avoids repainting 1,600 cells.
  const avatarRows = [];
  for (let y = 0; y < 40; y++) {
    const cells = [];
    for (let x = 0; x < 40; x++) {
      cells.push(`<rect x="${x * cell}" class="a${avatar[y][x]}"/>`);
    }
    avatarRows.push(`<g transform="translate(0,${y * cell})">${cells.join("")}</g>`);
  }

  const pixelName = config.fullName.trim().split(/\s+/)[0].toUpperCase();
  for (const ch of pixelName) {
    if (!PIXEL_FONT[ch]) throw new Error(`No 5x7 pixel glyph for "${ch}" in "${pixelName}"`);
  }
  const nameX = 292;
  const nameY = 44;
  const nameCell = 16;
  const nameStep = 19;
  // One bob per pixel letter: 5 lightweight groups instead of ~100 cells.
  const nameLetters = [...pixelName]
    .map((ch, li) => {
      const cells = [];
      for (let r = 0; r < 7; r++) {
        const glyph = PIXEL_FONT[ch][r];
        for (let c = 0; c < 5; c++) {
          if (glyph[c] !== "1") continue;
          cells.push(`<rect x="${c * nameStep}" y="${r * nameStep}"/>`);
        }
      }
      return loop(
        "bob",
        li * 0.18,
        `<g transform="translate(${li * 6 * nameStep},0)">${cells.join("")}</g>`,
      );
    })
    .join("");

  const css = scene(
    ["bob", "bobS", "sway"],
    `.av rect{width:${cell}px;height:${cell}px}` +
      `.nm rect{width:${nameCell}px;height:${nameCell}px;rx:2px;fill:${theme.accent}}` +
      avatarFillCss(theme),
  );

  const body =
    `<g class="scene">` +
    `<g class="av" transform="translate(${avatarX},${avatarY})">${avatarRows.join("")}</g>` +
    `<g class="nm" transform="translate(${nameX},${nameY})">${nameLetters}</g>` +
    loop("sway", 0.3, text(nameX, 212, config.role, { size: 22, weight: 700, fill: theme.accent })) +
    loop(
      "bobS",
      0.45,
      text(nameX, 246, `${config.location} · ${config.site}`, { size: 15, fill: theme.subtext }),
    ) +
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
      const content =
        `<g transform="translate(0,${y})">` +
        `<circle cx="38" cy="-4" r="4" fill="${i === 0 ? theme.accent : theme.subtext}"/>` +
        text(58, 0, hash, { size: 13, weight: 700, fill: theme.accent }) +
        text(128, 0, entry.tag, { size: 12, fill: theme.subtext }) +
        text(200, 0, entry.text, { size: 15, fill: theme.text }) +
        `</g>`;
      return loop("sway", i * 0.16, content);
    })
    .join("");

  const css = scene(["sway"]);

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
      const content =
        `<g class="st" transform="translate(${x},${y})">` +
        `<rect fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
        icon(tool.slug, icons, 58, 16, 28, theme.accent) +
        text(72, 72, tool.label, { size: 12, weight: 500, fill: theme.text, anchor: "middle" }) +
        `</g>`;
      return loop("bob", i * 0.07, content);
    })
    .join("");

  const css = scene(["bob"], `.st rect{width:${tileW}px;height:${tileH}px;rx:12px}`);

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
      // b = 0 is the bottom block: the tower is one animated group, so five
      // groups replace up to nineteen block animations.
      for (let b = 0; b < n; b++) {
        const y = -(b + 1) * blockH - b * blockGap;
        blocks.push(`<rect y="${y}" class="f${colorIdx}"/>`);
      }
      const tower = `<g class="sb" transform="translate(${fmt(tx)},${baselineY})">${blocks.join("")}</g>`;
      return (
        loop("bobS", i * 0.16, tower) +
        text(center, 282, String(entry.value), { size: 22, weight: 700, fill: theme.accent, anchor: "middle" }) +
        text(center, 304, entry.label, { size: 12, fill: theme.subtext, anchor: "middle" })
      );
    })
    .join("");

  const css = scene(
    ["bobS"],
    `.sb rect{width:${towerW}px;height:${blockH}px;rx:3px}` + rampFillCss(theme),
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

  // One ripple group per grid row: 10 light groups instead of 100 cells.
  const cells = allocateCells(items, total);
  const gridRows = [];
  for (let r = 0; r < 10; r++) {
    const rects = [];
    for (let c = 0; c < 10; c++) {
      const idx = r * 10 + c;
      const cls = cells[idx] == null ? "fe" : `f${items[cells[idx]].colorIndex}`;
      rects.push(`<rect x="${c * 28}" class="${cls}"/>`);
    }
    gridRows.push(
      loop("bobS", r * 0.1, `<g transform="translate(0,${r * 28})">${rects.join("")}</g>`),
    );
  }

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
    ["bobS"],
    `.lg rect{width:24px;height:24px;rx:4px}` + rampFillCss(theme),
  );

  const body =
    `<g class="scene">` +
    text(24, 42, "LANGUAGES", { size: 12, weight: 700, fill: theme.subtext, spacing: 2 }) +
    text(606, 42, "by bytes", { size: 11, fill: theme.subtext, anchor: "end" }) +
    `<g class="lg" transform="translate(24,68)">${gridRows.join("")}</g>` +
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

  // One group per weekday row: 7 ripple groups instead of 364 cells.
  const rowSvg = [];
  for (let r = 0; r < 7; r++) {
    const rects = [];
    for (let c = 0; c < 52; c++) {
      const days = weeks[c];
      const day = days.find((d) => d.weekday === r) || days[r];
      const count = day ? Number(day.count) || 0 : 0;
      let cls;
      if (count <= 0) cls = "fe";
      else if (count === 1) cls = "f1";
      else if (count === 2) cls = "f2";
      else if (count === 3) cls = "f3";
      else cls = "f4";
      rects.push(`<rect x="${c * 18}" class="${cls}"/>`);
    }
    rowSvg.push(
      loop("bobS", r * 0.12, `<g transform="translate(0,${r * 18})">${rects.join("")}</g>`),
    );
  }

  const monthLabels = [];
  let prevMonth = -1;
  for (let c = 0; c < 52; c++) {
    const days = weeks[c];
    if (days.length > 0) {
      const first = days[0];
      const month = Number(String(first.date).slice(5, 7)) - 1;
      if (month >= 0 && month < 12 && month !== prevMonth) {
        monthLabels.push(text(64 + c * 18, 84, MONTHS[month], { size: 10, fill: theme.subtext }));
        prevMonth = month;
      }
    }
  }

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
        text(1040, y, label, { size: 12, fill: theme.subtext }) +
        text(1248, y, String(value), { size: 12, weight: 700, fill: theme.text, anchor: "end" })
      );
    })
    .join("");

  const css = scene(
    ["bob", "bobS", "sway"],
    `.sk rect{width:14px;height:14px;rx:3px}` + rampFillCss(theme),
  );

  const body =
    `<g class="scene">` +
    text(32, 42, "STREAK", { size: 12, weight: 700, fill: theme.subtext, spacing: 2 }) +
    text(996, 42, "last 52 weeks", { size: 11, fill: theme.subtext, anchor: "end" }) +
    monthLabels.join("") +
    weekdayLabels.join("") +
    `<g class="sk" transform="translate(64,96)">${rowSvg.join("")}</g>` +
    `<line x1="1018" y1="64" x2="1018" y2="252" stroke="${theme.border}"/>` +
    loop(
      "bob",
      0.25,
      text(1040, 116, String(total), { size: 56, weight: 700, fill: theme.accent }) +
        text(1040, 138, "contributions", { size: 12, fill: theme.subtext }),
    ) +
    loop("sway", 0.4, totalsSvg) +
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
    const base = i * 0.12;
    const stars = Number(project.stars) || 0;
    const allLines = wrapText(project.description || "", 582, 13);
    const descLines = allLines.slice(0, 3);
    if (allLines.length > 3) descLines[2] = `${descLines[2].slice(0, -1)}…`;

    const starText = String(stars);
    const starW = textWidth(starText, 13);
    const starX = 606 - starW - 17;

    const mainText =
      text(24, 48, project.name, { size: 22, weight: 700, fill: theme.accent }) +
      text(606, 46, starText, { size: 13, weight: 700, fill: theme.text, anchor: "end" }) +
      descLines
        .map((line, li) => text(24, 86 + li * 20, line, { size: 13, fill: theme.subtext }))
        .join("");
    const mainGroup = loop("sway", base, mainText);

    const starSvg =
      `<g transform="translate(${fmt(starX)},34)">` +
      loop(
        "spin",
        base + 0.15,
        `<g transform="scale(${fmt(14 / 24)})"><path d="${STAR_PATH}" fill="${theme.subtext}"/></g>`,
      ) +
      `</g>`;

    let tagX = 24;
    const tagParts = [];
    (project.tags || []).slice(0, 4).forEach((tag) => {
      const w = textWidth(tag, 11) + 20;
      if (tagX + w > 606) return;
      const x = tagX;
      tagX += w + 8;
      tagParts.push(
        `<g transform="translate(${fmt(x)},176)">` +
          `<rect width="${fmt(w)}" height="26" rx="13" fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
          text(w / 2, 17, tag, { size: 11, fill: theme.text, anchor: "middle" }) +
          `</g>`,
      );
    });
    const tagsSvg = tagParts.length ? loop("bobS", base + 0.3, tagParts.join("")) : "";

    const loops = tagParts.length ? ["sway", "spin", "bobS"] : ["sway", "spin"];
    const css = scene(loops);

    const body = `<g class="scene">${mainGroup}${starSvg}${tagsSvg}</g>`;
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
// Links — 305-wide cards, sequential phase across cards
// ---------------------------------------------------------------------------
export function linkCards(theme, { config, icons }) {
  const W = 305;
  const H = 104;
  return (config.links || []).map((link, i) => {
    const tile =
      `<g transform="translate(18,28)">` +
      `<rect class="lk" fill="${theme.tileBg}" stroke="${theme.tileBorder}"/>` +
      icon(link.slug, icons, 11, 11, 26, theme.accent) +
      `</g>`;
    const content = loop(
      "bob",
      i * 0.18,
      tile +
        text(80, 49, link.label, { size: 15, weight: 700, fill: theme.accent }) +
        text(80, 71, link.value, { size: 12, fill: theme.subtext }),
    );
    const arrow =
      `<g transform="translate(266,36)">` +
      loop(
        "swayS",
        i * 0.18 + 0.12,
        `<path d="M3 13L13 3M6 3h7v7" fill="none" stroke="${theme.subtext}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
      ) +
      `</g>`;
    const css = scene(["bob", "swayS"], `.lk{width:48px;height:48px;rx:12px}`);
    const body = `<g class="scene">${content}${arrow}</g>`;
    return card(`link-${link.slug}`, W, H, `${link.label}: ${link.value}`, css, body);
  });
}

// ---------------------------------------------------------------------------
// Footer — 40 blocks as 8 wave groups
// ---------------------------------------------------------------------------
export function footerCard(theme, { config }) {
  const W = 1280;
  const H = 150;
  const n = 40;
  const groups = [];
  for (let g = 0; g < 8; g++) {
    const rects = [];
    for (let j = 0; j < 5; j++) {
      const i = g * 5 + j;
      const wave = Math.round(2 * Math.sin((i / (n - 1)) * Math.PI));
      const colorIdx = 2 + Math.min(2, Math.max(0, wave));
      rects.push(`<rect x="${j * 30}" class="f${colorIdx}"/>`);
    }
    groups.push(
      loop(
        "bob",
        g * 0.14,
        `<g transform="translate(${g * 5 * 30},0)">${rects.join("")}</g>`,
      ),
    );
  }

  const css = scene(
    ["bob", "bobS", "swayS"],
    `.ft rect{width:16px;height:16px;rx:3px}` + rampFillCss(theme),
  );

  const body =
    `<g class="scene">` +
    `<g class="ft" transform="translate(47,32)">${groups.join("")}</g>` +
    loop(
      "swayS",
      0.3,
      text(640, 98, `${config.fullName} · ${config.site}`, { size: 18, weight: 700, fill: theme.accent, anchor: "middle" }),
    ) +
    loop(
      "bobS",
      0.45,
      text(640, 124, `${config.location} · ${config.role}`, { size: 12, fill: theme.subtext, anchor: "middle" }),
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
