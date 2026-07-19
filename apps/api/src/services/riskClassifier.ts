import { db } from '@nikshay/db';
import { adherenceLogs, patients, escalations } from '@nikshay/db/src/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function computeRisk(patientId: string) {
  // 1. Get recent logs (last 7 days)
  const logs = await db.select()
    .from(adherenceLogs)
    .where(eq(adherenceLogs.patientId, patientId))
    .orderBy(desc(adherenceLogs.logDate))
    .limit(7);

  // 2. Count taken and missed
  const takenCount = logs.filter(l => l.status).length;
  const loggedCount = logs.length;
  const adherenceRate = loggedCount > 0 ? (takenCount / loggedCount) * 100 : 100;

  // 3. Compute consecutive missed doses
  let consecutiveMissed = 0;
  for (const log of logs) {
    if (!log.status) {
      consecutiveMissed++;
    } else {
      break;
    }
  }

  // 4. Check if there is a missed dose in the last 3 days
  const recent3Logs = logs.slice(0, 3);
  const missedInLast3 = recent3Logs.some(l => !l.status);

  // 5. Determine new risk level
  let newRisk: 'green' | 'yellow' | 'red' = 'green';
  if (adherenceRate < 50 || consecutiveMissed >= 2) {
    newRisk = 'red';
  } else if ((adherenceRate >= 50 && adherenceRate < 80) || missedInLast3) {
    newRisk = 'yellow';
  }

  // 6. Compute current streak (consecutive positive adherence logs starting from most recent)
  let currentStreak = 0;
  for (const log of logs) {
    if (log.status) {
      currentStreak++;
    } else {
      break;
    }
  }

  // 7. Update patient risk level and streak in DB
  await db.update(patients)
    .set({
      riskLevel: newRisk,
      currentStreak: currentStreak,
      updatedAt: new Date()
    })
    .where(eq(patients.id, patientId));

  // 8. If Red, auto-create escalation
  if (newRisk === 'red') {
    const existingEsc = await db.select()
      .from(escalations)
      .where(and(
        eq(escalations.patientId, patientId),
        eq(escalations.status, 'open')
      ))
      .limit(1);

    if (existingEsc.length === 0) {
      const patient = await db.select().from(patients).where(eq(patients.id, patientId)).limit(1);
      if (patient.length > 0 && patient[0].healthWorkerId) {
        await db.insert(escalations).values({
          patientId,
          healthWorkerId: patient[0].healthWorkerId,
          type: 'MISSED_DOSES',
          reason: `Patient risk state dropped to Red. Adherence rate: ${adherenceRate.toFixed(0)}%. Streak: ${currentStreak}.`,
          status: 'open',
        });
      }
    }
  }

  return { riskLevel: newRisk, currentStreak, adherenceRate };
}
