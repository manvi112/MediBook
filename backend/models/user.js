import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['patient', 'doctor', 'admin'],
    default: 'patient',
  },
  phone: { type: String, trim: true },

  // Soft delete
  isActive: { type: Boolean, default: true },

  // Forgot-password flow
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },

  passwordChangedAt: { type: Date, select: false },
}, { timestamps: true });

const userModel = mongoose.model('User', userSchema);

export default userModel
