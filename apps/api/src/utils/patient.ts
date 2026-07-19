import { db } from '@nikshay/db';
import { patients } from '@nikshay/db/src/schema';
import { eq } from 'drizzle-orm';

export async function getPatientById(patientId: string) {
  const results = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);
  return results[0] || null;
}

export function getNormalizedLanguage(lang: string) {
  return (lang === 'ka' || lang === 'en') ? lang : 'en';
}
