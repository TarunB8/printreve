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

async function testBucket(bucketName) {
  console.log(`Testing bucket: ${bucketName}...`);
  const testBuffer = Buffer.from('test artwork content', 'utf8');
  const filename = `test-${Date.now()}.txt`;
  
  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(filename, testBuffer, { contentType: 'text/plain' });

  if (error) {
    console.log(`Bucket [${bucketName}] upload failed:`, error.message);
  } else {
    console.log(`Bucket [${bucketName}] upload SUCCESS:`, data);
    const { data: pubUrl } = supabase.storage.from(bucketName).getPublicUrl(filename);
    console.log(`Public URL:`, pubUrl.publicUrl);
    
    // clean up
    await supabase.storage.from(bucketName).remove([filename]);
  }
}

async function run() {
  const buckets = ['customer-designs', 'product-images', 'website-assets', 'theme-assets', 'print-artworks'];
  for (const b of buckets) {
    await testBucket(b);
  }
}

run();
