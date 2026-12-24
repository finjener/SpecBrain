/**
 * SpecBrain — Zero-dependency weighted BM25-style local search across cards.
 * Enforces strict quarantine isolation and epistemic filtering.
 */

import { EPISTEMIC_RANK, AUTHORITY_RANK } from './frontmatter.mjs';
import { searchFts5 } from './cache.mjs';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'when', 'must',
  'should', 'not', 'are', 'was', 'were', 'have', 'has', 'use', 'using', 'all',
]);

export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9_-]+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function countOccurrences(tokens) {
  const map = new Map();
  for (const t of tokens) map.set(t, (map.get(t) || 0) + 1);
  return map;
}

export function searchCards(cards, query, filters = {}) {
  const {
    type = null,
    stack = null,
    layer = null,
    minEpistemic = null,
    includeQuarantine = false,
    limit = 10,
    cfg = null,
    forceFts5 = false,
  } = filters;

  const minRank = minEpistemic ? (EPISTEMIC_RANK[minEpistemic] ?? 0) : 0;
  const reqStacks = stack ? (Array.isArray(stack) ? stack : String(stack).split(',')).map((s) => s.trim().toLowerCase()).filter(Boolean) : [];
  const reqLayers = layer ? (Array.isArray(layer) ? layer : String(layer).split(',')).map((s) => s.trim().toLowerCase()).filter(Boolean) : [];

  const matchesCard = (c) => {
    if (c.isArchive) return false;
    if (c.isQuarantine && !includeQuarantine) return false;
    if (type && c.meta.type !== type) return false;
    const rank = EPISTEMIC_RANK[c.meta.epistemic] ?? 0;
    if (rank < minRank) return false;
    if (reqStacks.length > 0) {
      const cardStacks = (Array.isArray(c.meta.stacks) ? c.meta.stacks : []).map((s) => String(s).toLowerCase());
      if (!cardStacks.includes('any') && !reqStacks.some((rs) => cardStacks.includes(rs))) return false;
    }
    if (reqLayers.length > 0) {
      const cardLayers = (Array.isArray(c.meta.layers) ? c.meta.layers : []).map((s) => String(s).toLowerCase());
      if (!cardLayers.includes('any') && !reqLayers.some((rl) => cardLayers.includes(rl))) return false;
    }
    return true;
  };

  if (cfg && !includeQuarantine && String(query || '').trim() && (forceFts5 || cards.length >= (cfg.scaling?.fts5Threshold ?? 100))) {
    const ftsHits = searchFts5(cfg, cards, query, { filterFn: matchesCard, authorityRankMap: AUTHORITY_RANK, limit });
    if (ftsHits !== null) return ftsHits;
  }

  const filtered = cards.filter(matchesCard);

  const qTokens = tokenize(query);
  if (qTokens.length === 0) {
    return filtered
      .sort((a, b) => (AUTHORITY_RANK[b.meta.authority] || 0) - (AUTHORITY_RANK[a.meta.authority] || 0))
      .slice(0, limit)
      .map((card) => ({ card, score: AUTHORITY_RANK[card.meta.authority] || 1 }));
  }

  const N = Math.max(filtered.length, 1);
  const df = new Map();
  const docs = filtered.map((card) => {
    const idTokens = tokenize(card.meta.id || '');
    const titleTokens = tokenize(card.title);
    const tagTokens = tokenize([
      ...(Array.isArray(card.meta.stacks) ? card.meta.stacks : []),
      ...(Array.isArray(card.meta.layers) ? card.meta.layers : []),
      ...(Array.isArray(card.meta.triggers) ? card.meta.triggers : []),
    ].join(' '));
    const bodyTokens = tokenize(card.body);
    const unique = new Set([...idTokens, ...titleTokens, ...tagTokens, ...bodyTokens]);
    for (const t of unique) df.set(t, (df.get(t) || 0) + 1);
    return {
      card,
      idMap: countOccurrences(idTokens),
      titleMap: countOccurrences(titleTokens),
      tagMap: countOccurrences(tagTokens),
      bodyMap: countOccurrences(bodyTokens),
      bodyLen: Math.max(bodyTokens.length, 1),
    };
  });

  const avgBodyLen = docs.reduce((acc, d) => acc + d.bodyLen, 0) / N;
  const k1 = 1.2;
  const b = 0.75;

  const scored = [];
  for (const d of docs) {
    let score = 0;
    for (const qt of qTokens) {
      const idf = Math.log(1 + (N - (df.get(qt) || 0) + 0.5) / ((df.get(qt) || 0) + 0.5));
      const tfId = d.idMap.get(qt) || 0;
      const tfTitle = d.titleMap.get(qt) || 0;
      const tfTag = d.tagMap.get(qt) || 0;
      const tfBody = d.bodyMap.get(qt) || 0;
      const bm25Body = tfBody > 0 ? (tfBody * (k1 + 1)) / (tfBody + k1 * (1 - b + b * (d.bodyLen / avgBodyLen))) : 0;
      score += idf * (tfId * 5 + tfTitle * 4 + tfTag * 3 + bm25Body);
    }
    if (score > 0) {
      const authBoost = 1 + (AUTHORITY_RANK[d.card.meta.authority] || 1) * 0.08;
      scored.push({ card: d.card, score: Number((score * authBoost).toFixed(3)) });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
