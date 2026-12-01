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

async function inspectOpenApi() {
  const url = `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`;
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  console.log(`Connecting to: ${url}`);
  try {
    const res = await fetch(url, {
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`
      }
    });

    if (!res.ok) {
      console.error(`Failed to fetch schema: ${res.status} ${res.statusText}`);
      return;
    }

    const schema = await res.json();
    console.log('--- PostgREST OpenAPI Schema Loaded ---');
    console.log('Definitions (Tables/Views):', Object.keys(schema.definitions || {}));

    for (const [tableName, def] of Object.entries(schema.definitions || {})) {
      console.log(`\nTable: [${tableName}]`);
      console.log('Description:', def.description || 'N/A');
      console.log('Required columns:', def.required || []);
      console.log('Properties (columns):');
      for (const [colName, colDef] of Object.entries(def.properties || {})) {
        console.log(`  - ${colName}: ${colDef.type} (${colDef.format || ''}) ${colDef.description ? '- ' + colDef.description : ''}`);
      }
    }

    fs.writeFileSync(path.join(__dirname, 'schema-dump.json'), JSON.stringify(schema, null, 2));
    console.log('\nSaved full OpenAPI schema dump to scripts/schema-dump.json');
  } catch (err) {
    console.error('Inspection error:', err);
  }
}

inspectOpenApi();
