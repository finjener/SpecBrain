/**
 * SpecBrain — Zero-dependency YAML frontmatter parser, serializer, card loader & TTL calculator.
 */

import fs from 'node:fs';
import path from 'node:path';
import { findFiles, normRel } from './fs-utils.mjs';
import { loadActiveCardsCached } from './cache.mjs';

export const EPISTEMIC_RANK = {
  deprecated: 0,
  graduated: 0,
  raw: 1,
  hypothesis: 2,
  'verified-local': 3,
  'battle-tested': 4,
};

export const AUTHORITY_RANK = {
  brainstorm: 1,
  guidance: 2,
  'strong-default': 3,
  'hard-rule': 4,
};

function parseScalar(raw) {
  const s = raw.trim();
  if (s === '' || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    const items = [];
    let cur = '';
    let quote = null;
    for (let i = 0; i < inner.length; i++) {
      const ch = inner[i];
      if (quote) {
        if (ch === '\\' && i + 1 < inner.length) { cur += ch + inner[++i]; continue; }
        if (ch === quote) quote = null;
        cur += ch;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
        cur += ch;
      } else if (ch === ',') {
        items.push(parseScalar(cur));
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) items.push(parseScalar(cur));
    return items;
  }
  return s;
}

export function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: text, hasFrontmatter: false };
  const lines = m[1].split(/\r?\n/);
  const meta = {};
  let currentKey = null;
  let currentObj = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const indent = line.match(/^(\s*)/)[1].length;
    if (indent >= 2 && currentKey) {
      const listMatch = line.trim().match(/^-\s+(.*)$/);
      if (listMatch) {
        if (!Array.isArray(meta[currentKey])) meta[currentKey] = [];
        meta[currentKey].push(parseScalar(listMatch[1]));
        continue;
      }
      const subMatch = line.trim().match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
      if (subMatch) {
        if (!currentObj || typeof meta[currentKey] !== 'object' || Array.isArray(meta[currentKey])) {
          meta[currentKey] = {};
          currentObj = meta[currentKey];
        }
        currentObj[subMatch[1]] = parseScalar(subMatch[2]);
        continue;
      }
    }
    const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      currentObj = null;
      const valStr = kv[2].trim();
      meta[currentKey] = valStr === '' ? {} : parseScalar(valStr);
    }
  }
  return { meta, body: m[2].trim(), hasFrontmatter: true };
}

function formatYamlVal(val) {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) return `[${val.map(formatYamlVal).join(', ')}]`;
  const s = String(val);
  if (/[:#[\]{},&*?|>!'"%@`\\]|^\s|\s$/.test(s)) {
    return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }
  return s;
}

export function serializeFrontmatter(meta, body) {
  const lines = ['---'];
  for (const [k, v] of Object.entries(meta)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      lines.push(`${k}:`);
      for (const [sk, sv] of Object.entries(v)) {
        lines.push(`  ${sk}: ${formatYamlVal(sv)}`);
      }
    } else {
      lines.push(`${k}: ${formatYamlVal(v)}`);
    }
  }
  lines.push('---', '', body.trim(), '');
  return lines.join('\n');
}

export function computeStaleness(meta, cfg, nowMs = Date.now()) {
  const ttlDays = Number(meta.ttl_days || cfg.defaultTTL?.[meta.type] || 365);
  if (!meta.last_verified) return { isStale: false, ageDays: null, ttlDays };
  const verifiedMs = Date.parse(String(meta.last_verified));
  if (Number.isNaN(verifiedMs)) return { isStale: true, ageDays: null, ttlDays };
  const ageDays = Math.floor((nowMs - verifiedMs) / 86400000);
  return { isStale: ageDays > ttlDays, ageDays, ttlDays };
}

export function parseCard(absPath, cfg) {
  const raw = fs.readFileSync(absPath, 'utf8');
  const { meta, body, hasFrontmatter } = parseFrontmatter(raw);
  const relPath = normRel(path.relative(cfg.rootDir, absPath));
  const titleMatch = body.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : path.basename(absPath, '.md');
  const isQuarantine = relPath.startsWith(cfg.quarantineRoot + '/');
  const isArchive = relPath.startsWith(cfg.archiveRoot + '/');
  const staleness = computeStaleness(meta, cfg);
  return { absPath, relPath, title, meta, body, hasFrontmatter, isQuarantine, isArchive, staleness };
}

export function loadAllCards(cfg, { includeQuarantine = false, includeArchive = false, noCache = false } = {}) {
  let cards = [];
  if (cfg.scaling?.cacheEnabled !== false && !noCache) {
    cards = loadActiveCardsCached(cfg, parseCard, computeStaleness).cards;
  } else {
    for (const r of cfg.activeRoots || []) {
      const abs = path.join(cfg.rootDir, r);
      for (const f of findFiles(abs, ['.md'], cfg.excludeDirs)) {
        const base = path.basename(f);
        if (base === 'INDEX.md' || base === 'README.md') continue;
        cards.push(parseCard(f, cfg));
      }
    }
  }

  const extraRoots = [];
  if (includeQuarantine && cfg.quarantineRoot) extraRoots.push(cfg.quarantineRoot);
  if (includeArchive && cfg.archiveRoot) extraRoots.push(cfg.archiveRoot);
  for (const r of extraRoots) {
    const abs = path.join(cfg.rootDir, r);
    for (const f of findFiles(abs, ['.md'], cfg.excludeDirs)) {
      const base = path.basename(f);
      if (base === 'INDEX.md' || base === 'README.md') continue;
      cards.push(parseCard(f, cfg));
    }
  }
  return cards;
}
