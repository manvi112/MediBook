import mongoose from 'mongoose';
import 'dotenv/config';
import { getDatabaseName, getMongoUri } from '../config/databaseUri.js';
import doctorProfileModel from '../models/doctorProfile.js';

const migrate = async () => {
  try {
    await mongoose.connect(getMongoUri());
    console.log(`Using database: ${getDatabaseName()}`);

    const noStatus = { verificationStatus: { $exists: false } };

    const approved = await doctorProfileModel.updateMany(
      { ...noStatus, isApproved: true },
      { $set: { verificationStatus: 'approved' } },
    );
    const waiting = await doctorProfileModel.updateMany(
      { ...noStatus, isApproved: { $ne: true }, 'documents.registrationCertificate': { $nin: [null, ''] } },
      { $set: { verificationStatus: 'under_review', submittedAt: new Date() } },
    );
    const rest = await doctorProfileModel.updateMany(
      noStatus,
      { $set: { verificationStatus: 'not_submitted' } },
    );

    console.log(`approved:      ${approved.modifiedCount}`);
    console.log(`under_review:  ${waiting.modifiedCount}`);
    console.log(`not_submitted: ${rest.modifiedCount}`);
    console.log('Migration finished');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  }
};

migrate();
