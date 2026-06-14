export const socketTracker = {
  activeSockets: new Set(),
  activeUsers: new Map(), // socketId -> { email, userId }
  
  getSocketsCount() {
    return this.activeSockets.size;
  },

  getConnectedUsers() {
    return Array.from(this.activeUsers.values());
  }
};
