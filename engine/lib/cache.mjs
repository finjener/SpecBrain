/**
 * SpecBrain — Incremental Mtime+Size Card Cache & Optional Zero-Dep node:sqlite FTS5 Index.
 * Disposable under `.specbrain-cache/` (gitignored). Fail-open on read-only mounts and Node <22.5.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { assertInsideDir, findFiles, normRel } from './fs-utils.mjs';

const CACHE_SCHEMA_VERSION = 1;
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'when', 'must',
  'should', 'not', 'are', 'was', 'were', 'have', 'has', 'use', 'using', 'all',
]);

let sqliteChecked = false;
let CachedDatabaseSync = null;

export function getSqliteDatabaseSync() {
  if (!sqliteChecked) {
    sqliteChecked = true;
    try {
      const mod = createRequire(import.meta.url)('node:sqlite');
      CachedDatabaseSync = mod?.DatabaseSync || null;
    } catch {
      CachedDatabaseSync = null;
    }
  }
  return CachedDatabaseSync;
}

export function getCachePaths(cfg) {
  const dir = assertInsideDir(cfg.rootDir, '.specbrain-cache');
  return {
    dir,
    indexPath: path.join(dir, 'index.json'),
    ftsPath: path.join(dir, 'fts5.sqlite'),
  };
}

function readJsonCache(indexPath) {
  try {
    if (!fs.existsSync(indexPath)) return null;
    const data = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    if (data?.schemaVersion !== CACHE_SCHEMA_VERSION || !data.entries || typeof data.entries !== 'object') return null;
    return data.entries;
  } catch {
    return null;
  }
}

function writeJsonCacheAtomic(dir, indexPath, entries) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${indexPath}.${process.pid}.tmp`;
    const payload = JSON.stringify({
      schemaVersion: CACHE_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      entries,
    });
    fs.writeFileSync(tmp, payload);
    fs.renameSync(tmp, indexPath);
  } catch {
    // Fail-open on read-only mounts or concurrent sandboxed readers.
  }
}

function cardsFingerprint(cards) {
  const h = crypto.createHash('sha1');
  for (const c of cards) {
    h.update(c.relPath).update('\0').update(String(c.meta?.id || '')).update('\0');
    h.update(String(c.body?.length || 0)).update('\0').update(String(c.meta?.last_verified || '')).update('\n');
  }
  return h.digest('hex');
}

export function syncFts5Index(cfg, cards, { force = false } = {}) {
  const DatabaseSync = getSqliteDatabaseSync();
  if (!DatabaseSync) return { available: false, synced: false, count: 0 };
  const { dir, ftsPath } = getCachePaths(cfg);
  let db = null;
  try {
    fs.mkdirSync(dir, { recursive: true });
    db = new DatabaseSync(ftsPath);
    db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, val TEXT)');
    db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS cards_fts USING fts5(rel_path UNINDEXED, id, title, tags, body, tokenize='unicode61')");
    const fp = cardsFingerprint(cards);
    const cur = db.prepare('SELECT val FROM meta WHERE key = ?').get('fingerprint')?.val;
    if (!force && cur === fp) return { available: true, synced: false, count: cards.length };

    const insert = db.prepare('INSERT INTO cards_fts (rel_path, id, title, tags, body) VALUES (?, ?, ?, ?, ?)');
    db.exec('BEGIN');
    try {
      db.exec('DELETE FROM cards_fts');
      for (const c of cards) {
        if (c.isQuarantine || c.isArchive) continue;
        const tags = [
          ...(Array.isArray(c.meta.stacks) ? c.meta.stacks : []),
          ...(Array.isArray(c.meta.layers) ? c.meta.layers : []),
          ...(Array.isArray(c.meta.triggers) ? c.meta.triggers : []),
        ].join(' ');
        insert.run(c.relPath, String(c.meta.id || ''), String(c.title || ''), tags, String(c.body || ''));
      }
      db.prepare('INSERT OR REPLACE INTO meta (key, val) VALUES (?, ?)').run('fingerprint', fp);
      db.exec('COMMIT');
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch { /* ignore */ }
      throw e;
    }
    return { available: true, synced: true, count: cards.length };
  } catch {
    return { available: Boolean(DatabaseSync), synced: false, count: 0 };
  } finally {
    if (db) try { db.close(); } catch { /* ignore */ }
  }
}

export function loadActiveCardsCached(cfg, parseCardFn, computeStalenessFn) {
  const { dir, indexPath, ftsPath } = getCachePaths(cfg);
  const prevEntries = readJsonCache(indexPath);
  const nextEntries = {};
  const cards = [];
  let dirty = !prevEntries;
  let hits = 0;

  for (const r of cfg.activeRoots || []) {
    const absRoot = path.join(cfg.rootDir, r);
    for (const absPath of findFiles(absRoot, ['.md'], cfg.excludeDirs)) {
      const base = path.basename(absPath);
      if (base === 'INDEX.md' || base === 'README.md') continue;
      const relPath = normRel(path.relative(cfg.rootDir, absPath));
      let st;
      try { st = fs.statSync(absPath); } catch { continue; }
      const cached = prevEntries?.[relPath];
      if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size) {
        hits++;
        nextEntries[relPath] = cached;
        cards.push({
          absPath,
          relPath,
          title: cached.title,
          meta: cached.meta,
          body: cached.body,
          hasFrontmatter: cached.hasFrontmatter,
          isQuarantine: false,
          isArchive: false,
          staleness: computeStalenessFn(cached.meta, cfg),
        });
      } else {
        dirty = true;
        const parsed = parseCardFn(absPath, cfg);
        nextEntries[relPath] = {
          mtimeMs: st.mtimeMs,
          size: st.size,
          title: parsed.title,
          meta: parsed.meta,
          body: parsed.body,
          hasFrontmatter: parsed.hasFrontmatter,
        };
        cards.push(parsed);
      }
    }
  }

  if (prevEntries && Object.keys(prevEntries).length !== Object.keys(nextEntries).length) dirty = true;
  if (dirty) {
    writeJsonCacheAtomic(dir, indexPath, nextEntries);
    const threshold = cfg.scaling?.fts5Threshold ?? 100;
    if (cards.length >= threshold || fs.existsSync(ftsPath)) syncFts5Index(cfg, cards, { force: false });
  }
  return { cards, hits, dirty };
}

export function searchFts5(cfg, cards, query, { filterFn, authorityRankMap, limit = 10 } = {}) {
  const DatabaseSync = getSqliteDatabaseSync();
  if (!DatabaseSync) return null;
  const tokens = String(query || '').toLowerCase().split(/[^a-z0-9_-]+/).filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  if (tokens.length === 0) return null;
  // Quote every alphanumeric token so FTS5 operators (-, :, *, NEAR, parens) can never break MATCH syntax.
  const matchExpr = [...new Set(tokens)].map((t) => `"${t}"`).join(' OR ');

  const { ftsPath } = getCachePaths(cfg);
  syncFts5Index(cfg, cards, { force: false });
  if (!fs.existsSync(ftsPath)) return null;

  const byRel = new Map(cards.map((c) => [c.relPath, c]));
  let db = null;
  try {
    db = new DatabaseSync(ftsPath, { readOnly: true });
    const rows = db.prepare(
      'SELECT rel_path, bm25(cards_fts, 0.0, 5.0, 4.0, 3.0, 1.0) AS rank FROM cards_fts WHERE cards_fts MATCH ? ORDER BY rank LIMIT ?',
    ).all(matchExpr, Math.max(limit * 6, 60));

    const results = [];
    for (const row of rows) {
      const card = byRel.get(row.rel_path);
      if (!card) continue;
      if (filterFn && !filterFn(card)) continue;
      const auth = (authorityRankMap && authorityRankMap[card.meta.authority]) || 1;
      const rawScore = Math.max(0.01, -Number(row.rank || 0));
      results.push({ card, score: Number((rawScore * (1 + auth * 0.08)).toFixed(3)) });
    }
    return results.sort((a, b) => b.score - a.score).slice(0, limit);
  } catch {
    return null;
  } finally {
    if (db) try { db.close(); } catch { /* ignore */ }
  }
}

export function getCacheStats(cfg) {
  const { dir, indexPath, ftsPath } = getCachePaths(cfg);
  const indexExists = fs.existsSync(indexPath);
  const fts5Exists = fs.existsSync(ftsPath);
  const entries = indexExists ? readJsonCache(indexPath) : null;
  return {
    cacheDir: normRel(path.relative(cfg.rootDir, dir)),
    indexExists,
    indexBytes: indexExists ? fs.statSync(indexPath).size : 0,
    entryCount: entries ? Object.keys(entries).length : 0,
    fts5Available: Boolean(getSqliteDatabaseSync()),
    fts5Exists,
    fts5Bytes: fts5Exists ? fs.statSync(ftsPath).size : 0,
  };
}

export function clearCache(cfg) {
  const { dir } = getCachePaths(cfg);
  if (!fs.existsSync(dir)) return false;
  fs.rmSync(dir, { recursive: true, force: true });
  return true;
}
