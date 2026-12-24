/**
 * SpecBrain — Meaningful 3-Axis Modularity & LLM Working Set Budget Analyzer.
 * Layer-aware soft/hard line caps, justified inline waivers, local import fan-out,
 * natural Leaf->Branch seam hints (anti-lasagna), and task auto-decompose slicing.
 */

import fs from 'node:fs';
import path from 'node:path';
import { estimateTokens, normRel } from './fs-utils.mjs';
import { getStagedFiles } from './guards.mjs';

const MAX_FILE_BYTES = 512 * 1024;
const MAX_NEIGHBORS = 60;
const BINARY_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.svg', '.pdf', '.zip', '.gz',
  '.woff', '.woff2', '.ttf', '.mp4', '.mp3', '.exe', '.dll', '.so', '.bin', '.lock',
]);
const EXEMPT_RE = /(?:^|\/)(?:dist|build|vendor|node_modules|\.git|migrations|fixtures|__snapshots__)\/|\.(?:lock|min\.js|min\.css|generated\.[a-z]+|d\.ts|sql)$/i;
const TEST_RE = /\.(?:test|spec)\.[a-z0-9]+$|(?:^|\/)(?:__tests__|tests)\//i;
const RESOLVE_EXTS = ['', '.ts', '.tsx', '.js', '.mjs', '.jsx', '.py', '.php', '.css', '.scss'];

function classifyLayer(rel, cfg) {
  const ws = cfg.workingSet || {};
  if (EXEMPT_RE.test(rel)) return { layer: 'exempt', soft: Infinity, hard: Infinity, maxImports: Infinity };
  if (TEST_RE.test(rel)) return { layer: 'test', soft: 450, hard: 600, maxImports: 24 };
  if (/\.(?:css|scss|less)$/i.test(rel)) return { layer: 'style', soft: 320, hard: 400, maxImports: 16 };
  if (/\.(?:json|ya?ml)$/i.test(rel) || /(?:^|\/)data\//i.test(rel)) return { layer: 'data', soft: 600, hard: 750, maxImports: 99 };
  if (/(?:^|\/)(?:engine|tools|scripts)\//i.test(rel)) return { layer: 'engine', soft: 200, hard: 250, maxImports: ws.maxLocalImports ?? 12 };
  return {
    layer: 'code',
    soft: ws.softFileLines ?? 250,
    hard: ws.hardFileLines ?? 350,
    maxImports: ws.maxLocalImports ?? 12,
  };
}

function extractWaiver(text) {
  const head = text.split(/\r?\n/).slice(0, 25).join('\n');
  const m = head.match(/specbrain-waiver:\s*([^\r\n]+)/i);
  if (!m) return null;
  const reason = m[1].replace(/\*\/\s*$/, '').trim();
  return reason.length >= 3 ? reason : null;
}

function extractLocalImports(text) {
  const specs = new Set();
  for (const m of text.matchAll(/(?:from\s+|require\s*\(\s*)['"](\.\.?\/[^'"]+)['"]/g)) specs.add(m[1]);
  for (const m of text.matchAll(/^\s*from\s+(\.+[a-zA-Z0-9_.]*)\s+import\b/gm)) specs.add(m[1]);
  for (const m of text.matchAll(/(?:require|include)(?:_once)?\s*\(?\s*__DIR__\s*\.\s*['"]([^'"]+)['"]/g)) specs.add('.' + m[1]);
  return [...specs];
}

function resolveNeighbor(absFile, spec, absCwd) {
  if (!spec.startsWith('.')) return null;
  const baseDir = path.dirname(absFile);
  const relSpec = spec.startsWith('..') || spec.startsWith('./')
    ? spec
    : spec.replace(/^(\.+)/, (d) => (d.length === 1 ? './' : '../'.repeat(d.length - 1))).replace(/\.(?=[a-zA-Z0-9_])/g, '/');

  for (const ext of RESOLVE_EXTS) {
    const cand = path.resolve(baseDir, relSpec + ext);
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
      const rel = normRel(path.relative(absCwd, cand));
      if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return { absPath: cand, relPath: rel };
    }
  }
  for (const idx of ['index.ts', 'index.tsx', 'index.js', 'index.mjs']) {
    const cand = path.resolve(baseDir, relSpec, idx);
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
      const rel = normRel(path.relative(absCwd, cand));
      if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return { absPath: cand, relPath: rel };
    }
  }
  return null;
}

function detectSeamHint(text, rel) {
  const concerns = [];
  if (/\b(?:interface|type)\s+[A-Z]|class\s+\w+\(BaseModel\)/.test(text)) concerns.push('types');
  if (/\b(?:validate|sanitize|zod|schema|assertInsideDir)\b|new RegExp/.test(text)) concerns.push('validation');
  if (/\b(?:fetch|axios|readFile|writeFile|SELECT\s+|INSERT\s+|prisma\.|knex)\b|fs\./.test(text)) concerns.push('io');
  if (/return\s*\(\s*<[A-Za-z]|<\w+[^>]*className=|document\.querySelector/.test(text)) concerns.push('ui');
  const stem = path.basename(rel, path.extname(rel));
  if (concerns.length >= 2) {
    return `Mixed concerns (${concerns.join(' + ')}) — branch Leaf->Branch into ${stem}/{index.*, ${concerns.slice(0, 3).join('.*, ')}.*} behind thin facade.`;
  }
  return 'Single cohesive concern — avoid artificial lasagna split; branch only at a real seam or add `// specbrain-waiver: <reason>`.';
}

export function inspectSourceFile(absPath, relPath, cfg) {
  const rel = normRel(relPath);
  if (!rel || BINARY_EXTS.has(path.extname(rel).toLowerCase()) || !fs.existsSync(absPath)) return null;
  let st;
  try { st = fs.statSync(absPath); } catch { return null; }
  if (!st.isFile() || st.size > MAX_FILE_BYTES) return null;

  const text = fs.readFileSync(absPath, 'utf8');
  if (text.includes('\0')) return null;
  const lines = text.split(/\r?\n/).length;
  const estTokens = estimateTokens(text);
  const cap = classifyLayer(rel, cfg);
  const waiver = extractWaiver(text);
  const localImports = extractLocalImports(text);
  const fanOutExceeded = cap.layer !== 'exempt' && !waiver && localImports.length > cap.maxImports;

  let dirFiles = 0;
  try { dirFiles = fs.readdirSync(path.dirname(absPath), { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).length; } catch { /* ignore */ }
  const dirCap = cfg.workingSet?.maxDirFiles ?? 12;

  let status = 'ok';
  if (cap.layer === 'exempt') status = 'exempt';
  else if (lines > cap.hard) status = waiver ? 'waived' : 'hard-exceed';
  else if (lines > cap.soft) status = waiver ? 'waived' : 'soft-warn';
  else if (fanOutExceeded) status = 'fanout-warn';

  const seamHint = (status === 'hard-exceed' || status === 'soft-warn' || fanOutExceeded) ? detectSeamHint(text, rel) : null;
  return {
    relPath: rel,
    absPath,
    layer: cap.layer,
    lines,
    estTokens,
    softCap: cap.soft,
    hardCap: cap.hard,
    localImports,
    maxImports: cap.maxImports,
    fanOutExceeded,
    dirFiles,
    dirExceeded: cap.layer !== 'exempt' && dirFiles > dirCap,
    waiver,
    status,
    seamHint,
  };
}

function buildSlicePlan(directFiles, maxFiles) {
  const byBucket = new Map();
  for (const f of directFiles) {
    const parts = f.relPath.split('/');
    const key = parts.length >= 3 ? `${parts[0]}/${parts[1]}` : (parts.length === 2 ? parts[0] : 'root');
    if (!byBucket.has(key)) byBucket.set(key, []);
    byBucket.get(key).push(f.relPath);
  }
  const slices = [];
  for (const [bucket, list] of byBucket.entries()) {
    for (let i = 0; i < list.length; i += Math.max(1, maxFiles - 2)) {
      slices.push({ domain: bucket, files: list.slice(i, i + Math.max(1, maxFiles - 2)) });
    }
  }
  return slices;
}

export function analyzeScopeBudget(cfg, { cwd = process.cwd(), files = [], staged = false, withImports = true, maxFiles, maxLines, maxCodeTokens } = {}) {
  const absCwd = path.resolve(cwd);
  const ws = cfg.workingSet || {};
  const ceiling = {
    maxFiles: Number(maxFiles || ws.maxFiles || 10),
    maxLines: Number(maxLines || ws.maxLines || 2500),
    maxCodeTokens: Number(maxCodeTokens || ws.maxCodeTokens || 15000),
  };

  const rawList = staged && files.length === 0 ? getStagedFiles(absCwd) : files;
  const seen = new Set();
  const direct = [];

  for (const raw of rawList) {
    if (!raw) continue;
    const absPath = path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(absCwd, raw);
    const rel = normRel(path.relative(absCwd, absPath));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || seen.has(rel)) continue;
    const info = inspectSourceFile(absPath, rel, cfg);
    if (!info) continue;
    seen.add(rel);
    direct.push(info);
  }

  const neighbors = [];
  if (withImports) {
    for (const d of direct) {
      for (const spec of d.localImports) {
        if (neighbors.length >= MAX_NEIGHBORS) break;
        const resolved = resolveNeighbor(d.absPath, spec, absCwd);
        if (!resolved || seen.has(resolved.relPath)) continue;
        const info = inspectSourceFile(resolved.absPath, resolved.relPath, cfg);
        if (!info) continue;
        seen.add(resolved.relPath);
        neighbors.push(info);
      }
    }
  }

  const all = [...direct, ...neighbors];
  const totalFiles = all.length;
  const totalLines = all.reduce((a, f) => a + f.lines, 0);
  const estCodeTokens = all.reduce((a, f) => a + f.estTokens, 0);
  const exceeded = totalFiles > ceiling.maxFiles || totalLines > ceiling.maxLines || estCodeTokens > ceiling.maxCodeTokens;
  const hardViolations = direct.filter((f) => f.status === 'hard-exceed' || f.fanOutExceeded || f.dirExceeded);
  const slicePlan = exceeded ? buildSlicePlan(direct.length > 0 ? direct : all, ceiling.maxFiles) : [];

  return {
    workingSet: {
      directFiles: direct.length,
      neighborFiles: neighbors.length,
      totalFiles,
      totalLines,
      estCodeTokens,
      ceiling,
      exceeded,
    },
    direct,
    neighbors,
    hardViolations,
    slicePlan,
    ok: !exceeded && hardViolations.length === 0,
  };
}

export function formatScopeReport(r) {
  const w = r.workingSet;
  const status = r.ok ? 'PASS' : 'ACTION RECOMMENDED';
  const lines = [
    `# SpecBrain Scope & Working Set Budget (${status})`,
    `- Working Set: ${w.totalFiles}/${w.ceiling.maxFiles} files (${w.directFiles} direct + ${w.neighborFiles} 1st-hop imports) | ${w.totalLines}/${w.ceiling.maxLines} lines | ~${w.estCodeTokens}/${w.ceiling.maxCodeTokens} est. code tokens`,
  ];
  for (const f of r.direct) {
    if (f.status === 'ok' || f.status === 'exempt') continue;
    const tag = f.status === 'waived' ? `[WAIVED: ${f.waiver}]` : `[${f.status.toUpperCase()}]`;
    const extra = f.fanOutExceeded ? ` | fan-out ${f.localImports.length}/${f.maxImports}` : '';
    const dirNote = f.dirExceeded ? ` | dir ${f.dirFiles} files` : '';
    lines.push(`- ${tag} ${f.relPath} (${f.lines}L, layer: ${f.layer}${extra}${dirNote})`);
    if (f.seamHint) lines.push(`  -> ${f.seamHint}`);
  }
  if (r.slicePlan.length > 0) {
    lines.push('', '## Auto-Decompose Slice Plan (Exceeds LLM Working Set Ceiling)');
    r.slicePlan.forEach((s, idx) => {
      lines.push(`- Phase ${idx + 1} (${s.domain}): ${s.files.join(', ')}`);
    });
  }
  return lines.join('\n');
}
