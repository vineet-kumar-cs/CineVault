const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const movieRoutes = require('./routes/movieRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 1000;

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.set('io', io);

// Track online users: socket.id -> { _id, name, email }
const onlineUsers = new Map();

const broadcastOnlineUsers = () => {
  const uniqueUsers = Array.from(
    new Map(
      Array.from(onlineUsers.values()).map((u) => [u.email, u])
    ).values()
  );
  io.emit('users:online', {
    count: uniqueUsers.length,
    users: uniqueUsers,
  });
};

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('user:login', (user) => {
    if (!user || !user.email) return;
    onlineUsers.set(socket.id, {
      _id: user._id,
      name: user.name,
      email: user.email,
    });
    socket.join(user.email);
    socket.broadcast.emit('user:activity', {
      type: 'login',
      name: user.name,
      email: user.email,
      time: new Date().toISOString(),
    });
    broadcastOnlineUsers();
  });

  socket.on('user:logout', () => {
    const prev = onlineUsers.get(socket.id);
    if (prev) {
      socket.leave(prev.email);
      onlineUsers.delete(socket.id);
      broadcastOnlineUsers();
    }
  });

  socket.on('profile:updated', (user) => {
    if (!user || !user.email) return;
    onlineUsers.set(socket.id, {
      _id: user._id,
      name: user.name,
      email: user.email,
    });
    io.to(user.email).emit('profile:synced', user);
    broadcastOnlineUsers();
  });

  socket.on('movie:join', (movieId) => {
    if (movieId) socket.join(`movie:${movieId}`);
  });

  socket.on('movie:leave', (movieId) => {
    if (movieId) socket.leave(`movie:${movieId}`);
  });

  socket.on('disconnect', () => {
    if (onlineUsers.has(socket.id)) {
      onlineUsers.delete(socket.id);
      broadcastOnlineUsers();
    }
    console.log('Socket disconnected:', socket.id);
  });
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/', authRoutes);             // /login, /signup, /user/:id
app.use('/api', movieRoutes);         // /api/search, /api/movie/:id, /api/trending
app.use('/api/reviews', reviewRoutes); // /api/reviews/:movieId

// Default route
app.get('/', (req, res) => {
  res.send('CineVault API is running');
});

// Start server
async function startServer() {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Server failed to start:', error.message);
});
