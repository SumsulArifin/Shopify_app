const { Client } = require('pg');

async function main() {
  const c = new Client({ host: 'localhost', user: 'postgres', password: 'postgres', database: 'postgres' });
  await c.connect();
  const res = await c.query("SELECT 1 FROM pg_database WHERE datname='shopify_analytics'");
  if (res.rows.length === 0) {
    await c.query('CREATE DATABASE shopify_analytics');
    console.log('Database shopify_analytics created');
  } else {
    console.log('Database shopify_analytics already exists');
  }
  await c.end();
}

main().catch(e => { console.error(e.message); process.exit(1); });
