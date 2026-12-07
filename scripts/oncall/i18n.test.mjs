// On-call texts in the chat language (scripts/oncall/lib/i18n.mjs). Run: node --test scripts/oncall/i18n.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CATALOGUES, DEFAULT_LANGUAGE, LANGUAGES, supportedLanguage, t } from './lib/i18n.mjs';

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test('every language has a catalogue and the same keys and placeholders as English', () => {
  assert.deepEqual(Object.keys(CATALOGUES).sort(), Object.keys(LANGUAGES).sort());
  for (const [code, catalogue] of Object.entries(CATALOGUES)) {
    assert.deepEqual(
      Object.keys(catalogue).sort(),
      Object.keys(CATALOGUES.en).sort(),
      `keys of ${code}`
    );
    for (const [key, text] of Object.entries(catalogue)) {
      assert.deepEqual(
        placeholders(text),
        placeholders(CATALOGUES.en[key]),
        `placeholders of ${code} ${key}`
      );
    }
  }
});

test('texts fill their placeholders; an unknown or missing language reads English', () => {
  assert.equal(t('pl', 'reason.failed', { n: 3 }), '3 nie przeszło');
  assert.equal(t('uk', 'header.title', { result: 'успіх' }), 'Щоденні e2e: успіх');
  assert.equal(t(undefined, 'reason.flaky', { n: 1 }), '1 flaky');
  assert.equal(t('', 'header.no_results'), 'no e2e results');
  assert.equal(supportedLanguage('de'), 'en');
  assert.equal(DEFAULT_LANGUAGE, 'en');
  assert.throws(() => t('en', 'no.such.key'), /no on-call text/);
});

test('the investigation prompt names the report language only through the placeholder', () => {
  const prompt = readFileSync(new URL('./investigate-prompt.md', import.meta.url), 'utf8');
  assert.match(prompt, /in \{\{LANGUAGE\}\}/);
  assert.doesNotMatch(prompt, /Ukrainian|[Ѐ-ӿ]/);
});
