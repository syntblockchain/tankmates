(function (root) {
  const en = {
    playerCameras: 'Player cameras', cameraOverlay: 'In game', cameraDock: 'Below game', cameraPopup: 'Popup', collapse: 'Minimize', expand: 'Expand', cameraSettings: 'Camera and microphone settings', cameraEmpty: 'Empty slot', cameraOff: 'Camera off', audioOnly: 'Voice only', cameraLabel: 'Camera of {name}',
    roomOptions: 'Room options (host)', camera: 'Camera', voice: 'Voice', chat: 'Text chat', myCamera: 'Share camera', myVoice: 'Share microphone', highlightPlayer: 'Highlight player', noHighlight: 'No highlight', highlighted: 'Highlighted: {name}', settingsSummary: 'Camera: {camera} · Voice: {voice} · Chat: {chat}', on: 'On', off: 'Off', chatDisabled: 'Chat is disabled by the host.', send: 'Send', mediaRestricted: 'Room settings changed. Sharing stopped; enable it again if allowed.', mediaNone: 'Choose an allowed camera or microphone.',
    inviteLink: 'Invite link', subtitle: 'Online multiplayer for up to 4 mates', create: 'Create Room', or: '- OR -', join: 'Join Room',
    newRoom: 'Create or join a new room', roomCode: 'Room Code', copy: 'Copy', copied: 'Copied!',
    shareHint: 'Send this link to your mates. They join straight away, no code needed.', leave: 'Leave Room',
    again: 'Play Again', backLobby: 'Back to Lobby', qrHome: 'Scan to open the game on your phone',
    qrRoom: 'Scan to join this room on your phone', start: 'Start game with {count} player(s)',
    you: 'YOU', host: 'HOST', empty: 'EMPTY', connecting: 'Connecting...',
    enableMedia: 'Start sharing', disableMedia: 'Stop sharing', segment: 'Remove background (MediaPipe)',
    playMedia: 'Play remote audio', mediaOn: 'Sharing is on.', mediaStopped: 'Camera and microphone are off.',
    mediaError: 'Camera or microphone unavailable. Check permissions, then try again.',
    segmentError: 'Background removal failed. Turn it off and try again.', mediaConnectionError: 'Could not connect video to a player.',
    music: 'Music', sfx: 'Sound effects', soundOn: '{name} on (click to turn off)', soundOff: '{name} off (click to turn on)',
    fire: 'Fire', mine: 'Mine', boost: 'Boost', gameOver: 'GAME OVER', timeUp: 'TIME UP!', youWin: 'YOU WIN!', wins: '{name} WINS!',
    instructions: 'Arrow keys or WASD to drive, hold Shift for top speed, Space or Enter to fire, X to drop a landmine. Grab the flag and hold it: 1 point a second, 2 per hit. First to {score} wins.',
    'Enter a 4-letter room code.': 'Enter a 4-letter room code.',
    'Room names are 2-16 letters, numbers or dashes.': 'Room names are 2–16 letters, numbers or dashes.',
  };
  const vi = {
    playerCameras: 'Camera người chơi', cameraOverlay: 'Trong bàn chơi', cameraDock: 'Dưới bàn chơi', cameraPopup: 'Popup', collapse: 'Thu nhỏ', expand: 'Mở rộng', cameraSettings: 'Cài đặt camera và mic', cameraEmpty: 'Ô trống', cameraOff: 'Camera đang tắt', audioOnly: 'Chỉ có thoại', cameraLabel: 'Camera của {name}',
    roomOptions: 'Tùy chọn phòng (chủ phòng)', camera: 'Camera', voice: 'Thoại', chat: 'Chat chữ', myCamera: 'Chia sẻ camera', myVoice: 'Chia sẻ mic', highlightPlayer: 'Làm nổi bật người chơi', noHighlight: 'Không chọn', highlighted: 'Người được làm nổi bật: {name}', settingsSummary: 'Camera: {camera} · Thoại: {voice} · Chat: {chat}', on: 'Bật', off: 'Tắt', chatDisabled: 'Chủ phòng đã tắt chat.', send: 'Gửi', mediaRestricted: 'Tùy chọn phòng đã đổi. Chia sẻ đã dừng; hãy bật lại nếu được phép.', mediaNone: 'Hãy chọn camera hoặc mic được phép.',
    inviteLink: 'Liên kết mời', subtitle: 'Chơi trực tuyến cùng tối đa 4 người', create: 'Tạo phòng', or: '- HOẶC -', join: 'Vào phòng',
    newRoom: 'Tạo hoặc vào phòng khác', roomCode: 'Mã phòng', copy: 'Sao chép', copied: 'Đã chép!',
    shareHint: 'Gửi liên kết này cho bạn bè để vào phòng ngay, không cần nhập mã.', leave: 'Rời phòng',
    again: 'Chơi lại', backLobby: 'Về phòng chờ', qrHome: 'Quét để mở trò chơi trên điện thoại',
    qrRoom: 'Quét để vào phòng này trên điện thoại', start: 'Bắt đầu trận với {count} người',
    you: 'BẠN', host: 'CHỦ PHÒNG', empty: 'TRỐNG', connecting: 'Đang kết nối...',
    enableMedia: 'Bắt đầu chia sẻ', disableMedia: 'Dừng chia sẻ', segment: 'Xóa nền (MediaPipe)',
    playMedia: 'Bật âm thanh người chơi', mediaOn: 'Đang chia sẻ.', mediaStopped: 'Camera và mic đã tắt.',
    mediaError: 'Không mở được camera hoặc mic. Hãy kiểm tra quyền truy cập rồi thử lại.',
    segmentError: 'Không xóa được nền. Hãy tắt tùy chọn xóa nền và thử lại.', mediaConnectionError: 'Không kết nối được video với người chơi.',
    music: 'Nhạc', sfx: 'Hiệu ứng âm thanh', soundOn: '{name} đang bật (nhấn để tắt)', soundOff: '{name} đang tắt (nhấn để bật)',
    fire: 'Bắn', mine: 'Mìn', boost: 'Tăng tốc', gameOver: 'HẾT TRẬN', timeUp: 'HẾT GIỜ!', youWin: 'BẠN THẮNG!', wins: '{name} THẮNG!',
    instructions: 'Dùng phím mũi tên hoặc WASD để lái, giữ Shift để tăng tốc, Space hoặc Enter để bắn, X để đặt mìn. Giữ cờ được 1 điểm mỗi giây; bắn trúng được 2 điểm. Đạt {score} điểm trước sẽ thắng.',
    'Enter a 4-letter room code.': 'Hãy nhập mã phòng gồm 4 chữ cái.',
    'Room names are 2-16 letters, numbers or dashes.': 'Tên phòng gồm 2–16 chữ cái, số hoặc dấu gạch ngang.',
    'Connecting...': 'Đang kết nối...', 'Opening the room...': 'Đang mở phòng...',
    'Connecting to the matchmaking server...': 'Đang kết nối máy chủ ghép phòng...',
    'Looking for the room...': 'Đang tìm phòng...', 'Joining...': 'Đang vào phòng...',
    "Couldn't reach the room's host. Opening a backup room...": 'Không kết nối được chủ phòng. Đang mở phòng dự phòng...',
    'Someone just opened the room. Joining them...': 'Phòng vừa được mở. Đang tham gia...',
    'The host left. Reconnecting to the lobby; the match must be restarted.': 'Chủ phòng đã rời đi. Đang về phòng chờ; cần bắt đầu lại trận.',
    'Host changed. The room is open; start a new match.': 'Đã đổi chủ phòng. Phòng vẫn mở; hãy bắt đầu trận mới.',
    'Room not found!': 'Không tìm thấy phòng!', 'Room is full (max 4 players)!': 'Phòng đã đầy (tối đa 4 người)!',
    'Already in this room.': 'Bạn đã ở trong phòng này.', 'Disconnected.': 'Đã ngắt kết nối.',
    "Couldn't reach the PeerJS matchmaking server. A work network, VPN or ad blocker may be blocking it.": 'Không kết nối được máy chủ ghép phòng. Hãy kiểm tra mạng, VPN hoặc trình chặn quảng cáo.',
    "Found the room but couldn't connect to the host. A firewall or VPN may be blocking peer-to-peer connections.": 'Đã tìm thấy phòng nhưng không kết nối được chủ phòng. Hãy kiểm tra tường lửa hoặc VPN.',
    'That room is busy. Try again in a moment.': 'Phòng đang bận. Hãy thử lại sau.',
    'The room has closed.': 'Phòng đã đóng.',
    "Couldn't get into the room. Check your connection, then try again or enter a code.": 'Không vào được phòng. Hãy kiểm tra kết nối rồi thử lại.',
  };
  let language = 'vi';
  try { language = localStorage.getItem('game9k-language') === 'en' ? 'en' : 'vi'; } catch { /* private mode */ }
  function t(key, params = {}) {
    let text = (language === 'vi' ? vi[key] : en[key]) || en[key] || key;
    return text.replace(/\{(\w+)\}/g, (_, name) => params[name] === undefined ? '' : params[name]);
  }
  function setLanguage(value) {
    language = value === 'en' ? 'en' : 'vi';
    try { localStorage.setItem('game9k-language', language); } catch { /* private mode */ }
  }
  root.Game9KI18n = { t, setLanguage, get language() { return language; } };
}(window));
