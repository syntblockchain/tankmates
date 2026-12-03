const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup(getUserMedia) {
  const events = [];
  const window = {};
  const timers = [];
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/media.js'), 'utf8'), {
    window, navigator: { mediaDevices: { getUserMedia } },
    setTimeout: (fn) => { timers.push(fn); return fn; }, clearTimeout: (fn) => { const i = timers.indexOf(fn); if (i >= 0) timers.splice(i, 1); }, console,
  });
  const media = window.Game9KMedia.createMedia({
    onStream: (id, stream) => events.push([id, stream]), onStatus: (status) => events.push(status),
  });
  return { media, events, flush: () => { while (timers.length) timers.shift()(); } };
}
function track() { return { stopped: false, stop() { this.stopped = true; }, addEventListener() {} }; }
function fakePeer() {
  const handlers = {};
  const calls = [];
  return {
    handlers, calls,
    on(event, fn) { handlers[event] = fn; },
    call(id, stream) {
      const call = { peer: id, stream, handlers: {}, closed: false,
        on(event, fn) { this.handlers[event] = fn; },
        close() { this.closed = true; if (this.handlers.close) this.handlers.close(); },
      };
      calls.push(call);
      return call;
    },
  };
}

test('media is opt-in, calls room peers only, and stops all local tracks', async () => {
  const tracks = [track(), track()];
  const stream = { getTracks: () => tracks };
  let captures = 0;
  const { media, events, flush } = setup(async () => { captures++; return stream; });
  const peer = fakePeer();
  media.setPeer(peer);
  media.updatePlayers([{ id: 'me' }, { id: 'other' }], 'me');
  flush();
  assert.equal(captures, 0);
  assert.equal(peer.calls.length, 0);
  await media.start({ video: true, audio: true });
  assert.equal(peer.calls.length, 1);
  assert.equal(peer.calls[0].peer, 'other');
  assert.equal(peer.calls[0].stream, stream);
  assert.equal(media.active, true);
  assert.ok(events.some((event) => Array.isArray(event) && event[0] === 'local'));
  media.stop();
  assert.ok(tracks.every((t) => t.stopped));
  assert.equal(peer.calls[0].closed, true);
  assert.equal(media.active, false);
});

test('rejects incoming media from strangers and closes streams on peer change', () => {
  const { media, events, flush } = setup(async () => null);
  const peer = fakePeer();
  media.setPeer(peer);
  media.updatePlayers([{ id: 'me' }, { id: 'other' }], 'me');
  const stranger = { peer: 'stranger', close() { this.closed = true; } };
  peer.handlers.call(stranger);
  assert.equal(stranger.closed, undefined);
  flush();
  assert.equal(stranger.closed, true);
  const incoming = { peer: 'other', handlers: {}, on(ev, fn) { this.handlers[ev] = fn; },
    answer() { this.answered = true; }, close() { this.closed = true; } };
  peer.handlers.call(incoming);
  assert.equal(incoming.answered, true);
  const stream = {};
  incoming.handlers.stream(stream);
  assert.ok(events.some((e) => Array.isArray(e) && e[0] === 'other' && e[1] === stream));
  media.setPeer(null);
  assert.equal(incoming.closed, true);
  assert.ok(events.some((e) => Array.isArray(e) && e[0] === 'other' && e[1] === null));
});

test('leaving while permission is pending stops newly granted tracks', async () => {
  let grant;
  const { media } = setup(() => new Promise((resolve) => { grant = resolve; }));
  const pending = media.start({ video: true, audio: true });
  media.stop();
  const tracks = [track(), track()];
  grant({ getTracks: () => tracks });
  await pending;
  assert.ok(tracks.every((t) => t.stopped));
  assert.equal(media.active, false);
});
