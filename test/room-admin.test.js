const test = require('node:test');
const assert = require('node:assert/strict');
const { GameRoom } = require('../public/engine.js');

function roomWithMessages(settings) {
  const messages = [];
  const room = new GameRoom('TEST', { roomSettings: settings, broadcast: (event, data) => messages.push({ event, data }), send() {} });
  room.join('host', 'BOOM');
  room.join('guest', 'TANK');
  return { room, messages };
}

test('only the host can change independent room options and highlight a valid player', () => {
  const { room, messages } = roomWithMessages();
  assert.equal(room.setRoomSettings('guest', { camera: false, voice: false, chat: false }), false);
  assert.deepEqual(room.lobbyPayload().roomSettings, { camera: true, voice: true, chat: true });
  assert.equal(room.setRoomSettings('host', { camera: false, voice: 'false', chat: true }), true);
  assert.deepEqual(room.lobbyPayload().roomSettings, { camera: false, voice: true, chat: true });
  assert.equal(room.setHighlight('guest', 'guest'), false);
  assert.equal(room.setHighlight('host', 'missing'), false);
  assert.equal(room.setHighlight('host', 'guest'), true);
  assert.equal(messages.at(-1).data.highlightId, 'guest');
  assert.equal(room.join('late').payload.highlightId, 'guest');
  assert.equal(room.join('another').payload.roomSettings.camera, false);
  room.leave('guest');
  assert.equal(room.lobbyPayload().highlightId, null);
});

test('chat is attributed by the host, length limited, and unavailable when disabled', () => {
  const { room, messages } = roomWithMessages();
  assert.equal(room.chat('nobody', 'hello'), false);
  assert.equal(room.chat('guest', '   '), false);
  assert.equal(room.chat('guest', 'x'.repeat(281)), false);
  assert.equal(room.chat('guest', ' <b>hello</b> '), true);
  assert.deepEqual(messages.at(-1), { event: 'chatMessage', data: { playerId: 'guest', name: 'TANK', text: '<b>hello</b>' } });
  room.setRoomSettings('host', { chat: false });
  const count = messages.length;
  assert.equal(room.chat('guest', 'hello'), false);
  assert.equal(messages.length, count);
});

test('recovered settings and highlighted name are restored when a player rejoins', () => {
  const room = new GameRoom('TEST', { roomSettings: { camera: false, voice: true, chat: false }, highlightName: 'TANK', broadcast() {}, send() {} });
  room.join('new-host', 'BOOM');
  const joined = room.join('new-guest', 'TANK');
  assert.deepEqual(joined.payload.roomSettings, { camera: false, voice: true, chat: false });
  assert.equal(joined.payload.highlightId, 'new-guest');
});
