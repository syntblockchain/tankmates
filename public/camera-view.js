// A single set of media elements is shared by the lobby, game and floating view.
(function (root) {
  function create({ document, t, storage }) {
    const get = (id) => document.getElementById(id);
    const panel = get('camera-panel');
    const grid = get('camera-grid');
    const slots = [...grid.querySelectorAll('[data-camera-slot]')];
    const overlayButton = get('camera-overlay-btn');
    const dockButton = get('camera-dock-btn');
    const popupButton = get('camera-popup-btn');
    const collapseButton = get('camera-collapse-btn');
    const videos = new Map();
    let players = [];
    let localId = null;
    let highlightId = null;
    let mode = 'overlay';
    let screen = 'lobby';
    let visible = false;
    let collapsed = false;
    try {
      const saved = storage && storage.getItem('game9k-camera-view');
      if (['overlay', 'dock', 'popup'].includes(saved)) mode = saved;
    } catch { /* private mode */ }

    function play(video) {
      // Autoplay can be blocked for remote audio; the separate Play audio button retries on a gesture.
      try { const result = video.play(); if (result && result.catch) result.catch(() => {}); } catch { /* autoplay unavailable */ }
    }
    function hasVideo(stream) {
      return !!stream && typeof stream.getVideoTracks === 'function'
        && stream.getVideoTracks().some((track) => track.enabled !== false && track.readyState !== 'ended');
    }
    function hasAudio(stream) {
      return !!stream && typeof stream.getAudioTracks === 'function'
        && stream.getAudioTracks().some((track) => track.enabled !== false && track.readyState !== 'ended');
    }
    function render() {
      panel.setAttribute('aria-label', t('playerCameras'));
      panel.classList.toggle('popup', mode === 'popup');
      panel.classList.toggle('collapsed', mode === 'popup' && collapsed);
      overlayButton.setAttribute('aria-pressed', String(mode === 'overlay'));
      dockButton.setAttribute('aria-pressed', String(mode === 'dock'));
      popupButton.setAttribute('aria-pressed', String(mode === 'popup'));
      collapseButton.setAttribute('aria-expanded', String(!collapsed));
      collapseButton.textContent = t(collapsed ? 'expand' : 'collapse');
      for (const slot of slots) {
        const player = players.find((p) => p.number === Number(slot.dataset.cameraSlot));
        const key = player ? (player.id === localId ? 'local' : player.id) : null;
        const entry = key && videos.get(key);
        const mount = slot.querySelector('.camera-video-mount');
        const placeholder = slot.querySelector('.camera-placeholder');
        const caption = slot.querySelector('.camera-caption');
        const visibleVideo = entry && hasVideo(entry.stream);
        slot.classList.toggle('highlighted', !!player && player.id === highlightId);
        slot.classList.toggle('camera-idle', !visibleVideo);
        slot.classList.toggle('empty-camera-slot', !player);
        caption.textContent = player ? `P${player.number} · ${player.name}${player.id === localId ? ` (${t('you')})` : ''}` : `P${slot.dataset.cameraSlot}`;
        placeholder.textContent = !player ? t('cameraEmpty') : entry && !visibleVideo && hasAudio(entry.stream) ? t('audioOnly') : t('cameraOff');
        slot.setAttribute('aria-label', `${caption.textContent} · ${visibleVideo ? t('cameraLabel', { name: player.name }) : placeholder.textContent}`);
        placeholder.hidden = !!visibleVideo;
        if (entry) {
          entry.video.classList.toggle('audio-only', !visibleVideo);
          entry.video.setAttribute('aria-label', t('cameraLabel', { name: player.name }));
          if (entry.video.parentNode !== mount) { mount.replaceChildren(entry.video); play(entry.video); }
        } else if (mount.firstChild) mount.replaceChildren();
      }
      // Remove streams for departed/unassigned players from the visible DOM without stopping tracks.
      for (const [key, entry] of videos) {
        const assigned = players.some((p) => (p.id === localId ? 'local' : p.id) === key);
        if (!assigned && entry.video.parentNode) entry.video.remove();
      }
    }
    function setMode(next) {
      mode = ['overlay', 'dock', 'popup'].includes(next) ? next : 'overlay';
      collapsed = false;
      try { if (storage) storage.setItem('game9k-camera-view', mode); } catch { /* private mode */ }
      updatePlacement();
      render();
    }
    overlayButton.addEventListener('click', () => setMode('overlay'));
    dockButton.addEventListener('click', () => setMode('dock'));
    popupButton.addEventListener('click', () => setMode('popup'));
    collapseButton.addEventListener('click', () => { collapsed = !collapsed; render(); });

    function setStream(id, stream) {
      const old = videos.get(id);
      if (old && old.stream !== stream) {
        if (old.stream.removeEventListener) {
          old.stream.removeEventListener('addtrack', old.update);
          old.stream.removeEventListener('removetrack', old.update);
        }
        for (const track of old.tracks) if (track.removeEventListener) track.removeEventListener('ended', old.update);
        old.video.srcObject = null;
        old.video.remove();
        videos.delete(id);
      }
      if (stream && !videos.has(id)) {
        const video = document.createElement('video');
        video.autoplay = true; video.playsInline = true; video.muted = id === 'local';
        video.srcObject = stream;
        const tracks = new Set();
        const update = () => {
          if (stream.getTracks) for (const track of stream.getTracks()) {
            if (!tracks.has(track) && track.addEventListener) track.addEventListener('ended', update);
            tracks.add(track);
          }
          render();
        };
        if (stream.addEventListener) {
          stream.addEventListener('addtrack', update);
          stream.addEventListener('removetrack', update);
        }
        videos.set(id, { video, stream, update, tracks });
        update();
      }
      render();
    }
    function setPlayers(nextPlayers, id, highlight) {
      players = nextPlayers || [];
      localId = id;
      highlightId = highlight;
      render();
    }
    function updatePlacement() {
      const panelTarget = get(screen === 'game' ? 'game-camera-dock' : 'lobby-camera-dock');
      const gridTarget = screen === 'game' && mode === 'overlay' ? get('game-camera-overlay') : panel;
      let moved = false;
      if (panel.parentNode !== panelTarget) { panelTarget.appendChild(panel); moved = true; }
      if (grid.parentNode !== gridTarget) { gridTarget.appendChild(grid); moved = true; }
      panel.hidden = !visible;
      grid.hidden = !visible;
      if (moved && visible) for (const { video } of videos.values()) if (video.isConnected) play(video);
    }
    function setScreen(next) {
      screen = next === 'game' ? 'game' : 'lobby';
      updatePlacement();
    }
    function setVisible(next) {
      visible = !!next;
      updatePlacement();
    }
    function clear() {
      for (const key of [...videos.keys()]) setStream(key, null);
      setPlayers([], null, null);
      visible = false;
      setScreen('lobby');
    }
    function playRemote() {
      for (const [id, entry] of videos) if (id !== 'local') play(entry.video);
    }
    updatePlacement();
    render();
    return { setStream, setPlayers, setScreen, setVisible, clear, playRemote, refresh: render };
  }
  root.Game9KCamera = { create };
}(window));
