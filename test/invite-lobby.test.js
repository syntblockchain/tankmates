const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Exercise the actual lobby callbacks without needing PeerJS or a browser connection.
test('lobby keeps the QR and copied invite in sync across room updates and leave/rejoin', () => {
  class Element {
    constructor() {
      this.style = {};
      this.classList = { toggle() {}, add() {}, remove() {} };
      this.listeners = {};
      this.children = [];
      this.value = '';
      this.dataset = {};
    }
    addEventListener(event, fn) { this.listeners[event] = fn; }
    replaceChildren(...children) { this.children = children; }
    appendChild(child) { this.children.push(child); }
    querySelector() { return new Element(); }
    getContext() { return {}; }
    setAttribute() {}
  }
  const elements = new Map();
  const get = (id) => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  const handlers = {};
  let nextRoom = 'HCFQ';
  const payload = (code) => ({ ok: true, roomCode: code, playerId: 'p1', hostId: 'p1', players: [] });
  const emitted = [];
  const socket = {
    on(event, fn) { handlers[event] = fn; },
    emit(event, callback) { emitted.push([event, callback]); if (event === 'createRoom') callback(payload(nextRoom)); },
  };
  const mediaStub = { updatePlayers() {}, setPeer() {}, setPermissions() {}, stops: 0, stop() { this.active = false; this.stops++; }, active: false };
  const rendered = [];
  const window = {
    TankmatesNet: { createNet: () => socket },
    Game9KI18n: { t: (key) => key, language: 'en', setLanguage() {} },
    Game9KMedia: { createMedia: () => mediaStub },
    Game9KCamera: { create: () => ({ setStream() {}, setPlayers() {}, setVisible() {}, setScreen() {}, clear() {}, refresh() {}, playRemote() {} }) },
    addEventListener() {},
    renderInviteQR(canvas, link) { assert.equal(canvas, get('invite-qr')); rendered.push(link); },
  };
  const context = {
    window,
    document: {
      getElementById: get,
      createElement: () => new Element(),
      body: new Element(),
      documentElement: {},
      querySelectorAll: () => [],
    },
    location: { origin: 'https://syntblockchain.github.io', pathname: '/tankmates/', search: '' },
    history: { replaceState() {} },
    localStorage: { getItem: () => null },
    Audio: class { addEventListener() {} pause() {} },
    requestAnimationFrame() {},
    URLSearchParams,
    setTimeout,
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/client.js'), 'utf8'), context);
  get('create-btn').listeners.click();
  const first = 'https://syntblockchain.github.io/tankmates/hcfq';
  assert.equal(get('share-link').value, first);
  assert.deepEqual(rendered, ['https://syntblockchain.github.io/tankmates/', first]);
  assert.equal(get('admin-controls').hidden, false);
  mediaStub.active = true;
  handlers.lobbyUpdate({ ...payload('HCFQ'), roomSettings: { camera: false, voice: true, chat: false }, highlightId: 'p1', players: [{ id: 'p1', name: 'BOOM' }] });
  assert.equal(mediaStub.stops, 1, 'sharing stops when the host restricts media');
  assert.equal(get('allow-camera').checked, false);
  assert.equal(get('chat-input').disabled, true);
  get('chat-input').value = 'not sent';
  get('chat-form').listeners.submit({ preventDefault() {} });
  assert.equal(emitted.some(([event]) => event === 'chat'), false);
  handlers.lobbyUpdate({ ...payload('HCFQ'), hostId: 'someone-else' });
  assert.equal(get('admin-controls').hidden, true);
  handlers.chatMessage({ name: 'BOOM', text: '<img src=x>' });
  assert.equal(get('chat-log').children[0].textContent, 'BOOM: <img src=x>');
  handlers.lobbyUpdate(payload('HCFQ'));
  assert.equal(rendered.length, 2, 'unchanged lobby updates do not regenerate the QR');
  handlers.lobbyUpdate(payload('ABCD'));
  assert.equal(get('share-link').value, 'https://syntblockchain.github.io/tankmates/abcd');
  assert.equal(rendered.at(-1), get('share-link').value);
  get('leave-btn').listeners.click();
  assert.equal(get('share-link').value, '');
  nextRoom = 'HCFQ';
  get('create-btn').listeners.click();
  assert.equal(rendered.at(-1), first);
  assert.equal(rendered.length, 5);
});
