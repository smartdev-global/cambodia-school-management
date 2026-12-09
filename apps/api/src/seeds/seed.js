import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { seedDatabase } from './seedData.js';
import { CambodiaAddress } from '../models/CambodiaAddress.js';
import { syncCambodiaAddressesToDb } from '../utils/cambodiaAddress.js';
import { ensureDefaultForms } from '../controllers/adminCmsController.js';

async function run() {
  try {
    await connectDB(env.mongodbUri);
    await seedDatabase({ clearExisting: false });
    await ensureDefaultForms();
    const addrCount = await CambodiaAddress.countDocuments();
    if (addrCount < 14500) {
      const synced = await syncCambodiaAddressesToDb();
      console.log(`Synced ${synced.count} Cambodia address records (${synced.provinces} provinces).`);
    } else {
      console.log(`CambodiaAddress already has ${addrCount} records.`);
    }
    console.log('Seed completed successfully.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

run();
