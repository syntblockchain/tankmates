// Optional peer-to-peer camera/microphone sharing. No media is captured until the user opts in.
(function (root) {
  const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/';
  let modelLoader;
  function loadModel() {
    if (!modelLoader) modelLoader = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = MODEL_URL + 'selfie_segmentation.js';
      script.onload = resolve;
      script.onerror = () => reject(new Error('MediaPipe could not be loaded'));
      document.head.appendChild(script);
    }).catch((err) => { modelLoader = null; throw err; });
    return modelLoader;
  }

  function createMedia({ onStream, onStatus }) {
    let peer = null;
    let roster = new Set();
    let localId = null;
    let raw = null;
    let outgoing = null;
    let segmenter = null;
    let processing = false;
    let permissions = { camera: true, voice: true };
    const remoteStreams = new Map();
    let generation = 0;
    const sent = new Map();
    const received = new Map();
    const pending = new Set();

    function closeCalls() {
      for (const item of pending) { clearTimeout(item.timer); item.call.close(); }
      pending.clear();
      for (const call of sent.values()) call.close();
      for (const call of received.values()) call.close();
      sent.clear();
      for (const id of received.keys()) onStream(id, null);
      received.clear();
      remoteStreams.clear();
    }
    function setPeer(next) {
      closeCalls();
      peer = next;
      roster = new Set();
      localId = null;
      if (!peer) return;
      const boundPeer = peer;
      peer.on('call', (call) => {
        if (peer !== boundPeer || call.peer === localId || (!permissions.camera && !permissions.voice)) return call.close();
        if (roster.has(call.peer)) return accept(call);
        // An offer can arrive before the room roster on another connection.
        // Never answer it until the host has confirmed the caller is a player.
        if (pending.size >= 16) return call.close();
        const item = { call, timer: null };
        item.timer = setTimeout(() => { pending.delete(item); call.close(); }, 5000);
        pending.add(item);
      });
    }
    function accept(call) {
      const previous = received.get(call.peer);
      if (previous) previous.close();
      received.set(call.peer, call);
      call.on('stream', (stream) => {
        if (received.get(call.peer) === call) {
          remoteStreams.set(call.peer, stream);
          applyRemotePermissions(stream);
          if (stream.addEventListener) stream.addEventListener('addtrack', () => applyRemotePermissions(stream));
          onStream(call.peer, stream);
        }
      });
      call.on('close', () => {
        if (received.get(call.peer) === call) { received.delete(call.peer); remoteStreams.delete(call.peer); onStream(call.peer, null); }
      });
      call.on('error', () => {
        if (received.get(call.peer) === call) { received.delete(call.peer); remoteStreams.delete(call.peer); onStream(call.peer, null); }
        onStatus('mediaConnectionError');
      });
      // Calls are one-way; each consenting sender calls independently.
      call.answer();
    }
    function sync() {
      if (!peer || !outgoing) return;
      for (const id of roster) {
        if (id === localId || sent.has(id)) continue;
        let call;
        try { call = peer.call(id, outgoing); }
        catch { onStatus('mediaConnectionError'); continue; }
        if (!call) continue;
        sent.set(id, call);
        call.on('close', () => { if (sent.get(id) === call) sent.delete(id); });
        call.on('error', () => {
          if (sent.get(id) === call) sent.delete(id);
          onStatus('mediaConnectionError');
        });
      }
    }
    function updatePlayers(players, id) {
      localId = id;
      roster = new Set(players.map((p) => p.id));
      for (const item of pending) {
        if (item.call.peer !== localId && roster.has(item.call.peer)) {
          clearTimeout(item.timer); pending.delete(item); accept(item.call);
        }
      }
      for (const [player, call] of sent) if (!roster.has(player)) { sent.delete(player); call.close(); }
      for (const [player, call] of received) if (!roster.has(player)) { received.delete(player); remoteStreams.delete(player); call.close(); onStream(player, null); }
      // Let roster announcements reach all participants before initiating calls.
      setTimeout(sync, 600);
    }
    function applyRemotePermissions(stream) {
      if (!stream.getTracks) return;
      for (const track of stream.getTracks()) {
        if (track.kind === 'video') track.enabled = permissions.camera;
        if (track.kind === 'audio') track.enabled = permissions.voice;
      }
    }
    function setPermissions(settings) {
      permissions = { camera: settings.camera !== false, voice: settings.voice !== false };
      for (const stream of remoteStreams.values()) applyRemotePermissions(stream);
    }
    async function start({ video, audio, removeBackground } = {}) {
      video = video === true && permissions.camera;
      audio = audio === true && permissions.voice;
      if (!video && !audio) throw new Error('No media allowed');
      const token = ++generation;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Camera unavailable');
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video, audio });
        if (token !== generation) { stream.getTracks().forEach((track) => track.stop()); return; }
        raw = stream;
        outgoing = stream;
        if (removeBackground && video) {
          await loadModel();
          if (token !== generation) return;
          const video = document.createElement('video');
          video.srcObject = raw;
          video.muted = true;
          video.playsInline = true;
          await video.play();
          const canvas = document.createElement('canvas');
          canvas.width = 320; canvas.height = 240;
          if (!canvas.captureStream) throw new Error('Background removal unsupported');
          const ctx = canvas.getContext('2d');
          segmenter = new root.SelfieSegmentation({ locateFile: (file) => MODEL_URL + file });
          segmenter.setOptions({ modelSelection: 1 });
          segmenter.onResults((results) => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(results.segmentationMask, 0, 0, canvas.width, canvas.height);
            ctx.globalCompositeOperation = 'source-in';
            ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
            ctx.globalCompositeOperation = 'source-over';
          });
          await segmenter.send({ image: video });
          if (token !== generation) return;
          const canvasStream = canvas.captureStream(15);
          outgoing = new MediaStream([...canvasStream.getVideoTracks(), ...raw.getAudioTracks()]);
          processing = true;
          const process = async () => {
            if (!processing || token !== generation) return;
            try { await segmenter.send({ image: video }); }
            catch { if (token === generation) { stop(); onStatus('segmentError'); } return; }
            if (processing && token === generation) setTimeout(process, 66);
          };
          process();
        }
        if (token !== generation) return;
        raw.getTracks().forEach((track) => track.addEventListener('ended', () => { if (raw === stream) { stop(); onStatus('mediaStopped'); } }));
        onStream('local', outgoing);
        onStatus('mediaOn');
        sync();
      } catch (err) {
        if (token !== generation) return;
        stop();
        throw err;
      }
    }
    function stop() {
      ++generation;
      processing = false;
      for (const call of sent.values()) call.close();
      sent.clear();
      const oldRaw = raw;
      const oldOutgoing = outgoing;
      raw = null; outgoing = null;
      if (oldOutgoing && oldOutgoing !== oldRaw) oldOutgoing.getTracks().forEach((t) => t.stop());
      if (oldRaw) oldRaw.getTracks().forEach((t) => t.stop());
      if (segmenter) { segmenter.close(); segmenter = null; }
      onStream('local', null);
    }
    return { setPeer, updatePlayers, setPermissions, start, stop, get active() { return !!raw; } };
  }
  root.Game9KMedia = { createMedia };
}(window));
