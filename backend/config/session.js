import MongoStore from 'connect-mongo'
import mongoose from 'mongoose'

function getSessionConfig() {
  return {
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    // reuse the connection Mongoose already opened instead of dialling MongoDB a second time
    store: MongoStore.create({ client: mongoose.connection.getClient() }),
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  };
}

export default getSessionConfig;
