module.exports = (io) => {
  const usersInRoom = {}; // room -> [socketId1, socketId2, ...]
  const socketToRoom = {}; // socketId -> room

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Join a room
    socket.on('join-room', (roomId) => {
      socket.join(roomId);
      if (!usersInRoom[roomId]) {
        usersInRoom[roomId] = [];
      }
      usersInRoom[roomId].push(socket.id);
      socketToRoom[socket.id] = roomId;

      // Notify others in the room that a new user joined
      const otherUsers = usersInRoom[roomId].filter(id => id !== socket.id);
      socket.emit('all-users', otherUsers);
      
      console.log(`User ${socket.id} joined room ${roomId}`);
    });

    // WebRTC Signaling
    socket.on('offer', (payload) => {
      io.to(payload.userToSignal).emit('offer', {
        signal: payload.signal,
        callerID: payload.callerID
      });
    });

    socket.on('answer', (payload) => {
      io.to(payload.callerID).emit('answer', {
        signal: payload.signal,
        id: socket.id
      });
    });

    // Whiteboard Syncing
    socket.on('draw', (data) => {
      const roomId = socketToRoom[socket.id];
      if (roomId) {
        socket.to(roomId).emit('draw', data);
      }
    });

    // Handle Disconnect
    socket.on('disconnect', () => {
      const roomId = socketToRoom[socket.id];
      if (roomId) {
        let room = usersInRoom[roomId];
        if (room) {
          room = room.filter(id => id !== socket.id);
          usersInRoom[roomId] = room;
          socket.to(roomId).emit('user-disconnected', socket.id);
        }
      }
      delete socketToRoom[socket.id];
      console.log(`User disconnected: ${socket.id}`);
    });
  });
};
