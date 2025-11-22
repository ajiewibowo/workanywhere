#!/usr/bin/env node

import OpenAI from 'openai';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function testAPIs() {
  console.log('🧪 Testing AI APIs...\n');

  // Test DeepSeek
  console.log('1. Testing DeepSeek API...');
  try {
    const deepseek = new OpenAI({
      apiKey: process.env.DEEPSEEK_API_KEY,
      baseURL: 'https://api.deepseek.com'
    });

    const deepseekResponse = await deepseek.chat.completions.create({
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: 'Say OK if working' }],
      max_tokens: 5
    });
    
    console.log('   ✅ DeepSeek: SUCCESS -', deepseekResponse.choices[0]?.message?.content);
  } catch (error) {
    console.log('   ❌ DeepSeek: ERROR -', error.message);
  }

  // Test OpenAI
  console.log('2. Testing OpenAI API...');
  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    const openaiResponse = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: 'Say OK if working' }],
      max_tokens: 5
    });
    
    console.log('   ✅ OpenAI: SUCCESS -', openaiResponse.choices[0]?.message?.content);
  } catch (error) {
    console.log('   ❌ OpenAI: ERROR -', error.message);
  }

  console.log('\n📊 Environment Check:');
  console.log('   DEEPSEEK_API_KEY:', process.env.DEEPSEEK_API_KEY ? '✅ Found' : '❌ Missing');
  console.log('   OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? '✅ Found' : '❌ Missing');
}

testAPIs();