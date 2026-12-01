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

async function testAdminCreation() {
  const email = 'admin@printreve.com';
  const password = 'AdminPassword123!';

  console.log(`Testing signing up ${email}...`);
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: 'Printreve Administrator',
        role: 'admin'
      }
    }
  });

  if (error) {
    console.log('Signup error:', error.message);
  } else {
    console.log('User signed up! ID:', data.user?.id);
    console.log('Session created:', !!data.session);

    // Let's check profiles table
    if (data.user) {
      const { data: prof, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id);
      console.log('Profile created:', prof, 'Error:', profErr);
    }
  }
}

testAdminCreation();
