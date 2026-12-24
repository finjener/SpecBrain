/**
 * SpecBrain — Deterministic Static Guard Runner.
 * Evaluates active GLB-LES-* `guard` regexes (`forbid` | `require`) against target or git-staged files.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { matchesGlob, normRel } from './fs-utils.mjs';
import { loadAllCards } from './frontmatter.mjs';
import { sanitizeText } from './sanitizer.mjs';

const MAX_FILE_BYTES = 512 * 1024;
const BINARY_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.svg', '.pdf', '.zip', '.gz',
  '.tar', '.woff', '.woff2', '.ttf', '.eot', '.mp4', '.mp3', '.wav', '.exe', '.dll', '.so', '.bin', '.lock',
]);
const COMMENT_STRIP_EXTS = new Set([
  '.css', '.scss', '.less', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.php',
]);
const SKIP_PATH_RE = /(?:^|\/)(?:\.git|node_modules|dist|build|vendor|rules\/lessons|02-global-immunity|07-cold-archive)\//;
const SKIP_SANITIZE_RE = /(?:^|\/)(?:\.git|node_modules|dist|build|07-cold-archive|engine\/lib\/sanitizer\.mjs)(?:\/|$)/;

export function getStagedFiles(cwd = process.cwd()) {
  try {
    const out = execFileSync(
      'git',
      ['diff', '--cached', '--name-only', '--diff-filter=ACMR'],
      { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    return out.split(/\r?\n/).map(normRel).filter(Boolean);
  } catch {
    return [];
  }
}

export function stripBlockCommentsPreserveLines(text, ext) {
  if (!COMMENT_STRIP_EXTS.has(ext)) return text;
  // Preserve line breaks inside /* ... */ so violation line numbers stay exact.
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

function loadActiveGuards(cfg) {
  const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: false });
  const guards = [];
  for (const c of cards) {
    if (c.meta.type !== 'immunity-lesson') continue;
    if (c.meta.epistemic === 'graduated' || c.meta.epistemic === 'deprecated') continue;
    const g = c.meta.guard;
    if (!g || !['forbid', 'require'].includes(g.mode) || !g.regex) continue;
    const triggers = (Array.isArray(c.meta.triggers) ? c.meta.triggers : []).map(normRel).filter(Boolean);
    if (triggers.length === 0) continue;
    try {
      const regex = new RegExp(g.regex);
      const rule = c.body.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1] || c.title;
      guards.push({ id: c.meta.id, title: c.title, mode: g.mode, regex, triggers, rule, relPath: c.relPath });
    } catch {
      continue;
    }
  }
  return guards;
}

export function runGuards(cfg, { files = [], cwd = process.cwd(), staged = false } = {}) {
  const absCwd = path.resolve(cwd);
  const rawFiles = staged && files.length === 0 ? getStagedFiles(absCwd) : files;
  const guards = loadActiveGuards(cfg);
  const violations = [];
  let checkedFiles = 0;

  for (const raw of rawFiles) {
    if (!raw) continue;
    const absPath = path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(absCwd, raw);
    const rel = normRel(path.relative(absCwd, absPath));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) continue;
    if (SKIP_PATH_RE.test(rel)) continue;
    const ext = path.extname(rel).toLowerCase();
    if (BINARY_EXTS.has(ext)) continue;
    if (!fs.existsSync(absPath)) continue;

    let stat;
    try { stat = fs.statSync(absPath); } catch { continue; }
    if (!stat.isFile() || stat.size > MAX_FILE_BYTES) continue;

    const matched = guards.filter((g) => g.triggers.some((t) => matchesGlob(rel, t)));
    if (matched.length === 0) continue;

    const rawText = fs.readFileSync(absPath, 'utf8');
    if (rawText.includes('\0')) continue;
    const scanned = stripBlockCommentsPreserveLines(rawText, ext);
    const rawLines = rawText.split(/\r?\n/);
    checkedFiles++;

    for (const g of matched) {
      const re = new RegExp(g.regex.source, g.regex.flags);
      const hit = re.exec(scanned);
      if (g.mode === 'forbid' && hit) {
        const line = scanned.slice(0, hit.index).split('\n').length;
        const snippet = String(rawLines[line - 1] || '').trim().slice(0, 120);
        violations.push({
          file: rel, line, id: g.id, title: g.title, mode: g.mode, rule: g.rule, snippet,
        });
      } else if (g.mode === 'require' && !hit) {
        violations.push({
          file: rel, line: 1, id: g.id, title: g.title, mode: g.mode, rule: g.rule, snippet: '(required pattern missing)',
        });
      }
    }
  }

  return { checkedFiles, guardCount: guards.length, violations };
}

export function formatGuardViolations(res) {
  if (!res.violations || res.violations.length === 0) return '';
  const lines = [`[SpecBrain Guard] ${res.violations.length} violation(s) across ${res.checkedFiles} checked file(s):`];
  for (const v of res.violations) {
    lines.push(`- ${v.file}:${v.line} [${v.id}] (${v.mode}) ${v.rule}`);
    if (v.snippet) lines.push(`  > ${v.snippet}`);
  }
  return lines.join('\n');
}

export function sanitizeTargetFiles(cfg, files, cwd = process.cwd()) {
  const absCwd = path.resolve(cwd);
  const findings = [];
  for (const raw of files) {
    const absPath = path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(absCwd, raw);
    const rel = normRel(path.relative(absCwd, absPath));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || SKIP_SANITIZE_RE.test(rel)) continue;
    if (BINARY_EXTS.has(path.extname(rel).toLowerCase()) || !fs.existsSync(absPath)) continue;
    const st = fs.statSync(absPath);
    if (!st.isFile() || st.size > MAX_FILE_BYTES) continue;
    const san = sanitizeText(fs.readFileSync(absPath, 'utf8'), cfg);
    if (!san.clean) {
      for (const f of san.findings) findings.push(`- ${rel}: ${f}`);
    }
  }
  return findings;
}
