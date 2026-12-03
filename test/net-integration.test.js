const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const vm = require('node:vm');
const fs = require('node:fs');
const engine = require('../public/engine.js');

// Simulate PeerJS transport so room admission and handover exercise the real networking code.
test('a late player joins the running game and surviving players reconnect after host leaves', async () => {
  const peers = new Map();
  let sequence = 0;
  class Connection extends EventEmitter {
    constructor(peer) { super(); this.peer = peer; this.open = false; this.on('error', () => {}); }
    send(data) { queueMicrotask(() => { if (this.other && this.other.open) this.other.emit('data', data); }); }
    close() {
      if (!this.open) return;
      this.open = false;
      const other = this.other;
      queueMicrotask(() => this.emit('close'));
      if (other && other.open) { other.open = false; queueMicrotask(() => other.emit('close')); }
    }
  }
  class Peer extends EventEmitter {
    constructor(id) {
      super(); this.on('error', () => {});
      this.id = typeof id === 'string' ? id : `guest-${++sequence}`;
      this.connections = [];
      queueMicrotask(() => {
        if (this.destroyed) return;
        if (peers.has(this.id)) return this.emit('error', { type: 'unavailable-id' });
        peers.set(this.id, this); this.emit('open', this.id);
      });
    }
    connect(id) {
      const local = new Connection(id);
      this.connections.push(local);
      queueMicrotask(() => {
        const otherPeer = peers.get(id);
        if (!otherPeer) return this.emit('error', { type: 'peer-unavailable' });
        const remote = new Connection(this.id);
        otherPeer.connections.push(remote);
        local.other = remote; remote.other = local;
        local.open = remote.open = true;
        otherPeer.emit('connection', remote);
        local.emit('open');
      });
      return local;
    }
    destroy() {
      this.destroyed = true;
      if (peers.get(this.id) === this) peers.delete(this.id);
      this.connections.forEach((conn) => conn.close());
    }
    reconnect() {}
  }
  const window = { TankmatesEngine: engine, TANKMATES_CONFIG: {}, addEventListener() {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/net.js'), 'utf8'), {
    window, Peer, setTimeout, clearTimeout, setInterval, clearInterval, console, structuredClone,
  });
  const host = window.TankmatesNet.createNet();
  const guest = window.TankmatesNet.createNet();
  const late = window.TankmatesNet.createNet();
  const scanner = window.TankmatesNet.createNet();
  const typed = window.TankmatesNet.createNet();
  const emit = (net, ev, ...args) => new Promise((resolve) => net.emit(ev, ...args, resolve));
  const wait = (net, event) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for ${event}`)), 5000);
    net.on(event, (data) => { clearTimeout(timer); resolve(data); });
  });
  try {
    const created = await emit(host, 'createRoom');
    assert.equal(created.ok, true);
    const guestJoin = await emit(guest, 'joinRoom', created.roomCode);
    assert.equal(guestJoin.ok, true);
    // Guests cannot alter room policy. The host's later update exposes the authoritative state.
    guest.emit('roomSettings', { voice: false });
    await new Promise((resolve) => setImmediate(resolve));
    const settingsUpdate = wait(guest, 'lobbyUpdate');
    host.emit('roomSettings', { camera: false, chat: false });
    const settings = await settingsUpdate;
    assert.deepEqual(settings.roomSettings, { camera: false, voice: true, chat: false });
    const highlightUpdate = wait(guest, 'lobbyUpdate');
    host.emit('highlight', guestJoin.playerId);
    assert.equal((await highlightUpdate).highlightId, guestJoin.playerId);
    const chatEnabled = wait(guest, 'lobbyUpdate');
    host.emit('roomSettings', { chat: true });
    await chatEnabled;
    const chatMessage = wait(host, 'chatMessage');
    guest.emit('chat', 'Hello!');
    const message = await chatMessage;
    assert.equal(message.playerId, guestJoin.playerId);
    assert.equal(message.text, 'Hello!');
    const chatDisabled = wait(guest, 'lobbyUpdate');
    host.emit('roomSettings', { chat: false });
    await chatDisabled;
    const started = wait(guest, 'gameStarted');
    host.emit('startGame');
    await started;
    const lateStarted = wait(late, 'gameStarted');
    const joined = await emit(late, 'joinRoom', created.roomCode);
    assert.equal(joined.ok, true);
    assert.equal(joined.started, true);
    const game = await lateStarted;
    assert.equal(game.players.length, 3);
    assert.ok(game.ticksLeft > 0);
    const recovered = Promise.all([wait(guest, 'rejoined'), wait(late, 'rejoined')]);
    host.emit('leaveRoom');
    const [first, second] = await recovered;
    assert.equal(first.roomCode, created.roomCode);
    assert.equal(second.roomCode, created.roomCode);
    assert.deepEqual(first.roomSettings, { camera: false, voice: true, chat: false });
    assert.deepEqual(second.roomSettings, first.roomSettings);
    assert.equal(first.highlightId, first.playerId);
    assert.equal([guest.isHost, late.isHost].filter(Boolean).length, 1);
    // Emulate a surviving backup host after the primary peer ID has become free.
    const id = `tankmates-v1-${created.roomCode}`;
    const backupHost = peers.get(id);
    assert.ok(backupHost);
    peers.delete(id); peers.set(`${id}_2`, backupHost);
    const scanned = await emit(scanner, 'enterRoom', created.roomCode);
    assert.equal(scanned.ok, true);
    assert.equal(scanner.isHost, false);
    const typedJoin = await emit(typed, 'joinRoom', created.roomCode);
    assert.equal(typedJoin.ok, true);
    assert.equal(typed.isHost, false);
  } finally {
    scanner.emit('leaveRoom'); typed.emit('leaveRoom');
    host.emit('leaveRoom'); guest.emit('leaveRoom'); late.emit('leaveRoom');
  }
});
