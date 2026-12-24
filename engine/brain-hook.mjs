#!/usr/bin/env node
/**
 * SpecBrain — Deterministic Lifecycle Hook Adapter (Tier 2 Reflex Layer).
 * Modes: pre-edit | session-start | pre-invocation | pre-tool-commit | pre-commit
 * Formats: text | claude-hook | antigravity-hook
 * Invariants: Zero-Noise (0 matches => 0 bytes or {}); editor hooks fail-open; commit guards fail-closed.
 */

import fs from 'node:fs';
import path from 'node:path';
import { estimateTokens, findFiles, loadConfig, matchesGlob, normRel } from './lib/fs-utils.mjs';
import { AUTHORITY_RANK, EPISTEMIC_RANK, loadAllCards } from './lib/frontmatter.mjs';
import { formatGuardViolations, getStagedFiles, runGuards, sanitizeTargetFiles } from './lib/guards.mjs';
import { inspectSourceFile } from './lib/scope-budget.mjs';
import { searchCards } from './lib/search.mjs';
import {
  readStdinJson,
  resolveHookCwd,
  extractTargetFiles,
  getDirtyWorkspaceFiles,
  isGitCommitCommand,
  loadInjectedIds,
  saveInjectedIds,
  detectSpecOSProject,
  detectWorkspaceStacks,
  emitHookResult,
} from './hook-adapters.mjs';

const splitCsv = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);

function parseArgs(argv) {
  const opts = {
    root: null, cwd: null, project: null, files: '', stacks: '',
    budget: 600, format: 'text', checkSecrets: false, warnOnly: false,
  };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => argv[++i];
    if (a === '--root') opts.root = next();
    else if (a === '--cwd') opts.cwd = next();
    else if (a === '--project') opts.project = next();
    else if (a === '--files') opts.files = next();
    else if (a === '--stack' || a === '--stacks') opts.stacks = next();
    else if (a === '--budget') opts.budget = Number(next()) || 600;
    else if (a === '--format') opts.format = next() || 'text';
    else if (a === '--check-secrets') opts.checkSecrets = true;
    else if (a === '--warn-only') opts.warnOnly = true;
    else if (!a.startsWith('--')) pos.push(a);
  }
  return { mode: pos[0] || '', pos: pos.slice(1), opts };
}

function packDigest(header, items, budget) {
  items.sort((a, b) => b.score - a.score);
  const lines = [header];
  const selectedIds = [];
  let tokens = estimateTokens(header);
  for (const it of items) {
    const cost = estimateTokens(it.line);
    if (tokens + cost > budget) break;
    lines.push(it.line);
    if (it.id) selectedIds.push(it.id);
    tokens += cost;
  }
  return { lines, selectedIds };
}

function matchL1Lessons(projectPath, files) {
  if (!projectPath || !fs.existsSync(projectPath)) return [];
  const lessonsDir = path.join(projectPath, 'rules', 'lessons');
  if (!fs.existsSync(lessonsDir)) return [];
  const hits = [];
  for (const lf of findFiles(lessonsDir, ['.md'])) {
    if (path.basename(lf) === 'INDEX.md') continue;
    for (const blk of fs.readFileSync(lf, 'utf8').split(/(?=^###\s+LES-)/m)) {
      const hdr = blk.match(/^###\s+(LES-[A-Z0-9-]+)\s*:\s*(.+)$/m);
      if (!hdr) continue;
      const trigs = [...(blk.match(/^-\s*\*\*Triggers:\*\*\s*(.+)$/mi)?.[1] || '').matchAll(/`([^`]+)`/g)].map((m) => m[1]);
      const rule = blk.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1] || hdr[2];
      if (trigs.length > 0 && files.some((f) => trigs.some((g) => matchesGlob(f, g)))) {
        hits.push({ id: hdr[1], score: 100, line: `- [${hdr[1]}|L1] ${rule}` });
      }
    }
  }
  return hits;
}

function collectFileImmunityHits(cfg, files, cwd, projectPath) {
  const hits = [...matchL1Lessons(projectPath, files)];
  const absCwd = path.resolve(cwd);
  for (const rel of files) {
    const absPath = path.resolve(absCwd, rel);
    if (!absPath.startsWith(absCwd + path.sep) && absPath !== absCwd) continue;
    const info = inspectSourceFile(absPath, rel, cfg);
    if (info && (info.status === 'hard-exceed' || info.fanOutExceeded)) {
      const reason = info.status === 'hard-exceed' ? `${info.lines}L > hard ${info.hardCap}L` : `fan-out ${info.localImports.length}/${info.maxImports}`;
      hits.push({ id: `MOD:${info.relPath}`, score: 95, line: `- [MODULARITY] ${info.relPath} (${reason}) — ${info.seamHint}` });
    }
  }
  for (const c of loadAllCards(cfg, { includeQuarantine: false, includeArchive: false })) {
    if (c.meta.type !== 'immunity-lesson' || !['hard-rule', 'strong-default'].includes(c.meta.authority)) continue;
    if (c.meta.epistemic === 'graduated' || c.meta.epistemic === 'deprecated') continue;
    const trigs = (Array.isArray(c.meta.triggers) ? c.meta.triggers : []).map(normRel).filter(Boolean);
    if (trigs.length === 0 || !files.some((f) => trigs.some((g) => matchesGlob(f, g)))) continue;
    const rule = c.body.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1] || c.title;
    const guardTag = c.meta.guard?.mode ? ` [Guard:${c.meta.guard.mode}]` : '';
    const score = (AUTHORITY_RANK[c.meta.authority] || 2) * 10 + (EPISTEMIC_RANK[c.meta.epistemic] || 1);
    hits.push({ id: c.meta.id, score, line: `- [${c.meta.id}]${guardTag} ${rule}` });
  }
  return hits;
}

function runPreEdit(cfg, opts, pos, payload) {
  const cwd = resolveHookCwd(payload, opts.cwd);
  const project = opts.project || detectSpecOSProject(cwd);
  const files = extractTargetFiles(payload, [...splitCsv(opts.files), ...pos], cwd);
  if (files.length === 0) return emitHookResult('', opts.format, 'PreToolUse');

  const hits = collectFileImmunityHits(cfg, files, cwd, project);
  if (hits.length === 0) return emitHookResult('', opts.format, 'PreToolUse');
  const { lines } = packDigest(`[SpecBrain pre-edit] Immunity for ${files.join(', ')}:`, hits, opts.budget);
  emitHookResult(lines.length > 1 ? lines.join('\n') : '', opts.format, 'PreToolUse');
}

function runSessionStart(cfg, opts, payload) {
  const cwd = resolveHookCwd(payload, opts.cwd);
  const specosDir = opts.project || detectSpecOSProject(cwd);
  const stacks = detectWorkspaceStacks(cwd, splitCsv(opts.stacks), specosDir);
  const items = [];
  for (const c of loadAllCards(cfg, { includeQuarantine: false, includeArchive: false })) {
    if (c.meta.authority !== 'hard-rule' || c.meta.epistemic === 'graduated' || c.meta.epistemic === 'deprecated') continue;
    const cStacks = (Array.isArray(c.meta.stacks) ? c.meta.stacks : []).map((s) => String(s).toLowerCase());
    if (c.meta.type === 'taste') {
      items.push({ id: c.meta.id, score: 80, line: `- [${c.meta.id}] ${c.title}` });
    } else if (c.meta.type === 'immunity-lesson' && stacks.length > 0 && (cStacks.includes('any') || stacks.some((s) => cStacks.includes(s)))) {
      const rule = c.body.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1] || c.title;
      items.push({ id: c.meta.id, score: 90, line: `- [${c.meta.id}] ${rule}` });
    }
  }
  const proposals = findFiles(path.join(cfg.rootDir, cfg.quarantineRoot, 'proposals'), ['.md'], cfg.excludeDirs);
  if (items.length === 0 && proposals.length === 0) return emitHookResult('', opts.format, 'SessionStart');
  const l1Tag = specosDir ? ' | L1 SpecOS detected' : '';
  const header = `[SpecBrain session-start] Stacks: ${stacks.join(', ') || 'generic'}${l1Tag}${proposals.length ? ` | Pending proposals: ${proposals.length}` : ''}`;
  const { lines, selectedIds } = packDigest(header, items, opts.budget);
  if (selectedIds.length > 0) {
    const seen = loadInjectedIds(payload, cfg);
    for (const id of selectedIds) seen.add(id);
    saveInjectedIds(payload, cfg, seen);
  }
  emitHookResult(lines.join('\n'), opts.format, 'SessionStart');
}

function runPreInvocation(cfg, opts, payload) {
  // Fire only once per user prompt (invocationNum === 0); never spam follow-up tool rounds.
  if (Number(payload?.invocationNum || 0) > 0) return emitHookResult('', opts.format, 'PreInvocation');
  const cwd = resolveHookCwd(payload, opts.cwd);
  const project = opts.project || detectSpecOSProject(cwd);
  const userText = String(payload?.lastUserInput || '').trim();
  const explicit = extractTargetFiles(payload, [], cwd);
  const files = explicit.length > 0 ? explicit : (userText.length >= 24 ? getDirtyWorkspaceFiles(cwd) : []);

  const seen = loadInjectedIds(payload, cfg);
  const hits = collectFileImmunityHits(cfg, files, cwd, project);
  if (userText.length >= 20) {
    const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: false }).filter((c) => c.meta.type === 'immunity-lesson');
    for (const h of searchCards(cards, userText, { cfg, limit: 3 })) {
      if (h.score < 8) continue;
      const rule = h.card.body.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1] || h.card.title;
      hits.push({ id: h.card.meta.id, score: 50 + Math.min(30, h.score), line: `- [${h.card.meta.id}] ${rule}` });
    }
  }
  const fresh = [];
  const batchIds = new Set();
  for (const h of hits) {
    if (h.id && (seen.has(h.id) || batchIds.has(h.id))) continue;
    if (h.id) batchIds.add(h.id);
    fresh.push(h);
  }
  if (fresh.length === 0) return emitHookResult('', opts.format, 'PreInvocation');

  const { lines, selectedIds } = packDigest('[SpecBrain JIT Immunity]:', fresh, opts.budget);
  if (lines.length <= 1) return emitHookResult('', opts.format, 'PreInvocation');
  for (const id of selectedIds) seen.add(id);
  saveInjectedIds(payload, cfg, seen);
  emitHookResult(lines.join('\n'), opts.format, 'PreInvocation');
}

function evaluateCommitGate(cfg, absCwd, explicitFiles, checkSecrets) {
  const files = explicitFiles.length > 0 ? explicitFiles : getStagedFiles(absCwd);
  if (files.length === 0) return '';
  const outputs = [];
  const guardRes = runGuards(cfg, { files, cwd: absCwd, staged: false });
  if (guardRes.violations.length > 0) outputs.push(formatGuardViolations(guardRes));

  const isBrainRepo = absCwd === path.resolve(cfg.rootDir) || fs.existsSync(path.join(absCwd, 'specbrain.config.json'));
  if (isBrainRepo || checkSecrets) {
    const sanFindings = sanitizeTargetFiles(cfg, files, absCwd);
    if (sanFindings.length > 0) outputs.push(`[SpecBrain Sanitizer] ${sanFindings.length} violation(s):\n${sanFindings.join('\n')}`);
  }
  return outputs.join('\n\n');
}

const { mode, pos, opts } = parseArgs(process.argv.slice(2));
const payload = (mode === 'pre-commit') ? {} : readStdinJson();
try {
  const cfg = loadConfig(opts.root || process.env.SPECBRAIN_ROOT || null);
  if (mode === 'pre-edit') { runPreEdit(cfg, opts, pos, payload); process.exit(0); }
  if (mode === 'session-start') { runSessionStart(cfg, opts, payload); process.exit(0); }
  if (mode === 'pre-invocation') { runPreInvocation(cfg, opts, payload); process.exit(0); }
  if (mode === 'pre-tool-commit') {
    if (!isGitCommitCommand(payload)) { emitHookResult('', opts.format, 'PreToolUse', { decision: 'allow' }); process.exit(0); }
    const msg = evaluateCommitGate(cfg, resolveHookCwd(payload, opts.cwd), [], opts.checkSecrets);
    emitHookResult(msg, opts.format, 'PreToolUse', { decision: msg && !opts.warnOnly ? 'deny' : 'allow' });
    process.exit(0);
  }
  if (mode === 'pre-commit') {
    const msg = evaluateCommitGate(cfg, path.resolve(opts.cwd || process.cwd()), [...splitCsv(opts.files), ...pos], opts.checkSecrets);
    if (!msg) process.exit(0);
    process.stderr.write(msg + '\n');
    process.exit(opts.warnOnly ? 0 : 1);
  }
  process.exit(0);
} catch (err) {
  if (mode === 'pre-commit') {
    process.stderr.write(`[SpecBrain Hook Error] ${err.message}\n`);
    process.exit(opts.warnOnly ? 0 : 1);
  }
  emitHookResult('', opts.format, mode === 'pre-tool-commit' ? 'PreToolUse' : 'PreInvocation', { decision: 'allow' });
  process.exit(0);
}
