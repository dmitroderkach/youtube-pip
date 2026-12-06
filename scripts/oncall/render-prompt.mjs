/**
 * On-call: the investigation prompt (scripts/oncall/investigate-prompt.md) with `{{LANGUAGE}}` set to the chat
 * language's name, so Claude writes the report in it. Env: CHAT_LANGUAGE.
 * Usage: node scripts/oncall/render-prompt.mjs <prompt template> <out file>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { LANGUAGES, supportedLanguage } from './lib/i18n.mjs';

const [template, out] = process.argv.slice(2);
if (!template || !out) throw new Error('usage: render-prompt.mjs <prompt template> <out file>');
const { name } = LANGUAGES[supportedLanguage(process.env.CHAT_LANGUAGE)];
writeFileSync(out, readFileSync(template, 'utf8').replaceAll('{{LANGUAGE}}', name));
