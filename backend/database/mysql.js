const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Create connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'BoysHostelManagement',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true
});

// Test connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✓ Connected to MySQL database');
    connection.release();
    return true;
  } catch (error) {
    console.error('❌ MySQL connection error:', error.message);
    console.error('\nPlease ensure:');
    console.error('1. MySQL server is running');
    console.error('2. Database credentials are correct in .env file');
    console.error('3. Database "BoysHostelManagement" exists\n');
    return false;
  }
}

// Initialize database with schema
async function initializeDatabase() {
  try {
    const schemaPath = path.join(__dirname, 'mysql_schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    const connection = await pool.getConnection();
    
    // Split by delimiter to handle procedures/triggers
    const statements = schema.split('//');
    
    for (const statement of statements) {
      const trimmed = statement.trim();
      if (trimmed && !trimmed.startsWith('--') && trimmed !== 'DELIMITER') {
        await connection.query(trimmed);
      }
    }
    
    connection.release();
    console.log('✓ Database schema initialized successfully');
    console.log('✓ Triggers, Procedures, and Functions created');
    return true;
  } catch (error) {
    console.error('❌ Error initializing database:', error.message);
    return false;
  }
}

// Export pool for queries
module.exports = { pool, testConnection, initializeDatabase };
