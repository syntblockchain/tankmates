# Game9KTankMates

Online multiplayer tank battles for up to 4 mates. Play it at **https://syntblockchain.github.io/tankmates/**

Based on [RetroTanks](https://github.com/enesser/retroTanks) by Eric J Nesser (MIT), a take on Atari's Combat (1977), and built on the same lobby and peer-to-peer setup as [Pacmates](https://github.com/zakrowling/pacmates).

- **Link rooms**: share https://syntblockchain.github.io/tankmates/mate and nobody needs a code. The first person to open it hosts and everyone else joins. If the host leaves, the next player takes over, so the room stays open while anyone is in it. If whoever holds the room can't be reached (a frozen tab still holding it, or a host on a network others can't connect to), players don't get stuck: everyone moves on to the same backup room automatically and still sees the room by its usual name. Any 2–16 letters, numbers or dashes work as a room name.
- **Embedding for many groups**: an app that embeds the game can give each group its own private room by passing its own session id: `https://syntblockchain.github.io/tankmates/?group=<session id>`. Everyone with the same id lands in the same room, different ids never meet, and ids can be any length or characters (they're hashed into a 4-letter room code). Plain `/mate` stays one shared room.
- **Room codes and QR**: Create Room gives a 4-letter code and invite link. The QR stays visible in the lobby, during play and after the game; it encodes the current invite link and is generated locally. Before joining a room it opens the game home page. Friends can join an ongoing game while a slot is free (maximum 4 players).
- **Tanks**: each player drives a different modern tank, drawn as detailed retro pixel art (limited palette, light dither, crisp outline): P1 a green-camo Leopard 2A7 style, P2 a sand M1A2 Abrams style, P3 a silver T-14 Armata style, and P4 a blue-grey AbramsX style. A turret band and chevron in the player's colour (red, blue, yellow, purple) mark whose is whose.
- **Lobby**: 4 player slots, each showing that player's tank and a random 4-letter name. Any player can start. Open `/?showcase` to see all four designs up close.
- **Capture the flag**: one flag starts in the channel through the centre bunker. Drive over it to grab it; you hold it (with a golden aura) until you're shot, then you drop it right where you were hit for anyone to grab. Holding the flag scores 1 point a second, and each hit scores 2.
- **Battle**: drive with arrow keys or WASD (hold Shift for top speed), fire with Space or Enter. One shell in flight per tank. A hit tank explodes, spins out, then respawns in its corner with a moment of protection.
- **Landmines**: press X to drop a mine behind your tank (one at a time each). It arms after a second, then any tank that rolls over it, including yours, explodes and respawns, dropping the flag if it had it. The layer scores 2 points, like a hit.
- **Winning**: first to 60 points, or the highest score when the 3-minute timer runs out. The clock turns red for the last 10 seconds, with a loud tick and a pulse every second.
- **Battlefield**: a 1200×720 mirrored arena (layout in [`public/arena.js`](public/arena.js)) with churned mud and grass and old tread marks, weathered red-brick walls, and a thin concrete perimeter with a tunnel through the middle of each side: drive (or shoot) out of one and you come back in on the opposite side, Pac-Man style. Shooting a brick block knocks bricks out of it; after 3 hits it crumbles away, leaving rubble and opening a new path (walls rebuild each game). Each new game also reshuffles the brick cover: shapes move up to 4 cells, may be rotated or flipped, a small block may disappear and new bits of cover can turn up. It stays mirrored (fair for every corner), the outer lanes, tunnels and centre bunker are never blocked, and there's always room for a tank between walls, so every spot (and the flag) can be reached. Tests check this over hundreds of random maps. Hits and shell impacts leave scorch marks for the rest of the game, and hit tanks pour smoke while they spin out.
- **Sound**: all synthesized with Web Audio: a diesel engine rumble and track clatter that revs as you drive, cannon fire, shell impacts, and big explosions with debris, panned and faded by distance. Plus flag pickup/drop jingles. A military drum track ([`public/assets/hitslab-war-battle-military-drums.mp3`](public/assets/hitslab-war-battle-military-drums.mp3)) loops quietly in the background during a game. It starts when the game starts and its position follows the shared game clock, so every player hears the same beat (even if their browser holds audio back until they press a key). Music and sound-effect buttons either side of the clock turn each on or off; your choice is remembered on your device and only affects you.
- **Retro touches**: name bubbles (yours is yellow), tracers and muzzle flashes.
- **Language**: switch between Tiếng Việt and English at any time; the choice is stored on your device.
- **Phone controls**: touch buttons appear on touch devices. Camera and microphone are optional and remain off until enabled.
- **Room options**: the host has independent switches for camera, voice and text chat, plus a selector to highlight a player across the lobby, scores and video. Everyone sees the current settings. Chat messages go through the host, which checks that chat is enabled and limits messages to 280 characters. If camera or voice is disabled while sharing, sharing stops and players can restart it using the remaining permitted devices.
- **Video chat**: choose camera and/or microphone in **Camera and microphone settings**, then select **Start sharing** to send them to other players over PeerJS MediaConnections. By default, each active camera fills one translucent quarter of the arena so the game remains visible underneath; inactive cameras are compact name badges. In the lobby the cameras are shown below the lobby. Choose **Below game** for a separate camera row (two columns on smaller screens), or **Popup** for a floating panel that can be minimized. The choice is saved on your device and existing saved choices are respected. Use **Play remote audio** if your browser blocks autoplay. Enable **Remove background** before starting to use MediaPipe selfie segmentation; the MediaPipe library and model are loaded from jsDelivr. Browsers require device permission and HTTPS (or localhost). TURN may be necessary on restrictive networks. Media policy is enforced by the standard client, not a secure server: modified clients could establish independent peer connections, so these switches are not a security boundary.
- **Host handover**: remaining players reconnect with a staggered election and backup peer IDs if the host disappears. Room options and a surviving highlighted player are restored from the latest lobby update. The room survives, but the current match is reset to the lobby: scores and the game state are not migrated.

## How it works

There is no game server, so it runs on GitHub Pages.

- The **host's browser** runs the game engine ([`public/engine.js`](public/engine.js)) at 30 FPS: movement, wall collisions, shells, hits and scores. Other players only send which controls they're holding.
- Players connect over WebRTC using [PeerJS](https://peerjs.com/) ([`public/net.js`](public/net.js)); media connections use the same STUN/TURN configuration. If players cannot connect (e.g. Firefox ↔ Chrome, mobile data), configure a TURN credentials URL in [`public/config.js`](public/config.js). Relay credentials configured there are accessible to all site visitors.

## Run locally

```bash
npm install
npm start
```

Open http://localhost:3000 (or http://localhost:3000/mate).

## Test

```bash
npm test
```

## Deploy

Every push to `main` runs the tests and publishes `public/` to GitHub Pages.
