/**
 * SpecBrain — Domain & Secret Sanitizer.
 * Blocks secrets, private keys, credentials, real emails, private URLs,
 * and project-specific forbidden terms from entering global L2 memory.
 */

const SECRET_PATTERNS = [
  { label: 'Private key block', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { label: 'OpenAI/Stripe-style secret key', re: /\b(?:sk|rk|pk)_(?:live|test|proj)_[A-Za-z0-9_-]{12,}\b/ },
  { label: 'GitHub PAT token', re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
  { label: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{30,}\b/ },
  { label: 'Slack token', re: /\bxox[baprs]-[0-9A-Za-z-]{15,}\b/ },
  { label: 'AWS Access Key ID', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: 'Database connection string with credentials', re: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis):\/\/[^:\s]+:[^@\s]+@[^\s]+/i },
  { label: 'Hardcoded password assignment', re: /\b(?:DB_PASSWORD|API_SECRET|JWT_SECRET|STRIPE_SECRET_KEY|PASSWORD)\s*[:=]\s*["']?[^"'\s<{$]{6,}/i },
];

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g;
const PRIVATE_HOST_RE = /\bhttps?:\/\/(?:10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|[^/\s]+\.(?:internal|corp|lan|local))\b/gi;

export function sanitizeText(text, cfg = {}) {
  const findings = [];
  const src = String(text || '');

  for (const { label, re } of SECRET_PATTERNS) {
    if (re.test(src)) findings.push(`Blocked secret pattern: ${label}`);
  }

  const allowedDomains = new Set((cfg.sanitizer?.allowedEmailDomains || ['example.com', 'example.org', 'specbrain.local']).map((d) => d.toLowerCase()));
  for (const m of src.matchAll(EMAIL_RE)) {
    const domain = m[1].toLowerCase();
    if (!allowedDomains.has(domain)) {
      findings.push(`Blocked non-example email address: ${m[0]}`);
    }
  }

  for (const m of src.matchAll(PRIVATE_HOST_RE)) {
    findings.push(`Blocked internal/private URL: ${m[0]}`);
  }

  for (const term of cfg.sanitizer?.forbiddenTerms || []) {
    if (!term) continue;
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(escaped, 'i').test(src)) {
      findings.push(`Blocked project-specific forbidden term: "${term}"`);
    }
  }

  return { clean: findings.length === 0, findings };
}
