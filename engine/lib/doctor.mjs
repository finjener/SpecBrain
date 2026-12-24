/**
 * SpecBrain — Self-Verification, Fractal Budget, Schema, Sanitizer & Sleep Metabolism Doctor.
 */

import fs from 'node:fs';
import path from 'node:path';
import { ANSI, log, findFiles, normRel, stripCodeFences, assertInsideDir } from './fs-utils.mjs';
import { loadAllCards, EPISTEMIC_RANK, AUTHORITY_RANK } from './frontmatter.mjs';
import { sanitizeText } from './sanitizer.mjs';
import { runHygieneAudit } from './hygiene.mjs';

const VALID_TYPES = new Set(['taste', 'immunity-lesson', 'playbook', 'stack-pack', 'concept', 'decision', 'idea']);

function auditLinks(cfg) {
  log('\n[AUDIT] Auditing relative markdown links across SpecBrain...', ANSI.cyan);
  const mdFiles = findFiles(cfg.rootDir, ['.md'], [...cfg.excludeDirs, cfg.archiveRoot]);
  let checked = 0;
  let broken = 0;
  const linkRe = /\[([^\]]*)\]\(([^)]+)\)/g;

  for (const file of mdFiles) {
    const cleaned = stripCodeFences(fs.readFileSync(file, 'utf8'));
    let m;
    linkRe.lastIndex = 0;
    while ((m = linkRe.exec(cleaned)) !== null) {
      const raw = m[2].trim();
      if (/^(https?:|mailto:|file:|#)/i.test(raw)) continue;
      const target = raw.split('#')[0].split(/\s+/)[0].trim();
      if (!target) continue;
      checked++;
      if (!fs.existsSync(path.resolve(path.dirname(file), target))) {
        log(`[FAIL] Broken link in ${normRel(path.relative(cfg.rootDir, file))} -> ${raw}`, ANSI.red);
        broken++;
      }
    }
  }
  if (broken === 0) log(`[PASS] Verified ${checked} links across ${mdFiles.length} markdown files (0 broken).`, ANSI.green);
  return broken === 0;
}

function auditBudgetsAndModularity(cfg) {
  log('\n[AUDIT] Auditing fractal budgets, <=12 folder density, and engine modularity...', ANSI.cyan);
  const b = cfg.budgets;
  let fail = 0;
  let warn = 0;

  const mdFiles = findFiles(cfg.rootDir, ['.md'], [...cfg.excludeDirs, cfg.archiveRoot]);
  for (const f of mdFiles) {
    const rel = normRel(path.relative(cfg.rootDir, f));
    const base = path.basename(f);
    const kb = fs.statSync(f).size / 1024;
    const limit = rel === 'README.md' ? b.readmeMaxKB : (base === 'INDEX.md' || base === 'README.md' ? b.indexMaxKB : b.cardMaxKB);
    if (kb > limit) {
      log(`[FAIL] Oversize doc ${rel} (${kb.toFixed(2)} KB > ${limit} KB limit).`, ANSI.red);
      fail++;
    } else if (kb >= limit * (b.warnRatio ?? 0.85)) {
      log(`[WARN] Approaching split threshold: ${rel} (${kb.toFixed(2)} KB / ${limit} KB).`, ANSI.yellow);
      warn++;
    }
  }

  const walkDensity = (cur) => {
    const entries = fs.readdirSync(cur, { withFileTypes: true });
    const directFiles = entries.filter((e) => e.isFile()).length;
    const rel = normRel(path.relative(cfg.rootDir, cur)) || '.';
    if (directFiles > b.maxFilesPerDir) {
      log(`[FAIL] Dense directory ${rel} (${directFiles} direct files > ${b.maxFilesPerDir} limit).`, ANSI.red);
      fail++;
    }
    for (const e of entries) {
      if (e.isDirectory() && !cfg.excludeDirs.includes(e.name) && e.name !== cfg.archiveRoot) {
        walkDensity(path.join(cur, e.name));
      }
    }
  };
  walkDensity(cfg.rootDir);

  const engineFiles = findFiles(path.join(cfg.rootDir, 'engine'), ['.mjs'], cfg.excludeDirs);
  for (const ef of engineFiles) {
    const lines = fs.readFileSync(ef, 'utf8').split('\n').length;
    if (lines > b.engineModuleLines) {
      log(`[FAIL] Oversize engine module ${normRel(path.relative(cfg.rootDir, ef))} (${lines}L > ${b.engineModuleLines}L).`, ANSI.red);
      fail++;
    }
  }

  if (fail === 0) {
    log(`[PASS] Fractal budgets & modularity clean (${mdFiles.length} docs, ${engineFiles.length} engine modules <=${b.engineModuleLines}L, ${warn} split warning(s)).`, ANSI.green);
  }
  return fail === 0;
}

function auditSchemaGuardsAndSanitizer(cfg) {
  log('\n[AUDIT] Auditing YAML schemas, guard regexes, and zero secret/private leakage...', ANSI.cyan);
  const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: false });
  const ids = new Set();
  let fail = 0;

  for (const c of cards) {
    if (!c.hasFrontmatter) {
      log(`[FAIL] Missing YAML frontmatter in ${c.relPath}`, ANSI.red);
      fail++;
      continue;
    }
    const { id, type, epistemic, authority, last_verified, guard } = c.meta;
    if (!id || !type || !epistemic || !authority || !last_verified) {
      log(`[FAIL] Incomplete frontmatter in ${c.relPath} (need id, type, epistemic, authority, last_verified).`, ANSI.red);
      fail++;
    }
    if (id) {
      if (ids.has(id)) {
        log(`[FAIL] Duplicate card ID "${id}" in ${c.relPath}`, ANSI.red);
        fail++;
      }
      ids.add(id);
    }
    if (type && !VALID_TYPES.has(type)) {
      log(`[FAIL] Unknown card type "${type}" in ${c.relPath}`, ANSI.red);
      fail++;
    }
    if (epistemic && !(epistemic in EPISTEMIC_RANK)) {
      log(`[FAIL] Unknown epistemic level "${epistemic}" in ${c.relPath}`, ANSI.red);
      fail++;
    }
    if (authority && !(authority in AUTHORITY_RANK)) {
      log(`[FAIL] Unknown authority "${authority}" in ${c.relPath}`, ANSI.red);
      fail++;
    }
    if (guard && (guard.mode || guard.regex)) {
      if (!['forbid', 'require'].includes(guard.mode) || !guard.regex) {
        log(`[FAIL] Invalid guard spec in ${c.relPath}`, ANSI.red);
        fail++;
      } else {
        try { new RegExp(guard.regex); } catch {
          log(`[FAIL] Invalid guard regex in ${c.relPath}: ${guard.regex}`, ANSI.red);
          fail++;
        }
      }
    }
    const san = sanitizeText(fs.readFileSync(c.absPath, 'utf8'), cfg);
    if (!san.clean) {
      for (const f of san.findings) log(`[FAIL] Sanitizer violation in ${c.relPath}: ${f}`, ANSI.red);
      fail++;
    }
  }

  if (fail === 0) {
    log(`[PASS] Verified ${cards.length} active cards (schemas valid, unique IDs, guards valid, 0 secret/private leaks).`, ANSI.green);
  }
  return fail === 0;
}

export function runDoctor(cfg, { prune = false, scope = null } = {}) {
  log(`\n[DOCTOR] Running SpecBrain metabolism & sleep check${scope ? ` (scope: ${scope})` : ''}${prune ? ' [--prune]' : ''}...`, ANSI.cyan);
  const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: false });
  const stale = [];
  const archivable = [];
  const supersededIds = new Set();

  for (const c of cards) {
    if (scope && !c.relPath.includes(scope) && !String(c.meta.id || '').includes(scope)) continue;
    if (c.staleness.isStale) {
      stale.push(`${c.meta.id} (${c.relPath}): verified ${c.meta.last_verified}, age ${c.staleness.ageDays}d > TTL ${c.staleness.ttlDays}d`);
    }
    if (c.meta.epistemic === 'graduated' || c.meta.epistemic === 'deprecated') {
      archivable.push(c);
    }
    if (Array.isArray(c.meta.supersedes)) {
      for (const sid of c.meta.supersedes) supersededIds.add(String(sid));
    }
  }

  const contradictions = [];
  for (const c of cards) {
    if (supersededIds.has(c.meta.id) && c.meta.epistemic !== 'deprecated') {
      contradictions.push(`Active card ${c.meta.id} (${c.relPath}) is superseded by another card — mark deprecated and prune.`);
    }
  }

  const pruned = [];
  if (prune && archivable.length > 0) {
    for (const c of archivable) {
      const destRel = path.join(cfg.archiveRoot, path.basename(c.relPath));
      const destAbs = assertInsideDir(cfg.rootDir, destRel);
      fs.mkdirSync(path.dirname(destAbs), { recursive: true });
      fs.renameSync(c.absPath, destAbs);
      pruned.push(`${c.relPath} -> ${normRel(destRel)}`);
      log(`[PRUNED] Archived ${c.meta.id} (${c.meta.epistemic}) -> ${normRel(destRel)}`, ANSI.green);
    }
  }

  const proposals = findFiles(path.join(cfg.rootDir, cfg.quarantineRoot, 'proposals'), ['.md'], cfg.excludeDirs);
  const hygiene = runHygieneAudit(cfg, cards, { prune, scope });
  for (const s of stale) log(`[STALE] ${s}`, ANSI.yellow);
  for (const ct of contradictions) log(`[CONTRADICTION] ${ct}`, ANSI.red);
  for (const d of hygiene.duplicates) log(`[DEDUP] ${d}`, ANSI.yellow);
  for (const g of hygiene.crowdedGlobs) log(`[GLOB-CROWD] ${g}`, ANSI.yellow);
  for (const q of hygiene.quarantine.aging) log(`[QUARANTINE-AGING] ${q}`, ANSI.yellow);
  for (const p of hygiene.quarantine.pruned) log(`[PRUNED] Archived expired quarantine item -> ${p}`, ANSI.green);
  if (!prune && archivable.length > 0) {
    for (const a of archivable) log(`[HINT] Ready to archive (${a.meta.epistemic}): ${a.meta.id} (${a.relPath})`, ANSI.yellow);
  }
  const t = hygiene.telemetry;
  const ftsStatus = t.cache.fts5Exists ? 'synced' : (t.cache.fts5Available ? 'ready' : 'bm25-fallback');
  log(
    `[SCALE] Active: ${t.activeCards} cards | Archive: ${t.archivedCards} | Densest dir: ${t.densestDir} (${t.maxDirFiles}/${t.maxFilesLimit}) | Cache: ${t.cache.indexExists ? 'warm' : 'cold'} | FTS5: ${ftsStatus}`,
    ANSI.cyan,
  );
  log(`[INFO] Pending quarantined proposals: ${proposals.length}`, ANSI.cyan);
  if (
    stale.length === 0 && contradictions.length === 0 && archivable.length === 0
    && hygiene.duplicates.length === 0 && hygiene.crowdedGlobs.length === 0 && hygiene.quarantine.aging.length === 0
  ) {
    log('[PASS] SpecBrain metabolism clean (0 stale, 0 contradictions, 0 archivable, 0 dedup/glob warnings).', ANSI.green);
  }
  return {
    ok: contradictions.length === 0,
    stale,
    contradictions,
    archivable: archivable.map((a) => a.relPath),
    pruned: [...pruned, ...hygiene.quarantine.pruned],
    pendingProposals: proposals.length,
    hygiene,
  };
}

export function runVerify(cfg) {
  const r1 = auditLinks(cfg);
  const r2 = auditBudgetsAndModularity(cfg);
  const r3 = auditSchemaGuardsAndSanitizer(cfg);
  const r4 = runDoctor(cfg, { prune: false }).ok;
  return r1 && r2 && r3 && r4;
}
