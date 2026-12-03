const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

function setup(savedMode) {
  const html = fs.readFileSync(require.resolve('../public/index.html'), 'utf8');
  const dom = new JSDOM(html, { url: 'https://example.test/tankmates/', runScripts: 'outside-only' });
  const { window } = dom;
  if (savedMode) window.localStorage.setItem('game9k-camera-view', savedMode);
  window.HTMLMediaElement.prototype.play = function () { this.playCount = (this.playCount || 0) + 1; return Promise.resolve(); };
  window.eval(fs.readFileSync(require.resolve('../public/camera-view.js'), 'utf8'));
  const t = (key, params) => key === 'cameraLabel' ? `Camera: ${params.name}` : key;
  const view = window.Game9KCamera.create({ document: window.document, t, storage: window.localStorage });
  const get = (id) => window.document.getElementById(id);
  const slot = (n) => window.document.querySelector(`[data-camera-slot="${n}"]`);
  return { window, view, get, slot };
}
function stream(tracks) {
  return { getVideoTracks: () => tracks.filter((t) => t.kind === 'video'), getAudioTracks: () => tracks.filter((t) => t.kind === 'audio'), addEventListener() {}, removeEventListener() {} };
}

test('four fixed slots follow player numbers, labels, live streams and highlighting', () => {
  const { view, get, slot } = setup();
  const players = [{ id: 'bob', name: 'BOB', number: 3 }, { id: 'me', name: 'ME', number: 1 }];
  view.setPlayers(players, 'me', 'bob');
  view.setVisible(true);
  assert.equal(get('camera-panel').hidden, false);
  assert.equal(get('camera-overlay-btn').getAttribute('aria-pressed'), 'true');
  assert.equal(get('camera-grid').parentNode, get('camera-panel'), 'the lobby displays cameras in the panel');
  view.setScreen('game');
  assert.equal(get('camera-grid').parentNode, get('game-camera-overlay'), 'the default places the four cameras inside the game');
  assert.equal(get('camera-grid').children.length, 4);
  assert.match(slot(1).textContent, /P1 · ME/);
  assert.match(slot(2).textContent, /cameraEmpty/);
  assert.equal(slot(2).classList.contains('empty-camera-slot'), true);
  assert.equal(slot(3).classList.contains('camera-idle'), true);
  assert.match(slot(3).textContent, /P3 · BOB/);
  assert.equal(slot(3).classList.contains('highlighted'), true);
  const local = stream([{ kind: 'video', enabled: true }]);
  const remote = stream([{ kind: 'audio', enabled: true }]);
  view.setStream('local', local);
  view.setStream('bob', remote);
  const localVideo = slot(1).querySelector('video');
  const remoteVideo = slot(3).querySelector('video');
  assert.equal(localVideo.srcObject, local);
  assert.equal(localVideo.muted, true);
  assert.equal(slot(1).querySelector('.camera-placeholder').hidden, true);
  assert.equal(slot(1).classList.contains('camera-idle'), false);
  assert.equal(remoteVideo.muted, false);
  assert.equal(remoteVideo.classList.contains('audio-only'), true);
  assert.equal(slot(3).querySelector('.camera-placeholder').textContent, 'audioOnly');
  view.playRemote();
  assert.ok(remoteVideo.playCount >= 2);
  view.setStream('bob', null);
  assert.equal(slot(3).querySelector('video'), null);
  assert.equal(slot(3).querySelector('.camera-placeholder').textContent, 'cameraOff');
  view.clear();
  assert.equal(get('camera-panel').hidden, true);
  assert.equal(get('camera-grid').hidden, true);
  assert.equal(get('camera-grid').parentNode, get('camera-panel'));
  assert.equal(localVideo.srcObject, null);
});

test('switching between all three modes, minimizing and moving between screens keeps the same stream', () => {
  const { view, get, slot, window } = setup();
  view.setPlayers([{ id: 'me', name: 'ME', number: 2 }], 'me', null);
  const camera = stream([{ kind: 'video', enabled: true }]);
  view.setStream('local', camera);
  view.setVisible(true);
  const video = slot(2).querySelector('video');
  view.setScreen('game');
  assert.equal(get('camera-grid').parentNode, get('game-camera-overlay'));
  assert.equal(get('camera-overlay-btn').getAttribute('aria-pressed'), 'true');
  get('camera-dock-btn').click();
  assert.equal(get('camera-grid').parentNode, get('camera-panel'));
  assert.equal(get('camera-dock-btn').getAttribute('aria-pressed'), 'true');
  get('camera-popup-btn').click();
  assert.equal(get('camera-panel').classList.contains('popup'), true);
  assert.equal(get('camera-popup-btn').getAttribute('aria-pressed'), 'true');
  assert.equal(window.localStorage.getItem('game9k-camera-view'), 'popup');
  get('camera-collapse-btn').click();
  assert.equal(get('camera-panel').classList.contains('collapsed'), true);
  assert.equal(get('camera-collapse-btn').getAttribute('aria-expanded'), 'false');
  get('camera-collapse-btn').click();
  assert.equal(get('camera-panel').classList.contains('collapsed'), false);
  view.setScreen('game');
  assert.equal(get('camera-panel').parentNode, get('game-camera-dock'));
  assert.equal(slot(2).querySelector('video'), video);
  assert.equal(video.srcObject, camera);
  get('camera-dock-btn').click();
  assert.equal(get('camera-panel').classList.contains('popup'), false);
  assert.equal(get('camera-dock-btn').getAttribute('aria-pressed'), 'true');
  get('camera-overlay-btn').click();
  assert.equal(get('camera-grid').parentNode, get('game-camera-overlay'));
  assert.equal(video.srcObject, camera);
  assert.equal(window.localStorage.getItem('game9k-camera-view'), 'overlay');
  view.setVisible(false);
  assert.equal(get('camera-grid').hidden, true);
  view.setVisible(true);
  view.setScreen('lobby');
  assert.equal(get('camera-panel').parentNode, get('lobby-camera-dock'));
  assert.equal(slot(2).querySelector('video'), video);
});

test('new users default to the arena and previous choices are restored', () => {
  for (const [saved, expected] of [[null, 'overlay'], ['dock', 'dock'], ['popup', 'popup'], ['invalid', 'overlay']]) {
    const { view, get } = setup(saved);
    view.setVisible(true);
    view.setScreen('game');
    assert.equal(get(`camera-${expected}-btn`).getAttribute('aria-pressed'), 'true');
    assert.equal(get('camera-grid').parentNode, get(expected === 'overlay' ? 'game-camera-overlay' : 'camera-panel'));
  }
});

test('responsive styling provides four desktop tiles, a two-column mobile grid and touch controls', () => {
  const { window } = setup();
  const css = window.document.querySelector('style').textContent;
  assert.match(css, /grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /@media \(max-width: 700px\)/);
  assert.match(css, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /@media \(pointer: coarse\)/);
  assert.match(css, /\.camera-overlay \{[^}]*pointer-events:\s*none/s);
  for (let n = 1; n <= 4; n++) assert.match(css, new RegExp(`\\.camera-overlay \\.camera-slot:nth-child\\(${n}\\)`));
});
