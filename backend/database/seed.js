const db = require('./schema');
const bcrypt = require('bcryptjs');

async function seedDatabase() {
  // Wait a bit for schema initialization to complete
  return new Promise((resolve) => {
    setTimeout(async () => {
      try {
        // Hash password for default users
        const hashedPassword = await bcrypt.hash('admin123', 10);

        // Insert default admin user (simplified schema)
        db.run(`
          INSERT OR IGNORE INTO users (username, email, password, role)
          VALUES (?, ?, ?, ?)
        `, ['admin', 'admin@hostel.com', hashedPassword, 'Admin'], (err) => {
          if (err && !err.message.includes('UNIQUE constraint failed')) {
            console.error('Error creating admin user:', err.message);
          } else if (!err) {
            console.log('Default admin user created (username: admin, password: admin123)');
          }
          resolve();
        });

      } catch (error) {
        console.error('Error seeding database:', error);
        resolve();
      }
    }, 500); // Wait 500ms for schema to be ready
  });
}

// Run seed if this file is executed directly
if (require.main === module) {
  seedDatabase();
  setTimeout(() => {
    db.close();
    process.exit(0);
  }, 1000);
}

module.exports = seedDatabase;
