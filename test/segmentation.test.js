const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

test('optional segmentation sends processed video and original audio, and releases them', async () => {
  function track() { return { stopped: false, stop() { this.stopped = true; }, addEventListener() {} }; }
  const camera = track(); const microphone = track(); const processed = track();
  const raw = { getTracks: () => [camera, microphone], getAudioTracks: () => [microphone] };
  let instance;
  const window = { SelfieSegmentation: class {
    constructor(opts) { instance = this; this.opts = opts; }
    setOptions(options) { this.options = options; }
    onResults(callback) { this.callback = callback; }
    async send() { this.callback({ segmentationMask: {}, image: {} }); }
    close() { this.closed = true; }
  } };
  const context2d = { clearRect() {}, drawImage() {} };
  const document = {
    createElement(tag) {
      if (tag === 'script') return {};
      if (tag === 'video') return { play: async () => {} };
      if (tag === 'canvas') return { getContext: () => context2d, captureStream: () => ({ getVideoTracks: () => [processed] }) };
      throw new Error(tag);
    },
    head: { appendChild(script) { queueMicrotask(() => script.onload()); } },
  };
  class MediaStream { constructor(tracks) { this.tracks = tracks; } getTracks() { return this.tracks; } }
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/media.js'), 'utf8'), {
    window, document, navigator: { mediaDevices: { getUserMedia: async () => raw } }, MediaStream,
    setTimeout: () => 1, clearTimeout() {},
  });
  const streams = [];
  const media = window.Game9KMedia.createMedia({ onStream: (id, stream) => streams.push([id, stream]), onStatus() {} });
  await media.start({ video: true, audio: true, removeBackground: true });
  assert.equal(instance.options.modelSelection, 1);
  assert.match(instance.opts.locateFile('model'), /selfie_segmentation/);
  assert.equal(streams[0][1].getTracks()[0], processed);
  assert.equal(streams[0][1].getTracks()[1], microphone);
  media.stop();
  assert.equal(instance.closed, true);
  assert.ok([camera, microphone, processed].every((t) => t.stopped));
});
