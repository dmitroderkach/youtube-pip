/**
 * On-call "Compose message" step (e2e-manual.yml): youtube-pip's own sections of the report, in the chat language, for
 * the template's agent run (docs/ONCALL.md), which adds the title, the reasons, the run link, the agent's report and
 * the line to continue with the dev worker. Writes oncall/message-extra.txt (the e2e result and counts, the
 * deterministic flag culprit lines, the flags not probed) and oncall/fallback.txt (the raw failed / flaky lines, shown
 * when the investigation produced nothing). Env: CHAT_LANGUAGE, E2E_RESULT.
 * Usage: node scripts/oncall/compose-message.mjs
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { LANGUAGES, supportedLanguage, t } from './lib/i18n.mjs';

const language = supportedLanguage(process.env.CHAT_LANGUAGE);
const readJson = (path, fallback) =>
  existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback;

const r = readJson('oncall/results-summary.json', { found: false, failed: [], flaky: [] });
const e2e = process.env.E2E_RESULT;
const result = ['success', 'failure', 'cancelled', 'skipped'].includes(e2e)
  ? t(language, `result.${e2e}`)
  : e2e;
const header =
  `${t(language, 'header.title', { result })}\n` +
  (r.found
    ? `${t(language, 'header.counts', { total: r.total, passed: r.passed, failed: r.failed.length, flaky: r.flaky.length })}\n`
    : `${t(language, 'header.no_results')}\n`);

const fallback = [...r.failed, ...r.flaky]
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
    ? `\n${t(language, 'probe.over_limit', { limit: probe.probed.length, flags: overLimit.join(', ') })}`
    : '') +
  (nonBoolean.length
    ? `\n${t(language, 'probe.non_boolean', { flags: nonBoolean.join(', ') })}`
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
    ? '\n' +
      culpritLines.join('\n') +
      (culpritsSkipped.length
        ? `${culpritLines.length ? '\n' : ''}${t(language, 'culprit.skipped', { tests: culpritsSkipped.join('; ') })}`
        : '')
    : '';

writeFileSync('oncall/message-extra.txt', header + culpritNote + probeNote);
writeFileSync('oncall/fallback.txt', fallback);
