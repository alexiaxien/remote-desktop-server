const EVENTS = {
  REGISTER_DEVICE: 'register-device',
  DEVICE_LIST: 'device-list',
  DEVICE_ONLINE: 'device-online',
  DEVICE_OFFLINE: 'device-offline',
  WEBRTC_OFFER: 'webrtc-offer',
  WEBRTC_ANSWER: 'webrtc-answer',
  WEBRTC_ICE: 'webrtc-ice',
  ALREADY_CONNECTED: 'already-connected',
};

let token = localStorage.getItem('token');
let socket = null;
let peerConnection = null;
let dataChannel = null;
let connectedDeviceId = null;

const loginView = document.getElementById('login-view');
const devicesView = document.getElementById('devices-view');
const remoteView = document.getElementById('remote-view');
const deviceList = document.getElementById('device-list');
const remoteVideo = document.getElementById('remote-video');
const connectionStatus = document.getElementById('connection-status');

function init() {
  const params = new URLSearchParams(window.location.search);
  const urlToken = params.get('token');
  if (urlToken) {
    token = urlToken;
    localStorage.setItem('token', token);
    window.history.replaceState({}, '', '/');
  }
  if (token) { showDevices(); } else { showLogin(); }
}

function showLogin() {
  loginView.style.display = '';
  devicesView.style.display = 'none';
  remoteView.style.display = 'none';
  document.getElementById('login-btn').href = '/auth/google';
}

function showDevices() {
  loginView.style.display = 'none';
  devicesView.style.display = '';
  remoteView.style.display = 'none';
  connectSocket();
  fetchDevices();
}

function showRemote() {
  loginView.style.display = 'none';
  devicesView.style.display = 'none';
  remoteView.style.display = '';
}

function connectSocket() {
  if (socket) return;
  socket = io({
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: Infinity,
  });

  socket.on('connect', () => {
    socket.emit(EVENTS.REGISTER_DEVICE, { deviceName: 'Phone Browser', deviceType: 'viewer' });
  });

  socket.on(EVENTS.DEVICE_ONLINE, fetchDevices);
  socket.on(EVENTS.DEVICE_OFFLINE, fetchDevices);

  socket.on(EVENTS.WEBRTC_ANSWER, (data) => {
    if (peerConnection && data.answer && data.answer.type && data.answer.sdp) {
      peerConnection.setRemoteDescription(data.answer).catch(console.error);
    }
  });

  socket.on(EVENTS.WEBRTC_ICE, (data) => {
    if (peerConnection && data.candidate && data.candidate.candidate) {
      peerConnection.addIceCandidate(data.candidate).catch(() => {});
    }
  });

  socket.on(EVENTS.ALREADY_CONNECTED, () => {
    connectionStatus.textContent = 'Already connected elsewhere';
  });

  socket.on('connect_error', (err) => {
    if (err.message === 'Authentication error') {
      localStorage.removeItem('token');
      token = null;
      showLogin();
    }
  });
}

async function fetchDevices() {
  try {
    const res = await fetch('/api/devices', {
      headers: { 'Authorization': \`Bearer \${token}\` },
    });
    if (!res.ok) {
      if (res.status === 401) {
        localStorage.removeItem('token');
        token = null;
        showLogin();
      }
      return;
    }
    const devices = await res.json();
    renderDevices(devices.filter(d => d.deviceType === 'desktop'));
  } catch (err) {
    console.error('Failed to fetch devices:', err);
  }
}

function renderDevices(devices) {
  deviceList.innerHTML = '';
  if (!devices.length) {
    deviceList.innerHTML = '<p style="color:#888">No desktop devices found. Run the desktop app on your computer first.</p>';
    return;
  }
  for (const dev of devices) {
    const card = document.createElement('div');
    card.className = 'device-card';
    card.innerHTML = \`
      <div>
        <div class="device-name">\${escapeHtml(dev.deviceName)}</div>
        <div class="device-status \${dev.online ? 'online' : ''}">\${dev.online ? 'Online' : 'Offline'}</div>
      </div>
      <button class="connect-btn" \${dev.online ? '' : 'disabled'}>\${dev.online ? 'Connect' : 'Offline'}</button>
    \`;
    if (dev.online) {
      card.querySelector('.connect-btn').addEventListener('click', () => connectToDevice(dev.id));
    }
    deviceList.appendChild(card);
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function connectToDevice(deviceId) {
  connectedDeviceId = deviceId;
  showRemote();
  connectionStatus.textContent = 'Connecting...';

  let iceConfig = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
  try {
    const res = await fetch('/api/ice-config');
    if (res.ok) iceConfig = await res.json();
  } catch {}

  peerConnection = new RTCPeerConnection(iceConfig);

  dataChannel = peerConnection.createDataChannel('input');
  dataChannel.onopen = () => { connectionStatus.textContent = 'Connected'; };
  dataChannel.onclose = () => { connectionStatus.textContent = 'Disconnected'; };

  peerConnection.addTransceiver('video', { direction: 'recvonly' });

  peerConnection.ontrack = (event) => {
    remoteVideo.srcObject = event.streams[0];
  };

  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit(EVENTS.WEBRTC_ICE, {
        targetDeviceId: deviceId,
        candidate: {
          candidate: event.candidate.candidate,
          sdpMid: event.candidate.sdpMid,
          sdpMLineIndex: event.candidate.sdpMLineIndex,
          usernameFragment: event.candidate.usernameFragment,
        },
      });
  REGISTER_DEVICE: 'register-device',
  DEVICE_LIST: 'device-list',
  DEVICE_ONLINE: 'device-online',
  DEVICE_OFFLINE: 'device-offline',
  WEBRTC_OFFER: 'webrtc-offer',
  WEBRTC_ANSWER: 'webrtc-answer',
  WEBRTC_ICE: 'webrtc-ice',
  ALREADY_CONNECTED: 'already-connected',
};

let token = localStorage.getItem('token');
let socket = null;
let peerConnection = null;
let dataChannel = null;
let connectedDeviceId = null;

const loginView = document.getElementById('login-view');
const devicesView = document.getElementById('devices-view');
const remoteView = document.getElementById('remote-view');
const deviceList = document.getElementById('device-list');
const remoteVideo = document.getElementById('remote-video');
const connectionStatus = document.getElementById('connection-status');

function init() {
  const params = new URLSearchParams(window.location.search);
  const urlToken = params.get('token');
  if (urlToken) {
    token = urlToken;
    localStorage.setItem('token', token);
    window.history.replaceState({}, '', '/');
  }

  if (token) {
    showDevices();
  } else {
    showLogin();
  }
}

function showLogin() {
  loginView.style.display = '';
  devicesView.style.display = 'none';
  remoteView.style.display = 'none';
  document.getElementById('login-btn').href = '/auth/google';
}

function showDevices() {
  loginView.style.display = 'none';
  devicesView.style.display = '';
  remoteView.style.display = 'none';
  connectSocket();
  fetchDevices();
}

function showRemote() {
  loginView.style.display = 'none';
  devicesView.style.display = 'none';
  remoteView.style.display = '';
}

function connectSocket() {
  if (socket) return;
  socket = io({
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: Infinity,
  });

  socket.on('connect', () => {
    socket.emit(EVENTS.REGISTER_DEVICE, { deviceName: 'Phone Browser', deviceType: 'viewer' });
  });

  socket.on(EVENTS.DEVICE_ONLINE, fetchDevices);
  socket.on(EVENTS.DEVICE_OFFLINE, fetchDevices);

  socket.on(EVENTS.WEBRTC_ANSWER, (data) => {
    if (peerConnection && data.answer && data.answer.type && data.answer.sdp) {
      peerConnection.setRemoteDescription(data.answer).catch(console.error);
    }
  });

  socket.on(EVENTS.WEBRTC_ICE, (data) => {
    if (peerConnection && data.candidate && data.candidate.candidate) {
      peerConnection.addIceCandidate(data.candidate).catch(() => {});
    }
  });

  socket.on(EVENTS.ALREADY_CONNECTED, () => {
    connectionStatus.textContent = 'Already connected elsewhere';
  });

  socket.on('connect_error', (err) => {
    if (err.message === 'Authentication error') {
      localStorage.removeItem('token');
      token = null;
      showLogin();
    }
  });
}

async function fetchDevices() {
  try {
    const res = await fetch('/api/devices', {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    if (!res.ok) {
      if (res.status === 401) {
        localStorage.removeItem('token');
        token = null;
        showLogin();
      }
      return;
    }
    const devices = await res.json();
    renderDevices(devices.filter(d => d.deviceType === 'desktop'));
  } catch (err) {
    console.error('Failed to fetch devices:', err);
  }
}

function renderDevices(devices) {
  deviceList.innerHTML = '';
  if (!devices.length) {
    deviceList.innerHTML = '<p style="color:#888">No desktop devices found. Run the desktop app on your computer first.</p>';
    return;
  }
  for (const dev of devices) {
    const card = document.createElement('div');
    card.className = 'device-card';
    card.innerHTML = `
      <div>
        <div class="device-name">${escapeHtml(dev.deviceName)}</div>
        <div class="device-status ${dev.online ? 'online' : ''}">${dev.online ? 'Online' : 'Offline'}</div>
      </div>
      <button class="connect-btn" ${dev.online ? '' : 'disabled'}>${dev.online ? 'Connect' : 'Offline'}</button>
    `;
    if (dev.online) {
      card.querySelector('.connect-btn').addEventListener('click', () => connectToDevice(dev.id));
    }
    deviceList.appendChild(card);
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function connectToDevice(deviceId) {
  connectedDeviceId = deviceId;
  showRemote();
  connectionStatus.textContent = 'Connecting...';

  let iceConfig = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
  try {
    const res = await fetch('/api/ice-config');
    if (res.ok) iceConfig = await res.json();
  } catch {}

  peerConnection = new RTCPeerConnection(iceConfig);

  dataChannel = peerConnection.createDataChannel('input');
  dataChannel.onopen = () => { connectionStatus.textContent = 'Connected'; };
  dataChannel.onclose = () => { connectionStatus.textContent = 'Disconnected'; };

  peerConnection.addTransceiver('video', { direction: 'recvonly' });

  peerConnection.ontrack = (event) => {
    remoteVideo.srcObject = event.streams[0];
  };

  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit(EVENTS.WEBRTC_ICE, {
        targetDeviceId: deviceId,
        candidate: {
          candidate: event.candidate.candidate,
          sdpMid: event.candidate.sdpMid,
          sdpMLineIndex: event.candidate.sdpMLineIndex,
          usernameFragment: event.candidate.usernameFragment,
        },
      });
    }
  };

  peerConnection.oniceconnectionstatechange = () => {
    const state = peerConnection.iceConnectionState;
    if (state === 'disconnected' || state === 'failed') {
      connectionStatus.textContent = 'Disconnected';
    }
  };

  const offer = await peerConnection.createOffer();
  await peerConnection.setLocalDescription(offer);
  socket.emit(EVENTS.WEBRTC_OFFER, {
    targetDeviceId: deviceId,
    offer: { type: offer.type, sdp: offer.sdp },
  });
}

function disconnectRemote() {
  if (connectedDeviceId) {
    socket.emit('webrtc-disconnect', { targetDeviceId: connectedDeviceId });
  }
  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }
  if (dataChannel) {
    dataChannel.close();
    dataChannel = null;
  }
  connectedDeviceId = null;
  remoteVideo.srcObject = null;
  showDevices();
}

function sendInput(msg) {
  if (dataChannel && dataChannel.readyState === 'open') {
    dataChannel.send(JSON.stringify(msg));
  }
}

document.getElementById('disconnect-btn').addEventListener('click', disconnectRemote);
document.getElementById('refresh-btn').addEventListener('click', fetchDevices);
document.getElementById('logout-btn').addEventListener('click', () => {
  localStorage.removeItem('token');
  token = null;
  if (socket) { socket.disconnect(); socket = null; }
  showLogin();
});

document.getElementById('fullscreen-btn').addEventListener('click', () => {
  const el = document.getElementById('remote-view');
  if (el.requestFullscreen) el.requestFullscreen();
  else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
});

init();
