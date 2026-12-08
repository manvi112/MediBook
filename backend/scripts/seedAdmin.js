import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import 'dotenv/config';
import userModel from '../models/user.js';

const seedAdmin = async () => {
  try {
    await mongoose.connect(`${process.env.MONGODB_URI}/medibook`);

    const existingAdmin = await userModel.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin already exists');
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, salt);

    await userModel.create({
      name: 'Manvi Patel',
      email: process.env.ADMIN_EMAIL,
      password: hashedPassword,
      role: 'admin',
      phone: process.env.ADMIN_PHONE_NUMBER,
    });

    console.log('Admin created successfully');
    console.log('Delete this script before production');
    process.exit(0);

  } catch (error) {
    console.error('Error seeding admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();