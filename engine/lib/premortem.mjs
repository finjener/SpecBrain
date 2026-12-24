/**
 * SpecBrain — Pre-Mortem Red-Team Engine.
 * Cross-checks a PLAN.md / PRD against Taste DNA structural checks and
 * battle-tested Global Mistake Immunity traps before coding begins.
 */

import fs from 'node:fs';
import { loadAllCards } from './frontmatter.mjs';

const STACK_DETECTORS = [
  { stack: 'react', re: /\breact\b/i },
  { stack: 'vite', re: /\bvite\b/i },
  { stack: 'nextjs', re: /\bnext\.?js\b/i },
  { stack: 'typescript', re: /\btypescript\b|\b\.tsx?\b/i },
  { stack: 'css', re: /\bcss\b|\bscss\b|\btailwind\b|\bresponsive\b|\bmobile\b/i },
  { stack: 'php', re: /\bphp\b|\bmoodle\b|\blaravel\b/i },
  { stack: 'python', re: /\bpython\b|\bfastapi\b|\bdjango\b|\bsqlalchemy\b/i },
  { stack: 'sql', re: /\bpostgres|\bmariadb\b|\bmysql\b|\bsqlite\b|\bsql\b|\bmigration/i },
  { stack: 'mobile', re: /\bmobile\b|\bios\b|\bandroid\b|\btablet\b|\btouch\b|\bresponsive\b/i },
];

const STRUCTURAL_RED_FLAGS = [
  {
    id: 'PM-SHARED',
    triggerRe: /\b(multi-surface|landing\b.*\bspa|web\b.*\bmobile|admin\b.*\bportal)\b/is,
    safeguardRe: /@shared|\bshared\/|\bmonorepo\b|\bsingle source\b/i,
    risk: 'Multiple surfaces mentioned without an explicit `@shared` single-source core (high cross-surface copy-drift risk).',
  },
  {
    id: 'PM-PRIVACY',
    triggerRe: /\b(user|customer|student|patient|account|profile|pii|email|payment|billing)\b/i,
    safeguardRe: /\bsoft-delete\b|\bdeleted_at\b|\bprivacy\b|\bgdpr\b|\bkvkk\b|\berasure\b/i,
    risk: 'Personal/account data present without explicit soft-delete or single-user privacy erasure policy.',
  },
  {
    id: 'PM-RATELIMIT',
    triggerRe: /\b(public|guest|uploads?|webhooks?|login|signup|endpoints?|apis?)\b/i,
    safeguardRe: /\brate[\s-]?limit|\bthrottle\b|\b429\b/i,
    risk: 'Public or write endpoints described without fail-closed rate limiting / quota calibration.',
  },
  {
    id: 'PM-AUTHZ',
    triggerRe: /\b(admin|staff|manager|coach|parent|tenant|multi-tenant|role)\b/i,
    safeguardRe: /\bidor\b|\bbola\b|\bauthz\b|\btenant_id\b|\bownership\b|\brbac\b/i,
    risk: 'Multi-role system described without explicit object-level ownership (BOLA/IDOR) enforcement.',
  },
  {
    id: 'PM-DEPLOY',
    triggerRe: /\b(ftp|ftps|shared hosting|cpanel|non-atomic|moodle)\b/i,
    safeguardRe: /\brequire_once\b|\bcache purge\b|\broll[\s-]?back\b|\bcold[\s-]?cache\b/i,
    risk: 'Non-atomic deployment target detected without stale-autoloader/cache-window safeguards.',
  },
  {
    id: 'PM-MODULARITY',
    triggerRe: /\b(dashboard|portal|saas|platform|editor|game)\b/i,
    safeguardRe: /\bmodul|\bfeature|\bbudget|\bspecos\b|\bratchet\b/i,
    risk: 'Complex application surface planned without explicit file/folder modularity budgets or thin route shims.',
  },
  {
    id: 'PM-WORKING-SET',
    triggerRe: /\b(full rewrite|all modules|all portals|entire codebase|monolith refactor|across all)\b/i,
    safeguardRe: /\b(phase\s*[12]|faz\s*[12]|slice|working set|incremental|barrel|index\.)\b/i,
    risk: 'Broad multi-module scope planned without explicit phased slicing or bounded LLM working sets (<=10 files / <=15K code tokens per phase).',
  },
];

const FILE_PATH_RE = /\b[a-zA-Z0-9_-]+\/(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+\.(?:tsx?|jsx?|mjs|py|php|css|scss|go|rs)\b/g;

export function runPreMortem(cfg, { planPath = null, planText = null } = {}) {
  const text = planText !== null ? String(planText) : (planPath && fs.existsSync(planPath) ? fs.readFileSync(planPath, 'utf8') : '');
  if (!text.trim()) {
    throw new Error('Pre-mortem requires either an existing planPath or non-empty planText.');
  }

  const detectedStacks = STACK_DETECTORS.filter((d) => d.re.test(text)).map((d) => d.stack);
  const redFlags = [];
  for (const rf of STRUCTURAL_RED_FLAGS) {
    if (rf.triggerRe.test(text) && !rf.safeguardRe.test(text)) {
      redFlags.push({ id: rf.id, risk: rf.risk });
    }
  }
  const mentionedFiles = new Set(text.match(FILE_PATH_RE) || []);
  const hasWorkingSetFlag = redFlags.some((f) => f.id === 'PM-WORKING-SET');
  if (!hasWorkingSetFlag && mentionedFiles.size > (cfg.workingSet?.maxFiles ?? 10) && !/\b(phase\s*[12]|faz\s*[12]|slice|working set|incremental)\b/i.test(text)) {
    redFlags.push({
      id: 'PM-WORKING-SET',
      risk: `Plan references ${mentionedFiles.size} source files (> ${cfg.workingSet?.maxFiles ?? 10} working-set cap) without explicit phased slicing.`,
    });
  }

  const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: false });
  const traps = cards.filter((c) => {
    if (c.meta.type !== 'immunity-lesson') return false;
    if (c.meta.epistemic === 'graduated' || c.meta.epistemic === 'deprecated') return false;
    const cStacks = (Array.isArray(c.meta.stacks) ? c.meta.stacks : []).map((s) => String(s).toLowerCase());
    const cLayers = (Array.isArray(c.meta.layers) ? c.meta.layers : []).map((s) => String(s).toLowerCase());
    return (
      cStacks.includes('any') ||
      detectedStacks.some((s) => cStacks.includes(s) || cLayers.includes(s))
    );
  });

  const tasteCards = cards.filter((c) => c.meta.type === 'taste');

  const lines = [
    '# SpecBrain Pre-Mortem Red-Team Report',
    `Detected Stacks & Surfaces: ${detectedStacks.join(', ') || 'general'}`,
    '',
    `## 1. Structural Taste DNA Red Flags (${redFlags.length})`,
  ];
  if (redFlags.length === 0) {
    lines.push('- None detected — plan explicitly addresses core Taste DNA safeguards.');
  } else {
    for (const rf of redFlags) lines.push(`- **[${rf.id}]** ${rf.risk}`);
  }

  lines.push('', `## 2. Matching Battle-Tested Immunity Traps (${traps.length})`);
  for (const t of traps.slice(0, 10)) {
    const rule = t.body.match(/^-\s*\*\*Prevention Rule:\*\*\s*(.+)$/mi)?.[1] || t.title;
    const guardTag = t.meta.guard?.mode ? ` [Guard:${t.meta.guard.mode}]` : '';
    lines.push(`- **${t.meta.id}** (${t.relPath})${guardTag}: ${rule}`);
  }

  lines.push('', `## 3. Applicable Taste DNA Anchors (${tasteCards.length})`);
  for (const tc of tasteCards) {
    lines.push(`- \`${tc.meta.id}\` — ${tc.title} (\`${tc.relPath}\`)`);
  }

  return {
    detectedStacks,
    redFlags,
    trapCount: traps.length,
    markdown: lines.join('\n'),
  };
}
