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

async function testQuote() {
  console.log('Testing creating a live bulk quote in Supabase...');
  const quoteNumber = `PR-BQ-${Date.now().toString().slice(-4)}`;
  const quotePayload = {
    quote_number: quoteNumber,
    company_name: 'Test Startup Corp',
    contact_name: 'Ananya Sharma',
    email: 'ananya@startup.in',
    phone: '+91 99887 76655',
    product_category: 'round-neck-t-shirts',
    quantity: 100,
    customization_type: 'DTF Printing on Chest + Back',
    notes: 'Need 100 units by next Friday for company summit.',
    status: 'pending'
  };

  const { data, error } = await supabase.from('bulk_quotes').insert([quotePayload]).select().single();
  if (error) {
    console.error('Bulk quote creation failed:', error);
  } else {
    console.log('Bulk quote created successfully in Supabase!');
    console.log('Quote ID:', data.id, 'Quote Number:', data.quote_number);

    // Test updating quote status
    const { data: updated, error: updateErr } = await supabase
      .from('bulk_quotes')
      .update({ status: 'reviewing' })
      .eq('id', data.id)
      .select()
      .single();

    if (updateErr) console.error('Quote update failed:', updateErr);
    else console.log('Quote updated to reviewing:', updated.status);

    // Clean up
    await supabase.from('bulk_quotes').delete().eq('id', data.id);
    console.log('Cleaned up test quote.');
  }
}

testQuote();
