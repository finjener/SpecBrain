/**
 * SpecBrain — 4-Stage Just-in-Time Context Compiler.
 * Deterministically routes L1 SpecOS + L2 Global Immunity + Taste DNA + Playbooks + Concepts
 * packed within a strict token budget and authority precedence order.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { estimateTokens, findFiles, matchesGlob, normRel } from './fs-utils.mjs';
import { AUTHORITY_RANK, EPISTEMIC_RANK, loadAllCards } from './frontmatter.mjs';
import { searchCards } from './search.mjs';

const EXT_STACK_HINTS = {
  '.tsx': ['react', 'typescript', 'ui-ux'],
  '.ts': ['typescript'],
  '.css': ['css', 'ui-ux'],
  '.scss': ['css', 'ui-ux'],
  '.php': ['php'],
  '.py': ['python'],
  '.sql': ['sql'],
};

function inferStacksFromFiles(files) {
  const out = new Set();
  for (const f of files) {
    const ext = path.extname(f).toLowerCase();
    for (const s of EXT_STACK_HINTS[ext] || []) out.add(s);
    if (/mobile|responsive|viewport/i.test(f)) out.add('mobile');
    if (/vite\.config/i.test(f)) out.add('vite');
    if (/moodle|local_portal/i.test(f)) out.add('moodle');
  }
  return [...out];
}

function readL1SpecOSContext(projectPath, files) {
  if (!projectPath || !fs.existsSync(projectPath)) return [];
  const blocks = [];

  // Prefer canonical L1 SpecOS JSON contract when available; fall back silently to direct markdown reading.
  const verifier = path.join(projectPath, 'tools', 'verify-specos.mjs');
  if (files.length > 0 && fs.existsSync(verifier)) {
    try {
      const raw = execFileSync(
        process.execPath,
        [verifier, 'context', '--root', projectPath, '--json', ...files],
        { encoding: 'utf8', timeout: 1500, stdio: ['ignore', 'pipe', 'ignore'] },
      );
      const data = JSON.parse(raw.trim());
      if (Array.isArray(data.maps) && data.maps.length > 0) {
        blocks.push({ priority: 100, id: 'L1-SPECOS-MAPS', label: 'L1 Project Map Slices', text: `L1 SpecOS Maps matched: ${data.maps.slice(0, 6).join(', ')}` });
      }
      if (Array.isArray(data.siblings) && data.siblings.length > 0) {
        const sibs = data.siblings.flatMap((s) => s.companions || []).slice(0, 8);
        if (sibs.length > 0) blocks.push({ priority: 98, id: 'L1-SPECOS-SIBLINGS', label: 'L1 360 Siblings', text: `L1 360-Degree Sibling Companions: ${sibs.join(', ')}` });
      }
      if (data.workingSet?.exceeded) {
        const w = data.workingSet;
        blocks.push({ priority: 97, id: 'L1-WORKING-SET', label: 'L1 Working Set Alert', text: `L1 Working Set EXCEEDED (${w.totalFiles}/${w.ceiling.maxFiles} files, ~${w.estCodeTokens}/${w.ceiling.maxCodeTokens} tokens) — slice task into phases.` });
      }
      for (const l of data.lessons || []) {
        blocks.push({ priority: 95, id: l.id, label: `L1 Project Lesson (${l.relFile})`, text: `${l.id}: ${l.rule}` });
      }
      return blocks;
    } catch {
      // Fall back to direct markdown scan below.
    }
  }

  const mapsDir = path.join(projectPath, 'maps');
  if (fs.existsSync(mapsDir) && files.length > 0) {
    const hits = [];
    for (const mf of findFiles(mapsDir, ['.md'])) {
      const base = path.basename(mf);
      if (base === 'README.md' || base === 'INDEX.md') continue;
      const txt = fs.readFileSync(mf, 'utf8');
      if (files.some((f) => txt.includes(normRel(f)) || txt.includes(path.basename(f)))) {
        hits.push(normRel(path.relative(projectPath, mf)));
      }
    }
    if (hits.length > 0) {
      blocks.push({
        priority: 100,
        id: 'L1-SPECOS-MAPS',
        label: 'L1 Project Map Slices',
        text: `L1 SpecOS Maps matched: ${hits.slice(0, 6).join(', ')}`,
      });
    }
  }
  const lessonsDir = path.join(projectPath, 'rules', 'lessons');
  if (fs.existsSync(lessonsDir) && files.length > 0) {
    for (const lf of findFiles(lessonsDir, ['.md'])) {
      if (path.basename(lf) === 'INDEX.md') continue;
      const txt = fs.readFileSync(lf, 'utf8');
      for (const blk of txt.split(/(?=^###\s+LES-)/m)) {
        const hdr = blk.match(/^###\s+(LES-[A-Z0-9-]+)\s*:\s*(.+)$/m);
        if (!hdr) continue;
        const trig = [...(blk.match(/^-\s*\*\*Triggers:\*\*\s*(.+)$/mi)?.[1] || '').matchAll(/`([^`]+)`/g)].map((m) => m[1]);
        const rule = blk.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1] || '';
        if (trig.length > 0 && files.some((f) => trig.some((g) => matchesGlob(f, g)))) {
          blocks.push({
            priority: 95,
            id: hdr[1],
            label: `L1 Project Lesson (${normRel(path.relative(projectPath, lf))})`,
            text: `${hdr[1]}: ${rule}`,
          });
        }
      }
    }
  }
  return blocks;
}

function summarizeCard(card) {
  const staleTag = card.staleness.isStale
    ? ` [STALE: verified ${card.meta.last_verified}, TTL ${card.staleness.ttlDays}d]`
    : '';
  const guardTag = card.meta.guard?.mode ? ` [Guard:${card.meta.guard.mode}]` : '';
  const ruleLine = card.body.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1];
  const concise = ruleLine || card.body.split(/\n{2,}/).slice(0, 3).join('\n').slice(0, 480);
  return `### ${card.meta.id || card.relPath} — ${card.title}${staleTag}${guardTag}\n- Source: \`${card.relPath}\` | Authority: \`${card.meta.authority || 'guidance'}\` | Epistemic: \`${card.meta.epistemic || 'verified-local'}\`\n${concise}`;
}

export function compileContext(cfg, opts = {}) {
  const mode = (opts.mode || 'code').toLowerCase();
  const tokenBudget = Number(opts.tokenBudget || cfg.defaultTokenBudget || 2000);
  const files = (opts.files || []).map(normRel).filter(Boolean);
  const explicitStacks = (opts.stacks || []).map((s) => s.toLowerCase()).filter(Boolean);
  const stacks = [...new Set([...explicitStacks, ...inferStacksFromFiles(files)])];
  const layers = (opts.layers || []).map((s) => s.toLowerCase()).filter(Boolean);
  const query = opts.query || '';
  const allowQuarantine = Boolean(opts.includeQuarantine) && mode === 'plan';

  const allCards = loadAllCards(cfg, { includeQuarantine: allowQuarantine, includeArchive: false });
  const candidates = [];

  for (const b of readL1SpecOSContext(opts.projectPath, files)) candidates.push(b);

  for (const card of allCards) {
    const { type, epistemic, authority } = card.meta;
    if (epistemic === 'graduated' || epistemic === 'deprecated') continue;
    const cStacks = (Array.isArray(card.meta.stacks) ? card.meta.stacks : []).map((s) => String(s).toLowerCase());
    const cLayers = (Array.isArray(card.meta.layers) ? card.meta.layers : []).map((s) => String(s).toLowerCase());
    const cTrigs = (Array.isArray(card.meta.triggers) ? card.meta.triggers : []).map(normRel);

    const globHit = files.length > 0 && cTrigs.some((g) => files.some((f) => matchesGlob(f, g)));
    const stackHit = stacks.length > 0 && (cStacks.includes('any') || stacks.some((s) => cStacks.includes(s)));
    const layerHit = layers.length > 0 && (cLayers.includes('any') || layers.some((l) => cLayers.includes(l)));

    let priority = 0;
    if (type === 'immunity-lesson' && (globHit || stackHit || layerHit)) {
      priority = (globHit ? 85 : 70) + (AUTHORITY_RANK[authority] || 2) * 2 + (EPISTEMIC_RANK[epistemic] || 1);
    } else if (type === 'taste') {
      if (mode === 'plan' || mode === 'review' || layerHit || stackHit) {
        priority = (mode === 'plan' || mode === 'review' ? 68 : 52) + (AUTHORITY_RANK[authority] || 2);
      }
    } else if ((type === 'playbook' || type === 'stack-pack') && (stackHit || mode === 'debug' || mode === 'plan')) {
      priority = stackHit ? 60 : 40;
    } else if (type === 'concept' && (mode === 'plan' || stackHit)) {
      priority = 35;
    }

    if (priority > 0) {
      candidates.push({ priority, id: card.meta.id || card.relPath, relPath: card.relPath, text: summarizeCard(card) });
    }
  }

  if (query.trim()) {
    const hits = searchCards(allCards, query, { includeQuarantine: allowQuarantine, limit: 6, cfg });
    for (const h of hits) {
      const id = h.card.meta.id || h.card.relPath;
      const existing = candidates.find((c) => c.id === id);
      if (existing) existing.priority += Math.min(20, h.score * 3);
      else candidates.push({ priority: 45 + Math.min(20, h.score * 3), id, relPath: h.card.relPath, text: summarizeCard(h.card) });
    }
  }

  candidates.sort((a, b) => b.priority - a.priority);

  const selected = [];
  const overflow = [];
  let usedTokens = 60; // header overhead
  for (const item of candidates) {
    const cost = estimateTokens(item.text);
    if (usedTokens + cost <= tokenBudget) {
      selected.push(item);
      usedTokens += cost;
    } else {
      overflow.push(item);
    }
  }

  const lines = [
    `# SpecBrain Compiled Context (mode: ${mode} | budget: ${usedTokens}/${tokenBudget} est. tokens)`,
    `Stacks: ${stacks.join(', ') || 'none'} | Files: ${files.join(', ') || 'none'} | Quarantine: ${allowQuarantine ? 'included' : 'excluded'}`,
    '',
    ...selected.map((s) => s.text + '\n'),
  ];
  if (overflow.length > 0) {
    lines.push('## Overflow Lazy Pointers (Outside Token Budget)');
    for (const o of overflow.slice(0, 8)) {
      lines.push(`- \`${o.id}\` (${o.relPath || o.label})`);
    }
  }
  return {
    mode,
    stacks,
    files,
    usedTokens,
    tokenBudget,
    selectedCount: selected.length,
    overflowCount: overflow.length,
    markdown: lines.join('\n'),
  };
}
