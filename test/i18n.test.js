const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

test('language can be switched and is remembered', () => {
  const store = new Map();
  const localStorage = { getItem: (key) => store.get(key), setItem: (key, value) => store.set(key, value) };
  const source = fs.readFileSync(require.resolve('../public/i18n.js'), 'utf8');
  const window = {};
  vm.runInNewContext(source, { window, localStorage });
  assert.equal(window.Game9KI18n.t('create'), 'Tạo phòng');
  assert.equal(window.Game9KI18n.t('start', { count: 2 }), 'Bắt đầu trận với 2 người');
  window.Game9KI18n.setLanguage('en');
  assert.equal(window.Game9KI18n.t('create'), 'Create Room');
  const next = {};
  vm.runInNewContext(source, { window: next, localStorage });
  assert.equal(next.Game9KI18n.language, 'en');
});
