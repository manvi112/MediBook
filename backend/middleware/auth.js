import userModel from '../models/user.js';

const protect = async (req, res, next) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    // lean() returns a plain object instead of a full Mongoose document; this runs
    // on every authenticated request and nothing here needs document methods
    const { passwordChangedAt, ...user } =
      (await userModel
        .findById(req.session.userId)
        .select('-password +passwordChangedAt')
        .lean()) ?? {};

    if (!user._id) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    if (passwordChangedAt && !(req.session.issuedAt > new Date(passwordChangedAt).getTime())) {
      return req.session.destroy(() =>
        res.status(401).json({
          success: false,
          message: 'Your password was changed. Please log in again.',
        }),
      );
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