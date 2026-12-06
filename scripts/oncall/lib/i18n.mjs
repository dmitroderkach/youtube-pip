/**
 * On-call texts in the owner's chat language (docs/ONCALL.md, "Language"). The language is the dev bot's one setting
 * for it: `shared.language` in state/settings.json of the dev worker's state bucket, which `/language` sets
 * (scripts/oncall/chat-language.mjs reads it). The same codes as the ai-dev-bot template's chat languages; English
 * when the chat never chose one, as the template's own default.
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
    'reason.forced': 'run by hand with force_report',
    'result.success': 'success',
    'result.failure': 'failure',
    'result.cancelled': 'cancelled',
    'result.skipped': 'skipped',
    'header.title': 'YouTube PiP — daily e2e ({result})',
    'header.counts': '{total} tests: {passed} passed, {failed} failed, {flaky} flaky',
    'header.no_results': 'no e2e results',
    'header.reason': 'Reason: {reasons}',
    'report.fallback': "Claude's investigation failed; raw data:",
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
    follow_up:
      'Continue in Claude Code (in the youtube-pip repository): Investigate the on-call run {url}',
    'failure.title': '🔴 The on-call broke',
    'failure.body':
      'The oncall job failed before the report went out; the e2e results and the flags were not checked.',
  },
  uk: {
    'reason.no_results': 'немає результатів e2e',
    'reason.failed': '{n} впали',
    'reason.flaky': '{n} флейкі',
    'reason.flags_broken': 'читання прапорців зламалось',
    'reason.new_code_flags': '{n} нових прапорців у коді',
    'reason.new_flags': '{n} нових розкочених прапорців',
    'reason.carried': '{n} перевірок прапорців з попередніх прогонів',
    'reason.forced': 'запуск вручну з force_report',
    'result.success': 'успіх',
    'result.failure': 'провал',
    'result.cancelled': 'скасовано',
    'result.skipped': 'пропущено',
    'header.title': 'YouTube PiP — щоденні e2e ({result})',
    'header.counts': '{total} тестів: {passed} пройшли, {failed} впали, {flaky} флейкі',
    'header.no_results': 'результатів e2e немає',
    'header.reason': 'Причина: {reasons}',
    'report.fallback': 'Розслідування Claude не вдалося; сирі дані:',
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
    follow_up: 'Продовжити в Claude Code (у репо youtube-pip): Розбери онкол-прогін {url}',
    'failure.title': '🔴 Онкол зламався',
    'failure.body':
      'Джоба oncall впала до відправки звіту; результати e2e і прапорці не перевірені.',
  },
  pl: {
    'reason.no_results': 'brak wyników e2e',
    'reason.failed': '{n} nie przeszło',
    'reason.flaky': '{n} niestabilnych',
    'reason.flags_broken': 'odczyt flag się nie powiódł',
    'reason.new_code_flags': '{n} nowych flag w kodzie',
    'reason.new_flags': '{n} nowo wdrożonych flag',
    'reason.carried': '{n} sprawdzeń flag z poprzednich przebiegów',
    'reason.forced': 'uruchomienie ręczne z force_report',
    'result.success': 'sukces',
    'result.failure': 'porażka',
    'result.cancelled': 'anulowano',
    'result.skipped': 'pominięto',
    'header.title': 'YouTube PiP — codzienne e2e ({result})',
    'header.counts':
      '{total} testów: {passed} przeszło, {failed} nie przeszło, {flaky} niestabilnych',
    'header.no_results': 'brak wyników e2e',
    'header.reason': 'Powód: {reasons}',
    'report.fallback': 'Analiza Claude się nie powiodła; surowe dane:',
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
    follow_up:
      'Kontynuuj w Claude Code (w repozytorium youtube-pip): Przeanalizuj przebieg dyżuru {url}',
    'failure.title': '🔴 Dyżur się zepsuł',
    'failure.body':
      'Zadanie oncall nie powiodło się przed wysłaniem raportu; wyniki e2e i flagi nie zostały sprawdzone.',
  },
};

export const CATALOGUES = MESSAGES;

/** A supported language code, or the default for anything else. */
export function supportedLanguage(code) {
  return Object.hasOwn(LANGUAGES, code) ? code : DEFAULT_LANGUAGE;
}

/**
 * The chat language of a parsed state/settings.json (`shared.language`); the default when the chat never chose one.
 * An unknown code is an error: the setting is written by `/language` only, so it means a newer language this
 * repository does not know yet, and the report must not silently go out in another one.
 */
export function languageFromSettings(settings) {
  const code = settings && typeof settings === 'object' ? settings.shared?.language : undefined;
  if (code === undefined || code === null || code === '') return DEFAULT_LANGUAGE;
  if (!Object.hasOwn(LANGUAGES, code)) {
    throw new Error(
      `chat language "${code}" has no on-call catalogue (scripts/oncall/lib/i18n.mjs)`
    );
  }
  return code;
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
