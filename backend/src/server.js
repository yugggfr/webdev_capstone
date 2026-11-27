import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import connectDB, { disconnectDB } from './config/db.js';
import User from './models/User.js';
import app from './app.js';

dotenv.config();

const seedAdmin = async () => {
  const existingAdmin = await User.exists({ role: 'admin' });
  if (existingAdmin) {
    return;
  }

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    return;
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  await User.create({
    name: 'Platform Admin',
    email: email.toLowerCase().trim(),
    password: hashedPassword,
    role: 'admin',
    isActive: true
  });
};

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }

  await connectDB();
  await seedAdmin();

  const server = app.listen(PORT, HOST, () => {
    console.log(`LearnHub backend listening on http://${HOST}:${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
