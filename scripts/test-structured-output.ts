#!/usr/bin/env node
/**
 * Test structured JSON output with gemini-3.8-flash
 * This verifies the model works with the responseMimeType: 'application/json' configuration
 * used by syllabus parsing
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

async function testStructuredOutput() {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey || apiKey === 'your-gemini-api-key-here') {
    console.log('✗ GEMINI_API_KEY not configured');
    process.exit(1);
  }

  const modelName = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

  console.log(`Testing structured JSON output with ${modelName}`);
  console.log('='.repeat(60));

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelName });

    const prompt = `Extract information about this person and return it as JSON:

John Doe is a 30-year-old software engineer from San Francisco.

Return JSON with fields: name, age, occupation, location`;

    console.log('\nSending structured output request...');
    
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 200,
        responseMimeType: 'application/json',
      },
    });

    const text = result.response.text();
    console.log('\n✓ Structured output successful');
    console.log('\nResponse (first 500 chars):');
    console.log(text.substring(0, 500));

    // Try to parse as JSON
    const parsed = JSON.parse(text);
    console.log('\n✓ Valid JSON received');
    console.log('Parsed object:', parsed);

    // Verify expected fields
    if (parsed.name && parsed.age && parsed.occupation && parsed.location) {
      console.log('\n✓ All expected fields present');
      console.log('\n✅ Structured output test PASSED');
      console.log(`Model ${modelName} is compatible with syllabus parsing`);
      return true;
    } else {
      console.log('\n✗ Missing expected fields');
      console.log('\n⚠️  Structured output test PARTIAL - JSON works but schema may vary');
      return false;
    }

  } catch (error: any) {
    console.log('\n✗ Structured output test FAILED');
    console.log('Error:', error.message);
    
    if (error.message.includes('responseMimeType')) {
      console.log('\n⚠️  Model may not support responseMimeType: application/json');
      console.log('This could cause syllabus parsing to fail');
    }
    
    return false;
  }
}

testStructuredOutput()
  .then((success) => process.exit(success ? 0 : 1))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
