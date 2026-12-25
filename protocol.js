const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

const MOUSE_TYPES = new Set(['mousemove', 'mousedown', 'mouseup']);
const KEY_TYPES = new Set(['keydown', 'keyup']);
const ALL_TYPES = new Set([...MOUSE_TYPES, 'scroll', ...KEY_TYPES]);
const BUTTONS = new Set(['left', 'right', 'middle']);

export function createMouseMessage(type, x, y, button) {
  const msg = { type, x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
  if (button !== undefined) msg.button = button;
  return msg;
}

export function createScrollMessage(deltaX, deltaY, x, y) {
  return { type: 'scroll', deltaX, deltaY, x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
}

export function createKeyMessage(type, key, modifiers) {
  return { type, key, modifiers: modifiers ?? [] };
}

export function validateMessage(msg) {
  if (msg == null || typeof msg !== 'object') return false;
  if (!ALL_TYPES.has(msg.type)) return false;
  if (MOUSE_TYPES.has(msg.type) || msg.type === 'scroll') {
    if (typeof msg.x !== 'number' || typeof msg.y !== 'number') return false;
    if (msg.x < 0 || msg.x > 1 || msg.y < 0 || msg.y > 1) return false;
  }
  if (msg.type === 'scroll') {
    if (typeof msg.deltaX !== 'number' || typeof msg.deltaY !== 'number') return false;
  }
  if (KEY_TYPES.has(msg.type)) {
    if (typeof msg.key !== 'string') return false;
    if (!Array.isArray(msg.modifiers)) return false;
  }
  if ((msg.type === 'mousedown' || msg.type === 'mouseup') && msg.button !== undefined) {
    if (!BUTTONS.has(msg.button)) return false;
  }
  return true;
}

export const EVENTS = {
  REGISTER_DEVICE: 'register-device',
  DEVICE_LIST: 'device-list',
  DEVICE_ONLINE: 'device-online',
  DEVICE_OFFLINE: 'device-offline',
  WEBRTC_OFFER: 'webrtc-offer',
  WEBRTC_ANSWER: 'webrtc-answer',
  WEBRTC_ICE: 'webrtc-ice',
  CONNECT_REQUEST: 'connect-request',
  CONNECT_ACCEPT: 'connect-accept',
  CONNECT_REJECT: 'connect-reject',
  ALREADY_CONNECTED: 'already-connected',
  GENERATE_PIN: 'generate-pin',
  CONNECT_PIN: 'connect-pin',
};

export const DEVICE_TYPES = {
  DESKTOP: 'desktop',
  VIEWER: 'viewer',
};
