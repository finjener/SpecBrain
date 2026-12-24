/**
 * SpecBrain — Zero-dependency filesystem, config, glob, token, and path-safety utilities.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ENGINE_BRAIN_ROOT = path.resolve(__dirname, '..', '..');

export const ANSI = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

export function log(msg, color = ANSI.reset) {
  console.log(`${color}${msg}${ANSI.reset}`);
}

export const DEFAULT_CONFIG = {
  brainName: 'SpecBrain',
  defaultTokenBudget: 2000,
  excludeDirs: ['.git', 'node_modules', '.specbrain-cache', 'dist', 'build'],
  activeRoots: [
    '01-taste-dna',
    '02-global-immunity',
    '03-playbooks-and-packs',
    '04-knowledge-graph',
    '05-projects-registry',
  ],
  quarantineRoot: '06-quarantine-inbox',
  archiveRoot: '07-cold-archive',
  budgets: {
    cardMaxKB: 4,
    indexMaxKB: 6,
    readmeMaxKB: 16,
    engineModuleLines: 250,
    maxFilesPerDir: 12,
    warnRatio: 0.85,
  },
  defaultTTL: {
    taste: 1095,
    'immunity-lesson': 730,
    playbook: 365,
    'stack-pack': 365,
    concept: 730,
    decision: 1095,
    idea: 90,
  },
  sanitizer: {
    allowedEmailDomains: ['example.com', 'example.org', 'specbrain.local'],
    forbiddenTerms: [],
  },
  scaling: {
    cacheEnabled: true,
    fts5Threshold: 100,
    maxCardsPerGlob: 8,
    dedupThreshold: 0.55,
    quarantineMaxAgeDays: 30,
  },
  workingSet: {
    maxFiles: 10,
    maxLines: 2500,
    maxCodeTokens: 15000,
    softFileLines: 250,
    hardFileLines: 350,
    maxLocalImports: 12,
    maxDirFiles: 12,
  },
  projects: [],
};

export function loadConfig(rootOverride = null) {
  const rootDir = path.resolve(rootOverride || ENGINE_BRAIN_ROOT);
  const cfgPath = path.join(rootDir, 'specbrain.config.json');
  const localCfgPath = path.join(rootDir, 'specbrain.local.json');
  const raw = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {};
  let local = {};
  if (fs.existsSync(localCfgPath)) {
    try { local = JSON.parse(fs.readFileSync(localCfgPath, 'utf8')); } catch { local = {}; }
  }
  const envTerms = String(process.env.SPECBRAIN_FORBIDDEN_TERMS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const mergedAllowed = [...new Set([
    ...DEFAULT_CONFIG.sanitizer.allowedEmailDomains,
    ...(raw.sanitizer?.allowedEmailDomains || []),
    ...(local.sanitizer?.allowedEmailDomains || []),
  ])];
  const mergedForbidden = [...new Set([
    ...DEFAULT_CONFIG.sanitizer.forbiddenTerms,
    ...(raw.sanitizer?.forbiddenTerms || []),
    ...(local.sanitizer?.forbiddenTerms || []),
    ...envTerms,
  ])];
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    ...local,
    budgets: { ...DEFAULT_CONFIG.budgets, ...(raw.budgets || {}), ...(local.budgets || {}) },
    defaultTTL: { ...DEFAULT_CONFIG.defaultTTL, ...(raw.defaultTTL || {}), ...(local.defaultTTL || {}) },
    sanitizer: { allowedEmailDomains: mergedAllowed, forbiddenTerms: mergedForbidden },
    scaling: { ...DEFAULT_CONFIG.scaling, ...(raw.scaling || {}), ...(local.scaling || {}) },
    workingSet: { ...DEFAULT_CONFIG.workingSet, ...(raw.workingSet || {}), ...(local.workingSet || {}) },
    projects: [...new Set([...(raw.projects || []), ...(local.projects || [])])],
    rootDir,
    configPath: cfgPath,
  };
}

export function normRel(p) {
  return String(p || '').replace(/\\/g, '/').replace(/^\.\//, '');
}

export function assertInsideDir(baseDir, targetPath) {
  const absBase = path.resolve(baseDir);
  const absTarget = path.resolve(baseDir, targetPath);
  if (absTarget !== absBase && !absTarget.startsWith(absBase + path.sep)) {
    throw new Error(`Path traversal blocked: "${targetPath}" escapes "${absBase}"`);
  }
  return absTarget;
}

export function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'untitled';
}

export function findFiles(dir, exts = ['.md'], excludeDirs = DEFAULT_CONFIG.excludeDirs) {
  if (!fs.existsSync(dir)) return [];
  const exSet = new Set(excludeDirs);
  const out = [];
  const walk = (cur) => {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!exSet.has(entry.name)) walk(path.join(cur, entry.name));
      } else if (entry.isFile()) {
        if (!exts || exts.length === 0 || exts.some((e) => entry.name.endsWith(e))) {
          out.push(path.join(cur, entry.name));
        }
      }
    }
  };
  walk(dir);
  return out.sort();
}

export function stripCodeFences(md) {
  return md
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`\n]+`/g, '');
}

export function estimateTokens(text) {
  return Math.ceil(String(text || '').length / 4);
}

export function globToRegExp(pattern) {
  const norm = normRel(pattern.trim());
  let re = '^';
  for (let i = 0; i < norm.length; i++) {
    const ch = norm[i];
    if (ch === '*') {
      if (norm[i + 1] === '*') {
        if (norm[i + 2] === '/') { re += '(?:.*/)?'; i += 2; }
        else { re += '.*'; i += 1; }
      } else {
        re += '[^/]*';
      }
    } else if (ch === '?') {
      re += '[^/]';
    } else if (ch === '{') {
      const end = norm.indexOf('}', i);
      if (end > i) {
        const opts = norm.slice(i + 1, end).split(',').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        re += `(?:${opts.join('|')})`;
        i = end;
      } else {
        re += '\\{';
      }
    } else {
      re += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(re + '$');
}

export function matchesGlob(relPath, pattern) {
  const target = normRel(relPath);
  const pat = normRel(pattern);
  if (!pat) return false;
  if (pat.endsWith('/')) return target.startsWith(pat) || target.includes('/' + pat);
  return globToRegExp(pat).test(target);
}
