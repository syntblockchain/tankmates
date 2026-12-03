const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

test('arena cameras each fill one quarter and only the video is translucent', () => {
  const html = fs.readFileSync(require.resolve('../public/index.html'), 'utf8');
  const document = new JSDOM(html).window.document;
  const rules = [...document.styleSheets[0].cssRules];
  const rule = (selector) => rules.find((item) => item.selectorText === selector).style;
  const grid = rule('.camera-overlay .camera-grid');
  assert.equal(grid.getPropertyValue('inset'), '0');
  assert.equal(grid.getPropertyValue('pointer-events'), 'none');
  const slot = rule('.camera-overlay .camera-slot');
  assert.equal(slot.getPropertyValue('width'), '50%');
  assert.equal(slot.getPropertyValue('height'), '50%');
  assert.equal(slot.getPropertyValue('background'), 'transparent');
  assert.equal(rule('.camera-overlay .camera-slot:not(.camera-idle) .camera-video-mount video').getPropertyValue('opacity'), '0.3');
  assert.equal(rule('#game-canvas').getPropertyValue('filter'), 'brightness(1.15) contrast(1.2)');
  const idle = rule('.camera-overlay .camera-slot.camera-idle');
  assert.equal(idle.getPropertyValue('width'), 'auto');
  assert.equal(idle.getPropertyValue('height'), 'auto');
  assert.equal(rule('.camera-video-mount video.audio-only').getPropertyValue('opacity'), '0');
});
