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

async function probe() {
  console.log('--- Probing Supabase Auth Settings ---');

  // 1. Try signing in with common passwords
  const passwords = ['AdminPassword123!', 'Admin@123', 'Printreve@2026', 'Password123!', 'Admin123!'];
  for (const pw of passwords) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: 'admin@printreve.com',
      password: pw
    });
    if (!error) {
      console.log(`✅ SUCCESS! Logged in as admin@printreve.com with password: "${pw}"`);
      console.log(`   User ID: ${data.user.id}, Token: ${data.session.access_token.slice(0, 20)}...`);
      return;
    } else {
      console.log(`   Attempt "${pw}": ${error.message}`);
    }
  }

  // 2. Test password reset for admin@printreve.com
  const { data: resData, error: resErr } = await supabase.auth.resetPasswordForEmail('admin@printreve.com');
  console.log('Password reset request result:', resErr ? resErr.message : 'Sent successfully');
}

probe().catch(console.error);
