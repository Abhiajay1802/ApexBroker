import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { socketTracker } from '../config/socketTracker.js';
import { getActiveUserStats } from '../services/userService.js';
import os from 'os';

const router = express.Router();

// Route is authenticated so only logged-in users (or judges) can view admin stats
router.get('/stats', protect, async (req, res, next) => {
  try {
    const userStats = await getActiveUserStats();
    
    // Calculate system resources
    const freeMem = os.freemem();
    const totalMem = os.totalmem();
    const memUsagePercent = parseFloat(((1 - freeMem / totalMem) * 100).toFixed(1));
    const sysUptime = os.uptime(); // in seconds
    
    const stats = {
      activeSocketsCount: socketTracker.getSocketsCount(),
      connectedClients: socketTracker.getConnectedUsers(),
      registeredUsersCount: userStats.length,
      userList: userStats,
      system: {
        platform: os.platform(),
        arch: os.arch(),
        memoryUsage: `${memUsagePercent}%`,
        totalMemoryGB: (totalMem / (1024 ** 3)).toFixed(1),
        cpuModel: os.cpus()[0]?.model || 'Unknown CPU',
        uptime: `${Math.floor(sysUptime / 3600)}h ${Math.floor((sysUptime % 3600) / 60)}m`,
        nodeVersion: process.version,
      }
    };
    
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

export default router;
