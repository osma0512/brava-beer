const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const DB_NAME = process.env.DB_NAME || 'brava_beer';
const sqlFile = path.join(__dirname, 'sql', 'init.sql');

const connectionConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: DB_NAME,
  multipleStatements: true,
};

async function ensureIndex(connection, tableName, indexName, definition) {
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = ? AND table_name = ? AND index_name = ?`,
    [DB_NAME, tableName, indexName]
  );

  if (rows[0].count === 0) {
    console.log(`Creating index ${indexName} on ${tableName}...`);
    await connection.query(`ALTER TABLE \`${tableName}\` ${definition}`);
  }
}

async function cleanupDuplicates(connection) {
  console.log('Cleaning up duplicate modules...');
  await connection.query(`UPDATE module_inventory mi JOIN modules m1 ON mi.module_id = m1.id JOIN modules m2 ON m1.name = m2.name AND m2.id < m1.id SET mi.module_id = m2.id`);
  await connection.query(`UPDATE inventory_transfers it JOIN modules m1 ON it.from_module = m1.id JOIN modules m2 ON m1.name = m2.name AND m2.id < m1.id SET it.from_module = m2.id WHERE it.from_module IS NOT NULL`);
  await connection.query(`UPDATE inventory_transfers it JOIN modules m1 ON it.to_module = m1.id JOIN modules m2 ON m1.name = m2.name AND m2.id < m1.id SET it.to_module = m2.id WHERE it.to_module IS NOT NULL`);
  await connection.query(`DELETE m1 FROM modules m1 JOIN modules m2 ON m1.name = m2.name AND m1.id > m2.id`);

  console.log('Cleaning up duplicate beers...');
  await connection.query(`UPDATE inventory_logs il JOIN beers b1 ON il.beer_id = b1.id JOIN beers b2 ON b1.name = b2.name AND b2.id < b1.id SET il.beer_id = b2.id`);
  await connection.query(`UPDATE module_inventory mi JOIN beers b1 ON mi.beer_id = b1.id JOIN beers b2 ON b1.name = b2.name AND b2.id < b1.id SET mi.beer_id = b2.id`);
  await connection.query(`UPDATE order_items oi JOIN beers b1 ON oi.beer_id = b1.id JOIN beers b2 ON b1.name = b2.name AND b2.id < b1.id SET oi.beer_id = b2.id`);
  await connection.query(`DELETE b1 FROM beers b1 JOIN beers b2 ON b1.name = b2.name AND b1.id > b2.id`);

  console.log('Removing duplicate module inventory rows...');
  await connection.query(`DELETE mi1 FROM module_inventory mi1 JOIN module_inventory mi2 ON mi1.module_id = mi2.module_id AND mi1.beer_id = mi2.beer_id AND mi1.id > mi2.id`);

  console.log('Removing duplicate inventory log rows...');
  await connection.query(`DELETE il1 FROM inventory_logs il1 JOIN inventory_logs il2 ON il1.beer_id = il2.beer_id AND il1.action = il2.action AND il1.action_type = il2.action_type AND il1.note <=> il2.note AND il1.id > il2.id`);

  await ensureIndex(connection, 'modules', 'uq_modules_name', 'ADD UNIQUE KEY `uq_modules_name` (`name`)');
  await ensureIndex(connection, 'beers', 'uq_beers_name', 'ADD UNIQUE KEY `uq_beers_name` (`name`)');
  await ensureIndex(connection, 'module_inventory', 'uq_module_beer', 'ADD UNIQUE KEY `uq_module_beer` (`module_id`,`beer_id`)');
}

async function ensureOrdersModuleId(connection) {
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = ? AND table_name = 'orders' AND column_name = 'module_id'`,
    [DB_NAME]
  );

  if (rows[0].count === 0) {
    console.log('Adding orders.module_id column...');
    await connection.query('ALTER TABLE `orders` ADD COLUMN `module_id` INT UNSIGNED NULL');
  }

  const [fkRows] = await connection.query(
    `SELECT COUNT(*) AS count FROM information_schema.table_constraints WHERE table_schema = ? AND table_name = 'orders' AND constraint_type = 'FOREIGN KEY' AND constraint_name = 'fk_order_module'`,
    [DB_NAME]
  );

  if (fkRows[0].count === 0) {
    console.log('Adding orders.module_id foreign key constraint...');
    await connection.query('ALTER TABLE `orders` ADD CONSTRAINT `fk_order_module` FOREIGN KEY (`module_id`) REFERENCES `modules`(`id`) ON DELETE SET NULL');
  }
}

(async () => {
  let connection;

  try {
    connection = await mysql.createConnection(connectionConfig);
    await cleanupDuplicates(connection);

    const sql = fs.readFileSync(sqlFile, 'utf8');
    console.log('Running database initialization SQL...');
    await connection.query(sql);
    await ensureOrdersModuleId(connection);

    console.log('Database initialization completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
})();
