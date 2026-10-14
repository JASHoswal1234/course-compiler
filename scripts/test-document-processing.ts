/**
 * Test script for document processing endpoint
 * 
 * Usage:
 *   npm run tsx scripts/test-document-processing.ts <documentId>
 * 
 * This script tests the document processing endpoint by:
 * 1. Checking if the document exists
 * 2. Verifying the endpoint returns proper status codes
 * 3. Logging the processing result
 * 
 * NOTE: This script makes actual API calls to the local dev server.
 * Ensure the server is running on http://localhost:3000
 */

const DOCUMENT_ID = process.argv[2];
const BASE_URL = 'http://localhost:3000';

if (!DOCUMENT_ID) {
  console.error('Usage: npm run tsx scripts/test-document-processing.ts <documentId>');
  process.exit(1);
}

async function testDocumentProcessing() {
  console.log(`Testing document processing for ID: ${DOCUMENT_ID}\n`);

  try {
    // Step 1: Check document exists
    console.log('Step 1: Fetching document details...');
    const getResponse = await fetch(`${BASE_URL}/api/documents/${DOCUMENT_ID}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (getResponse.status === 401) {
      console.error('❌ Authentication required. This script requires a valid session.');
      console.error('   Use the browser DevTools or cURL with session cookies instead.');
      process.exit(1);
    }

    if (!getResponse.ok) {
      const error = await getResponse.json();
      console.error(`❌ Failed to fetch document: ${error.error?.message}`);
      process.exit(1);
    }

    const docData = await getResponse.json();
    console.log('✅ Document found:');
    console.log(`   Filename: ${docData.document.filename}`);
    console.log(`   Status: ${docData.document.status}`);
    console.log(`   Size: ${(docData.document.fileSize / 1024).toFixed(2)} KB\n`);

    // Step 2: Trigger processing
    console.log('Step 2: Triggering document processing...');
    const processResponse = await fetch(`${BASE_URL}/api/documents/${DOCUMENT_ID}/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (processResponse.status === 401) {
      console.error('❌ Authentication required for processing.');
      console.error('   Use the browser DevTools or authenticated cURL request.');
      process.exit(1);
    }

    if (processResponse.status === 409) {
      const conflictData = await processResponse.json();
      console.log(`⚠️  ${conflictData.error.message}`);
      process.exit(0);
    }

    if (!processResponse.ok) {
      const error = await processResponse.json();
      console.error(`❌ Processing failed: ${error.error?.message}`);
      if (error.error?.code) {
        console.error(`   Error code: ${error.error.code}`);
      }
      process.exit(1);
    }

    const processData = await processResponse.json();
    console.log('✅ Processing completed:');
    console.log(`   Status: ${processData.document.status}`);
    if (processData.document.metadata) {
      console.log(`   Metadata:`, JSON.stringify(processData.document.metadata, null, 2));
    }
    if (processData.document.errorMessage) {
      console.log(`   Error: ${processData.document.errorMessage}`);
    }
    console.log('\n✅ Document processing test completed successfully!');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
    process.exit(1);
  }
}

testDocumentProcessing();
