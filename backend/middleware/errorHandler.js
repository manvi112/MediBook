const errorHandler = (err, req, res, next) => {
  console.error(err.stack || err);

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong';

  if (err.name === 'CastError') {
    // a malformed id in the URL is a wrong address, not a server fault
    statusCode = 404;
    message = 'Resource not found';
  } else if (err.name === 'ValidationError') {
    // a Mongoose schema rule was broken
    statusCode = 400;
    message = Object.values(err.errors || {}).map(e => e.message).join(', ') || 'Invalid data';
  } else if (err.code === 11000) {
    // a unique index was violated
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {}).join(', ');
    message = field ? `That ${field} is already in use` : 'Duplicate value';
  }

  // unexpected failure details never reach the client in production
  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'Something went wrong';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};

export default errorHandler;
