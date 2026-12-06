/**
 * On-call "Report on-call failure" step (e2e-manual.yml): the message that the job broke before its report went out,
 * in the chat language (English when the language step itself did not get that far). Env: CHAT_LANGUAGE, RUN_URL.
 * Usage: node scripts/oncall/failure-message.mjs <out file>
 */
import { writeFileSync } from 'node:fs';
import { t } from './lib/i18n.mjs';

const [out] = process.argv.slice(2);
if (!out) throw new Error('usage: failure-message.mjs <out file>');
const language = process.env.CHAT_LANGUAGE;
const url = process.env.RUN_URL;
writeFileSync(
  out,
  `${t(language, 'failure.title')}\n${t(language, 'failure.body')}\n${url}\n\n${t(language, 'follow_up', { url })}\n`
);
