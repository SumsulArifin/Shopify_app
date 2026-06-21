const { Client } = require('pg');
const passwords = ['postgres', 'admin', 'password', 'root', '', '1234', 'pgadmin', 'postgresql'];
async function tryConnect() {
  for (const pwd of passwords) {
    try {
      const client = new Client({ host: 'localhost', port: 5432, user: 'postgres', password: pwd, database: 'postgres', connectionTimeoutMillis: 3000 });
      await client.connect();
      console.log(`SUCCESS! Password is: "${pwd}"`);
      await client.end();
      process.exit(0);
    } catch (e) {
      if (e.message?.includes('password')) continue;
      console.log(`Error (not password): ${e.message}`);
    }
  }
  console.log('No common password worked');
}
tryConnect();
