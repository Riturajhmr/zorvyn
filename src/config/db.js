const mongoose = require('mongoose');
const env = require('./env');

/**
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI);
  return mongoose;
}

module.exports = connectDB;
