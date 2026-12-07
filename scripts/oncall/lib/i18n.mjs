/**
 * youtube-pip's own on-call texts (the decision's reasons, its sections of the report) in the owner's chat language
 * (docs/ONCALL.md, "Language"). The code comes from the ai-dev-bot template's chat-language action (`/language`'s
 * `shared.language`); the same codes as the template's chat languages, English for anything else.
 */

export const DEFAULT_LANGUAGE = 'en';

/** Language codes with their name for the investigation prompt and the locale for dates. */
export const LANGUAGES = {
  en: { name: 'English', locale: 'en-GB' },
  uk: { name: 'Ukrainian', locale: 'uk-UA' },
  pl: { name: 'Polish', locale: 'pl-PL' },
};

const MESSAGES = {
  en: {
    'reason.no_results': 'no e2e results',
    'reason.failed': '{n} failed',
    'reason.flaky': '{n} flaky',
    'reason.flags_broken': 'reading the flags broke',
    'reason.new_code_flags': '{n} new flags in the code',
    'reason.new_flags': '{n} newly rolled-out flags',
    'reason.carried': '{n} flag checks carried over from earlier runs',
    'result.success': 'success',
    'result.failure': 'failure',
    'result.cancelled': 'cancelled',
    'result.skipped': 'skipped',
    'header.title': 'Daily e2e: {result}',
    'header.counts': '{total} tests: {passed} passed, {failed} failed, {flaky} flaky',
    'header.no_results': 'no e2e results',
    'probe.over_limit':
      '⏳ Not run through the tests (limit {limit} per run, they come in the next runs): {flags}',
    'probe.non_boolean': 'ℹ️ Not run (non-boolean values): {flags}',
    'culprit.from_run': 'from the run of {day}',
    'culprit.flaky': 'flaky',
    'culprit.culprit':
      '🎯 Culprit flag: {culprit} — {test}: fails with it, passes without it ({runs} reruns)',
    'culprit.interaction': '🎯 Fails only with the flag combination {set} — {test}',
    'culprit.not_reproduced':
      '🔎 {test}: with the flags of the failed attempt ({suspects}) the test passes — not a flag',
    'culprit.not_flags': '🔎 {test}: fails with the flags turned off too ({suspects}) — not a flag',
    'culprit.no_suspects_flaky': '🔎 {test}: the passing attempt had the same flags — not a flag',
    'culprit.no_suspects': '🔎 {test}: the page had no relevant flags',
    'culprit.skipped':
      '⏳ Not checked for flags (limit per run, checked in the next runs): {tests}',
  },
  uk: {
    'reason.no_results': 'немає результатів e2e',
    'reason.failed': '{n} впали',
    'reason.flaky': '{n} флейкі',
    'reason.flags_broken': 'читання прапорців зламалось',
    'reason.new_code_flags': '{n} нових прапорців у коді',
    'reason.new_flags': '{n} нових розкочених прапорців',
    'reason.carried': '{n} перевірок прапорців з попередніх прогонів',
    'result.success': 'успіх',
    'result.failure': 'провал',
    'result.cancelled': 'скасовано',
    'result.skipped': 'пропущено',
    'header.title': 'Щоденні e2e: {result}',
    'header.counts': '{total} тестів: {passed} пройшли, {failed} впали, {flaky} флейкі',
    'header.no_results': 'результатів e2e немає',
    'probe.over_limit':
      '⏳ Не прогнано тестами (ліміт {limit} за прогін, будуть у наступних): {flags}',
    'probe.non_boolean': 'ℹ️ Не прогнано (не булеві значення): {flags}',
    'culprit.from_run': 'з прогону {day}',
    'culprit.flaky': 'флейк',
    'culprit.culprit':
      '🎯 Прапорець-винуватець: {culprit} — {test}: з ним падає, без нього проходить ({runs} перезапусків)',
    'culprit.interaction': '🎯 Падає лише з комбінацією прапорців {set} — {test}',
    'culprit.not_reproduced':
      '🔎 {test}: з прапорцями спроби, що впала ({suspects}), тест проходить — не прапорець',
    'culprit.not_flags': '🔎 {test}: падає і з вимкненими прапорцями ({suspects}) — не прапорець',
    'culprit.no_suspects_flaky':
      '🔎 {test}: спроба, що пройшла, мала ті самі прапорці — не прапорець',
    'culprit.no_suspects': '🔎 {test}: релевантних прапорців на сторінці не було',
    'culprit.skipped':
      '⏳ Не перевірено на прапорці (ліміт за прогін, перевіримо в наступних): {tests}',
  },
  pl: {
    'reason.no_results': 'brak wyników e2e',
    'reason.failed': '{n} nie przeszło',
    'reason.flaky': '{n} niestabilnych',
    'reason.flags_broken': 'odczyt flag się nie powiódł',
    'reason.new_code_flags': '{n} nowych flag w kodzie',
    'reason.new_flags': '{n} nowo wdrożonych flag',
    'reason.carried': '{n} sprawdzeń flag z poprzednich przebiegów',
    'result.success': 'sukces',
    'result.failure': 'porażka',
    'result.cancelled': 'anulowano',
    'result.skipped': 'pominięto',
    'header.title': 'Codzienne e2e: {result}',
    'header.counts':
      '{total} testów: {passed} przeszło, {failed} nie przeszło, {flaky} niestabilnych',
    'header.no_results': 'brak wyników e2e',
    'probe.over_limit':
      '⏳ Nie przetestowano (limit {limit} na przebieg, będą w kolejnych): {flags}',
    'probe.non_boolean': 'ℹ️ Nie przetestowano (wartości inne niż logiczne): {flags}',
    'culprit.from_run': 'z przebiegu {day}',
    'culprit.flaky': 'niestabilny',
    'culprit.culprit':
      '🎯 Flaga-winowajca: {culprit} — {test}: z nią test nie przechodzi, bez niej przechodzi ({runs} powtórzeń)',
    'culprit.interaction': '🎯 Nie przechodzi tylko z kombinacją flag {set} — {test}',
    'culprit.not_reproduced':
      '🔎 {test}: z flagami nieudanej próby ({suspects}) test przechodzi — to nie flaga',
    'culprit.not_flags':
      '🔎 {test}: nie przechodzi także z wyłączonymi flagami ({suspects}) — to nie flaga',
    'culprit.no_suspects_flaky': '🔎 {test}: udana próba miała te same flagi — to nie flaga',
    'culprit.no_suspects': '🔎 {test}: na stronie nie było istotnych flag',
    'culprit.skipped':
      '⏳ Nie sprawdzono pod kątem flag (limit na przebieg, sprawdzimy w kolejnych): {tests}',
  },
};

export const CATALOGUES = MESSAGES;

/** A supported language code, or the default for anything else. */
export function supportedLanguage(code) {
  return Object.hasOwn(LANGUAGES, code) ? code : DEFAULT_LANGUAGE;
}

/** The text of `key` in `language`, with `{name}` placeholders filled from `vars`. */
export function t(language, key, vars = {}) {
  const catalogue = MESSAGES[supportedLanguage(language)];
  const text = catalogue[key];
  if (text === undefined) throw new Error(`no on-call text "${key}"`);
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    Object.hasOwn(vars, name) ? String(vars[name]) : match
  );
}
