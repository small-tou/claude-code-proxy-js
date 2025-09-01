#!/usr/bin/env node

import axios from 'axios';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

async function testOpenAIDirect() {
  console.log('🧪 Testing Direct OpenAI API Call...\n');

  if (!OPENAI_API_KEY) {
    console.error('❌ No OpenAI API key found in environment');
    return;
  }

  console.log(`🔑 Using API key: ${OPENAI_API_KEY.substring(0, 10)}...`);

  const requestData = {
    model: 'gpt-4o-mini',  // Use a known working model
    messages: [
      {
        role: 'user',
        content: 'Hello! Please respond with just "Hello, world!"'
      }
    ],
    max_tokens: 100
  };

  try {
    console.log('📤 Making direct API call to OpenAI...');
    console.log('Request data:', JSON.stringify(requestData, null, 2));
    
    const response = await axios.post('https://api.openai.com/v1/chat/completions', requestData, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      timeout: 30000
    });

    console.log('✅ Direct OpenAI API call successful!');
    console.log('Response:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.error('❌ Direct OpenAI API call failed:');
    console.error('Status:', error.response?.status);
    console.error('Status Text:', error.response?.statusText);
    console.error('Error Data:', error.response?.data);
    console.error('Request URL:', error.config?.url);
    console.error('Request Headers:', Object.keys(error.config?.headers || {}));
  }
}

// Run the test
testOpenAIDirect().catch(console.error);
