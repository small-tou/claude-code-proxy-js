import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// API Keys
export const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
export const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// OpenAI configuration
export const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL;

// Provider configuration
export const PREFERRED_PROVIDER = (process.env.PREFERRED_PROVIDER || 'openai').toLowerCase();

// Model mapping
export const BIG_MODEL = process.env.BIG_MODEL || 'gpt-4o';
export const SMALL_MODEL = process.env.SMALL_MODEL || 'gpt-4o-mini';

// Server configuration
export const PORT = process.env.PORT || 8082;
export const HOST = process.env.HOST || '0.0.0.0';

// Model lists
export const OPENAI_MODELS = [
  'o3-mini',
  'o1',
  'o1-mini',
  'o1-pro',
  'gpt-4o',
  'gpt-4o-mini',
  'gpt-4o-audio-preview',
  'gpt-4o-mini-audio-preview',
  'chatgpt-4o-latest',
  'gpt-4-turbo',
  'gpt-4-turbo-preview',
  'gpt-4',
  'gpt-3.5-turbo'
];

export const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-pro'
];

// Validate required configuration
export function validateConfig() {
  const errors = [];

  if (PREFERRED_PROVIDER === 'openai' && !OPENAI_API_KEY) {
    errors.push('OPENAI_API_KEY is required when PREFERRED_PROVIDER is openai');
  }

  if (PREFERRED_PROVIDER === 'google' && !GEMINI_API_KEY) {
    errors.push('GEMINI_API_KEY is required when PREFERRED_PROVIDER is google');
  }

  if (PREFERRED_PROVIDER === 'anthropic' && !ANTHROPIC_API_KEY) {
    errors.push('ANTHROPIC_API_KEY is required when PREFERRED_PROVIDER is anthropic');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration errors:\n${errors.join('\n')}`);
  }
}
