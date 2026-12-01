const fs = require('fs');
const path = require('path');

// Load environment variables safely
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

async function provisionAdmin() {
  console.log('====================================================');
  console.log('PRINTREVE: INITIAL ADMIN ACCOUNT PROVISIONING');
  console.log('====================================================\n');

  const targetEmail = process.argv[2] || 'admin@printreve.com';
  const targetPassword = process.argv[3] || 'PrintReve@Admin2026!';

  console.log(`Inspecting database for existing admin account: [${targetEmail}]...`);

  // 1. Check existing profiles
  const { data: existingProfiles, error: profErr } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('email', targetEmail.toLowerCase().trim());

  if (existingProfiles && existingProfiles.length > 0) {
    const existing = existingProfiles[0];
    console.log(`✔ Found registered account: ${existing.email} (Current Role: ${existing.role})`);

    if (existing.role !== 'admin') {
      console.log(`Elevating account [${existing.email}] to administrator role in profiles table...`);
      const { error: updErr } = await supabase
        .from('profiles')
        .update({ role: 'admin', updated_at: new Date().toISOString() })
        .eq('id', existing.id);

      if (updErr) {
        console.error('Failed to update profile role:', updErr.message);
      } else {
        console.log(`✔ Account successfully assigned "admin" role.`);
      }
    } else {
      console.log(`✔ Account already has verified "admin" role in database.`);
    }

    // Try testing login with the target password
    console.log('\nVerifying authentication credentials...');
    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email: targetEmail,
      password: targetPassword,
    });

    if (authErr) {
      console.log(`Note: Authentication test with provided password: ${authErr.message}`);
      console.log(`To set/reset password for this administrator account, dispatch a recovery email:`);
      console.log(`  Supabase Dashboard -> Authentication -> Users -> Send Password Reset`);
      console.log(`  Or use the "Forgot Password" link on the Admin Login portal at /admin/login.`);
    } else {
      console.log(`✔ SUCCESS: Administrator credentials verified. Can log in to /admin/login.`);
    }
    return;
  }

  // 2. If account does not exist in profiles, attempt initial signup
  console.log(`Account [${targetEmail}] not found in profiles. Initiating controlled admin signup...`);
  const { data: signupData, error: signupErr } = await supabase.auth.signUp({
    email: targetEmail,
    password: targetPassword,
    options: {
      data: {
        full_name: 'Printreve Administrator',
        role: 'admin',
      },
    },
  });

  if (signupErr) {
    console.error('Admin signup notice:', signupErr.message);
  } else if (signupData.user) {
    console.log(`✔ Admin user registered with Supabase Auth (ID: ${signupData.user.id}).`);
    
    // Ensure profile entry exists
    await supabase.from('profiles').upsert([
      {
        id: signupData.user.id,
        email: targetEmail.toLowerCase().trim(),
        full_name: 'Printreve Administrator',
        role: 'admin',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]);
    console.log(`✔ Administrator record established in profiles table.`);
  }

  console.log('\n====================================================');
  console.log('Admin provisioning inspection complete.');
  console.log('====================================================\n');
}

provisionAdmin().catch(console.error);
