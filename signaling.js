import { EVENTS } from './protocol.js';
import { registerDevice, setDeviceOnline, getDevicesForUser } from './db.js';

export function setupSignaling(io, db) {
  const deviceToSocket = new Map();
  const socketToDevice = new Map();
  const activeConnections = new Set();

  io.on('connection', (socket) => {
    const user = socket.data.user;
    const room = `user:${user.id}`;
    socket.join(room);

    socket.on(EVENTS.REGISTER_DEVICE, ({ deviceName, deviceType }, callback) => {
      const device = registerDevice(db, user.id, deviceName, deviceType);
      setDeviceOnline(db, device.id, true);
      deviceToSocket.set(device.id, socket.id);
      socketToDevice.set(socket.id, device.id);
      socket.to(room).emit(EVENTS.DEVICE_ONLINE, { deviceId: device.id, deviceName, deviceType });
      if (callback) callback(device);
    });

    socket.on(EVENTS.DEVICE_LIST, (_, callback) => {
      const devices = getDevicesForUser(db, user.id);
      if (callback) callback(devices);
    });

    socket.on(EVENTS.WEBRTC_OFFER, ({ targetDeviceId, offer }) => {
      if (activeConnections.has(targetDeviceId)) {
        socket.emit(EVENTS.ALREADY_CONNECTED, { targetDeviceId });
        return;
      }
      const targetSocketId = deviceToSocket.get(targetDeviceId);
      if (targetSocketId) {
        const fromDeviceId = socketToDevice.get(socket.id);
        io.to(targetSocketId).emit(EVENTS.WEBRTC_OFFER, { offer, fromDeviceId });
        activeConnections.add(targetDeviceId);
      }
    });

    socket.on(EVENTS.WEBRTC_ANSWER, ({ targetDeviceId, answer }) => {
      const targetSocketId = deviceToSocket.get(targetDeviceId);
      if (targetSocketId) {
        const fromDeviceId = socketToDevice.get(socket.id);
        io.to(targetSocketId).emit(EVENTS.WEBRTC_ANSWER, { answer, fromDeviceId });
      }
    });

    socket.on(EVENTS.WEBRTC_ICE, ({ targetDeviceId, candidate }) => {
      const targetSocketId = deviceToSocket.get(targetDeviceId);
      if (targetSocketId) {
        const fromDeviceId = socketToDevice.get(socket.id);
        io.to(targetSocketId).emit(EVENTS.WEBRTC_ICE, { candidate, fromDeviceId });
      }
    });

    socket.on('webrtc-disconnect', ({ targetDeviceId }) => {
      activeConnections.delete(targetDeviceId);
    });

    socket.on('disconnect', () => {
      const deviceId = socketToDevice.get(socket.id);
      if (deviceId !== undefined) {
        setDeviceOnline(db, deviceId, false);
        activeConnections.delete(deviceId);
        deviceToSocket.delete(deviceId);
        socketToDevice.delete(socket.id);
        socket.to(room).emit(EVENTS.DEVICE_OFFLINE, { deviceId });
      }
    });
  });
}
