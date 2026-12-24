#!/usr/bin/env node
/**
 * SpecBrain — Zero-Dependency Global Auto-Installer & Harness Wiring CLI.
 * Copies SpecBrain to `~/.agents/specbrain` (preserving `specbrain.local.json`) and
 * auto-wires Global Skill, Rule Anchor, and Deterministic Lifecycle Hooks across
 * detected local AI harnesses (Antigravity, Claude Code, Codex CLI).
 *
 * Usage: node engine/brain-install.mjs [--target dir] [--home dir] [--uninstall] [--status] [--dry-run]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE_ROOT = path.resolve(__dirname, '..');
const ANCHOR_START = '<!-- specbrain:start -->';
const ANCHOR_END = '<!-- specbrain:end -->';

function parseArgs(argv) {
  const opts = { home: os.homedir(), target: null, uninstall: false, status: false, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--home' && argv[i + 1]) opts.home = path.resolve(argv[++i]);
    else if (a === '--target' && argv[i + 1]) opts.target = path.resolve(argv[++i]);
    else if (a === '--uninstall') opts.uninstall = true;
    else if (a === '--status') opts.status = true;
    else if (a === '--dry-run') opts.dryRun = true;
  }
  opts.target = opts.target || path.join(opts.home, '.agents', 'specbrain');
  return opts;
}

function copyTreeSkip(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === '.specbrain-cache') continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.name === 'specbrain.local.json' && fs.existsSync(d)) continue;
    if (entry.isDirectory()) copyTreeSkip(s, d);
    else if (entry.isFile()) { fs.copyFileSync(s, d); fs.chmodSync(d, fs.statSync(s).mode); }
  }
}

function buildGlobalSkillMd(targetRoot, nodeBin) {
  const cli = `${nodeBin} ${path.join(targetRoot, 'engine', 'brain-cli.mjs')}`;
  return `---
name: specbrain
description: SpecBrain — Cross-Project Engineering Second Brain, Context Compiler, 3-Axis Modularity Analyzer & Mistake Immunity Hub (installed globally at ${targetRoot}). Auto-active via lifecycle hooks; invoke CLI before planning/multi-file edits/bugfixes for premortem, scope-budget, JIT context, static guards, sanitized lesson capture, and SpecOS seeding.
---

# SpecBrain Skill (Global Auto-Active L2 Second Brain)

Lifecycle hooks auto-inject session boot rules, JIT immunity, and git-commit mechanical guards. Use the CLI directly for deep engineering checks:

* **Before Major Planning / Architecture:** \`${cli} premortem <PLAN.md>\`
* **Before Multi-File Edits (3-Axis Modularity & Working Set Cap):** \`${cli} scope-budget --cwd <repo> --files <paths>\`
* **Before Risky UI/DB/Auth/Deploy Edits (Merged L1+L2 Context):** \`${cli} context --mode code|debug|review --stack <csv> --files <paths> [--project <specos-dir>] --budget 1800\`
* **Static Guard Check:** \`${cli} guard --cwd <repo> --staged\`
* **After Reusable Cross-Project Bugfix:** \`${cli} capture --bucket proposals --title "..." --body "..."\` (never mutate \`01\`–\`04\` directly)
* **Seed New SpecOS Project:** \`${cli} seed-project <specos-dir> --stacks <csv>\`
* **Sleep Metabolism:** \`${cli} doctor --prune\` and \`${cli} verify\`
`;
}

function buildRuleAnchorBlock(targetRoot) {
  return `${ANCHOR_START}\n- **SpecBrain (L2 Second Brain — \`${targetRoot}\`, skill \`specbrain\`, hooks auto-active / MCP off):** Lifecycle hooks auto-inject session & JIT immunity; before major \`PLAN.md\`/architecture run \`brain-cli.mjs premortem <plan>\`; before multi-file edits run \`scope-budget\` and \`context --mode code --files <paths> [--project <specos-dir>] --budget 1800\`; after fixing a reusable cross-project bug capture to \`06-quarantine-inbox/proposals/\` via \`brain-cli.mjs capture\` (never mutate \`01\`–\`04\` directly).\n${ANCHOR_END}`;
}

function updateRuleAnchorFile(agentsMdPath, targetRoot, { uninstall, dryRun }) {
  const existing = fs.existsSync(agentsMdPath) ? fs.readFileSync(agentsMdPath, 'utf8') : '# Global Agent Rules\n';
  let cleaned = existing
    .replace(new RegExp(`\\n?${ANCHOR_START}[\\s\\S]*?${ANCHOR_END}\\n?`, 'g'), '\n')
    .replace(/^- \*\*SpecBrain \(L2 Second Brain[^\n]*\n?/gm, '')
    .trimEnd();
  const next = uninstall ? (cleaned + '\n') : `${cleaned}\n${buildRuleAnchorBlock(targetRoot)}\n`;
  if (!dryRun) {
    fs.mkdirSync(path.dirname(agentsMdPath), { recursive: true });
    fs.writeFileSync(agentsMdPath, next);
  }
}

function ensureSymlink(linkPath, targetPath, { uninstall, dryRun }) {
  if (uninstall) {
    try {
      if (fs.lstatSync(linkPath).isSymbolicLink() && fs.readlinkSync(linkPath) === targetPath) {
        if (!dryRun) fs.unlinkSync(linkPath);
        return 'removed';
      }
    } catch { /* absent */ }
    return 'skipped';
  }
  if (!dryRun) {
    fs.mkdirSync(path.dirname(linkPath), { recursive: true });
    try { if (fs.lstatSync(linkPath).isSymbolicLink()) fs.unlinkSync(linkPath); } catch { /* ignore */ }
    if (!fs.existsSync(linkPath)) fs.symlinkSync(targetPath, linkPath);
  }
  return 'linked';
}

function patchAntigravityHooks(hooksPath, targetRoot, nodeBin, { uninstall, dryRun }) {
  const cfg = fs.existsSync(hooksPath) ? JSON.parse(fs.readFileSync(hooksPath, 'utf8') || '{}') : {};
  const hookScript = path.join(targetRoot, 'engine', 'brain-hook.mjs');
  if (uninstall) {
    delete cfg.specbrain;
  } else {
    cfg.specbrain = {
      enabled: true,
      SessionStart: [{
        type: 'command',
        command: `"${nodeBin}" "${hookScript}" session-start --budget 600 --format antigravity-hook`,
        timeout: 5,
      }],
      PreInvocation: [{
        type: 'command',
        command: `"${nodeBin}" "${hookScript}" pre-invocation --budget 600 --format antigravity-hook`,
        timeout: 5,
      }],
      PreToolUse: [{
        matcher: 'run_command',
        hooks: [{
          type: 'command',
          command: `"${nodeBin}" "${hookScript}" pre-tool-commit --format antigravity-hook`,
          timeout: 8,
        }],
      }],
    };
  }
  if (!dryRun) {
    fs.mkdirSync(path.dirname(hooksPath), { recursive: true });
    fs.writeFileSync(hooksPath, JSON.stringify(cfg, null, 2) + '\n');
  }
  return uninstall ? 'removed' : 'configured';
}

function patchClaudeSettings(settingsPath, targetRoot, nodeBin, { uninstall, dryRun }) {
  if (!fs.existsSync(settingsPath)) return 'not-installed';
  const cfg = JSON.parse(fs.readFileSync(settingsPath, 'utf8') || '{}');
  cfg.hooks = cfg.hooks && typeof cfg.hooks === 'object' ? cfg.hooks : {};
  const hookScript = path.join(targetRoot, 'engine', 'brain-hook.mjs');
  const isSpecBrainEntry = (entry) => JSON.stringify(entry || '').includes('brain-hook.mjs');

  for (const ev of ['SessionStart', 'PreToolUse']) {
    const arr = Array.isArray(cfg.hooks[ev]) ? cfg.hooks[ev].filter((e) => !isSpecBrainEntry(e)) : [];
    if (!uninstall) {
      if (ev === 'SessionStart') {
        arr.push({
          hooks: [{ type: 'command', command: `"${nodeBin}" "${hookScript}" session-start --budget 600 --format claude-hook`, timeout: 5 }],
        });
      } else {
        arr.push({
          matcher: 'Edit|Write|MultiEdit',
          hooks: [{ type: 'command', command: `"${nodeBin}" "${hookScript}" pre-edit --budget 600 --format claude-hook`, timeout: 5 }],
        });
      }
    }
    if (arr.length > 0) cfg.hooks[ev] = arr;
    else delete cfg.hooks[ev];
  }
  if (!dryRun) fs.writeFileSync(settingsPath, JSON.stringify(cfg, null, 2) + '\n');
  return uninstall ? 'removed' : 'configured';
}

function syncRuleLink(destPath, agentsMdPath, { uninstall, dryRun }) {
  if (uninstall) return ensureSymlink(destPath, agentsMdPath, { uninstall: true, dryRun });
  try {
    const st = fs.lstatSync(destPath);
    if (st.isSymbolicLink() && fs.readlinkSync(destPath) === agentsMdPath) return 'linked';
    if (st.isFile() && st.size === 0) {
      if (!dryRun) { fs.unlinkSync(destPath); fs.symlinkSync(agentsMdPath, destPath); }
      return 'linked';
    }
    return 'preserved-custom';
  } catch {
    if (!dryRun) { fs.mkdirSync(path.dirname(destPath), { recursive: true }); fs.symlinkSync(agentsMdPath, destPath); }
    return 'linked';
  }
}

function printStatus(opts) {
  const h = opts.home;
  const agyHooks = path.join(h, '.gemini', 'config', 'hooks.json');
  const claudeSet = path.join(h, '.claude', 'settings.json');
  const has = (p) => fs.existsSync(p);
  const contains = (p, needle) => has(p) && fs.readFileSync(p, 'utf8').includes(needle);
  console.log('[SpecBrain Global Status]');
  console.log(`- Runtime:     ${has(path.join(opts.target, 'engine', 'brain-cli.mjs')) ? 'INSTALLED' : 'MISSING'} (${opts.target})`);
  console.log(`- Rule Anchor: ${contains(path.join(h, '.agents', 'AGENTS.md'), ANCHOR_START) ? 'ACTIVE' : 'ABSENT'} (~/.agents/AGENTS.md)`);
  console.log(`- Antigravity: skill=${has(path.join(h, '.gemini', 'config', 'skills', 'specbrain', 'SKILL.md'))} | hooks=${contains(agyHooks, 'brain-hook.mjs')}`);
  console.log(`- Claude Code: skill=${has(path.join(h, '.claude', 'skills', 'specbrain', 'SKILL.md'))} | hooks=${contains(claudeSet, 'brain-hook.mjs')} | rule=${has(path.join(h, '.claude', 'CLAUDE.md'))}`);
  console.log(`- Codex CLI:   skill=${has(path.join(h, '.codex', 'skills', 'specbrain', 'SKILL.md'))} | rule=${contains(path.join(h, '.codex', 'AGENTS.md'), ANCHOR_START)}`);
}

const opts = parseArgs(process.argv.slice(2));
if (opts.status) { printStatus(opts); process.exit(0); }

const nodeBin = process.execPath;
const agentsDir = path.join(opts.home, '.agents');
const agentsMd = path.join(agentsDir, 'AGENTS.md');
const globalSkillDir = path.join(agentsDir, 'skills', 'specbrain');
const report = {};

if (!opts.uninstall) {
  if (!opts.dryRun && path.resolve(SOURCE_ROOT) !== path.resolve(opts.target)) copyTreeSkip(SOURCE_ROOT, opts.target);
  if (!opts.dryRun) {
    fs.mkdirSync(globalSkillDir, { recursive: true });
    fs.writeFileSync(path.join(globalSkillDir, 'SKILL.md'), buildGlobalSkillMd(opts.target, nodeBin));
  }
  report.runtime = opts.target;
} else if (!opts.dryRun && fs.existsSync(globalSkillDir)) {
  fs.rmSync(globalSkillDir, { recursive: true, force: true });
}

updateRuleAnchorFile(agentsMd, opts.target, opts);
report.ruleAnchor = opts.uninstall ? 'removed' : 'active';

if (fs.existsSync(path.join(opts.home, '.gemini', 'config'))) {
  report.antigravitySkill = ensureSymlink(path.join(opts.home, '.gemini', 'config', 'skills', 'specbrain'), globalSkillDir, opts);
  report.antigravityHooks = patchAntigravityHooks(path.join(opts.home, '.gemini', 'config', 'hooks.json'), opts.target, nodeBin, opts);
}
if (fs.existsSync(path.join(opts.home, '.claude'))) {
  report.claudeSkill = ensureSymlink(path.join(opts.home, '.claude', 'skills', 'specbrain'), globalSkillDir, opts);
  report.claudeHooks = patchClaudeSettings(path.join(opts.home, '.claude', 'settings.json'), opts.target, nodeBin, opts);
  report.claudeRule = syncRuleLink(path.join(opts.home, '.claude', 'CLAUDE.md'), agentsMd, opts);
}
if (fs.existsSync(path.join(opts.home, '.codex'))) {
  report.codexSkill = ensureSymlink(path.join(opts.home, '.codex', 'skills', 'specbrain'), globalSkillDir, opts);
  report.codexRule = syncRuleLink(path.join(opts.home, '.codex', 'AGENTS.md'), agentsMd, opts);
}

console.log(`[SpecBrain ${opts.uninstall ? 'Uninstall' : 'Install'}${opts.dryRun ? ' DRY-RUN' : ''}]`, JSON.stringify(report));
