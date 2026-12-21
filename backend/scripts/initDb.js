const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const config = require('../config/env');

const SCHEMA_PATH = path.resolve(__dirname, '../../database/schema.sql');
const SAMPLE_DATA_PATH = path.resolve(__dirname, '../../database/sample-data.sql');

async function seedDefaultUsers(connection) {
  const adminHash = await bcrypt.hash(config.adminSeed.password, 10);
  await connection.execute(
    `INSERT INTO users (full_name, email, password_hash, phone, address, city, state, postal_code, role)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'admin')
     ON DUPLICATE KEY UPDATE role = 'admin'`,
    [
      config.adminSeed.name,
      config.adminSeed.email,
      adminHash,
      '+91 98765 43210',
      '42 Atelier Row, Indiranagar',
      'Bengaluru',
      'Karnataka',
      '560038',
    ]
  );

  const demoCustomerHash = await bcrypt.hash('Customer@123', 10);
  await connection.execute(
    `INSERT IGNORE INTO users (full_name, email, password_hash, phone, address, city, state, postal_code, role)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'customer')`,
    [
      'Aarav Mehta',
      'customer@vrframes.com',
      demoCustomerHash,
      '+91 98111 22334',
      '18 Rose Villa, Bandra West',
      'Mumbai',
      'Maharashtra',
      '400050',
    ]
  );
}

async function run() {
  const seedOnly = process.argv.includes('--seed-only');
  let connection;

  try {
    console.log(`Connecting to MySQL at ${config.db.host}:${config.db.port} as ${config.db.user}...`);
    connection = await mysql.createConnection({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      multipleStatements: true,
    });

    if (!seedOnly) {
      console.log('Running database/schema.sql...');
      const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
      await connection.query(schemaSql);
      console.log('Schema created/verified successfully.');
    } else {
      await connection.query(`USE \`${config.db.database}\``);
    }

    console.log('Running database/sample-data.sql...');
    const sampleSql = fs.readFileSync(SAMPLE_DATA_PATH, 'utf8');
    await connection.query(sampleSql);
    console.log('Categories and sample products seeded.');

    console.log('Ensuring default admin and demo customer accounts exist...');
    await seedDefaultUsers(connection);

    console.log('\nVR Frames database initialization complete!');
    console.log(`Admin login   : ${config.adminSeed.email} / ${config.adminSeed.password}`);
    console.log('Customer login: customer@vrframes.com / Customer@123');
    console.log('Please change default passwords after your first login.');
  } catch (err) {
    console.error('\nDatabase initialization failed:', err.message);
    process.exitCode = 1;
  } finally {
    if (connection) await connection.end();
  }
}

run();
