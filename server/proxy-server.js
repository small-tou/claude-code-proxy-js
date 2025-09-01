import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { logger } from './utils/logger.js';
import { requestLogger, errorHandler } from './middleware/logging.js';
import messagesRouter from './routes/messages.js';

dotenv.config();

let prisma = null;
const app = express();

// Initialize Prisma client
function getPrismaClient() {
  if (!prisma) {
    try {
      prisma = new PrismaClient();
    } catch (error) {
      console.error('Failed to initialize Prisma client:', error);
      throw error;
    }
  }
  return prisma;
}

let server = null;
let isRunning = false;

export async function getConfigFromDB() {
  try {
    const prismaClient = getPrismaClient();
    const configs = await prismaClient.configuration.findMany();
    const apiKeys = await prismaClient.apiKey.findMany({ where: { isActive: true } });
    const modelMappings = await prismaClient.modelMapping.findMany({ where: { isActive: true } });

    const configMap = {};
    configs.forEach(config => {
      let value = config.value;
      if (config.type === 'number') value = Number(value);
      if (config.type === 'boolean') value = value === 'true';
      if (config.type === 'json') value = JSON.parse(value);
      configMap[config.name] = value;
    });

    const keyMap = {};
    apiKeys.forEach(key => {
      if (key.provider === 'openai') {
        keyMap.OPENAI_API_KEY = key.apiKey;
        if (key.baseUrl) keyMap.OPENAI_BASE_URL = key.baseUrl;
      } else if (key.provider === 'google') {
        keyMap.GEMINI_API_KEY = key.apiKey;
      } else if (key.provider === 'anthropic') {
        keyMap.ANTHROPIC_API_KEY = key.apiKey;
      }
    });

    const mappingMap = {};
    modelMappings.forEach(mapping => {
      mappingMap[mapping.claudeModel] = {
        model: mapping.targetModel,
        provider: mapping.provider
      };
    });

    return {
      ...configMap,
      ...keyMap,
      modelMappings: mappingMap
    };
  } catch (error) {
    console.error('Failed to load config from database:', error);
    return {};
  }
}

export async function validateConfig(dbConfig = {}) {
  const errors = [];
  
  const preferredProvider = dbConfig.PREFERRED_PROVIDER || 'openai';

  if (preferredProvider === 'openai' && !dbConfig.OPENAI_API_KEY) {
    errors.push('OPENAI_API_KEY is required when PREFERRED_PROVIDER is openai');
  }

  if (preferredProvider === 'google' && !dbConfig.GEMINI_API_KEY) {
    errors.push('GEMINI_API_KEY is required when PREFERRED_PROVIDER is google');
  }

  if (preferredProvider === 'anthropic' && !dbConfig.ANTHROPIC_API_KEY) {
    errors.push('ANTHROPIC_API_KEY is required when PREFERRED_PROVIDER is anthropic');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration errors:\n${errors.join('\n')}`);
  }
}

export async function cleanup() {
  if (prisma) {
    await prisma.$disconnect();
    prisma = null;
  }
}

export async function startProxyServer() {
  if (isRunning) {
    throw new Error('Proxy server is already running');
  }

  try {
    const dbConfig = await getConfigFromDB();
    await validateConfig(dbConfig);
    
    const PORT = dbConfig.PORT || 8082;
    const HOST = dbConfig.HOST || '0.0.0.0';

    process.env = { ...process.env, ...dbConfig };

    app.use(helmet());
    app.use(cors());
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    app.use(requestLogger);

    app.get('/health', (req, res) => {
      res.json({
        message: 'Anthropic Proxy for LiteLLM (Node.js)',
        version: '2.0.0',
        status: 'healthy',
        timestamp: new Date().toISOString()
      });
    });

    app.use('/v1', messagesRouter);

    app.use('*', (req, res) => {
      res.status(404).json({
        error: 'Not Found',
        message: `Route ${req.method} ${req.originalUrl} not found`
      });
    });

    app.use(errorHandler);

    return new Promise((resolve, reject) => {
      server = app.listen(PORT, HOST, (error) => {
        if (error) {
          reject(error);
          return;
        }

        isRunning = true;
        logger.info(`Proxy server started on http://${HOST}:${PORT}`);
        console.log(`🚀 Claude Code Proxy started on http://${HOST}:${PORT}`);
        resolve({ host: HOST, port: PORT });
      });

      server.on('error', (error) => {
        isRunning = false;
        reject(error);
      });
    });
  } catch (error) {
    logger.error('Failed to start proxy server:', error);
    throw error;
  }
}

export async function stopProxyServer() {
  if (!isRunning || !server) {
    throw new Error('Proxy server is not running');
  }

  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      isRunning = false;
      server = null;
      logger.info('Proxy server stopped');
      console.log('🛑 Claude Code Proxy stopped');
      resolve();
    });
  });
}

export function getProxyStatus() {
  return {
    isRunning,
    port: server?.address()?.port || null,
    host: server?.address()?.address || null
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startProxyServer().catch(console.error);
}