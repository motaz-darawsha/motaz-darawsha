#!/usr/bin/env node
// Fetches live GitHub data for the profile cards and writes profile/data/github.json.
// Requires GITHUB_TOKEN (or GH_TOKEN) with read access to the public GraphQL API.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROFILE_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(PROFILE_DIR, "..");
const CONFIG_PATH = path.join(PROFILE_DIR, "config.json");
const DATA_PATH = path.join(PROFILE_DIR, "data", "github.json");

const QUERY = `
query Profile($login: String!) {
  user(login: $login) {
    login
    name
    bio
    location
    websiteUrl
    avatarUrl
    followers { totalCount }
    repositories(
      first: 100
      privacy: PUBLIC
      isFork: false
      ownerAffiliations: OWNER
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        description
        url
        homepageUrl
        stargazerCount
        forkCount
        isArchived
        isFork
        pushedAt
        createdAt
        updatedAt
        primaryLanguage { name }
        repositoryTopics(first: 20) { nodes { topic { name } } }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name } }
        }
      }
    }
    pullRequests(first: 1) { totalCount }
    issues(first: 1) { totalCount }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount weekday }
        }
      }
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      restrictedContributionsCount
    }
  }
}`;

function computeStreaks(days) {
  const ordered = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0;
  let run = 0;
  for (const day of ordered) {
    if (day.count > 0) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }
  // Current streak: count back from the most recent day, allowing today to be 0.
  let i = ordered.length - 1;
  if (i >= 0 && ordered[i].count === 0) i -= 1;
  let current = 0;
  while (i >= 0 && ordered[i].count > 0) {
    current += 1;
    i -= 1;
  }
  return { longest, current };
}

function deriveTags(language, topics) {
  const tags = [];
  for (const raw of [language, ...topics]) {
    if (!raw) continue;
    const value = String(raw).trim();
    if (!value || value.length > 14) continue;
    if (!tags.includes(value)) tags.push(value);
    if (tags.length === 4) break;
  }
  return tags;
}

async function downloadAvatar(url, target) {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "motaz-darawsha-profile-readme" },
    });
    if (!response.ok) throw new Error(`avatar request failed with HTTP ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length === 0) throw new Error("avatar response was empty");
    let current = null;
    try {
      current = await fs.readFile(target);
    } catch {
      current = null;
    }
    if (current && current.equals(buffer)) {
      console.log(`avatar unchanged (${buffer.length} bytes)`);
    } else {
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, buffer);
      console.log(`avatar saved (${buffer.length} bytes) -> ${path.relative(ROOT, target)}`);
    }
  } catch (error) {
    const exists = await fs
      .access(target)
      .then(() => true)
      .catch(() => false);
    if (!exists) throw new Error(`Could not download avatar and no local copy exists: ${error.message}`);
    console.warn(`avatar download failed (${error.message}); keeping existing ${path.relative(ROOT, target)}`);
  }
}

async function main() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) {
    throw new Error("GITHUB_TOKEN (or GH_TOKEN) is required to query the GitHub GraphQL API");
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
  const login = config.username;

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "motaz-darawsha-profile-readme",
    },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub GraphQL HTTP ${response.status}: ${body.slice(0, 400)}`);
  }
  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
  }
  const user = payload.data?.user;
  if (!user) throw new Error(`GitHub user "${login}" was not found`);

  const publicRepos = (user.repositories?.nodes || []).filter((repo) => repo && !repo.isFork);
  const projectRepos = publicRepos
    .filter((repo) => repo.name.toLowerCase() !== login.toLowerCase() && !repo.isArchived)
    .sort(
      (a, b) =>
        b.stargazerCount - a.stargazerCount ||
        new Date(b.pushedAt || 0) - new Date(a.pushedAt || 0) ||
        a.name.localeCompare(b.name),
    );

  const projects = projectRepos.slice(0, 4).map((repo) => {
    const languages = (repo.languages?.edges || [])
      .map((edge) => ({ name: edge.node.name, bytes: Number(edge.size) || 0 }))
      .filter((entry) => entry.bytes > 0)
      .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));
    const language = repo.primaryLanguage?.name || languages[0]?.name || null;
    const topics = (repo.repositoryTopics?.nodes || []).map((node) => node.topic.name);
    return {
      name: repo.name,
      description: repo.description || "",
      url: repo.url,
      homepage: repo.homepageUrl || null,
      stars: repo.stargazerCount,
      forks: repo.forkCount,
      language,
      pushedAt: repo.pushedAt,
      createdAt: repo.createdAt,
      topics,
      tags: deriveTags(language, topics),
      languages,
    };
  });

  // Aggregate language bytes across all public, non-fork repositories.
  const languageTotals = new Map();
  for (const repo of publicRepos) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node.name;
      languageTotals.set(name, (languageTotals.get(name) || 0) + (Number(edge.size) || 0));
    }
  }
  const languageSum = [...languageTotals.values()].reduce((a, b) => a + b, 0);
  const languages = [...languageTotals.entries()]
    .map(([name, bytes]) => ({
      name,
      bytes,
      percent: languageSum ? Math.round((bytes / languageSum) * 1000) / 10 : 0,
    }))
    .filter((entry) => entry.bytes > 0)
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));

  const calendar = user.contributionsCollection?.contributionCalendar || { weeks: [], totalContributions: 0 };
  const weeks = (calendar.weeks || []).map((week) => ({
    days: (week.contributionDays || []).map((day) => ({
      date: day.date,
      count: day.contributionCount,
      weekday: day.weekday,
    })),
  }));
  const allDays = weeks.flatMap((week) => week.days);
  const streaks = computeStreaks(allDays);

  const data = {
    fetchedAt: new Date().toISOString(),
    profile: {
      login: user.login,
      name: user.name || config.fullName,
      bio: user.bio || "",
      location: user.location || "",
      websiteUrl: user.websiteUrl || "",
      avatarUrl: user.avatarUrl || config.avatarUrl,
      followers: user.followers?.totalCount || 0,
    },
    stats: {
      commits: user.contributionsCollection?.totalCommitContributions || 0,
      prs: user.pullRequests?.totalCount || 0,
      issues: user.issues?.totalCount || 0,
      stars: publicRepos.reduce((sum, repo) => sum + (repo.stargazerCount || 0), 0),
      repos: publicRepos.length,
      followers: user.followers?.totalCount || 0,
    },
    contributions: {
      total: calendar.totalContributions || 0,
      commits: user.contributionsCollection?.totalCommitContributions || 0,
      pullRequests: user.contributionsCollection?.totalPullRequestContributions || 0,
      issues: user.contributionsCollection?.totalIssueContributions || 0,
      reviews: user.contributionsCollection?.totalPullRequestReviewContributions || 0,
      restricted: user.contributionsCollection?.restrictedContributionsCount || 0,
      activeDays: allDays.filter((day) => day.count > 0).length,
      currentStreak: streaks.current,
      longestStreak: streaks.longest,
      weeks,
    },
    projects,
    languages,
  };

  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
  await fs.writeFile(DATA_PATH, `${JSON.stringify(data, null, 2)}\n`);

  await downloadAvatar(config.avatarUrl || user.avatarUrl, path.join(ROOT, config.avatarFile || "profile/avatar.jpg"));

  console.log(
    [
      `fetched ${user.login}`,
      `commits=${data.stats.commits}`,
      `contributions=${data.contributions.total}`,
      `prs=${data.stats.prs}`,
      `issues=${data.stats.issues}`,
      `stars=${data.stats.stars}`,
      `repos=${data.stats.repos}`,
      `openProjects=${projects.map((p) => p.name).join(",") || "(none)"}`,
    ].join(" "),
  );
  console.log(`wrote ${path.relative(ROOT, DATA_PATH)}`);
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
