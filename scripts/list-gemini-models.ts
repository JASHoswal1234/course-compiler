#!/usr/bin/env node
/**
 * List available Gemini models via API
 * This script queries the actual models available to the configured API key
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import * as https from 'https';

interface ModelInfo {
  name: string;
  displayName?: string;
  description?: string;
  supportedGenerationMethods?: string[];
}

async function fetchModelsViaAPI(apiKey: string): Promise<ModelInfo[]> {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models?key=${apiKey}`,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) {
            reject(new Error(`API Error: ${parsed.error.message}`));
          } else {
            resolve(parsed.models || []);
          }
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.end();
  });
}

async function testModelGeneration(apiKey: string, modelName: string): Promise<boolean> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelName });
    
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: 'Say "test"' }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 10,
      },
    });

    const text = result.response.text();
    console.log(`  ✓ generateContent works - Response: ${text.substring(0, 30)}...`);
    return true;
  } catch (error: any) {
    console.log(`  ✗ generateContent failed: ${error.message}`);
    return false;
  }
}

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey || apiKey === 'your-gemini-api-key-here') {
    console.log('✗ GEMINI_API_KEY not configured in .env.local');
    console.log('\nTo configure:');
    console.log('1. Get an API key from https://ai.google.dev/');
    console.log('2. Add it to .env.local as GEMINI_API_KEY=your-key-here');
    process.exit(1);
  }

  // Validate API key format (basic check)
  if (!apiKey.startsWith('AIza') && !apiKey.startsWith('AQ.')) {
    console.log('⚠ API key format appears unusual');
    console.log('  Gemini API keys typically start with "AIza"');
    console.log('  Continuing anyway...\n');
  }

  console.log('Fetching available Gemini models from API...\n');

  try {
    const models = await fetchModelsViaAPI(apiKey);
    
    console.log(`Found ${models.length} models:\n`);
    
    const generationModels = models.filter(m => 
      m.supportedGenerationMethods?.includes('generateContent')
    );

    console.log('Models supporting generateContent:');
    console.log('=================================\n');
    
    for (const model of generationModels) {
      const modelId = model.name.replace('models/', '');
      console.log(`Model: ${modelId}`);
      if (model.displayName) {
        console.log(`  Display Name: ${model.displayName}`);
      }
      if (model.description) {
        console.log(`  Description: ${model.description.substring(0, 100)}...`);
      }
      console.log();
    }

    // Test the configured model
    const configuredModel = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    console.log(`\nTesting configured model: ${configuredModel}`);
    console.log('==========================================');
    await testModelGeneration(apiKey, configuredModel);

    // Test gemini-3.8-flash specifically if it's not the configured model
    if (configuredModel !== 'gemini-3.8-flash') {
      console.log(`\nTesting default model: gemini-3.8-flash`);
      console.log('==========================================');
      await testModelGeneration(apiKey, 'gemini-3.8-flash');
    }

  } catch (error: any) {
    if (error.message.includes('API Error')) {
      console.error('✗ API request failed:', error.message);
      console.log('\nPossible causes:');
      console.log('- Invalid API key');
      console.log('- API key does not have access to Gemini API');
      console.log('- Network/firewall blocking the request');
    } else {
      console.error('✗ Error:', error.message);
    }
    process.exit(1);
  }
}

listModels();
