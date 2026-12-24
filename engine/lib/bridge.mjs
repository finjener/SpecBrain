/**
 * SpecBrain — Write-Gated Capture, Sanitized Promotion & SpecOS Pre-Immunization Bridge.
 */

import fs from 'node:fs';
import path from 'node:path';
import { assertInsideDir, normRel, slugify } from './fs-utils.mjs';
import { loadAllCards, parseCard, serializeFrontmatter } from './frontmatter.mjs';
import { sanitizeText } from './sanitizer.mjs';

const VALID_BUCKETS = new Set(['proposals', 'ideas', 'research-clips']);

export function captureCard(cfg, opts = {}) {
  const bucket = VALID_BUCKETS.has(opts.bucket) ? opts.bucket : 'proposals';
  const title = String(opts.title || '').trim();
  const bodyContent = String(opts.body || '').trim();
  if (!title || !bodyContent) {
    throw new Error('capture requires non-empty title and body.');
  }

  const check = sanitizeText(`${title}\n${bodyContent}`, cfg);
  if (!check.clean) {
    throw new Error(`Sanitizer rejected capture:\n- ${check.findings.join('\n- ')}`);
  }

  const today = new Date().toISOString().slice(0, 10);
  const slug = slugify(title);
  const relPath = path.join(cfg.quarantineRoot, bucket, `${today}-${slug}.md`);
  const absPath = assertInsideDir(cfg.rootDir, relPath);

  const meta = {
    id: `PROP-${today.replace(/-/g, '')}-${slug.slice(0, 12).toUpperCase()}`,
    type: bucket === 'proposals' ? 'immunity-lesson' : 'idea',
    epistemic: bucket === 'proposals' ? 'hypothesis' : 'raw',
    authority: 'brainstorm',
    stacks: Array.isArray(opts.stacks) && opts.stacks.length ? opts.stacks : ['any'],
    layers: Array.isArray(opts.layers) && opts.layers.length ? opts.layers : ['general'],
    triggers: Array.isArray(opts.triggers) ? opts.triggers : [],
    last_verified: today,
    ttl_days: 90,
  };
  if (opts.guardMode && opts.guardRegex) {
    meta.guard = { mode: opts.guardMode, regex: opts.guardRegex };
  }

  const fullBody = `# ${title}\n\n${bodyContent}`;
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, serializeFrontmatter(meta, fullBody));
  return { relPath: normRel(relPath), absPath, id: meta.id };
}

function nextGlobalLessonId(cfg) {
  const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: true });
  let maxNum = 0;
  for (const c of cards) {
    const m = String(c.meta.id || '').match(/^GLB-LES-(\d+)$/);
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  return `GLB-LES-${String(maxNum + 1).padStart(3, '0')}`;
}

function parseSpecOSLessonBlock(fileText, lessonId) {
  const blocks = fileText.split(/(?=^###\s+LES-)/m);
  for (const blk of blocks) {
    const hdr = blk.match(/^###\s+(LES-[A-Z0-9-]+)\s*:\s*(.+)$/m);
    if (!hdr) continue;
    if (lessonId && hdr[1].toUpperCase() !== lessonId.toUpperCase()) continue;
    const field = (n) => (blk.match(new RegExp(`^-\\s*\\*\\*${n}:\\*\\*\\s*(.+)$`, 'mi'))?.[1] || '').trim();
    const triggers = [...field('Triggers').matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
    const tags = [...field('Tags').matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
    const rootCause = field('Root Cause');
    const rule = field('Prevention Rule');
    const guardRaw = field('Guard').replace(/^`|`$/g, '');
    const gm = guardRaw.match(/^(forbid|require)\s*:\s*\/(.+)\/[gimsuy]*$/i);
    return {
      sourceId: hdr[1],
      title: hdr[2].trim(),
      triggers,
      tags,
      rootCause,
      rule,
      guard: gm ? { mode: gm[1].toLowerCase(), regex: gm[2] } : null,
    };
  }
  return null;
}

export function promoteCard(cfg, opts = {}) {
  const srcPath = path.resolve(opts.sourcePath || '');
  if (!fs.existsSync(srcPath)) throw new Error(`Source file not found: ${srcPath}`);
  const raw = fs.readFileSync(srcPath, 'utf8');

  let title = '';
  let body = '';
  let stacks = opts.stacks?.length ? opts.stacks : ['any'];
  let layers = opts.layers?.length ? opts.layers : ['general'];
  let triggers = [];
  let guard = null;

  if (/^###\s+LES-/m.test(raw) && !raw.startsWith('---')) {
    const parsed = parseSpecOSLessonBlock(raw, opts.lessonId);
    if (!parsed) throw new Error(`No matching SpecOS LES-* block found in ${srcPath}`);
    title = parsed.title;
    triggers = parsed.triggers;
    layers = parsed.tags.length ? parsed.tags : layers;
    guard = parsed.guard;
    body = `# ${title}\n\n- **Root Cause:** ${parsed.rootCause}\n- **Prevention Rule:** ${parsed.rule}`;
  } else {
    const card = parseCard(srcPath, cfg);
    title = card.title;
    body = card.body;
    stacks = Array.isArray(card.meta.stacks) && card.meta.stacks.length ? card.meta.stacks : stacks;
    layers = Array.isArray(card.meta.layers) && card.meta.layers.length ? card.meta.layers : layers;
    triggers = Array.isArray(card.meta.triggers) ? card.meta.triggers : [];
    guard = card.meta.guard || null;
  }

  const check = sanitizeText(`${title}\n${body}`, cfg);
  if (!check.clean) {
    throw new Error(`Sanitizer BLOCKED promotion:\n- ${check.findings.join('\n- ')}`);
  }

  const category = slugify(opts.category || 'backend-apis');
  const id = nextGlobalLessonId(cfg);
  const relDest = path.join('02-global-immunity', category, `${slugify(title)}.md`);
  const absDest = assertInsideDir(cfg.rootDir, relDest);
  const today = new Date().toISOString().slice(0, 10);

  const meta = {
    id,
    type: 'immunity-lesson',
    epistemic: opts.epistemic || 'battle-tested',
    authority: opts.authority || 'hard-rule',
    stacks,
    layers,
    triggers,
    last_verified: today,
    ttl_days: cfg.defaultTTL['immunity-lesson'] || 730,
  };
  if (guard?.mode && guard?.regex) meta.guard = guard;

  const content = serializeFrontmatter(meta, body);
  if (!opts.dryRun) {
    fs.mkdirSync(path.dirname(absDest), { recursive: true });
    fs.writeFileSync(absDest, content);
  }
  return { id, relPath: normRel(relDest), dryRun: Boolean(opts.dryRun), content };
}

export function seedSpecOSProject(cfg, opts = {}) {
  const targetDir = path.resolve(opts.targetDir || '');
  if (!fs.existsSync(targetDir)) throw new Error(`Target SpecOS directory not found: ${targetDir}`);

  let stacks = (opts.stacks || []).map((s) => s.toLowerCase()).filter(Boolean);
  const specosCfgPath = path.join(targetDir, 'specos.config.json');
  if (stacks.length === 0 && fs.existsSync(specosCfgPath)) {
    const sc = JSON.parse(fs.readFileSync(specosCfgPath, 'utf8'));
    for (const prof of sc.stackProfiles || []) {
      for (const tok of String(prof).toLowerCase().split(/[-_/]+/)) {
        if (tok && tok !== 'legacy' && tok !== 'fullstack') stacks.push(tok === 'ts' ? 'typescript' : tok);
      }
    }
  }
  stacks = [...new Set(stacks)];

  const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: false }).filter((c) => {
    if (c.meta.type !== 'immunity-lesson') return false;
    if (c.meta.epistemic === 'graduated' || c.meta.epistemic === 'deprecated') return false;
    if (stacks.length === 0) return true;
    const cs = (Array.isArray(c.meta.stacks) ? c.meta.stacks : []).map((s) => String(s).toLowerCase());
    return cs.includes('any') || stacks.some((s) => cs.includes(s));
  });

  const blocks = cards.map((c, idx) => {
    const num = String(idx + 1).padStart(3, '0');
    const trigs = (Array.isArray(c.meta.triggers) && c.meta.triggers.length ? c.meta.triggers : ['**/*']).map((t) => `\`${t}\``).join(', ');
    const tags = (Array.isArray(c.meta.layers) && c.meta.layers.length ? c.meta.layers : ['general']).map((t) => `\`${t}\``).join(', ');
    const rc = c.body.match(/^-\s*\*\*Root Cause:\*\*\s*(.+)$/mi)?.[1] || 'Recurring cross-project engineering defect.';
    const rule = c.body.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1] || c.title;
    const guardStr = c.meta.guard?.mode && c.meta.guard?.regex ? `\`${c.meta.guard.mode}: /${c.meta.guard.regex}/\`` : '`none`';
    return [
      `### LES-PRE-${num}: ${c.title}`,
      `- **Triggers:** ${trigs}`,
      `- **Tags:** ${tags}`,
      `- **Status:** \`active\``,
      `- **Scope:** \`seeded:${c.meta.id}\``,
      `- **Root Cause:** ${rc}`,
      `- **Prevention Rule:** ${rule} *(Seeded from SpecBrain \`${c.meta.id}\`)*`,
      `- **Guard:** ${guardStr}`,
    ].join('\n');
  });

  const singleRel = path.join('rules', 'lessons', 'global-preseeded.md');
  const singleAbs = assertInsideDir(targetDir, singleRel);
  const singleMd = [
    '# Mistake Immunity Shard: Pre-Seeded Global Guards (from SpecBrain)',
    '',
    `**Directory:** \`rules/lessons/global-preseeded.md\`  `,
    `**Stacks:** ${stacks.join(', ') || 'all'}  `,
    `**Count:** ${blocks.length} pre-immunized rules`,
    '', '---', '', ...blocks, '',
  ].join('\n');

  // Auto-shard into rules/lessons/global-preseeded/ when >3.2 KB so SpecOS 4 KB lessonSliceMaxKB always passes.
  if (Buffer.byteLength(singleMd, 'utf8') <= 3200) {
    if (!opts.dryRun) {
      fs.mkdirSync(path.dirname(singleAbs), { recursive: true });
      fs.writeFileSync(singleAbs, singleMd);
    }
    return { seededCount: blocks.length, stacks, outPath: singleAbs, shardCount: 1, dryRun: Boolean(opts.dryRun) };
  }

  const shardDir = assertInsideDir(targetDir, path.join('rules', 'lessons', 'global-preseeded'));
  const parts = [];
  let cur = [];
  let curBytes = 220;
  for (const blk of blocks) {
    const bLen = Buffer.byteLength(blk, 'utf8') + 2;
    if (cur.length > 0 && curBytes + bLen > 3400) { parts.push(cur); cur = []; curBytes = 220; }
    cur.push(blk);
    curBytes += bLen;
  }
  if (cur.length > 0) parts.push(cur);

  if (!opts.dryRun) {
    if (fs.existsSync(singleAbs)) fs.rmSync(singleAbs, { force: true });
    fs.mkdirSync(shardDir, { recursive: true });
    const indexRows = [];
    parts.forEach((pBlocks, i) => {
      const pName = `part-${String(i + 1).padStart(2, '0')}.md`;
      const pMd = `# Pre-Seeded Global Guards — Part ${i + 1}\n\n**Stacks:** ${stacks.join(', ') || 'all'} · **Rules:** ${pBlocks.length}\n\n---\n\n${pBlocks.join('\n\n')}\n`;
      fs.writeFileSync(path.join(shardDir, pName), pMd);
      indexRows.push(`| Part ${i + 1} | [\`${pName}\`](${pName}) | ${pBlocks.length} rules |`);
    });
    const idxMd = `# Pre-Seeded Global Guards Index (from SpecBrain)\n\n**Stacks:** ${stacks.join(', ') || 'all'} · **Total Rules:** ${blocks.length} across ${parts.length} shards (\`≤ 4 KB\` each)\n\n| Shard | File | Count |\n|---|---|---|\n${indexRows.join('\n')}\n`;
    fs.writeFileSync(path.join(shardDir, 'INDEX.md'), idxMd);
  }
  return { seededCount: blocks.length, stacks, outPath: shardDir, shardCount: parts.length, dryRun: Boolean(opts.dryRun) };
}
