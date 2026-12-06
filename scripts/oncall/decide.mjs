/**
 * On-call "Decide" step (e2e-manual.yml): why the run needs a report, in the chat language. Writes oncall/reasons.txt
 * and `report=true|false` to GITHUB_OUTPUT. Env: CHAT_LANGUAGE, FORCE_REPORT, FLAGS_OUTCOME.
 * Usage: node scripts/oncall/decide.mjs
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { t } from './lib/i18n.mjs';

const language = process.env.CHAT_LANGUAGE;
const readJson = (path, fallback) =>
  existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback;

const r = readJson('oncall/results-summary.json');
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
if (process.env.FORCE_REPORT === 'true') reasons.push(t(language, 'reason.forced'));

console.log(reasons.length ? `report: ${reasons.join(', ')}` : 'all good, no report');
if (process.env.GITHUB_OUTPUT)
  appendFileSync(process.env.GITHUB_OUTPUT, `report=${reasons.length ? 'true' : 'false'}\n`);
writeFileSync('oncall/reasons.txt', reasons.join(', '));
