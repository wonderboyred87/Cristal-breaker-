import test from 'node:test';
import assert from 'node:assert/strict';
import { getBaseUrl, resolveAssetUrl } from './assetUrl';

test('getBaseUrl normalizes trailing slashes and defaults safely', () => {
  assert.equal(getBaseUrl('/crystal-breaker'), '/crystal-breaker/');
  assert.equal(getBaseUrl('/crystal-breaker/'), '/crystal-breaker/');
  assert.equal(getBaseUrl('./'), './');
  assert.equal(getBaseUrl('/'), '/');
  assert.equal(getBaseUrl(''), './');
});

test('resolveAssetUrl prefixes root-relative asset paths with the configured base', () => {
  assert.equal(
    resolveAssetUrl('/assets/game/envs/env_1_cavern.png', '/crystal-breaker/'),
    '/crystal-breaker/assets/game/envs/env_1_cavern.png'
  );
  assert.equal(
    resolveAssetUrl('/src/assets/images/secret_wall_chamber_1798202850806.jpg', './'),
    './src/assets/images/secret_wall_chamber_1798202850806.jpg'
  );
  assert.equal(
    resolveAssetUrl('/assets/game/intro/anime_opening.mp4?v=2', '/my-repo'),
    '/my-repo/assets/game/intro/anime_opening.mp4?v=2'
  );
});

test('resolveAssetUrl preserves absolute, data, blob, and already-relative URLs', () => {
  assert.equal(
    resolveAssetUrl('https://example.com/img.png', '/repo/'),
    'https://example.com/img.png'
  );
  assert.equal(
    resolveAssetUrl('data:image/png;base64,abc', '/repo/'),
    'data:image/png;base64,abc'
  );
  assert.equal(
    resolveAssetUrl('blob:https://example.com/1234', '/repo/'),
    'blob:https://example.com/1234'
  );
  assert.equal(
    resolveAssetUrl('./assets/game/ui/btn_play.png', '/repo/'),
    './assets/game/ui/btn_play.png'
  );
  assert.equal(resolveAssetUrl(undefined, '/repo/'), '');
  assert.equal(resolveAssetUrl('', '/repo/'), '');
});
