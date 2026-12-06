/**
 * On-call (docs/ONCALL.md, "Language"): the owner's chat language, from `shared.language` in state/settings.json of
 * the dev worker's private state bucket (STATE_BUCKET, set on the on-call runner task; the task role may read exactly
 * that object). `/language` in the chat sets it; there is no other source. No file or no setting: English, the chat's
 * own default. Any other failed read fails the step: the report must never go out in a language the owner did not
 * choose. Appends `language=<code>` to GITHUB_OUTPUT (or prints it).
 * Usage: node scripts/oncall/chat-language.mjs
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DEFAULT_LANGUAGE, languageFromSettings } from './lib/i18n.mjs';

const bucket = process.env.STATE_BUCKET;
if (!bucket) throw new Error('STATE_BUCKET is not set (runner-oncall task definition)');

const prefix = '/tmp/aws-sdk-s3';
if (!existsSync(`${prefix}/node_modules/@aws-sdk/client-s3`)) {
  execFileSync(
    'npm',
    ['install', '--prefix', prefix, '--no-audit', '--no-fund', '--silent', '@aws-sdk/client-s3@3'],
    { stdio: 'inherit' }
  );
}
const require = createRequire(`${prefix}/index.js`);
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');

let language;
try {
  const client = new S3Client({ region: process.env.AWS_REGION || 'eu-central-1' });
  const response = await client.send(
    new GetObjectCommand({ Bucket: bucket, Key: 'state/settings.json' })
  );
  language = languageFromSettings(JSON.parse(await response.Body.transformToString()));
} catch (error) {
  if (error?.name !== 'NoSuchKey') throw error;
  language = DEFAULT_LANGUAGE;
}

const line = `language=${language}\n`;
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, line);
// The bucket's name (with the account id) stays out of the public job log
console.log(`chat language: ${language}`);
