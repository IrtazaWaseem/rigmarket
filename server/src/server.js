import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
let httpServer = null;
let isShuttingDown = false;

const shutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Shutting down RigMarket API gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((err) => (err ? reject(err) : resolve()));
      });
      console.log('HTTP server closed');
    }

    await disconnectDB();
    clearTimeout(forceExitTimer);
    process.exit(exitCode);
  } catch (error) {
    console.error('Error during shutdown:', error.message);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
  shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  shutdown('uncaughtException', 1);
});

const startServer = async () => {
  const jwtSecret = process.env.JWT_SECRET?.trim() || '';
  if (jwtSecret.length < 16 || jwtSecret.startsWith('replace_with')) {
    console.error(
      'Startup aborted: JWT_SECRET is missing, shorter than 16 characters, or still uses the example placeholder.'
    );
    process.exit(1);
  }

  try {
    await connectDB();
    httpServer = app.listen(PORT, () => {
      console.log(`RigMarket API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start RigMarket API:', error.message);
    process.exit(1);
  }
};

startServer();
