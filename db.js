import { readFileSync, writeFileSync, existsSync } from 'node:fs';

class Database {
  constructor(path) {
    this.path = path;
    this.data = { users: [], devices: [], nextUserId: 1, nextDeviceId: 1 };
    if (path !== ':memory:' && existsSync(path)) {
      this.data = JSON.parse(readFileSync(path, 'utf-8'));
    }
  }

  save() {
    if (this.path !== ':memory:') {
      writeFileSync(this.path, JSON.stringify(this.data, null, 2));
    }
  }
}

export function initDb(path) {
  return new Database(path);
}

export function upsertUser(db, googleId, email, name) {
  let user = db.data.users.find(u => u.googleId === googleId);
  if (user) {
    user.email = email;
    user.name = name;
  } else {
    user = { id: db.data.nextUserId++, googleId, email, name };
    db.data.users.push(user);
  }
  db.save();
  return { id: user.id, googleId: user.googleId, email: user.email, name: user.name };
}

export function registerDevice(db, userId, deviceName, deviceType) {
  let device = db.data.devices.find(
    d => d.userId === userId && d.deviceName === deviceName && d.deviceType === deviceType
  );
  if (device) {
    return { id: device.id, userId: device.userId, deviceName: device.deviceName, deviceType: device.deviceType, online: !!device.online };
  }
  device = { id: db.data.nextDeviceId++, userId, deviceName, deviceType, online: false, lastSeen: new Date().toISOString() };
  db.data.devices.push(device);
  db.save();
  return { id: device.id, userId, deviceName, deviceType, online: false };
}

export function setDeviceOnline(db, deviceId, online) {
  const device = db.data.devices.find(d => d.id === deviceId);
  if (device) {
    device.online = online;
    device.lastSeen = new Date().toISOString();
    db.save();
  }
}

export function getDevicesForUser(db, userId) {
  return db.data.devices
    .filter(d => d.userId === userId)
    .map(d => ({ id: d.id, userId: d.userId, deviceName: d.deviceName, deviceType: d.deviceType, online: !!d.online }));
}

export function getDeviceById(db, deviceId) {
  const d = db.data.devices.find(d => d.id === deviceId);
  if (!d) return undefined;
  return { id: d.id, userId: d.userId, deviceName: d.deviceName, deviceType: d.deviceType, online: !!d.online };
}

export function removeDevice(db, deviceId) {
  db.data.devices = db.data.devices.filter(d => d.id !== deviceId);
  db.save();
}
