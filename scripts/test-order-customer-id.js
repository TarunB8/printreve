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

async function testInsertWithCustomerId() {
  const payload = {
    order_number: `PR-TEST-${Date.now().toString().slice(-4)}`,
    customer_name: 'Test',
    customer_email: 'test@example.com',
    customer_phone: '123',
    shipping_address: {},
    items: [],
    subtotal: 100,
    discount: 0,
    shipping_fee: 0,
    total_amount: 100,
    payment_method: 'partial_cod',
    payment_status: 'advance_paid',
    order_status: 'awaiting_design_confirmation',
    customer_id: null
  };
  const { data, error } = await supabase.from('orders').insert([payload]).select().single();
  if (error) {
    console.log('Insert with customer_id error:', error.message);
  } else {
    console.log('Insert with customer_id success! ID:', data.id);
    await supabase.from('orders').delete().eq('id', data.id);
  }
}

testInsertWithCustomerId();
