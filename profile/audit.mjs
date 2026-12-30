#!/usr/bin/env node
// Hard QA gates for the generated profile cards and README.
//   1. Text-overflow audit (JetBrains Mono advance = 0.6em)
//   2. XML validity via sharp
//   3. Empty-data edge: 0 repos -> 0 project cards, no projects section, no stale files
//   4. Motion audit: 12s infinite, non-negative delays, waves settle inside 14-82%
//   5. Data/README consistency + payload budget
// Set EXPECT_LIVE=1 to also assert the delivery-time live snapshot.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const PROFILE_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(PROFILE_DIR, "..");
const CARDS_DIR = path.join(ROOT, "profile", "cards");
const README_PATH = path.join(ROOT, "README.md");
const DATA_PATH = path.join(PROFILE_DIR, "data", "github.json");
const PAYLOAD_LIMIT = 800 * 1024;

const failures = [];
function fail(message) {
  failures.push(message);
}

function decodeEntities(value) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&");
}

function parseAttrs(source) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)="([^"]*)"/g;
  let match;
  while ((match = re.exec(source))) attrs[match[1]] = match[2];
  return attrs;
}

function attr(source, name) {
  const match = new RegExp(`\\b${name}="([^"]*)"`).exec(source);
  return match ? match[1] : null;
}

function textWidth(value, size, spacing) {
  const n = [...value].length;
  if (!n) return 0;
  return n * 0.6 * size + Math.max(0, n - 1) * spacing;
}

// ---------------------------------------------------------------------------
// Gate 1: text overflow
// ---------------------------------------------------------------------------
async function gateTextOverflow(files) {
  const issues = [];
  let checked = 0;
  let tightest = { slack: Infinity, file: "", value: "", endX: 0, limit: 0 };
  for (const file of files) {
    const svg = await fs.readFile(path.join(CARDS_DIR, file), "utf8");
    const root = /<svg\b([^>]*)>/.exec(svg);
    const W = Number(attr(root?.[1] || "", "width"));
    const limit = W - 16;
    const re = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
    let match;
    while ((match = re.exec(svg))) {
      const attrs = match[1];
      const value = decodeEntities(match[2].replace(/<[^>]+>/g, ""));
      const x = Number(attr(attrs, "x") ?? 0);
      const size = Number(attr(attrs, "font-size") ?? 16);
      const spacing = Number(attr(attrs, "letter-spacing") ?? 0);
      const anchor = attr(attrs, "text-anchor") || "start";
      const width = textWidth(value, size, spacing);
      const endX = anchor === "end" ? x : anchor === "middle" ? x + width / 2 : x + width;
      const slack = limit - endX;
      checked += 1;
      if (slack < tightest.slack) tightest = { slack, file, value, endX, limit };
      if (endX > limit + 1e-6) {
        issues.push(`${file}: "${value}" ends at x=${endX.toFixed(1)} > ${limit}`);
      }
    }
  }
  issues.forEach(fail);
  console.log(
    `Gate 1 text overflow: ${issues.length} issues (${checked} text nodes; tightest: ${tightest.file} ends at ${tightest.endX.toFixed(1)} / limit ${tightest.limit}, slack ${tightest.slack.toFixed(1)}px)`,
  );
}

// ---------------------------------------------------------------------------
// Gate 2: XML validity
// ---------------------------------------------------------------------------
async function gateXml(files) {
  const issues = [];
  for (const file of files) {
    try {
      const meta = await sharp(path.join(CARDS_DIR, file)).metadata();
      if (!meta.width || !meta.height) throw new Error("missing intrinsic size");
    } catch (error) {
      issues.push(`${file}: ${error.message}`);
    }
  }
  issues.forEach(fail);
  console.log(`Gate 2 XML validity: ${issues.length} failures (${files.length} SVGs parsed by sharp)`);
}

// ---------------------------------------------------------------------------
// Gate 3: empty-data edge
// ---------------------------------------------------------------------------
async function gateEmptyData(data) {
  const issues = [];
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "profile-empty-"));
  try {
    const emptyData = {
      ...data,
      stats: { commits: 0, prs: 0, issues: 0, stars: 0, repos: 0, followers: 0 },
      contributions: {
        ...(data.contributions || {}),
        total: 0,
        commits: 0,
        pullRequests: 0,
        issues: 0,
        reviews: 0,
        restricted: 0,
        activeDays: 0,
        currentStreak: 0,
        longestStreak: 0,
        weeks: [],
      },
      projects: [],
      languages: [],
    };
    const dataFile = path.join(tmp, "empty.json");
    await fs.writeFile(dataFile, JSON.stringify(emptyData, null, 2));
    const outRoot = path.join(tmp, "out");
    const staleDir = path.join(outRoot, "profile", "cards");
    await fs.mkdir(staleDir, { recursive: true });
    await fs.writeFile(path.join(staleDir, "project-stale-dark.svg"), "<svg/>");

    const result = spawnSync(process.execPath, [path.join(PROFILE_DIR, "render.mjs")], {
      env: { ...process.env, PROFILE_DATA_FILE: dataFile, PROFILE_OUT_ROOT: outRoot },
      encoding: "utf8",
    });
    if (result.status !== 0) {
      issues.push(`empty render exited ${result.status}: ${(result.stderr || result.stdout).trim().slice(0, 300)}`);
    } else {
      const cards = (await fs.readdir(staleDir)).filter((name) => name.endsWith(".svg")).sort();
      const projectCards = cards.filter((name) => name.startsWith("project-"));
      if (projectCards.length !== 0) issues.push(`expected 0 project cards, found ${projectCards.join(", ")}`);
      if (cards.includes("project-stale-dark.svg")) issues.push("stale project card survived rm -rf");
      if (cards.length !== 22) issues.push(`expected 22 empty-data cards, found ${cards.length}`);
      const readme = await fs.readFile(path.join(outRoot, "README.md"), "utf8");
      if (/Projects<\/h2>|##\s+Projects/i.test(readme)) issues.push("projects section still present in README");
      if (/project-/.test(readme)) issues.push("README still references project cards");
      if (!/no language data yet/i.test(readme)) issues.push("empty languages card alt text missing");
      console.log(`Gate 3 empty-data edge: ${issues.length} issues (${cards.length} cards, 0 project cards, projects section hidden, stale card removed)`);
    }
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
  issues.forEach(fail);
}

// ---------------------------------------------------------------------------
// Gate 4: motion audit
// ---------------------------------------------------------------------------
function parseDecls(block) {
  return block
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const idx = part.indexOf(":");
      return [part.slice(0, idx).trim(), part.slice(idx + 1).trim()];
    });
}

function stripAtRules(css, marker) {
  let out = css;
  let idx;
  while ((idx = out.indexOf(marker)) !== -1) {
    const open = out.indexOf("{", idx);
    if (open === -1) break;
    let depth = 1;
    let j = open + 1;
    while (j < out.length && depth > 0) {
      if (out[j] === "{") depth += 1;
      else if (out[j] === "}") depth -= 1;
      j += 1;
    }
    out = out.slice(0, idx) + out.slice(j);
  }
  return out;
}

function parseKeyframes(css) {
  const frames = new Map();
  let idx = 0;
  const marker = "@keyframes ";
  while ((idx = css.indexOf(marker, idx)) !== -1) {
    const head = /^@keyframes\s+([a-zA-Z0-9_-]+)\s*\{/.exec(css.slice(idx));
    if (!head) break;
    const name = head[1];
    const open = idx + head[0].length - 1;
    let depth = 1;
    let j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === "{") depth += 1;
      else if (css[j] === "}") depth -= 1;
      j += 1;
    }
    const block = css.slice(open + 1, j - 1);
    const map = new Map();
    const frameRe = /([^{}]+)\{([^{}]*)\}/g;
    let match;
    while ((match = frameRe.exec(block))) {
      const decls = parseDecls(match[2]);
      for (const part of match[1].split(",")) {
        const pct = Number(part.trim().replace("%", ""));
        if (Number.isNaN(pct)) continue;
        if (!map.has(pct)) map.set(pct, []);
        map.get(pct).push(...decls);
      }
    }
    frames.set(name, map);
    idx = j;
  }
  return frames;
}

function selectorMatches(selector, el, ancestors) {
  const parts = selector.trim().split(/\s+/);
  const matchesLeaf = (part, target) =>
    part.startsWith(".") ? target.classes.includes(part.slice(1)) : part === target.tag;
  if (parts.length === 1) return matchesLeaf(parts[0], el);
  if (parts.length === 2) {
    const [anc, leaf] = parts;
    if (!anc.startsWith(".")) return false;
    if (!ancestors.some((a) => a.classes.includes(anc.slice(1)))) return false;
    return matchesLeaf(leaf, el);
  }
  return false;
}

function scanAnimated(svg, rules) {
  const animated = [];
  const stack = [];
  const voidTags = new Set(["rect", "circle", "line", "path", "ellipse", "polygon", "polyline", "use", "stop", "image"]);
  const tagRe = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>/g;
  let match;
  while ((match = tagRe.exec(svg))) {
    const closing = match[1] === "/";
    const tag = match[2];
    if (tag === "style") continue;
    if (closing) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const attrs = parseAttrs(match[3] || "");
    const classes = (attrs.class || "").split(/\s+/).filter(Boolean);
    const el = { tag, classes };
    const style = attrs.style || "";
    const delayMatch = /--d:\s*(-?[0-9.]+)s/.exec(style);
    const matched = rules.filter(
      (rule) => rule.animationName !== "out" && rule.selectors.some((sel) => selectorMatches(sel, el, stack)),
    );
    if (delayMatch || matched.length > 0) {
      animated.push({ tag, classes, delay: delayMatch ? Number(delayMatch[1]) : null, matched });
    }
    const selfClosing = match[4] === "/" || voidTags.has(tag);
    if (!selfClosing) stack.push(el);
  }
  return animated;
}

async function gateMotion(files) {
  const issues = [];
  let totalAnimated = 0;
  let maxDelay = 0;
  let worstCompletion = { pct: 0, file: "" };
  let worstDelay = { delay: 0, file: "" };
  for (const file of files) {
    const svg = await fs.readFile(path.join(CARDS_DIR, file), "utf8");
    const styleMatch = /<style>([\s\S]*?)<\/style>/.exec(svg);
    if (!styleMatch) {
      issues.push(`${file}: missing <style>`);
      continue;
    }
    const css = styleMatch[1];
    if (
      !/@media \(prefers-reduced-motion: reduce\)\{[^}]*animation:none !important[^}]*opacity:1 !important[^}]*transform:none !important/.test(
        css,
      )
    ) {
      issues.push(`${file}: reduced-motion rule missing or incomplete`);
    }

    const keyframes = parseKeyframes(css);
    const out = keyframes.get("out");
    if (!out) {
      issues.push(`${file}: missing out keyframes`);
    } else {
      const opacityAt = (pct) => (out.get(pct) || []).find(([prop]) => prop === "opacity")?.[1];
      if (opacityAt(0) !== "0" || opacityAt(14) !== "0" || opacityAt(15) !== "1" || opacityAt(82) !== "1" || opacityAt(100) !== "0") {
        issues.push(`${file}: out keyframes do not match the 14-82% visible window`);
      }
    }

    // Performance + continuity checks on every keyframe set:
    //  - only transform/opacity/timing-function may animate
    //  - entrance settles by 40%
    //  - at least two visible idle keyframes keep the element moving until 82%
    const keyframeStats = new Map();
    const allowedProps = new Set(["transform", "opacity", "animation-timing-function"]);
    for (const [name, frames] of keyframes) {
      if (name === "out") continue;
      const props = new Set();
      for (const decls of frames.values()) for (const [prop] of decls) props.add(prop);
      const illegal = [...props].filter((prop) => !allowedProps.has(prop));
      if (illegal.length) {
        issues.push(`${file}: @keyframes ${name} animates non-composited properties (${illegal.join(",")})`);
      }
      if (!frames.has(14)) issues.push(`${file}: @keyframes ${name} does not start at 14%`);
      const pcts = [...frames.keys()];
      const enterPcts = pcts.filter((pct) => pct > 0 && pct <= 40);
      const enterEnd = enterPcts.length ? Math.max(...enterPcts) : null;
      if (enterEnd == null) {
        issues.push(`${file}: @keyframes ${name} has no entrance settle by 40%`);
        keyframeStats.set(name, { enterEnd: 40 });
        continue;
      }
      const restFrame = frames.get(enterEnd) || [];
      const restTransform = restFrame.find(([prop]) => prop === "transform")?.[1] ?? null;
      const restOpacity = restFrame.find(([prop]) => prop === "opacity")?.[1] ?? null;
      let idleMotions = 0;
      for (const [pct, decls] of frames) {
        if (pct <= 40 || pct >= 82) continue;
        const tr = decls.find(([prop]) => prop === "transform")?.[1];
        const op = decls.find(([prop]) => prop === "opacity")?.[1];
        if ((tr != null && tr !== restTransform) || (op != null && op !== restOpacity)) idleMotions += 1;
      }
      if (idleMotions < 2) {
        issues.push(`${file}: @keyframes ${name} holds static between 40% and 82% (${idleMotions} idle keyframes)`);
      }
      keyframeStats.set(name, { enterEnd });
    }

    const rulesCss = stripAtRules(stripAtRules(css, "@keyframes"), "@media");
    const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
    const rules = [];
    let ruleMatch;
    while ((ruleMatch = ruleRe.exec(rulesCss))) {
      const selectors = ruleMatch[1].split(",").map((s) => s.trim()).filter(Boolean);
      const decls = parseDecls(ruleMatch[2]);
      const anim = decls.find(([prop]) => prop === "animation")?.[1];
      const delayDecl = decls.find(([prop]) => prop === "animation-delay")?.[1];
      if (delayDecl != null) {
        if (/^-|(^|[\s,(])-\d/.test(delayDecl)) issues.push(`${file}: negative animation-delay (${delayDecl})`);
        if (/\+/.test(delayDecl)) issues.push(`${file}: untrimmed + in animation-delay (${delayDecl})`);
      }
      if (!anim) continue;
      const name = [...keyframes.keys()].find((key) => new RegExp(`(^|\\s)${key}(\\s|$)`).test(anim));
      if (!name) {
        issues.push(`${file}: animation "${anim}" has no matching @keyframes`);
        continue;
      }
      const duration = /(?:^|\s)([0-9.]+)s(?:\s|$)/.exec(anim)?.[1];
      if (duration !== "12") issues.push(`${file}: animation "${anim}" is not 12s`);
      if (!/\binfinite\b/.test(anim)) issues.push(`${file}: animation "${anim}" is not infinite`);
      rules.push({ selectors, animationName: name });
    }

    const animated = scanAnimated(svg, rules);
    totalAnimated += animated.length;
    if (animated.length === 0) issues.push(`${file}: no animated elements found`);
    if (animated.length > 140) {
      issues.push(`${file}: ${animated.length} animated elements exceeds the 140-element performance budget`);
    }
    const delays = new Set();
    for (const el of animated) {
      if (el.delay == null) {
        issues.push(`${file}: <${el.tag}> matches an animation rule but has no --d delay style`);
        continue;
      }
      delays.add(el.delay);
      if (el.delay < 0) issues.push(`${file}: negative delay ${el.delay}`);
      if (el.matched.length !== 1) {
        issues.push(`${file}: <${el.tag}> with delay ${el.delay}s matched ${el.matched.length} animation rules`);
        continue;
      }
      const animName = el.matched[0].animationName;
      const stats = keyframeStats.get(animName);
      if (!stats) {
        issues.push(`${file}: <${el.tag}> uses ${animName} with no keyframe stats`);
        continue;
      }
      const completion = (el.delay / 12) * 100 + stats.enterEnd;
      if (completion > 82 + 1e-6) {
        issues.push(
          `${file}: wave completes at ${completion.toFixed(2)}% (>82%) for delay ${el.delay}s in ${animName}`,
        );
      }
      if (el.delay > 1.6 + 1e-9) {
        issues.push(
          `${file}: delay ${el.delay}s exceeds 1.6s (restart would happen while the scene is visible) in ${animName}`,
        );
      }
      if (completion > worstCompletion.pct) worstCompletion = { pct: completion, file };
      if (el.delay > maxDelay) maxDelay = el.delay;
      if (el.delay > worstDelay.delay) worstDelay = { delay: el.delay, file };
    }
    if (delays.size < 2) issues.push(`${file}: stagger missing (only ${delays.size} distinct delay)`);
  }
  if (totalAnimated > 900) {
    issues.push(`total animated elements ${totalAnimated} exceeds the 900-element performance budget`);
  }
  issues.forEach(fail);
  console.log(
    `Gate 4 motion audit: ${issues.length} issues (${files.length} SVGs, ${totalAnimated} animated elements, budget 900; all 12s infinite, transform/opacity only; continuous idle motion in every keyframe; max delay ${maxDelay.toFixed(3)}s in ${worstDelay.file} <= 1.6s; latest entrance ${worstCompletion.pct.toFixed(2)}% <= 82% in ${worstCompletion.file})`,
  );
}

// ---------------------------------------------------------------------------
// Gate 5: data/README consistency + payload budget
// ---------------------------------------------------------------------------
async function gateConsistency(data, config, files) {
  const issues = [];
  const readme = await fs.readFile(README_PATH, "utf8");
  const projects = Array.isArray(data.projects) ? data.projects : [];
  if (projects.length > 4) issues.push(`data has ${projects.length} projects (max 4)`);

  const refs = new Set();
  for (const match of readme.matchAll(/(?:srcset|src)="(profile\/cards\/[^"]+)"/g)) {
    const rel = match[1];
    refs.add(path.basename(rel));
    const exists = await fs
      .access(path.join(ROOT, rel))
      .then(() => true)
      .catch(() => false);
    if (!exists) issues.push(`README references missing card ${rel}`);
  }
  const cardSet = new Set(files);
  for (const file of files) if (!refs.has(file)) issues.push(`orphan card not referenced by README: ${file}`);
  for (const ref of refs) if (!cardSet.has(ref)) issues.push(`README references card not on disk: ${ref}`);

  const pictures = (readme.match(/<picture>/g) || []).length;
  const sources = (readme.match(/<source media="\(prefers-color-scheme: dark\)"/g) || []).length;
  const imgs = (readme.match(/<img /g) || []).length;
  if (pictures !== sources || pictures !== imgs) {
    issues.push(`README picture/source/img mismatch: ${pictures}/${sources}/${imgs}`);
  }
  const expectedPictures = 7 + projects.length + (config.links || []).length;
  if (pictures !== expectedPictures) issues.push(`expected ${expectedPictures} pictures, found ${pictures}`);

  const projectFiles = files.filter((file) => file.startsWith("project-"));
  if (projectFiles.length !== projects.length * 2) {
    issues.push(`project card count ${projectFiles.length} != ${projects.length * 2}`);
  }
  for (const project of projects) {
    const slug = String(project.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!refs.has(`project-${slug}-dark.svg`) || !refs.has(`project-${slug}-light.svg`)) {
      issues.push(`project ${project.name} is not referenced in README`);
    }
  }
  if (projects.length === 0) {
    if (/Projects<\/h2>|##\s+Projects/i.test(readme)) issues.push("projects section present with zero projects");
  } else if (!/<h2 align="center">Projects<\/h2>/.test(readme)) {
    issues.push("projects section heading missing");
  }

  for (let i = 1; i < projects.length; i++) {
    const prev = projects[i - 1];
    const curr = projects[i];
    if (
      prev.stars < curr.stars ||
      (prev.stars === curr.stars && new Date(prev.pushedAt || 0) < new Date(curr.pushedAt || 0))
    ) {
      issues.push(`projects not sorted by stars then recency at index ${i}`);
    }
  }

  const totalBytes = (
    await Promise.all(files.map(async (file) => (await fs.stat(path.join(CARDS_DIR, file))).size))
  ).reduce((a, b) => a + b, 0);
  if (totalBytes >= PAYLOAD_LIMIT) {
    issues.push(`cards payload ${(totalBytes / 1024).toFixed(1)} KB exceeds ${(PAYLOAD_LIMIT / 1024).toFixed(0)} KB`);
  }

  if (process.env.EXPECT_LIVE === "1") {
    const { stats, contributions } = data;
    if (stats.commits < 40 || stats.commits > 65) issues.push(`live commits ${stats.commits} not ≈51`);
    if (contributions.total < 120 || contributions.total > 170) issues.push(`live contributions ${contributions.total} not ≈142`);
    for (const name of ["discord-vr-status", "colabridge"]) {
      if (!projects.some((p) => p.name === name)) issues.push(`live open project ${name} missing`);
    }
  }

  issues.forEach(fail);
  console.log(
    `Gate 5 consistency: ${issues.length} issues (${pictures} pictures, ${projects.length} projects, ${files.length} SVGs, payload ${(totalBytes / 1024).toFixed(1)} KB / 800 KB)`,
  );
  console.log(
    `Live snapshot: commits=${data.stats?.commits} contributions=${data.contributions?.total} prs=${data.stats?.prs} issues=${data.stats?.issues} stars=${data.stats?.stars} repos=${data.stats?.repos} projects=${projects.map((p) => p.name).join(",") || "(none)"} fetchedAt=${data.fetchedAt}`,
  );
}

async function main() {
  const files = (await fs.readdir(CARDS_DIR)).filter((file) => file.endsWith(".svg")).sort();
  if (files.length === 0) throw new Error("No SVGs found in profile/cards; run npm run render first");
  const data = JSON.parse(await fs.readFile(DATA_PATH, "utf8"));
  const config = JSON.parse(await fs.readFile(path.join(PROFILE_DIR, "config.json"), "utf8"));

  await gateTextOverflow(files);
  await gateXml(files);
  await gateEmptyData(data);
  await gateMotion(files);
  await gateConsistency(data, config, files);

  if (failures.length) {
    console.error(`\nAUDIT FAILED (${failures.length} issues):`);
    for (const issue of failures) console.error(`  - ${issue}`);
    process.exit(1);
  }
  console.log("\nAll QA gates passed.");
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
