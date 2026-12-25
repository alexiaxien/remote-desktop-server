import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { verifyJwt, getGoogleAuthUrl, exchangeGoogleCode, generateJwt } from './auth.js';
import { initDb, upsertUser, getDevicesForUser } from './db.js';
import { setupSignaling } from './signaling.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors());
app.use(express.json());
app.set('trust proxy', true);
app.use(express.static(join(__dirname, 'public')));

const port = process.env.PORT || 3000;
const jwtSecret = process.env.JWT_SECRET || 'dev-secret';
const db = initDb('remote-desktop.db');

const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (clientId) {
  app.get('/auth/google', (req, res) => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const host = req.headers['x-forwarded-host'] || req.get('host');
    const redirectUri = `${protocol}://${host}/auth/google/callback`;
    const state = req.query.client === 'desktop' ? 'desktop' : undefined;
    res.redirect(getGoogleAuthUrl(clientId, redirectUri, state));
  });

  app.get('/auth/google/callback', async (req, res) => {
    try {
      const protocol = req.headers['x-forwarded-proto'] || req.protocol;
      const host = req.headers['x-forwarded-host'] || req.get('host');
      const redirectUri = `${protocol}://${host}/auth/google/callback`;
      const { code } = req.query;
      const profile = await exchangeGoogleCode(code, clientId, clientSecret, redirectUri);
      const user = upsertUser(db, profile.googleId, profile.email, profile.name);
      const token = generateJwt(user, jwtSecret);
      res.redirect(`/?token=${token}`);
    } catch (err) {
      console.error('OAuth error:', err);
      res.status(500).send('Authentication failed');
    }
  });
}

app.get('/api/ice-config', (req, res) => {
  res.json({
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      },
      {
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      },
    ],
  });
});

app.get('/api/devices', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token' });
  }
  const user = verifyJwt(authHeader.slice(7), jwtSecret);
  if (!user) return res.status(401).json({ error: 'Invalid token' });
  const devices = getDevicesForUser(db, user.id);
  res.json(devices);
});

const server = createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('No token'));
  const user = verifyJwt(token, jwtSecret);
  if (!user) return next(new Error('Invalid token'));
  socket.data.user = user;
  next();
});

setupSignaling(io, db);

server.listen(port, () => {
  console.log(`Server running on port ${port}`);
  if (!clientId) console.log('Warning: GOOGLE_CLIENT_ID not set, OAuth disabled');
});
