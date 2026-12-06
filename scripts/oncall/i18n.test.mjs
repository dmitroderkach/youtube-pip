// On-call texts in the chat language (scripts/oncall/lib/i18n.mjs). Run: node --test scripts/oncall/i18n.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  CATALOGUES,
  DEFAULT_LANGUAGE,
  LANGUAGES,
  languageFromSettings,
  supportedLanguage,
  t,
} from './lib/i18n.mjs';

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

test('the chat language comes from shared.language, English when the chat never chose one', () => {
  assert.equal(languageFromSettings({ shared: { language: 'pl' } }), 'pl');
  assert.equal(languageFromSettings({ shared: { language: 'uk' } }), 'uk');
  assert.equal(languageFromSettings({ shared: {} }), DEFAULT_LANGUAGE);
  assert.equal(languageFromSettings({}), DEFAULT_LANGUAGE);
  assert.equal(languageFromSettings(null), DEFAULT_LANGUAGE);
  assert.equal(DEFAULT_LANGUAGE, 'en');
});

test('a language without a catalogue fails instead of reporting in another one', () => {
  assert.throws(
    () => languageFromSettings({ shared: { language: 'de' } }),
    /has no on-call catalogue/
  );
});

test('texts fill their placeholders; an unknown or missing language reads English', () => {
  assert.equal(t('pl', 'reason.failed', { n: 3 }), '3 nie przeszło');
  assert.equal(t('uk', 'header.reason', { reasons: 'x' }), 'Причина: x');
  assert.equal(t(undefined, 'reason.flaky', { n: 1 }), '1 flaky');
  assert.equal(t('', 'failure.title'), '🔴 The on-call broke');
  assert.equal(supportedLanguage('de'), 'en');
  assert.throws(() => t('en', 'no.such.key'), /no on-call text/);
});

test('the investigation prompt names the report language only through the placeholder', () => {
  const prompt = readFileSync(new URL('./investigate-prompt.md', import.meta.url), 'utf8');
  assert.match(prompt, /in \{\{LANGUAGE\}\}/);
  assert.doesNotMatch(prompt, /Ukrainian|[Ѐ-ӿ]/);
});
