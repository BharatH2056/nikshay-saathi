import { Router } from 'express';
import { db } from '@nikshay/db';
import { patients, healthWorkers, adherenceLogs } from '@nikshay/db/src/schema';
import { eq, and, desc, sql } from 'drizzle-orm';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { PatientSchema } from '@nikshay/shared-types';
import { z } from 'zod';

const router = Router();

const CreatePatientBody = PatientSchema.omit({
  id: true,
  status: true,
  risk_level: true,
  current_streak: true,
  created_at: true,
  updated_at: true,
});

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  const { risk, hw_id } = req.query;

  try {
    let queryConditions = [eq(patients.status, 'active')];
    if (risk) {
      queryConditions.push(eq(patients.riskLevel, risk as string));
    }
    if (hw_id) {
      queryConditions.push(eq(patients.healthWorkerId, hw_id as string));
    }

    const patientList = await db.select()
      .from(patients)
      .where(and(...queryConditions));

    // Sort: Red first, then Yellow, then Green. Within Red/Yellow sort by current streak ascending (worse first)
    const riskPriority = { red: 3, yellow: 2, green: 1 };
    patientList.sort((a, b) => {
      const aVal = riskPriority[a.riskLevel as 'red' | 'yellow' | 'green'] || 1;
      const bVal = riskPriority[b.riskLevel as 'red' | 'yellow' | 'green'] || 1;
      if (aVal !== bVal) return bVal - aVal;
      return a.currentStreak - b.currentStreak;
    });

    res.json(patientList);
  } catch (error) {
    console.error('Fetch patients error:', error);
    res.status(500).json({ error: 'Failed to fetch patients' });
  }
});

router.get('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;

  try {
    const patientRecord = await db.select().from(patients).where(eq(patients.id, id)).limit(1);
    if (patientRecord.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const patient = patientRecord[0];

    // Fetch recent 30 adherence logs
    const logs = await db.select()
      .from(adherenceLogs)
      .where(eq(adherenceLogs.patientId, id))
      .orderBy(desc(adherenceLogs.logDate))
      .limit(30);

    // Compute stats
    const totalDoses = logs.length;
    const takenDoses = logs.filter(l => l.status).length;
    const adherenceRate = totalDoses > 0 ? (takenDoses / totalDoses) * 100 : 100;

    res.json({
      patient,
      logs,
      stats: {
        adherenceRate,
        totalDoses,
        takenDoses,
        missedDoses: totalDoses - takenDoses
      }
    });
  } catch (error) {
    console.error('Fetch patient detail error:', error);
    res.status(500).json({ error: 'Failed to fetch patient details' });
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const validated = CreatePatientBody.parse(req.body);

    // Check if phone number already exists
    const existing = await db.select().from(patients).where(eq(patients.phone, validated.phone)).limit(1);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'A patient with this phone number is already enrolled' });
    }

    const [patient] = await db.insert(patients).values({
      fullName: validated.full_name,
      phone: validated.phone,
      language: validated.language,
      condition: validated.condition,
      regimenType: validated.regimen_type,
      treatmentStart: validated.treatment_start.toISOString().split('T')[0],
      treatmentDurationDays: validated.treatment_duration_days,
      healthWorkerId: validated.health_worker_id,
      channelPref: validated.channel_pref,
      riskLevel: 'green',
      currentStreak: 0,
      status: 'active'
    }).returning();

    console.log(`[SIMULATED TWILIO] Sending welcome to ${patient.fullName} (${patient.phone}): "Welcome to Nikshay Saathi! We will help monitor your daily TB treatment progress."`);

    res.status(201).json(patient);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    console.error('Enroll patient error:', error);
    res.status(500).json({ error: 'Failed to enroll patient' });
  }
});

router.put('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  try {
    const validated = CreatePatientBody.partial().parse(req.body);
    const updateValues: any = {};
    if (validated.full_name) updateValues.fullName = validated.full_name;
    if (validated.phone) updateValues.phone = validated.phone;
    if (validated.language) updateValues.language = validated.language;
    if (validated.channel_pref) updateValues.channelPref = validated.channel_pref;
    if (validated.health_worker_id) updateValues.healthWorkerId = validated.health_worker_id;
    if (validated.condition) updateValues.condition = validated.condition;
    if (validated.regimen_type) updateValues.regimenType = validated.regimen_type;
    if (validated.treatment_start) updateValues.treatmentStart = validated.treatment_start.toISOString().split('T')[0];
    if (validated.treatment_duration_days !== undefined) updateValues.treatmentDurationDays = validated.treatment_duration_days;

    const [updated] = await db.update(patients)
      .set({ ...updateValues, updatedAt: new Date() })
      .where(eq(patients.id, id))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ error: 'Failed to update patient' });
  }
});

router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  try {
    const [deleted] = await db.update(patients)
      .set({ status: 'opted_out', updatedAt: new Date() })
      .where(eq(patients.id, id))
      .returning();

    if (!deleted) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete patient' });
  }
});

router.patch('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  try {
    const { status } = req.body;
    if (!status || !['active', 'completed', 'opted_out'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const [updated] = await db.update(patients)
      .set({ status, updatedAt: new Date() })
      .where(eq(patients.id, id))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update patient status' });
  }
});

export default router;
