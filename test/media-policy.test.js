const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function createMedia(getUserMedia) {
  const window = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/media.js'), 'utf8'), {
    window, navigator: { mediaDevices: { getUserMedia } }, setTimeout, clearTimeout,
  });
  return window.Game9KMedia.createMedia({ onStream() {}, onStatus() {} });
}

test('audio-only and video-only sharing request only permitted devices', async () => {
  const requested = [];
  const media = createMedia(async (constraints) => {
    requested.push(constraints);
    return { getTracks: () => [] };
  });
  media.setPermissions({ camera: false, voice: true });
  await media.start({ video: true, audio: true });
  assert.equal(requested[0].video, false);
  assert.equal(requested[0].audio, true);
  media.stop();
  media.setPermissions({ camera: true, voice: false });
  await media.start({ video: true, audio: true });
  assert.equal(requested[1].video, true);
  assert.equal(requested[1].audio, false);
  media.stop();
  media.setPermissions({ camera: false, voice: false });
  await assert.rejects(media.start({ video: true, audio: true }), /No media allowed/);
  assert.equal(requested.length, 2);
});

test('remote audio and video tracks follow host policy', () => {
  const media = createMedia(async () => null);
  const handlers = {};
  media.setPeer({ on: (name, fn) => { handlers[name] = fn; } });
  media.updatePlayers([{ id: 'me' }, { id: 'other' }], 'me');
  const call = { peer: 'other', handlers: {}, on(event, fn) { this.handlers[event] = fn; }, answer() {}, close() {} };
  handlers.call(call);
  const video = { kind: 'video', enabled: true };
  const audio = { kind: 'audio', enabled: true };
  const stream = { getTracks: () => [video, audio], addEventListener() {} };
  call.handlers.stream(stream);
  media.setPermissions({ camera: false, voice: true });
  assert.equal(video.enabled, false);
  assert.equal(audio.enabled, true);
  media.setPermissions({ camera: true, voice: false });
  assert.equal(video.enabled, true);
  assert.equal(audio.enabled, false);
  media.setPeer(null);
});
