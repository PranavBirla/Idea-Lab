import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Conversation } from '../models/Conversation.js';

let ioInstance = null;

function parseCookieHeader(cookieStr = '') {
  const cookies = {};
  for (const part of cookieStr.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k) cookies[k] = decodeURIComponent(v.join('='));
  }
  return cookies;
}

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.frontendUrl,
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers.cookie || '');
      const token =
        cookies.saajha_token ||
        socket.handshake.auth?.token ||
        null;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.sub).select('+tokenVersion');
      if (!user || decoded.tv !== user.tokenVersion || user.accountStatus !== 'ACTIVE') {
        return next(new Error('Invalid session'));
      }
      socket.userId = String(user._id);
      return next();
    } catch {
      return next(new Error('Socket authentication failed'));
    }
  });

  ioInstance.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('conversation:join', async (conversationId) => {
      try {
        const conv = await Conversation.findById(conversationId).select('participants');
        if (
          conv &&
          conv.participants.some((p) => String(p) === socket.userId)
        ) {
          socket.join(`conversation:${conversationId}`);
        }
      } catch {
        // Ignore invalid conversation join
      }
    });

    socket.on('conversation:leave', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
}

export function emitToConversation(conversationId, event, payload) {
  if (!ioInstance || !conversationId) return;
  ioInstance.to(`conversation:${String(conversationId)}`).emit(event, payload);
}

