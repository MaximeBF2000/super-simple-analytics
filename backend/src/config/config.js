import dotenv from 'dotenv';

dotenv.config();

export default {
  port: process.env.PORT || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseFile: process.env.DATABASE_FILE || './analytics.db',
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_change_me',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@example.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin1234',
};

