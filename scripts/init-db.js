import { ConfigManager } from '../src/lib/config.js';

async function initializeDatabase() {
  try {
    console.log('Initializing database with default configurations...');
    await ConfigManager.initializeDefaultConfigs();
    console.log('✅ Database initialized successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to initialize database:', error);
    process.exit(1);
  }
}

initializeDatabase();