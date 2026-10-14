#!/usr/bin/env node
/**
 * Test script to diagnose Gemini API connectivity issues
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import * as https from 'https';
import * as dns from 'dns/promises';

async function testDNS() {
  console.log('\n=== DNS Resolution Test ===');
  try {
    const addresses = await dns.resolve4('generativelanguage.googleapis.com');
    console.log('✓ DNS resolution successful');
    console.log('  Resolved to:', addresses);
    return true;
  } catch (error) {
    console.log('✗ DNS resolution failed:', error);
    return false;
  }
}

async function testHTTPS() {
  console.log('\n=== HTTPS Connectivity Test ===');
  return new Promise((resolve) => {
    const req = https.get('https://generativelanguage.googleapis.com', (res) => {
      console.log('✓ HTTPS connection successful');
      console.log('  Status code:', res.statusCode);
      resolve(true);
    });

    req.on('error', (error) => {
      console.log('✗ HTTPS connection failed:', error.message);
      resolve(false);
    });

    req.setTimeout(10000, () => {
      console.log('✗ HTTPS connection timeout');
      req.destroy();
      resolve(false);
    });
  });
}

async function testGeminiAPI() {
  console.log('\n=== Gemini API Test ===');
  
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey || apiKey === 'your-gemini-api-key-here') {
    console.log('✗ GEMINI_API_KEY not configured in .env.local');
    return false;
  }

  console.log('  API Key:', apiKey.substring(0, 10) + '...');

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    console.log('  Sending test request...');
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: 'Say "Hello"' }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 10,
      },
    });

    const text = result.response.text();
    console.log('✓ Gemini API request successful');
    console.log('  Response:', text);
    return true;
  } catch (error: any) {
    console.log('✗ Gemini API request failed');
    console.log('  Error:', error.message);
    if (error.cause) {
      console.log('  Cause:', error.cause.message || error.cause);
    }
    return false;
  }
}

async function main() {
  console.log('Gemini API Connectivity Diagnostic Tool');
  console.log('========================================');

  const dnsOk = await testDNS();
  const httpsOk = await testHTTPS();
  const apiOk = await testGeminiAPI();

  console.log('\n=== Summary ===');
  console.log('DNS Resolution:', dnsOk ? '✓' : '✗');
  console.log('HTTPS Connectivity:', httpsOk ? '✓' : '✗');
  console.log('Gemini API:', apiOk ? '✓' : '✗');

  if (!dnsOk) {
    console.log('\nDiagnosis: DNS resolution failed. Check your internet connection or DNS settings.');
  } else if (!httpsOk) {
    console.log('\nDiagnosis: HTTPS connection failed. Check firewall/proxy settings.');
  } else if (!apiOk) {
    console.log('\nDiagnosis: API request failed. Check API key validity or try again later.');
  } else {
    console.log('\n✓ All tests passed! API connectivity is working.');
  }

  process.exit(apiOk ? 0 : 1);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
