/**
 * SpecBrain — Multi-Harness Hook Payload Parser, Debouncer & Protojson/JSON Emitter.
 * Supports plain text, Claude Code hooks (`claude-hook`), and Antigravity hooks (`antigravity-hook`).
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { normRel } from './lib/fs-utils.mjs';

const MAX_STDIN_BYTES = 64 * 1024;
const FILE_MENTION_RE = /\b(?:[a-zA-Z0-9_.-]+\/)+[a-zA-Z0-9_.-]+\.(?:tsx?|jsx?|mjs|cjs|css|scss|less|php|py|sql|go|rs|vue|svelte|json|ya?ml)\b/g;
const GIT_COMMIT_RE = /(?:^|[;&|]\s*)git\b(?:\s+-C\s+\S+|\s+--git-dir=\S+|\s+-c\s+\S+)*\s+commit\b/;

export function readStdinJson() {
  if (process.stdin.isTTY) return {};
  try {
    const raw = fs.readFileSync(0).subarray(0, MAX_STDIN_BYTES).toString('utf8').trim();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function resolveHookCwd(payload, fallbackCwd) {
  const cand = payload?.cwd || (Array.isArray(payload?.workspacePaths) ? payload.workspacePaths[0] : null) || fallbackCwd || process.cwd();
  return path.resolve(String(cand));
}

export function extractTargetFiles(payload, explicitFiles = [], cwd = process.cwd()) {
  const out = [...explicitFiles];
  const ti = payload?.tool_input || payload?.input || payload?.toolCall?.args || {};
  for (const v of [ti.file_path, ti.path, ti.Path, ti.TargetFile, ti.target_file, payload?.file_path, payload?.path]) {
    if (typeof v === 'string' && v.trim()) out.push(v.trim());
  }
  for (const arr of [ti.files, payload?.files]) {
    if (Array.isArray(arr)) for (const item of arr) if (typeof item === 'string' && item.trim()) out.push(item.trim());
  }
  if (typeof payload?.lastUserInput === 'string') {
    for (const m of payload.lastUserInput.matchAll(FILE_MENTION_RE)) out.push(m[0]);
  }
  const absCwd = path.resolve(cwd);
  return [...new Set(out.map((raw) => {
    if (path.isAbsolute(raw)) {
      const rel = normRel(path.relative(absCwd, path.resolve(raw)));
      if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel;
    }
    return normRel(raw);
  }).filter(Boolean))];
}

export function getDirtyWorkspaceFiles(cwd) {
  try {
    const out = execFileSync(
      'git',
      ['status', '--porcelain', '-uall'],
      { cwd, encoding: 'utf8', timeout: 800, stdio: ['ignore', 'pipe', 'ignore'] },
    );
    return out
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(0, 20)
      .map((l) => normRel(l.slice(3).replace(/^.* -> /, '').trim()))
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function isGitCommitCommand(payload) {
  const cmd = String(payload?.toolCall?.args?.CommandLine || payload?.tool_input?.command || '');
  if (!cmd || !GIT_COMMIT_RE.test(cmd)) return false;
  if (/--no-verify|--help|-h\b|--dry-run/.test(cmd)) return false;
  return true;
}

function getDebounceStatePath(payload, cfg) {
  const convId = String(payload?.conversationId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!convId) return null;
  if (payload?.artifactDirectoryPath && fs.existsSync(payload.artifactDirectoryPath)) {
    return path.join(payload.artifactDirectoryPath, 'scratch', `.specbrain_hook_${convId}.json`);
  }
  return path.join(cfg.rootDir, '.specbrain-cache', `hook-state-${convId}.json`);
}

export function loadInjectedIds(payload, cfg) {
  const p = getDebounceStatePath(payload, cfg);
  if (!p || !fs.existsSync(p)) return new Set();
  try {
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    return new Set(Array.isArray(data?.injectedIds) ? data.injectedIds : []);
  } catch {
    return new Set();
  }
}

export function saveInjectedIds(payload, cfg, idSet) {
  const p = getDebounceStatePath(payload, cfg);
  if (!p) return;
  try {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify({ updatedAt: new Date().toISOString(), injectedIds: [...idSet] }));
  } catch {
    // Fail-open on read-only mounts.
  }
}

export function detectSpecOSProject(cwd) {
  const abs = path.resolve(cwd);
  if (fs.existsSync(path.join(abs, 'specos.config.json'))) return abs;
  const parent = path.dirname(abs);
  if (parent !== abs && fs.existsSync(path.join(parent, 'specos.config.json'))) return parent;
  return null;
}

export function detectSpecOSStacks(specosDir) {
  if (!specosDir) return [];
  const cfgPath = path.join(specosDir, 'specos.config.json');
  if (!fs.existsSync(cfgPath)) return [];
  try {
    const sc = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const out = new Set();
    for (const prof of sc.stackProfiles || []) {
      for (const tok of String(prof).toLowerCase().split(/[-_/]+/)) {
        if (!tok || tok === 'legacy' || tok === 'fullstack') continue;
        if (tok === 'ts') out.add('typescript');
        else out.add(tok);
        if (tok === 'react') out.add('ui-ux');
      }
    }
    return [...out];
  } catch {
    return [];
  }
}

export function detectWorkspaceStacks(cwd, explicit = [], specosDir = null) {
  const out = new Set([...explicit.map((s) => s.toLowerCase()), ...detectSpecOSStacks(specosDir)]);
  const pkgPath = path.join(cwd, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const keys = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }).join(' ').toLowerCase();
      if (/\breact\b/.test(keys)) { out.add('react'); out.add('ui-ux'); }
      if (/\bvite\b/.test(keys)) out.add('vite');
      if (/\btypescript\b/.test(keys)) out.add('typescript');
      if (/\bnext\b/.test(keys)) out.add('react');
      if (/\btailwind\b/.test(keys)) out.add('css');
      out.add('node');
    } catch { /* fail-open */ }
  }
  if (fs.existsSync(path.join(cwd, 'composer.json'))) out.add('php');
  if (fs.existsSync(path.join(cwd, 'pyproject.toml')) || fs.existsSync(path.join(cwd, 'requirements.txt'))) out.add('python');
  return [...out];
}

export function emitHookResult(text, format, eventName, { decision = 'allow' } = {}) {
  const clean = String(text || '').trim();
  if (format === 'antigravity-hook') {
    if (eventName === 'PreToolUse') {
      const obj = decision === 'deny' && clean ? { decision: 'deny', reason: clean } : { decision: 'allow' };
      process.stdout.write(JSON.stringify(obj) + '\n');
      return;
    }
    if (!clean) {
      process.stdout.write('{}\n');
      return;
    }
    process.stdout.write(JSON.stringify({
      injectSteps: [{ systemMessage: { systemMessage: clean } }],
    }) + '\n');
    return;
  }

  if (!clean) return;
  if (format === 'claude-hook') {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: { hookEventName: eventName, additionalContext: clean },
    }) + '\n');
    return;
  }
  process.stdout.write(clean + '\n');
}
