import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { validateConfig, PORT, HOST } from './config/index.js';
import { logger } from './utils/logger.js';
import { requestLogger, errorHandler } from './middleware/logging.js';
import messagesRouter from './routes/messages.js';

// Validate configuration on startup
try {
  validateConfig();
  logger.info('Configuration validated successfully');
} catch (error) {
  logger.error('Configuration validation failed:', error.message);
  process.exit(1);
}

// Create Express app
const app = express();

// Security middleware
app.use(helmet());

// CORS middleware
app.use(cors());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use(requestLogger);

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Anthropic Proxy for LiteLLM (Node.js)',
    version: '1.0.0',
    status: 'healthy'
  });
});

// API routes
app.use('/v1', messagesRouter);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
const server = app.listen(PORT, HOST, () => {
  console.log(`\n🚀 Claude Code Proxy (Node.js) started successfully!`);
  console.log(`📡 Server running on http://${HOST}:${PORT}`);
  console.log(`📋 Health check: http://${HOST}:${PORT}/`);
  console.log(`🔧 API endpoint: http://${HOST}:${PORT}/v1/messages`);
  console.log(`\n💡 Usage with Claude Code:`);
  console.log(`   ANTHROPIC_BASE_URL=http://localhost:${PORT} claude`);
  console.log(`\n🎯 Ready to proxy requests!\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

export default app;
