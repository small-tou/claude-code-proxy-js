#!/usr/bin/env node

import dotenv from 'dotenv';
import { ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY, PREFERRED_PROVIDER, BIG_MODEL, SMALL_MODEL } from './src/config/index.js';

// Load environment variables
dotenv.config();

console.log('🔧 Configuration Check\n');

console.log('📋 Environment Variables:');
console.log(`NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
console.log(`LOG_LEVEL: ${process.env.LOG_LEVEL || 'not set'}`);
console.log(`PREFERRED_PROVIDER: ${PREFERRED_PROVIDER}`);
console.log(`BIG_MODEL: ${BIG_MODEL}`);
console.log(`SMALL_MODEL: ${SMALL_MODEL}`);

console.log('\n🔑 API Keys:');
console.log(`OPENAI_API_KEY: ${OPENAI_API_KEY ? `✅ Present (${OPENAI_API_KEY.length} chars)` : '❌ Missing'}`);
console.log(`ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY ? `✅ Present (${ANTHROPIC_API_KEY.length} chars)` : '❌ Missing'}`);
console.log(`GEMINI_API_KEY: ${GEMINI_API_KEY ? `✅ Present (${GEMINI_API_KEY.length} chars)` : '❌ Missing'}`);

console.log('\n⚠️  Required API Keys for Current Configuration:');
if (PREFERRED_PROVIDER === 'openai') {
  console.log(`- OpenAI API Key: ${OPENAI_API_KEY ? '✅ Present' : '❌ MISSING - This is required!'}`);
} else if (PREFERRED_PROVIDER === 'google') {
  console.log(`- Gemini API Key: ${GEMINI_API_KEY ? '✅ Present' : '❌ MISSING - This is required!'}`);
} else if (PREFERRED_PROVIDER === 'anthropic') {
  console.log(`- Anthropic API Key: ${ANTHROPIC_API_KEY ? '✅ Present' : '❌ MISSING - This is required!'}`);
}

console.log('\n🧪 Test API Key Validity:');

// Test OpenAI API key format
if (OPENAI_API_KEY) {
  if (OPENAI_API_KEY.startsWith('sk-')) {
    console.log('✅ OpenAI API key has correct format (starts with sk-)');
  } else {
    console.log('⚠️  OpenAI API key might be invalid (should start with sk-)');
  }
}

// Test Anthropic API key format
if (ANTHROPIC_API_KEY) {
  if (ANTHROPIC_API_KEY.startsWith('sk-ant-')) {
    console.log('✅ Anthropic API key has correct format (starts with sk-ant-)');
  } else {
    console.log('⚠️  Anthropic API key might be invalid (should start with sk-ant-)');
  }
}

console.log('\n💡 Recommendations:');
if (!OPENAI_API_KEY && PREFERRED_PROVIDER === 'openai') {
  console.log('❗ Add your OpenAI API key to the .env file: OPENAI_API_KEY=sk-your-key-here');
}
if (!process.env.NODE_ENV) {
  console.log('💡 Consider setting NODE_ENV=development in .env for better debugging');
}
if (!process.env.LOG_LEVEL) {
  console.log('💡 Consider setting LOG_LEVEL=debug in .env for detailed logs');
}

console.log('\n🏁 Configuration check complete!');
