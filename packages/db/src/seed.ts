import { db, pool } from './index';
import { healthWorkers, patients, adherenceLogs, symptomCheckins, escalations } from './schema';
import { sql } from 'drizzle-orm';

// Pre-computed bcrypt hash for 'demo1234' with 10 salt rounds
const PASSWORD_HASH = '$2b$10$q2tGGnW8BhDyvrfV/FLvMeP1upplHeIdgzl3HcvGhaqRnCGQXFnEq';

async function main() {
  console.log('Seeding database...');

  // 1. Clean existing records
  await db.execute(sql`TRUNCATE TABLE visits, escalations, qa_sessions, symptom_checkins, adherence_logs, reminders, patients, health_workers RESTART IDENTITY CASCADE;`);

  // 2. Insert Health Workers
  const hwAnjaliId = '11111111-1111-1111-1111-111111111111';
  const hwMehtaId = '22222222-2222-2222-2222-222222222222';

  await db.insert(healthWorkers).values([
    {
      id: hwAnjaliId,
      fullName: 'Anjali CHW',
      email: 'anjali@asha.in',
      phone: '+919876543210',
      passwordHash: PASSWORD_HASH,
      role: 'hw',
      region: 'Rural Karnataka (Zone A)',
      isActive: true,
    },
    {
      id: hwMehtaId,
      fullName: 'Dr. Mehta DTO',
      email: 'mehta@dots.in',
      phone: '+919876543211',
      passwordHash: PASSWORD_HASH,
      role: 'admin',
      region: 'Karnataka District Office',
      isActive: true,
    }
  ]);
  console.log('Health workers seeded.');

  // 3. Define Patients
  // 15 patients: 3 Green, 5 Yellow, 4 Red, 3 Red with severe symptoms
  const patientData = [
    // --- GREEN PATIENTS (high adherence) ---
    { id: '33333333-3333-3333-3333-333333333001', name: 'Ramesh K (Green)', phone: '+919800000001', language: 'ka', risk: 'green', streak: 12, rate: 0.95 },
    { id: '33333333-3333-3333-3333-333333333002', name: 'Suresh B (Green)', phone: '+919800000002', language: 'ka', risk: 'green', streak: 20, rate: 0.98 },
    { id: '33333333-3333-3333-3333-333333333003', name: 'Fatima M (Green)', phone: '+919800000003', language: 'en', risk: 'green', streak: 8, rate: 0.92 },
    
    // --- YELLOW PATIENTS (moderate adherence / 1 recent miss) ---
    { id: '33333333-3333-3333-3333-333333333004', name: 'Venkat R (Yellow)', phone: '+919800000004', language: 'ka', risk: 'yellow', streak: 0, rate: 0.75, forceMissToday: true },
    { id: '33333333-3333-3333-3333-333333333005', name: 'Meena D (Yellow)', phone: '+919800000005', language: 'ka', risk: 'yellow', streak: 3, rate: 0.70 },
    { id: '33333333-3333-3333-3333-333333333006', name: 'Gowra A (Yellow)', phone: '+919800000006', language: 'ka', risk: 'yellow', streak: 1, rate: 0.78 },
    { id: '33333333-3333-3333-3333-333333333007', name: 'Anand S (Yellow)', phone: '+919800000007', language: 'en', risk: 'yellow', streak: 2, rate: 0.72 },
    { id: '33333333-3333-3333-3333-333333333008', name: 'Radha P (Yellow)', phone: '+919800000008', language: 'ka', risk: 'yellow', streak: 0, rate: 0.65, forceMissToday: true },

    // --- RED PATIENTS (consecutive missed / low adherence) ---
    { id: '33333333-3333-3333-3333-333333333009', name: 'Priya S (Red)', phone: '+919800000009', language: 'ka', risk: 'red', streak: 0, rate: 0.40, forceMissLastDays: 3 },
    { id: '33333333-3333-3333-3333-333333333010', name: 'Karthik N (Red)', phone: '+919800000010', language: 'ka', risk: 'red', streak: 0, rate: 0.35, forceMissLastDays: 4 },
    { id: '33333333-3333-3333-3333-333333333011', name: 'Savitha J (Red)', phone: '+919800000011', language: 'ka', risk: 'red', streak: 0, rate: 0.45, forceMissLastDays: 2 },
    { id: '33333333-3333-3333-3333-333333333012', name: 'Deepak V (Red)', phone: '+919800000012', language: 'en', risk: 'red', streak: 0, rate: 0.30, forceMissLastDays: 5 },

    // --- RED PATIENTS WITH SEVERE SYMPTOMS ---
    { id: '33333333-3333-3333-3333-333333333013', name: 'Shivaji R (Red + Severe)', phone: '+919800000013', language: 'ka', risk: 'red', streak: 0, rate: 0.25, forceMissLastDays: 2, severeSymptoms: true },
    { id: '33333333-3333-3333-3333-333333333014', name: 'Manjula K (Red + Severe)', phone: '+919800000014', language: 'ka', risk: 'red', streak: 0, rate: 0.40, forceMissLastDays: 3, severeSymptoms: true },
    { id: '33333333-3333-3333-3333-333333333015', name: 'Chethan H (Red + Severe)', phone: '+919800000015', language: 'en', risk: 'red', streak: 0, rate: 0.20, forceMissLastDays: 4, severeSymptoms: true },
  ];

  const today = new Date();

  for (const p of patientData) {
    const treatmentStart = new Date();
    treatmentStart.setDate(today.getDate() - 35); // Treatment started 35 days ago

    // Insert Patient
    await db.insert(patients).values({
      id: p.id,
      fullName: p.name,
      phone: p.phone,
      language: p.language,
      regimenType: 'standard_6mo_dots',
      treatmentStart: treatmentStart.toISOString().split('T')[0],
      status: 'active',
      healthWorkerId: hwAnjaliId,
      riskLevel: p.risk,
      currentStreak: p.streak,
      channelPref: p.id.endsWith('3') || p.id.endsWith('7') ? 'sms' : 'whatsapp', // Mix channels
    });

    // Generate 30 days of historical logs
    const logs = [];
    for (let i = 30; i >= 0; i--) {
      const logDate = new Date();
      logDate.setDate(today.getDate() - i);
      const logDateStr = logDate.toISOString().split('T')[0];

      // Determine status based on patient type
      let taken = Math.random() < p.rate;

      if (p.forceMissToday && i === 0) {
        taken = false;
      }
      if (p.forceMissLastDays && i <= p.forceMissLastDays) {
        taken = false;
      }

      logs.push({
        patientId: p.id,
        logDate: logDateStr,
        status: taken,
        responseText: taken ? (p.language === 'ka' ? 'ಹೌದು' : 'DONE') : null,
        respondedAt: taken ? new Date(logDate.setHours(9, 30, 0)) : null,
      });
    }

    await db.insert(adherenceLogs).values(logs);

    // If severe symptoms, insert symptom check-in and escalations
    if (p.severeSymptoms) {
      const checkinDate = new Date();
      checkinDate.setDate(today.getDate() - 2); // Checkin was 2 days ago
      const checkinDateStr = checkinDate.toISOString().split('T')[0];

      await db.insert(symptomCheckins).values({
        patientId: p.id,
        checkinDate: checkinDateStr,
        responses: {
          vomiting: true,
          yellow_eyes: true,
          stomach_pain: 'severe',
          appetite_loss: true,
        },
        severityScore: 4,
        escalated: true,
      });

      await db.insert(escalations).values({
        patientId: p.id,
        healthWorkerId: hwAnjaliId,
        type: 'SYMPTOM_SEVERE',
        reason: 'Patient reported vomiting, yellow eyes, and severe stomach pain.',
        status: 'open',
        openedAt: new Date(checkinDate.setHours(10, 15, 0)),
      });
    }

    // Also raise open missed dose escalations for Red patients
    if (p.risk === 'red' && !p.severeSymptoms) {
      const alertDate = new Date();
      alertDate.setDate(today.getDate() - (p.forceMissLastDays || 2));
      
      await db.insert(escalations).values({
        patientId: p.id,
        healthWorkerId: hwAnjaliId,
        type: 'MISSED_DOSES',
        reason: `Patient missed ${p.forceMissLastDays || 2} consecutive doses.`,
        status: 'open',
        openedAt: new Date(alertDate.setHours(8, 5, 0)),
      });
    }
  }

  console.log('15 Patients and 30 days history seeded successfully.');
  await pool.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
