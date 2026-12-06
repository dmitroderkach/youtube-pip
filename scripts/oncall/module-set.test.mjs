// The module-set Kevlar loader's lazy modules (scripts/oncall/lib/module-set.mjs).
// Run: node --test scripts/oncall/module-set.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moduleSetUrls } from './lib/module-set.mjs';

const LOADER =
  'https://www.youtube.com/s/_/ytmainappweb/_/js/k=ytmainappweb.base_module_set.en_US.x.2021.O/am=AAA/d=1/rs=RS/m=base';
const source = (graph) =>
  `var {_ModuleManager_initialize}=_;_ModuleManager_initialize('${graph}',[]);\n}catch(e){}`;

test('every module of the graph but base and the shared sy… ones, in the loader URL', () => {
  const urls = moduleSetUrls(LOADER, source('base/sy0/sy1:1/late:2/rEJS/app:1,3/U6hftf:cg,el'));
  assert.deepEqual(urls, [LOADER.replace(/m=base$/, 'm=late,rEJS,app,U6hftf')]);
});

test('long module lists are split under the URL limit, keeping every module', () => {
  const names = Array.from({ length: 900 }, (_, i) => `Mod${i}x`);
  const urls = moduleSetUrls(LOADER, source(['base', ...names].join('/')));
  assert.ok(urls.length > 1);
  for (const url of urls) assert.ok(url.length <= 4000, `${url.length}`);
  const requested = urls.flatMap((url) => url.slice(url.indexOf('/m=') + 3).split(','));
  assert.deepEqual(requested, names);
});

test('a loader without a module graph gives no URLs (the scan then fails loudly)', () => {
  assert.deepEqual(moduleSetUrls(LOADER, 'no graph here'), []);
});
