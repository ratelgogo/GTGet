#!/usr/bin/env node

/**
 * Main server entry point
 */

import App from './app';
import config from './config/app.config';
import winston from 'winston';

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the application
const app = new App();
app.start();

// Handle graceful shutdown
const shutdown = (signal: string) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  // Here we would close database connections, stop workers, etc.
  console.log('Server shutdown complete.');
  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

console.log(`\n🚀 GitHub to Quark Repository Sync Service`);
console.log(`📦 Version: 1.0.0`);
console.log(`🔧 Environment: ${config.env}`);
console.log(`📝 API Docs: http://localhost:${config.port}/api-docs (when implemented)`);
console.log(`\nServer is starting...`);
