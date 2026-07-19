import { db } from '@nikshay/db';
import { patients } from '@nikshay/db/src/schema';
import { ilike } from 'drizzle-orm';

async function main() {
  const list = await db.select().from(patients).where(ilike(patients.fullName, '%meena%'));
  if (list.length > 0) {
    console.log(JSON.stringify(list, null, 2));
  } else {
    console.log('Meena not found');
  }
  process.exit(0);
}
main();
