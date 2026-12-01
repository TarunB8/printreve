const fs = require('fs');
const path = require('path');

const envFile = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const env = {};
envFile.split(/\r?\n/).forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    else if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
    env[match[1]] = value;
  }
});

const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function testStoragePermissions() {
  console.log('========================================================================');
  console.log('TESTING STORAGE PERMISSIONS ON product-images AS ANON / CUSTOMER');
  console.log('========================================================================');

  const testFile = `security-probe-${Date.now()}.png`;
  const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const pngBuffer = Buffer.from(pngBase64, 'base64');

  // 1. Test unauthenticated / customer upload
  console.log('Test 1: Unauthenticated anon upload attempt...');
  const { data: upData, error: upErr } = await supabase.storage
    .from('product-images')
    .upload(testFile, pngBuffer, { contentType: 'image/png' });

  if (upErr) {
    console.log(`  Upload Result: BLOCKED (${upErr.message}) -> Correctly restricted.`);
  } else {
    console.log(`  Upload Result: ALLOWED (Path: ${upData.path}) -> VULNERABILITY DETECTED! Anon/customer can upload without admin credentials.`);
    // clean up immediately
    await supabase.storage.from('product-images').remove([testFile]);
  }

  // 2. Test reading an image
  console.log('\nTest 2: Public read/download of product image...');
  // Check if getPublicUrl works
  const { data: pubUrl } = supabase.storage.from('product-images').getPublicUrl('test.png');
  console.log(`  Public URL generated: ${pubUrl.publicUrl}`);
}

testStoragePermissions();
