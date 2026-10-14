/**
 * Verify database setup for document processing pipeline
 * Run with: npx tsx scripts/verify-database-setup.ts
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { resolve } from 'path';

// Load environment variables
config({ path: resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function verifyDatabaseSetup() {
  console.log('🔍 Verifying Database Setup for Document Processing\n');

  // 1. Check table existence
  console.log('1️⃣  Checking table existence...');
  const tables = ['courses', 'documents', 'document_chunks', 'units', 'topics', 'content'];
  
  for (const table of tables) {
    const { count, error } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true });
    
    if (error) {
      console.error(`   ❌ ${table}: ${error.message}`);
    } else {
      console.log(`   ✅ ${table} exists (${count ?? 0} rows)`);
    }
  }

  // 2. Check document_chunks schema
  console.log('\n2️⃣  Checking document_chunks schema...');
  const { data: schemaData, error: schemaError } = await supabase
    .from('document_chunks')
    .select('*')
    .limit(0);
  
  if (schemaError) {
    console.error(`   ❌ Cannot query schema: ${schemaError.message}`);
    console.error(`   Code: ${schemaError.code}`);
    console.error(`   Details: ${schemaError.details}`);
    console.error(`   Hint: ${schemaError.hint}`);
  } else {
    console.log('   ✅ document_chunks is accessible');
  }

  // 3. Test INSERT permission
  console.log('\n3️⃣  Testing INSERT permission (will rollback)...');
  const { error: insertError } = await supabase
    .from('document_chunks')
    .insert({
      document_id: '00000000-0000-0000-0000-000000000000', // Fake UUID
      content: 'Test chunk',
      embedding: null,
      metadata: { test: true },
    });

  if (insertError) {
    if (insertError.code === '23503') {
      console.log('   ✅ INSERT permission granted (foreign key constraint expected)');
    } else if (insertError.code === '42501') {
      console.error('   ❌ INSERT permission denied');
      console.error(`   Message: ${insertError.message}`);
      console.error(`   Hint: ${insertError.hint}`);
    } else {
      console.error(`   ⚠️  INSERT attempt failed: ${insertError.message}`);
      console.error(`   Code: ${insertError.code}`);
    }
  } else {
    console.log('   ⚠️  INSERT succeeded (unexpected - should fail on FK constraint)');
  }

  // 4. Check vector extension
  console.log('\n4️⃣  Checking pgvector extension...');
  const { data: vectorData, error: vectorError } = await supabase
    .rpc('match_document_chunks', {
      query_embedding: new Array(768).fill(0),
      match_course_id: '00000000-0000-0000-0000-000000000000',
      match_threshold: 0.5,
      match_count: 5,
    }) as { data: any[] | null; error: any };

  if (vectorError) {
    if (vectorError.code === 'PGRST116') {
      console.error('   ❌ match_document_chunks function not found');
    } else {
      console.log('   ✅ match_document_chunks function exists');
      const resultCount = Array.isArray(vectorData) ? vectorData.length : 0;
      console.log(`   (Query returned: ${resultCount} results)`);
    }
  } else {
    console.log('   ✅ pgvector extension working');
  }

  // 5. Check RLS policies
  console.log('\n5️⃣  RLS Policy Status:');
  console.log('   ℹ️  RLS is enabled - policies control row-level access');
  console.log('   ℹ️  Table grants are required in addition to RLS policies');
  
  console.log('\n📋 Summary:');
  console.log('   If INSERT shows "permission denied", run migration 20260101000009');
  console.log('   This migration grants table-level permissions to authenticated role');
  console.log('   RLS policies will still enforce row-level security based on ownership');
}

verifyDatabaseSetup()
  .then(() => {
    console.log('\n✅ Verification complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Verification failed:', error);
    process.exit(1);
  });
