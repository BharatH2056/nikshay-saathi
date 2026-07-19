import { Router } from 'express';
import { db } from '@nikshay/db';
import { reminders } from '@nikshay/db/src/schema';
import { eq, and, desc } from 'drizzle-orm';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { sendDailyReminder, triggerAllActiveReminders } from '../services/reminderEngine';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  const { patient_id, status } = req.query;

  try {
    let conditions = [];
    if (patient_id) {
      conditions.push(eq(reminders.patientId, patient_id as string));
    }
    if (status) {
      conditions.push(eq(reminders.status, status as string));
    }

    const list = await db.select()
      .from(reminders)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(reminders.scheduledAt));

    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch reminders' });
  }
});

router.post('/trigger', authMiddleware, async (req: AuthRequest, res) => {
  const { patient_id } = req.body;
  if (!patient_id) {
    return res.status(400).json({ error: 'patient_id is required' });
  }

  try {
    const reminder = await sendDailyReminder(patient_id);
    if (!reminder) {
      return res.status(400).json({ error: 'Could not send reminder. Verify patient is active.' });
    }
    res.json({ success: true, reminder });
  } catch (error) {
    console.error('Trigger reminder error:', error);
    res.status(500).json({ error: 'Failed to trigger reminder' });
  }
});

router.post('/trigger-all', authMiddleware, async (req: AuthRequest, res) => {
  try {
    // Manually trigger a broadcast to all active patients
    await triggerAllActiveReminders('Manual-Test');
    res.json({ success: true, message: 'Broadcast triggered for all active patients' });
  } catch (error) {
    console.error('Trigger all reminders error:', error);
    res.status(500).json({ error: 'Failed to trigger all reminders' });
  }
});

export default router;
