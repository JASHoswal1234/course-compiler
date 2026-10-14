/**
 * Test script to verify Gemini embedding API returns correct dimensions
 * Run with: npx tsx scripts/test-gemini-embeddings.ts
 * 
 * This script calls the real Gemini API to verify the outputDimensionality parameter works
 */

import { GoogleGenerativeAI, TaskType } from '@google/generative-ai';
import { config } from 'dotenv';
import { resolve } from 'path';

// Load environment variables
config({ path: resolve(process.cwd(), '.env.local') });

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error('❌ GEMINI_API_KEY not found in .env.local');
  process.exit(1);
}

async function testEmbeddings() {
  console.log('🔍 Testing Gemini Embedding API\n');
  
  const client = new GoogleGenerativeAI(apiKey!);
  const model = client.getGenerativeModel({
    model: 'gemini-embedding-001',
  });

  const testText = 'This is a test document for embedding dimension verification.';

  try {
    console.log('📤 Calling Gemini API with outputDimensionality: 768...');
    console.log(`   Text: "${testText}"\n`);

    // Call API with outputDimensionality parameter
    const result = await model.embedContent({
      content: { role: 'user', parts: [{ text: testText }] },
      taskType: TaskType.RETRIEVAL_DOCUMENT,
      outputDimensionality: 768,
    } as any); // Type cast needed because SDK types don't include this parameter

    const embedding = result.embedding.values;
    const dimension = embedding.length;

    console.log('✅ API Response received\n');
    console.log('📊 Results:');
    console.log(`   Model: gemini-embedding-001`);
    console.log(`   Dimensions returned: ${dimension}`);
    console.log(`   First 5 values: [${embedding.slice(0, 5).map((v: number) => v.toFixed(4)).join(', ')}...]`);
    console.log(`   Last 5 values: [...${embedding.slice(-5).map((v: number) => v.toFixed(4)).join(', ')}]`);

    console.log('\n' + '='.repeat(60));

    if (dimension === 768) {
      console.log('✅ SUCCESS: Embeddings have correct dimension (768)');
      console.log('✅ The fix is verified and will work with live PDF processing');
    } else if (dimension === 3072) {
      console.log('❌ ERROR: Embeddings still have 3072 dimensions');
      console.log('⚠️  The outputDimensionality parameter may not be working');
      console.log('⚠️  Check if @google/generative-ai SDK needs to be updated');
    } else {
      console.log(`⚠️  WARNING: Unexpected dimension: ${dimension}`);
      console.log('⚠️  Expected 768, got something else');
    }

    console.log('='.repeat(60));

  } catch (error) {
    console.error('❌ Error calling Gemini API:');
    if (error instanceof Error) {
      console.error(`   Message: ${error.message}`);
      console.error(`   Stack: ${error.stack}`);
    } else {
      console.error(`   ${JSON.stringify(error, null, 2)}`);
    }

    console.log('\n⚠️  Possible issues:');
    console.log('   - Invalid or expired GEMINI_API_KEY');
    console.log('   - Network connectivity issue');
    console.log('   - API rate limit exceeded');
    console.log('   - SDK version incompatibility');
    
    process.exit(1);
  }
}

testEmbeddings()
  .then(() => {
    console.log('\n✅ Test complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  });
