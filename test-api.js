#!/usr/bin/env node

import axios from 'axios';

const BASE_URL = 'http://localhost:8082';

async function testAPI() {
  console.log('🧪 Testing Claude Code Proxy API...\n');

  // Test 1: Health check
  try {
    console.log('1️⃣ Testing health check...');
    const response = await axios.get(`${BASE_URL}/`);
    console.log('✅ Health check passed:', response.data);
  } catch (error) {
    console.error('❌ Health check failed:', error.message);
    return;
  }

  // Test 2: Simple message
  try {
    console.log('\n2️⃣ Testing simple message...');
    const response = await axios.post(`${BASE_URL}/v1/messages`, {
      model: 'claude-3-haiku-20240307',
      max_tokens: 100,
      messages: [
        {
          role: 'user',
          content: 'Hello! Please respond with just "Hello, world!"'
        }
      ]
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Simple message test passed');
    console.log('Response:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.error('❌ Simple message test failed');
    console.error('Status:', error.response?.status);
    console.error('Error:', error.response?.data || error.message);
  }

  // Test 3: Token counting
  try {
    console.log('\n3️⃣ Testing token counting...');
    const response = await axios.post(`${BASE_URL}/v1/messages/count_tokens`, {
      model: 'claude-3-haiku-20240307',
      messages: [
        {
          role: 'user',
          content: 'Count the tokens in this message please.'
        }
      ]
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Token counting test passed');
    console.log('Response:', response.data);
  } catch (error) {
    console.error('❌ Token counting test failed');
    console.error('Status:', error.response?.status);
    console.error('Error:', error.response?.data || error.message);
  }

  console.log('\n🏁 API testing completed!');
}

// Run the test
testAPI().catch(console.error);
