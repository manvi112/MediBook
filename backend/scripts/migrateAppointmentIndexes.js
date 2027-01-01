// Rebuilds the appointment indexes. Run once per database:
//   node scripts/migrateAppointmentIndexes.js
import mongoose from 'mongoose';
import 'dotenv/config';
import { getDatabaseName, getMongoUri } from '../config/databaseUri.js';
import appointmentModel from '../models/appointment.js';

const SLOT_INDEX_KEY = { doctor: 1, date: 1, startTime: 1 };

const isSlotIndex = (index) =>
  JSON.stringify(index.key) === JSON.stringify(SLOT_INDEX_KEY);

const migrate = async () => {
  try {
    await mongoose.connect(getMongoUri());
    console.log(`Using database: ${getDatabaseName()}`);
    console.log('Connected to MongoDB');

    const indexes = await appointmentModel.collection.indexes();
    const slotIndex = indexes.find(isSlotIndex);

    const statuses = slotIndex?.partialFilterExpression?.status?.$in ?? [];

    if (slotIndex && statuses.includes('awaiting_payment')) {
      console.log('Slot index already includes awaiting_payment, nothing to drop.');
    } else if (slotIndex) {
      await appointmentModel.collection.dropIndex(slotIndex.name);
      console.log(`Dropped old slot index "${slotIndex.name}" (statuses: ${statuses.join(', ')})`);
    } else {
      console.log('No slot index found, it will be created fresh.');
    }

    const duplicates = await appointmentModel.aggregate([
      { $match: { status: { $in: ['awaiting_payment', 'pending', 'confirmed'] } } },
      {
        $group: {
          _id: { patient: '$patient', doctor: '$doctor', date: '$date' },
          appointments: { $push: { id: '$_id', startTime: '$startTime', status: '$status' } },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
    ]);

    if (duplicates.length > 0) {
      console.log(`Found ${duplicates.length} patient(s) with more than one live booking with the same doctor on the same day:`);
      for (const d of duplicates) {
        const day = d._id.date.toISOString().slice(0, 10);
        const list = d.appointments.map(a => `${a.id} (${a.startTime}, ${a.status})`).join(', ');
        console.log(`  patient ${d._id.patient}, doctor ${d._id.doctor}, ${day}: ${list}`);
      }
      console.log('Cancel all but one in each group, then run this script again.');
      process.exit(1);
    }

    await appointmentModel.createIndexes();

    const after = await appointmentModel.collection.indexes();
    const rebuilt = after.find(isSlotIndex);
    console.log('Slot index statuses now:', rebuilt.partialFilterExpression.status.$in.join(', '));
    console.log(
      'one-booking-per-day index:',
      after.some(i => i.name === 'one_booking_per_patient_doctor_day') ? 'present' : 'MISSING',
    );
    console.log(
      'payment.orderId index:',
      after.some(i => i.key['payment.orderId'] === 1) ? 'present' : 'MISSING',
    );

    console.log('Migration finished');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  }
};

migrate();
