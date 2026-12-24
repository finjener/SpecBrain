#!/usr/bin/env node
/**
 * SpecBrain — Opt-in Zero-Dependency Local Stdio MCP Adapter (Tier 3, JSON-RPC 2.0).
 * Keep disabled in shell-capable coding IDEs (use Skill + CLI + brain-hook.mjs instead for 0 idle token tax).
 * Enable only for shell-less GUI clients, write-gated sandboxed swarms, or future warm index backends.
 */

import readline from 'node:readline';
import { loadConfig } from './lib/fs-utils.mjs';
import { loadAllCards } from './lib/frontmatter.mjs';
import { searchCards } from './lib/search.mjs';
import { compileContext } from './lib/compiler.mjs';
import { runPreMortem } from './lib/premortem.mjs';
import { captureCard } from './lib/bridge.mjs';
import { runDoctor } from './lib/doctor.mjs';

const cfg = loadConfig(process.env.SPECBRAIN_ROOT || null);

const TOOLS = [
  {
    name: 'brain_context',
    description: 'Compile a token-budgeted Just-in-Time engineering context combining L1 SpecOS + L2 Global Immunity, Taste DNA, and Playbooks.',
    inputSchema: {
      type: 'object',
      properties: {
        mode: { type: 'string', enum: ['code', 'plan', 'debug', 'review'] },
        stacks: { type: 'array', items: { type: 'string' } },
        files: { type: 'array', items: { type: 'string' } },
        layers: { type: 'array', items: { type: 'string' } },
        query: { type: 'string' },
        projectPath: { type: 'string' },
        tokenBudget: { type: 'number' },
      },
    },
  },
  {
    name: 'brain_search',
    description: 'Search SpecBrain cards using local BM25 weighted ranking with epistemic and stack filters (quarantine excluded by default).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        type: { type: 'string' },
        stack: { type: 'string' },
        layer: { type: 'string' },
        minEpistemic: { type: 'string' },
        limit: { type: 'number' },
      },
      required: ['query'],
    },
  },
  {
    name: 'brain_propose',
    description: 'Write-gated proposal capture into 06-quarantine-inbox/proposals/ with mandatory secret/domain sanitization (never mutates L2 directly).',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        body: { type: 'string' },
        stacks: { type: 'array', items: { type: 'string' } },
        layers: { type: 'array', items: { type: 'string' } },
        triggers: { type: 'array', items: { type: 'string' } },
      },
      required: ['title', 'body'],
    },
  },
  {
    name: 'brain_premortem',
    description: 'Red-team a PLAN.md or PRD text against Taste DNA red flags and battle-tested Global Mistake Immunity traps.',
    inputSchema: {
      type: 'object',
      properties: {
        planPath: { type: 'string' },
        planText: { type: 'string' },
      },
    },
  },
  {
    name: 'brain_doctor',
    description: 'Run a read-only SpecBrain metabolism check (TTL staleness, superseded contradictions, pending proposals).',
    inputSchema: {
      type: 'object',
      properties: { scope: { type: 'string' } },
    },
  },
  {
    name: 'brain_list_immunity',
    description: 'List active Global Mistake Immunity (GLB-LES-*) cards filtered optionally by stack or layer.',
    inputSchema: {
      type: 'object',
      properties: {
        stack: { type: 'string' },
        layer: { type: 'string' },
      },
    },
  },
];

function callTool(name, args = {}) {
  switch (name) {
    case 'brain_context':
      return compileContext(cfg, args).markdown;
    case 'brain_search': {
      const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: false });
      const hits = searchCards(cards, args.query || '', {
        type: args.type, stack: args.stack, layer: args.layer,
        minEpistemic: args.minEpistemic, limit: args.limit || 10,
      });
      return hits.map((h) => `[${h.score}] ${h.card.meta.id} (${h.card.relPath}): ${h.card.title}`).join('\n') || 'No matches.';
    }
    case 'brain_propose': {
      const res = captureCard(cfg, { ...args, bucket: 'proposals' });
      return `Captured quarantined proposal ${res.id} at ${res.relPath} (awaiting human review/promote).`;
    }
    case 'brain_premortem':
      return runPreMortem(cfg, { planPath: args.planPath, planText: args.planText }).markdown;
    case 'brain_doctor': {
      const res = runDoctor(cfg, { prune: false, scope: args.scope || null });
      return JSON.stringify(res, null, 2);
    }
    case 'brain_list_immunity': {
      const cards = loadAllCards(cfg, { includeQuarantine: false, includeArchive: false })
        .filter((c) => c.meta.type === 'immunity-lesson');
      const hits = searchCards(cards, '', { stack: args.stack, layer: args.layer, limit: 50 });
      return hits.map((h) => `${h.card.meta.id} [${(h.card.meta.stacks || []).join(',')}] — ${h.card.title} (${h.card.relPath})`).join('\n');
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (method === 'notifications/initialized') return;
  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'specbrain', version: '1.0.0' },
        },
      });
    } else if (method === 'ping') {
      send({ jsonrpc: '2.0', id, result: {} });
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const origLog = console.log;
      console.log = (...a) => process.stderr.write(a.join(' ') + '\n');
      let text;
      try {
        text = callTool(params?.name, params?.arguments || {});
      } finally {
        console.log = origLog;
      }
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }] } });
    } else if (id !== undefined) {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id !== undefined) {
      send({ jsonrpc: '2.0', id, error: { code: -32000, message: err.message } });
    }
  }
});
