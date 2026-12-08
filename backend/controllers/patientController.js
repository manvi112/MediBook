import patientProfileModel from '../models/patientProfile.js';
import userModel from '../models/user.js';

export const getPatientProfile = async (req, res) => {
  const profile = await patientProfileModel
    .findOne({ user: req.session.userId })
    .populate('user', 'name email phone');

  if (!profile) {
    return res.status(404).json({ success: false, message: 'Profile not found' });
  }

  res.status(200).json({ success: true, profile });
};

export const updatePatientProfile = async (req, res) => {
  const { phone, ...updates } = req.body;

  if (phone) {
    await userModel.findByIdAndUpdate(
      req.session.userId,
      { $set: { phone } },
      { runValidators: true }
    );
  }

  const profile = Object.keys(updates).length
    ? await patientProfileModel
        .findOneAndUpdate(
          { user: req.session.userId },
          { $set: updates },
          { returnDocument: 'after', runValidators: true }
        )
        .populate('user', 'name email phone')
    : await patientProfileModel
        .findOne({ user: req.session.userId })
        .populate('user', 'name email phone');

  if (!profile) {
    return res.status(404).json({ success: false, message: 'Profile not found' });
  }

  res.status(200).json({ success: true, profile });
};