/**
 * On-call "Compose message" step (e2e-manual.yml): the Telegram message in the chat language: the header (run result,
 * counts, reasons, run link), the deterministic flag culprit lines, the investigation report (or the raw results when
 * it failed), the flags not probed and the line to continue in Claude Code. Writes oncall/message.txt.
 * Env: CHAT_LANGUAGE, RUN_URL, E2E_RESULT.
 * Usage: node scripts/oncall/compose-message.mjs
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { LANGUAGES, supportedLanguage, t } from './lib/i18n.mjs';

const language = supportedLanguage(process.env.CHAT_LANGUAGE);
const runUrl = process.env.RUN_URL;
const readJson = (path, fallback) =>
  existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback;
const readText = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : '');

const r = readJson('oncall/results-summary.json');
const e2e = process.env.E2E_RESULT;
const result = ['success', 'failure', 'cancelled', 'skipped'].includes(e2e)
  ? t(language, `result.${e2e}`)
  : e2e;
const header =
  `${t(language, 'header.title', { result })}\n` +
  (r.found
    ? `${t(language, 'header.counts', { total: r.total, passed: r.passed, failed: r.failed.length, flaky: r.flaky.length })}\n`
    : `${t(language, 'header.no_results')}\n`) +
  `${t(language, 'header.reason', { reasons: readText('oncall/reasons.txt') || '?' })}\n` +
  `${runUrl}\n\n`;

const report = readText('oncall/report.txt').trim();
const fallback =
  `${t(language, 'report.fallback')}\n` +
  [...r.failed, ...r.flaky]
    .map((test) => `${test.status} [${test.project}] ${test.title}: ${test.error.split('\n')[0]}`)
    .join('\n');

// Flags not probed: always stated, independent of the investigation text
const probe = readJson('oncall/probe/summary.json', null);
const overLimit = (probe?.skipped ?? []).filter((x) => x.kind === 'limit').map((x) => x.flag);
const nonBoolean = (probe?.skipped ?? [])
  .filter((x) => x.kind === 'non_boolean')
  .map((x) => x.flag);
const probeNote =
  (overLimit.length
    ? `\n\n${t(language, 'probe.over_limit', { limit: probe.probed.length, flags: overLimit.join(', ') })}`
    : '') +
  (nonBoolean.length
    ? `\n\n${t(language, 'probe.non_boolean', { flags: nonBoolean.join(', ') })}`
    : '');

// Flag culprits (scripts/oncall/confirm-flag-culprit.mjs): deterministic, independent of the investigation
const culprits = readJson('oncall/culprits/summary.json', []);
const day = (iso) =>
  new Date(iso).toLocaleDateString(LANGUAGES[language].locale, {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Europe/Warsaw',
  });
const carried = (c) =>
  c.carriedFrom && c.result !== 'skipped_limit'
    ? t(language, 'culprit.from_run', { day: day(c.carriedFrom.date) })
    : '';
const testName = (c) => {
  const from = carried(c);
  const note =
    c.status === 'flaky' ? [t(language, 'culprit.flaky'), from].filter(Boolean).join(', ') : from;
  return `[${c.project}] ${c.title}${note ? ` (${note})` : ''}`;
};
const culpritLine = (c) => {
  const vars = {
    test: testName(c),
    culprit: c.culprit,
    runs: c.runs,
    set: (c.set || []).join(', '),
    suspects: c.suspects,
  };
  switch (c.result) {
    case 'culprit':
      return t(language, 'culprit.culprit', vars);
    case 'interaction':
      return t(language, 'culprit.interaction', vars);
    case 'not_reproduced':
      return t(language, 'culprit.not_reproduced', vars);
    case 'not_flags':
      return t(language, 'culprit.not_flags', vars);
    case 'no_suspects':
      return t(
        language,
        c.status === 'flaky' ? 'culprit.no_suspects_flaky' : 'culprit.no_suspects',
        vars
      );
    default:
      return `🔎 ${vars.test}: ${c.result}`;
  }
};
const culpritLines = culprits.filter((c) => c.result !== 'skipped_limit').map(culpritLine);
const culpritsSkipped = culprits.filter((c) => c.result === 'skipped_limit').map(testName);
const culpritNote =
  culpritLines.length || culpritsSkipped.length
    ? culpritLines.join('\n') +
      (culpritsSkipped.length
        ? `${culpritLines.length ? '\n' : ''}${t(language, 'culprit.skipped', { tests: culpritsSkipped.join('; ') })}`
        : '') +
      '\n\n'
    : '';

const followUp = `\n\n${t(language, 'follow_up', { url: runUrl })}`;
writeFileSync(
  'oncall/message.txt',
  header + culpritNote + (report || fallback) + probeNote + followUp
);
