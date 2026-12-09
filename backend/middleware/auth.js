import userModel from '../models/user.js';

const protect = async (req, res, next) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    // lean() returns a plain object instead of a full Mongoose document; this runs
    // on every authenticated request and nothing here needs document methods
    const user = await userModel.findById(req.session.userId).select('-password').lean();
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    // deactivating an account takes effect at once, even for someone already
    // holding a valid session cookie
    if (user.isActive === false) {
      return res.status(401).json({ success: false, message: 'This account has been deactivated' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export default protect;