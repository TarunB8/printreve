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

async function testOrder() {
  console.log('Testing creating a live order in Supabase...');
  const orderNumber = `PR-${Date.now().toString().slice(-6)}`;
  const orderPayload = {
    order_number: orderNumber,
    customer_name: 'Test Customer',
    customer_email: 'test@printreve.com',
    customer_phone: '+91 98765 43210',
    shipping_address: {
      address: '123 MG Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postal_code: '560038'
    },
    items: [
      {
        id: 'test-item-1',
        name: 'Essential 180 GSM Crewneck',
        price: 499,
        quantity: 1,
        selectedSize: 'L',
        selectedColor: 'Black'
      }
    ],
    subtotal: 499,
    discount: 0,
    shipping_fee: 0,
    total_amount: 499,
    payment_method: 'online',
    payment_status: 'paid',
    order_status: 'draft_placed'
  };

  const { data, error } = await supabase.from('orders').insert([orderPayload]).select().single();
  if (error) {
    console.error('Order creation failed:', error);
  } else {
    console.log('Order created successfully in Supabase!');
    console.log('Created order ID:', data.id, 'Order Number:', data.order_number);

    // Test updating proof status
    const { data: updated, error: updateErr } = await supabase
      .from('orders')
      .update({ order_status: 'approved_for_printing' })
      .eq('id', data.id)
      .select()
      .single();

    if (updateErr) console.error('Order update failed:', updateErr);
    else console.log('Order updated to approved_for_printing:', updated.order_status);

    // Clean up test order
    await supabase.from('orders').delete().eq('id', data.id);
    console.log('Cleaned up test order.');
  }
}

testOrder();
