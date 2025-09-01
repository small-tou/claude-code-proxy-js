import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const prisma = new PrismaClient();

async function addApiKeys() {
  try {
    console.log('Adding API keys to database...');
    
    // Get API keys from environment
    const anthropicKey = process.env.ANTHROPIC_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    
    // Add Anthropic API key
    if (anthropicKey && anthropicKey !== 'sk-ant-your-anthropic-api-key-here') {
      await prisma.apiKey.upsert({
        where: { provider: 'anthropic' },
        update: { apiKey: anthropicKey, isActive: true },
        create: { provider: 'anthropic', apiKey: anthropicKey, isActive: true },
      });
      console.log('✅ Added Anthropic API key to database');
    } else {
      console.log('⚠️  Anthropic API key not found or is placeholder');
    }
    
    // Add OpenAI API key
    if (openaiKey && openaiKey !== 'sk-your-openai-api-key-here') {
      await prisma.apiKey.upsert({
        where: { provider: 'openai' },
        update: { apiKey: openaiKey, isActive: true },
        create: { provider: 'openai', apiKey: openaiKey, isActive: true },
      });
      console.log('✅ Added OpenAI API key to database');
    } else {
      console.log('⚠️  OpenAI API key not found or is placeholder');
    }
    
    // Add Gemini API key
    if (geminiKey && geminiKey !== 'your-gemini-api-key-here') {
      await prisma.apiKey.upsert({
        where: { provider: 'google' },
        update: { apiKey: geminiKey, isActive: true },
        create: { provider: 'google', apiKey: geminiKey, isActive: true },
      });
      console.log('✅ Added Gemini API key to database');
    } else {
      console.log('⚠️  Gemini API key not found or is placeholder');
    }
    
    console.log('\n💡 To fix the configuration error, you need to:');
    console.log('1. Add a real API key to your .env file, or');
    console.log('2. Change PREFERRED_PROVIDER to a provider you have an API key for');
    
  } catch (error) {
    console.error('❌ Failed to add API keys:', error);
  } finally {
    await prisma.$disconnect();
  }
}

addApiKeys();
