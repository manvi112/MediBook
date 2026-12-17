import MongoStore from 'connect-mongo'
import mongoose from 'mongoose'

const secureCookie = process.env.COOKIE_SECURE === 'true';

function getSessionConfig() {
  return {
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    // reuse the connection Mongoose already opened instead of dialling MongoDB a second time
    store: MongoStore.create({ client: mongoose.connection.getClient() }),
    cookie: {
      httpOnly: true,
      secure: secureCookie,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  };
}

export default getSessionConfig;
