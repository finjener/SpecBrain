#!/usr/bin/env node
/**
 * SpecBrain — Zero-Dependency Engineering Second Brain & Context Compiler CLI.
 *
 * Commands:
 *   context [--mode code|plan|debug|review] [--stack a,b] [--files p1,p2] [--query q] [--project dir] [--budget N]
 *   search <query> [--type t] [--stack s] [--layer l] [--min-epistemic e] [--include-quarantine]
 *   capture --title "..." --body "..." [--bucket proposals|ideas|research-clips] [--stack a,b] [--layer a,b]
 *   promote <source-file> [--id LES-001] [--category backend-apis] [--stack a,b] [--dry-run]
 *   premortem <plan-file>
 *   seed-project <specos-dir> [--stacks a,b] [--dry-run]
 *   guard [--files a,b] [--cwd dir] [--staged] [--warn-only]
 *   scope-budget [--cwd dir] [--files a,b] [--staged] [--no-imports] [--strict]
 *   index [--rebuild] [--clear] [--stats]
 *   install [--target dir] [--uninstall] [--status] [--dry-run]
 *   doctor [--prune] [--scope <name>]
 *   verify
 */

import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ANSI, log, loadConfig } from './lib/fs-utils.mjs';
import { loadAllCards } from './lib/frontmatter.mjs';
import { searchCards } from './lib/search.mjs';
import { compileContext } from './lib/compiler.mjs';
import { runPreMortem } from './lib/premortem.mjs';
import { captureCard, promoteCard, seedSpecOSProject } from './lib/bridge.mjs';
import { runGuards, formatGuardViolations } from './lib/guards.mjs';
import { analyzeScopeBudget, formatScopeReport } from './lib/scope-budget.mjs';
import { clearCache, getCacheStats, syncFts5Index } from './lib/cache.mjs';
import { runDoctor, runVerify } from './lib/doctor.mjs';

const args = process.argv.slice(2);
const opts = {
  root: null, cwd: process.cwd(), mode: 'code', stack: '', stacks: '', files: '', layer: '',
  query: '', project: null, budget: null, type: null, minEpistemic: null,
  bucket: 'proposals', title: '', body: '', id: null, category: 'backend-apis',
  scope: null, guardMode: null, guardRegex: null,
  includeQuarantine: false, dryRun: false, prune: false, staged: false, warnOnly: false,
  rebuild: false, clear: false, stats: false, fts5: false, noCache: false, noImports: false, strict: false,
};
const positional = [];

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  const next = () => args[++i];
  if (a === '--root') opts.root = next();
  else if (a === '--cwd') opts.cwd = next();
  else if (a === '--mode') opts.mode = next();
  else if (a === '--stack' || a === '--stacks') opts.stacks = next();
  else if (a === '--files') opts.files = next();
  else if (a === '--layer' || a === '--layers') opts.layer = next();
  else if (a === '--query') opts.query = next();
  else if (a === '--project') opts.project = next();
  else if (a === '--budget') opts.budget = Number(next());
  else if (a === '--type') opts.type = next();
  else if (a === '--min-epistemic') opts.minEpistemic = next();
  else if (a === '--bucket') opts.bucket = next();
  else if (a === '--title') opts.title = next();
  else if (a === '--body') opts.body = next();
  else if (a === '--id') opts.id = next();
  else if (a === '--category') opts.category = next();
  else if (a === '--scope') opts.scope = next();
  else if (a === '--guard-mode') opts.guardMode = next();
  else if (a === '--guard-regex') opts.guardRegex = next();
  else if (a === '--include-quarantine') opts.includeQuarantine = true;
  else if (a === '--dry-run') opts.dryRun = true;
  else if (a === '--prune') opts.prune = true;
  else if (a === '--staged') opts.staged = true;
  else if (a === '--warn-only') opts.warnOnly = true;
  else if (a === '--rebuild') opts.rebuild = true;
  else if (a === '--clear') opts.clear = true;
  else if (a === '--stats') opts.stats = true;
  else if (a === '--fts5') opts.fts5 = true;
  else if (a === '--no-cache') opts.noCache = true;
  else if (a === '--no-imports') opts.noImports = true;
  else if (a === '--strict') opts.strict = true;
  else if (!a.startsWith('--')) positional.push(a);
}

const cmd = positional[0] || 'verify';
const cfg = loadConfig(opts.root);
const splitCsv = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);

try {
  switch (cmd) {
    case 'context': {
      const res = compileContext(cfg, {
        mode: opts.mode,
        stacks: splitCsv(opts.stacks),
        files: [...splitCsv(opts.files), ...positional.slice(1)],
        layers: splitCsv(opts.layer),
        query: opts.query,
        projectPath: opts.project,
        tokenBudget: opts.budget,
        includeQuarantine: opts.includeQuarantine,
      });
      console.log(res.markdown);
      break;
    }
    case 'search': {
      const q = opts.query || positional.slice(1).join(' ');
      const cards = loadAllCards(cfg, { includeQuarantine: opts.includeQuarantine, includeArchive: false, noCache: opts.noCache });
      const hits = searchCards(cards, q, {
        type: opts.type, stack: opts.stacks, layer: opts.layer,
        minEpistemic: opts.minEpistemic, includeQuarantine: opts.includeQuarantine,
        cfg, forceFts5: opts.fts5,
      });
      log(`\n[SEARCH] ${hits.length} match(es) for "${q || '*'}"`, ANSI.cyan);
      for (const h of hits) {
        log(`- [${h.score}] ${h.card.meta.id} (${h.card.relPath}) — ${h.card.title} [${h.card.meta.epistemic}/${h.card.meta.authority}]`);
      }
      break;
    }
    case 'capture': {
      const res = captureCard(cfg, {
        bucket: opts.bucket, title: opts.title, body: opts.body,
        stacks: splitCsv(opts.stacks), layers: splitCsv(opts.layer),
        triggers: splitCsv(opts.files), guardMode: opts.guardMode, guardRegex: opts.guardRegex,
      });
      log(`[CAPTURED] ${res.id} -> ${res.relPath} (quarantined until promoted)`, ANSI.green);
      break;
    }
    case 'promote': {
      const res = promoteCard(cfg, {
        sourcePath: positional[1], lessonId: opts.id, category: opts.category,
        stacks: splitCsv(opts.stacks), layers: splitCsv(opts.layer), dryRun: opts.dryRun,
      });
      log(`[PROMOTED${res.dryRun ? ' DRY-RUN' : ''}] ${res.id} -> ${res.relPath}`, ANSI.green);
      break;
    }
    case 'premortem': {
      const res = runPreMortem(cfg, { planPath: positional[1] });
      console.log(res.markdown);
      break;
    }
    case 'seed-project': {
      const res = seedSpecOSProject(cfg, {
        targetDir: positional[1], stacks: splitCsv(opts.stacks), dryRun: opts.dryRun,
      });
      log(`[SEEDED${res.dryRun ? ' DRY-RUN' : ''}] ${res.seededCount} global immunity rule(s) -> ${res.outPath} (stacks: ${res.stacks.join(', ') || 'all'})`, ANSI.green);
      break;
    }
    case 'guard': {
      const files = [...splitCsv(opts.files), ...positional.slice(1)];
      const res = runGuards(cfg, { files, cwd: opts.cwd, staged: opts.staged });
      if (res.violations.length === 0) {
        log(`[PASS] Checked ${res.checkedFiles} file(s) against ${res.guardCount} active mechanical guard(s) (0 violations).`, ANSI.green);
        process.exit(0);
      }
      log(formatGuardViolations(res), ANSI.red);
      process.exit(opts.warnOnly ? 0 : 1);
    }
    case 'scope-budget': {
      const files = [...splitCsv(opts.files), ...positional.slice(1)];
      const rep = analyzeScopeBudget(cfg, {
        cwd: opts.cwd, files, staged: opts.staged, withImports: !opts.noImports,
      });
      console.log(formatScopeReport(rep));
      if (opts.strict && !rep.ok) process.exit(1);
      break;
    }
    case 'index': {
      if (opts.clear) {
        const cleared = clearCache(cfg);
        log(cleared ? '[OK] Cleared .specbrain-cache/.' : '[INFO] .specbrain-cache/ already absent.', ANSI.green);
        break;
      }
      if (opts.rebuild) {
        clearCache(cfg);
        const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: false });
        const fts = syncFts5Index(cfg, cards, { force: true });
        log(`[INDEX] Rebuilt cache (${cards.length} active cards | FTS5: ${fts.available ? (fts.synced ? 'synced' : 'up-to-date') : 'unavailable -> BM25 fallback'}).`, ANSI.green);
      }
      const st = getCacheStats(cfg);
      log(`[STATS] ${st.cacheDir}/ | index.json: ${st.indexExists ? `${st.entryCount} cards (${st.indexBytes} B)` : 'absent'} | fts5.sqlite: ${st.fts5Exists ? `${st.fts5Bytes} B` : (st.fts5Available ? 'ready' : 'unsupported')}`, ANSI.cyan);
      break;
    }
    case 'install':
    case 'uninstall':
    case 'status': {
      const installer = path.join(path.dirname(fileURLToPath(import.meta.url)), 'brain-install.mjs');
      const forward = args.filter((a) => a !== cmd);
      if (cmd === 'uninstall' && !forward.includes('--uninstall')) forward.push('--uninstall');
      if (cmd === 'status' && !forward.includes('--status')) forward.push('--status');
      execFileSync(process.execPath, [installer, ...forward], { stdio: 'inherit' });
      break;
    }
    case 'doctor': {
      const res = runDoctor(cfg, { prune: opts.prune, scope: opts.scope });
      process.exit(res.ok ? 0 : 1);
    }
    case 'verify': {
      const ok = runVerify(cfg);
      log('\n------------------------------------------------------------');
      if (ok) {
        log('[OK] SpecBrain verification passed.', ANSI.bold + ANSI.green);
        process.exit(0);
      } else {
        log('[ERROR] SpecBrain verification failed.', ANSI.bold + ANSI.red);
        process.exit(1);
      }
    }
    default:
      log(`Unknown command: ${cmd}`, ANSI.red);
      process.exit(1);
  }
} catch (err) {
  log(`[ERROR] ${err.message}`, ANSI.red);
  process.exit(1);
}
