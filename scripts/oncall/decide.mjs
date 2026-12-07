/**
 * On-call "Decide" step (e2e-manual.yml): whether the run needs a report and why, in the chat language. Writes
 * oncall/decision for the template's agent run (docs/ONCALL.md): one `report=yes|no` line and a `reason=<text>` line
 * per reason. A manual run's force_report is the agent run's `report: always`, which adds its own reason.
 * Env: CHAT_LANGUAGE (the template's chat-language action), FLAGS_OUTCOME (needs.flags.result).
 * Usage: node scripts/oncall/decide.mjs
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { t } from './lib/i18n.mjs';

const language = process.env.CHAT_LANGUAGE;
const readJson = (path, fallback) =>
  existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback;

const r = readJson('oncall/results-summary.json', { found: false, failed: [], flaky: [] });
const f = readJson('oncall/flags/flags.json', null);
const reasons = [];
if (!r.found) reasons.push(t(language, 'reason.no_results'));
if (r.failed.length) reasons.push(t(language, 'reason.failed', { n: r.failed.length }));
if (r.flaky.length) reasons.push(t(language, 'reason.flaky', { n: r.flaky.length }));
if (process.env.FLAGS_OUTCOME !== 'success') reasons.push(t(language, 'reason.flags_broken'));
if (f && f.newCodeFlags.length)
  reasons.push(t(language, 'reason.new_code_flags', { n: f.newCodeFlags.length }));
if (f && f.newFlags.length) reasons.push(t(language, 'reason.new_flags', { n: f.newFlags.length }));
const culprits = readJson('oncall/culprits/summary.json', []);
const carriedChecked = culprits.filter((c) => c.carriedFrom && c.result !== 'skipped_limit').length;
if (carriedChecked) reasons.push(t(language, 'reason.carried', { n: carriedChecked }));

console.log(reasons.length ? `report: ${reasons.join(', ')}` : 'all good, no report');
writeFileSync(
  'oncall/decision',
  [`report=${reasons.length ? 'yes' : 'no'}`, ...reasons.map((reason) => `reason=${reason}`)].join(
    '\n'
  ) + '\n'
);
