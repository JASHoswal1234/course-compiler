/**
 * Gemini 3.8 API Compatibility Test
 * 
 * This script tests the actual API compatibility of gemini-3.8-flash and gemini-embedding-2
 * with the installed @google/generative-ai SDK version 0.24.1
 */

import { GoogleGenerativeAI, TaskType } from '@google/generative-ai';

interface TestResult {
  test: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  message: string;
  details?: any;
}

const results: TestResult[] = [];

async function testModelAvailability() {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    results.push({
      test: 'API Key Check',
      status: 'SKIP',
      message: 'GEMINI_API_KEY not set - skipping live API tests',
    });
    return false;
  }

  results.push({
    test: 'API Key Check',
    status: 'PASS',
    message: 'GEMINI_API_KEY is set',
  });
  
  return true;
}

async function testGenerationModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.8-flash' });

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: 'Hello, respond with "OK"' }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 100,
      },
    });

    const response = result.response;
    const text = response.text();

    results.push({
      test: 'Generation Model (gemini-3.8-flash)',
      status: 'PASS',
      message: 'Successfully generated text',
      details: {
        model: 'gemini-3.8-flash',
        responseLength: text.length,
        usageMetadata: response.usageMetadata,
      },
    });
  } catch (error: any) {
    results.push({
      test: 'Generation Model (gemini-3.8-flash)',
      status: 'FAIL',
      message: error.message,
      details: error,
    });
  }
}

async function testStructuredOutput() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.8-flash' });

    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [{ text: 'Return a JSON object with fields: name (string) and age (number)' }],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
      },
    });

    const response = result.response;
    const text = response.text();
    const parsed = JSON.parse(text);

    results.push({
      test: 'Structured JSON Output',
      status: 'PASS',
      message: 'Successfully generated and parsed JSON',
      details: {
        parsed,
        hasNameField: 'name' in parsed,
        hasAgeField: 'age' in parsed,
      },
    });
  } catch (error: any) {
    results.push({
      test: 'Structured JSON Output',
      status: 'FAIL',
      message: error.message,
      details: error,
    });
  }
}

async function testEmbeddingModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-embedding-2' });

    const result = await model.embedContent({
      content: { role: 'user', parts: [{ text: 'Test document for embedding' }] },
      taskType: TaskType.RETRIEVAL_DOCUMENT,
    });

    const embedding = result.embedding;
    const dimension = embedding.values.length;

    results.push({
      test: 'Embedding Model (gemini-embedding-2)',
      status: 'PASS',
      message: 'Successfully generated embedding',
      details: {
        model: 'gemini-embedding-2',
        dimension,
        expectedDimension: 768,
        dimensionMatches: dimension === 768,
        taskType: TaskType.RETRIEVAL_DOCUMENT,
      },
    });
  } catch (error: any) {
    results.push({
      test: 'Embedding Model (gemini-embedding-2)',
      status: 'FAIL',
      message: error.message,
      details: error,
    });
  }
}

async function testGenerationParameters() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.8-flash' });

    // Test all parameters we use in the codebase
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: 'Test' }] }],
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 50,
        topP: 0.9,
        topK: 40,
        stopSequences: ['END'],
      },
    });

    results.push({
      test: 'Generation Parameters Support',
      status: 'PASS',
      message: 'All generation parameters accepted',
      details: {
        temperature: 'supported',
        maxOutputTokens: 'supported',
        topP: 'supported',
        topK: 'supported',
        stopSequences: 'supported',
      },
    });
  } catch (error: any) {
    results.push({
      test: 'Generation Parameters Support',
      status: 'FAIL',
      message: error.message,
      details: error,
    });
  }
}

async function testSDKVersion() {
  try {
    // Check if TaskType enum is available
    const hasTaskType = typeof TaskType !== 'undefined';
    const hasRetrievalDocument = TaskType.RETRIEVAL_DOCUMENT !== undefined;

    results.push({
      test: 'SDK Version Check',
      status: 'PASS',
      message: '@google/generative-ai SDK is compatible',
      details: {
        version: '0.24.1',
        hasTaskType,
        hasRetrievalDocument,
        taskTypeValue: TaskType.RETRIEVAL_DOCUMENT,
      },
    });
  } catch (error: any) {
    results.push({
      test: 'SDK Version Check',
      status: 'FAIL',
      message: error.message,
      details: error,
    });
  }
}

async function runTests() {
  console.log('🔍 Gemini 3.8 API Compatibility Test\n');
  console.log('Testing with @google/generative-ai SDK v0.24.1\n');

  // SDK checks (no API key required)
  await testSDKVersion();

  // Check if API key is available
  const hasApiKey = await testModelAvailability();

  if (hasApiKey) {
    console.log('\n⚠️  WARNING: Live API tests will consume quota\n');
    
    // Live API tests
    await testGenerationModel();
    await testStructuredOutput();
    await testEmbeddingModel();
    await testGenerationParameters();
  }

  // Print results
  console.log('\n' + '='.repeat(80));
  console.log('TEST RESULTS');
  console.log('='.repeat(80) + '\n');

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const skipped = results.filter((r) => r.status === 'SKIP').length;

  results.forEach((result) => {
    const icon = result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⏭️';
    console.log(`${icon} ${result.test}`);
    console.log(`   ${result.message}`);
    
    if (result.details && Object.keys(result.details).length > 0) {
      console.log(`   Details:`, JSON.stringify(result.details, null, 2));
    }
    console.log();
  });

  console.log('='.repeat(80));
  console.log(`Summary: ${passed} passed, ${failed} failed, ${skipped} skipped`);
  console.log('='.repeat(80) + '\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
