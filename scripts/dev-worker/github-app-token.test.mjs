/** Unit tests of github-app-token.mjs: `node --test scripts/dev-worker/*.test.mjs`. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokenRepositories } from './github-app-token.mjs';

test('the token covers GITHUB_REPO and the template repository by default', () => {
  assert.deepEqual(tokenRepositories({ GITHUB_REPO: 'dmitroderkach/youtube-pip' }), [
    'youtube-pip',
    'ai-dev-bot',
  ]);
});

test('GITHUB_EXTRA_REPOS overrides the extra list; bad names and duplicates are dropped', () => {
  assert.deepEqual(
    tokenRepositories({
      GITHUB_REPO: 'o/youtube-pip',
      GITHUB_EXTRA_REPOS: ' other , youtube-pip, ../x, ok.repo_1 ',
    }),
    ['youtube-pip', 'other', 'ok.repo_1']
  );
  assert.deepEqual(tokenRepositories({ GITHUB_REPO: 'o/youtube-pip', GITHUB_EXTRA_REPOS: '' }), [
    'youtube-pip',
  ]);
});

test('without GITHUB_REPO no scoping list (the App installation decides)', () => {
  assert.deepEqual(tokenRepositories({}), []);
});
