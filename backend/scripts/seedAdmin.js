import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import 'dotenv/config';
import { getDatabaseName, getMongoUri } from '../config/databaseUri.js';
import userModel from '../models/user.js';

const seedAdmin = async () => {
  try {
    await mongoose.connect(getMongoUri());
    console.log(`Using database: ${getDatabaseName()}`);

    const existingAdmin = await userModel.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin already exists');
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, salt);

    await userModel.create({
      name: process.env.ADMIN_NAME?.trim() || 'Admin',
      email: process.env.ADMIN_EMAIL,
      password: hashedPassword,
      role: 'admin',
      phone: process.env.ADMIN_PHONE_NUMBER,
    });

    console.log('Admin created successfully');
    process.exit(0);

  } catch (error) {
    console.error('Error seeding admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();