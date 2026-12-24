/**
 * SpecBrain — Anti-Bloat & Semantic Hygiene Analyzer.
 * Detects near-duplicate active cards, trigger glob crowding (signal dilution),
 * aging quarantine items (with optional --prune archiving), and growth telemetry.
 */

import fs from 'node:fs';
import path from 'node:path';
import { assertInsideDir, findFiles, normRel } from './fs-utils.mjs';
import { parseCard } from './frontmatter.mjs';
import { tokenize } from './search.mjs';
import { getCacheStats } from './cache.mjs';

function cardTokenSet(card) {
  const rule = card.body.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1] || card.body.slice(0, 240);
  const toks = tokenize(`${card.title} ${rule}`).filter((t) => t.length >= 3);
  return new Set(toks.slice(0, 40));
}

export function detectNearDuplicates(cards, threshold = 0.55, maxPairs = 25) {
  const byType = new Map();
  for (const c of cards) {
    if (c.meta.epistemic === 'graduated' || c.meta.epistemic === 'deprecated') continue;
    const t = c.meta.type || 'unknown';
    if (!byType.has(t)) byType.set(t, []);
    byType.get(t).push({ card: c, tokens: cardTokenSet(c) });
  }

  const dupes = [];
  let truncated = false;
  for (const group of byType.values()) {
    for (let i = 0; i < group.length && !truncated; i++) {
      const a = group[i];
      if (a.tokens.size < 3) continue;
      const aSup = new Set(Array.isArray(a.card.meta.supersedes) ? a.card.meta.supersedes.map(String) : []);
      for (let j = i + 1; j < group.length; j++) {
        const b = group[j];
        if (b.tokens.size < 3) continue;
        const bSup = new Set(Array.isArray(b.card.meta.supersedes) ? b.card.meta.supersedes.map(String) : []);
        if (aSup.has(String(b.card.meta.id)) || bSup.has(String(a.card.meta.id))) continue;
        // Skip impossible pairs using Jaccard size upper bound min(|A|,|B|)/max(|A|,|B|).
        const minLen = Math.min(a.tokens.size, b.tokens.size);
        const maxLen = Math.max(a.tokens.size, b.tokens.size);
        if (minLen / maxLen < threshold) continue;

        let inter = 0;
        for (const tok of a.tokens) if (b.tokens.has(tok)) inter++;
        const union = a.tokens.size + b.tokens.size - inter;
        const sim = union > 0 ? inter / union : 0;
        if (sim >= threshold) {
          if (dupes.length >= maxPairs) {
            dupes.push(`... capped at ${maxPairs} near-duplicate pair(s); resolve duplicates or run doctor --scope <domain>.`);
            truncated = true;
            break;
          }
          dupes.push(
            `${a.card.meta.id || a.card.relPath} <-> ${b.card.meta.id || b.card.relPath} (${Math.round(sim * 100)}% overlap: ${a.card.relPath} vs ${b.card.relPath})`,
          );
        }
      }
    }
  }
  return dupes;
}

export function detectGlobCrowding(cards, maxCardsPerGlob = 8) {
  const counts = new Map();
  for (const c of cards) {
    if (c.meta.type !== 'immunity-lesson') continue;
    if (c.meta.epistemic === 'graduated' || c.meta.epistemic === 'deprecated') continue;
    const trigs = Array.isArray(c.meta.triggers) ? c.meta.triggers : [];
    for (const raw of trigs) {
      const g = normRel(raw);
      if (!g) continue;
      if (!counts.has(g)) counts.set(g, []);
      counts.get(g).push(c.meta.id || c.relPath);
    }
  }
  const crowded = [];
  for (const [glob, ids] of counts.entries()) {
    if (ids.length > maxCardsPerGlob) {
      crowded.push(
        `Trigger "${glob}" matched by ${ids.length} active immunity cards (> ${maxCardsPerGlob} cap) — narrow globs or graduate mature rules to Guards/linters.`,
      );
    }
  }
  return crowded;
}

export function auditQuarantineAging(cfg, { prune = false, nowMs = Date.now() } = {}) {
  const qRoot = path.join(cfg.rootDir, cfg.quarantineRoot || '06-quarantine-inbox');
  const maxPropAge = cfg.scaling?.quarantineMaxAgeDays ?? 30;
  const defaultIdeaTtl = cfg.defaultTTL?.idea ?? 90;
  const aging = [];
  const pruned = [];
  if (!fs.existsSync(qRoot)) return { aging, pruned, total: 0 };

  const files = findFiles(qRoot, ['.md'], cfg.excludeDirs).filter((f) => {
    const b = path.basename(f);
    return b !== 'README.md' && b !== 'INDEX.md';
  });

  for (const absPath of files) {
    const rel = normRel(path.relative(cfg.rootDir, absPath));
    const card = parseCard(absPath, cfg);
    const verifiedMs = card.meta.last_verified ? Date.parse(String(card.meta.last_verified)) : NaN;
    const refMs = Number.isNaN(verifiedMs) ? fs.statSync(absPath).mtimeMs : verifiedMs;
    const ageDays = Math.floor((nowMs - refMs) / 86400000);
    const isProposal = rel.includes('/proposals/');
    const limit = isProposal ? maxPropAge : Number(card.meta.ttl_days || defaultIdeaTtl);

    if (ageDays > limit) {
      if (prune && !isProposal) {
        const destRel = path.join(cfg.archiveRoot, `quarantine-${path.basename(absPath)}`);
        const destAbs = assertInsideDir(cfg.rootDir, destRel);
        fs.mkdirSync(path.dirname(destAbs), { recursive: true });
        fs.renameSync(absPath, destAbs);
        pruned.push(`${rel} -> ${normRel(destRel)}`);
      } else {
        const hint = isProposal ? 'review/promote or delete' : 'run doctor --prune to archive';
        aging.push(`${rel} (${ageDays}d > ${limit}d cap; ${hint})`);
      }
    }
  }
  return { aging, pruned, total: files.length };
}

export function collectScaleTelemetry(cfg, cards) {
  let maxDirFiles = 0;
  let densestDir = '.';
  const walk = (cur) => {
    if (!fs.existsSync(cur)) return;
    const entries = fs.readdirSync(cur, { withFileTypes: true });
    const count = entries.filter((e) => e.isFile()).length;
    if (count > maxDirFiles) {
      maxDirFiles = count;
      densestDir = normRel(path.relative(cfg.rootDir, cur)) || '.';
    }
    for (const e of entries) {
      if (e.isDirectory() && !cfg.excludeDirs.includes(e.name) && e.name !== cfg.archiveRoot) {
        walk(path.join(cur, e.name));
      }
    }
  };
  for (const r of cfg.activeRoots || []) walk(path.join(cfg.rootDir, r));

  const archiveFiles = findFiles(path.join(cfg.rootDir, cfg.archiveRoot || '07-cold-archive'), ['.md'], cfg.excludeDirs)
    .filter((f) => path.basename(f) !== 'README.md' && path.basename(f) !== 'INDEX.md');
  return {
    activeCards: cards.length,
    archivedCards: archiveFiles.length,
    maxDirFiles,
    maxFilesLimit: cfg.budgets?.maxFilesPerDir ?? 12,
    densestDir,
    cache: getCacheStats(cfg),
  };
}

export function runHygieneAudit(cfg, cards, { prune = false, scope = null } = {}) {
  const scoped = scope
    ? cards.filter((c) => c.relPath.includes(scope) || String(c.meta.id || '').includes(scope))
    : cards;
  const duplicates = detectNearDuplicates(scoped, cfg.scaling?.dedupThreshold ?? 0.55);
  const crowdedGlobs = detectGlobCrowding(scoped, cfg.scaling?.maxCardsPerGlob ?? 8);
  const quarantine = auditQuarantineAging(cfg, { prune });
  const telemetry = collectScaleTelemetry(cfg, cards);
  return { duplicates, crowdedGlobs, quarantine, telemetry };
}
