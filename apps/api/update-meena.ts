import { db } from '@nikshay/db';
import { patients } from '@nikshay/db/src/schema';
import { eq } from 'drizzle-orm';

async function main() {
  await db.update(patients).set({ channelPref: 'whatsapp' }).where(eq(patients.id, '06680881-8ea4-4dec-9b44-67bafac7d7c7'));
  console.log('Successfully updated the new Meena to whatsapp');
  process.exit(0);
}
main();
