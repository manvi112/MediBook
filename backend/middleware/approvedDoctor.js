import doctorProfileModel from '../models/doctorProfile.js';

const requireApprovedDoctor = async (req, res, next) => {
  if (req.user?.role !== 'doctor') return next();

  const approved = await doctorProfileModel.exists({ user: req.user._id, isApproved: true });
  if (!approved) {
    return res.status(403).json({
      success: false,
      code: 'NOT_VERIFIED',
      message: 'Your account is not verified yet. Submit your details for review from your profile.',
    });
  }

  next();
};

export default requireApprovedDoctor;
