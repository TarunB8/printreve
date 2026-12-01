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

async function testPngUpload() {
  console.log('Testing valid PNG image upload to product-images...');

  // 1x1 transparent PNG in base64
  const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const pngBuffer = Buffer.from(pngBase64, 'base64');
  const testPath = `products/d14f3f65-731d-4ed2-9a18-ac4f81b571c0/test-probe-${Date.now()}.png`;

  const { data, error } = await supabase.storage
    .from('product-images')
    .upload(testPath, pngBuffer, {
      contentType: 'image/png',
      upsert: true
    });

  if (error) {
    console.log(`PNG Upload error: ${error.message}`, error);
  } else {
    console.log(`PNG Upload SUCCESS!`);
    console.log(`Stored Path: ${data.path}`);
    const { data: pubUrl } = supabase.storage.from('product-images').getPublicUrl(data.path);
    console.log(`Public URL: ${pubUrl.publicUrl}`);

    // Clean up probe
    const { error: delErr } = await supabase.storage.from('product-images').remove([data.path]);
    if (delErr) console.log('Cleanup error:', delErr.message);
    else console.log('Test image successfully cleaned up.');
  }
}

testPngUpload();
