/**
 * Application configuration
 */

export interface AppConfig {
  port: number;
  env: 'development' | 'production' | 'test';
  baseUrl: string;
  cors: {
    origin: string[];
    credentials: boolean;
  };
  rateLimit: {
    windowMs: number;
    max: number;
  };
  github: {
    apiUrl: string;
    timeout: number;
 maxSizeBytes: number;
  };
  storage: {
    tempDir: string;
    maxFileSize: number;
  };
}

const config: AppConfig = {
  port: parseInt(process.env.PORT || '3000', 10),
  env: (process.env.NODE_ENV as 'development' | 'production' | 'test') || 'development',
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  cors: {
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['*'],
    credentials: true
  },
  rateLimit: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 100 // limit each IP to 100 requests per windowMs
  },
  github: {
    apiUrl: 'https://api.github.com',
    timeout: 300000, // 5 minutes
    maxSizeBytes: 100 * 1024 * 1024 // 100MB
  },
  storage: {
    tempDir: process.env.TEMP_DIR || './temp',
    maxFileSize: 100 * 1024 * 1024 // 100MB
  }
};

export default config;
