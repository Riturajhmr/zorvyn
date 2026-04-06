require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const mongoose = require('mongoose');
const User = require('../models/user.model');
const { ROLES } = require('../constants/roles');

const DEFAULT_NAME = process.env.SEED_ADMIN_NAME || 'System Administrator';
const DEFAULT_EMAIL = (process.env.SEED_ADMIN_EMAIL || 'admin@example.com').toLowerCase();
const DEFAULT_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!';

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is required (set in .env).');
    process.exit(1);
  }

  await mongoose.connect(uri);

  const existing = await User.findOne({
    role: ROLES.ADMIN,
    deletedAt: null,
  });

  if (existing) {
    console.log('An admin user already exists. Seed skipped.');
    await mongoose.disconnect();
    return;
  }

  await User.create({
    name: DEFAULT_NAME,
    email: DEFAULT_EMAIL,
    password: DEFAULT_PASSWORD,
    role: ROLES.ADMIN,
    isActive: true,
  });

  console.log(`Created default admin: ${DEFAULT_EMAIL}`);
  console.log('Change the password after first login if using defaults.');
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  try {
    await mongoose.disconnect();
  } catch (_) {
    /* ignore */
  }
  process.exit(1);
});
