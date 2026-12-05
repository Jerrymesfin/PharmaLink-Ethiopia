import bcrypt from 'bcrypt';
import { closePool, pool } from '../src/config/db.js';
import { serverRoot } from '../src/config/env.js';

const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@example.com';
const adminPassword = process.env.ADMIN_PASSWORD;

const medicines = [
  ['Paracetamol', '500 mg', 'Tablet', 'Used to relieve pain and reduce fever.'],
  ['Amoxicillin', '500 mg', 'Capsule', 'Antibiotic used for certain bacterial infections.'],
  ['Metformin', '500 mg', 'Tablet', 'Used to help control blood sugar in type 2 diabetes.'],
  ['Amlodipine', '5 mg', 'Tablet', 'Used to help manage high blood pressure.'],
  ['Amoxicillin', '250 mg/5 mL', 'Suspension', 'Antibiotic oral suspension.'],
  ['Cetirizine', '10 mg', 'Tablet', 'Used to relieve allergy symptoms.'],
];

async function seed() {
  if (!adminPassword || adminPassword.length < 12) {
    throw new Error('ADMIN_PASSWORD must be set to at least 12 characters before seeding');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await connection.query(
      `INSERT INTO users (email, password_hash, role, full_name)
       VALUES (?, ?, 'admin', 'Platform Administrator')
       ON DUPLICATE KEY UPDATE id = id`,
      [adminEmail.toLowerCase(), passwordHash],
    );
    for (const [name, strength, dosageForm, description] of medicines) {
      await connection.query(
        `INSERT INTO medicines (name, strength, dosage_form, description)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE id = id`,
        [name, strength, dosageForm, description],
      );
    }
    await connection.commit();
    console.log(`Seed complete: administrator ${adminEmail} and ${medicines.length} catalog medicines`);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

console.log(`Seeding database from ${serverRoot}`);
seed()
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(closePool);
