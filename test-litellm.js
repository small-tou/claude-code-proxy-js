#!/usr/bin/env node

import dotenv from 'dotenv';
import { completion } from 'litellm';

// Load environment variables
dotenv.config();

async function testLiteLLM() {
  console.log('🧪 Testing LiteLLM Integration...\n');

  // Check if API keys are available
  const openaiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  
  console.log('🔑 API Keys Status:');
  console.log(`OpenAI: ${openaiKey ? '✅ Present' : '❌ Missing'}`);
  console.log(`Anthropic: ${anthropicKey ? '✅ Present' : '❌ Missing'}`);

  // Test OpenAI via LiteLLM
  if (openaiKey) {
    try {
      console.log('\n📤 Testing OpenAI via LiteLLM...');
      const response = await completion({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'user', content: 'Say "Hello from LiteLLM!"' }
        ],
        max_tokens: 50
      });

      console.log('✅ OpenAI test successful!');
      console.log('Response:', response.choices[0].message.content);
    } catch (error) {
      console.error('❌ OpenAI test failed:', error.message);
    }
  }

  // Test Anthropic via LiteLLM (if key available)
  if (anthropicKey) {
    try {
      console.log('\n📤 Testing Anthropic via LiteLLM...');
      const response = await completion({
        model: 'anthropic/claude-3-haiku-20240307',
        messages: [
          { role: 'user', content: 'Say "Hello from LiteLLM!"' }
        ],
        max_tokens: 50
      });

      console.log('✅ Anthropic test successful!');
      console.log('Response:', response.choices[0].message.content);
    } catch (error) {
      console.error('❌ Anthropic test failed:', error.message);
    }
  }

  // Test streaming
  if (openaiKey) {
    try {
      console.log('\n🌊 Testing streaming via LiteLLM...');
      const stream = await completion({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'user', content: 'Count from 1 to 5' }
        ],
        max_tokens: 50,
        stream: true
      });

      console.log('Stream response:');
      for await (const part of stream) {
        if (part.choices[0]?.delta?.content) {
          process.stdout.write(part.choices[0].delta.content);
        }
      }
      console.log('\n✅ Streaming test successful!');
    } catch (error) {
      console.error('❌ Streaming test failed:', error.message);
    }
  }

  console.log('\n🏁 LiteLLM testing completed!');
}

// Run the test
testLiteLLM().catch(console.error);
