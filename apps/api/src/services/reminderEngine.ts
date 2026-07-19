import cron from 'node-cron';
import { db } from '@nikshay/db';
import { patients, reminders } from '@nikshay/db/src/schema';
import { eq } from 'drizzle-orm';
import { sendTwilioMessage } from '../utils/twilio';
import { getPatientById, getNormalizedLanguage } from '../utils/patient';
import { PatientStatus, MessageStatus, CommunicationChannel } from '../constants/enums';

export const MESSAGES = {
  en: {
    dailyReminder: "Hello! Time to take your daily TB medication. Please reply DONE or 1 once taken.",
    welcome: "Welcome to Nikshay Saathi! We will help monitor your daily TB treatment progress.",
    unknown: "We didn't understand that. Please reply DONE or 1 to confirm your daily medicine dose.",
    symptomCheck: "Sunday Symptom Check-In:\n1. Vomiting? Reply 1 for Yes, 2 for No.\n2. Yellow eyes? Reply 1 for Yes, 2 for No.\n3. Stomach pain? Reply 1 for Severe, 2 for Mild, 3 for None.\n4. Appetite loss? Reply 1 for Yes, 2 for No.",
    symptomSevere: "This is a severe symptom warning. Please contact your health worker immediately or visit the nearest DOTS center.",
  },
  ka: {
    dailyReminder: "ನಮಸ್ಕಾರ! ಈ ದಿನದ TB ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುವ ಸಮಯ. ತೆಗೆದುಕೊಂಡ ನಂತರ ದಯವಿಟ್ಟು DONE ಅಥವಾ 1 ಎಂದು ಉತ್ತರಿಸಿ.",
    welcome: "ನಿಕ್ಷಯ್ ಸಾಥಿಗೆ ತಮಗೆ ಸ್ವಾಗತ! ಪ್ರತಿದಿನ ನಿಮ್ಮ TB ಚಿಕಿತ್ಸೆಯ ಪ್ರಗತಿಯನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಲು ನಾವು ಸಹಾಯ ಮಾಡುತ್ತೇವೆ.",
    unknown: "ನಮಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ದೈನಂದಿನ ಔಷಧ ಪ್ರಮಾಣವನ್ನು ದೃಢೀಕರಿಸಲು ದಯವಿಟ್ಟು DONE ಅಥವಾ 1 ಎಂದು ಉತ್ತರಿಸಿ.",
    symptomCheck: "ಭಾನುವಾರದ ಲಕ್ಷಣಗಳ ಪರಿಶೀಲನೆ:\n1. ವಾಂತಿ? ಹೌದು ಎನ್ನಲು 1, ಇಲ್ಲ ಎನ್ನಲು 2 ಎಂದು ಉತ್ತರಿಸಿ.\n2. ಕಣ್ಣು ಹಳದಿ? ಹೌದು ಎನ್ನಲು 1, ಇಲ್ಲ ಎನ್ನಲು 2 ಎಂದು ಉತ್ತರಿಸಿ.\n3. ಹೊಟ್ಟೆ ನೋವು? ತೀವ್ರ ಎನ್ನಲು 1, ಸೌಮ್ಯ ಎನ್ನಲು 2, ಇಲ್ಲ ಎನ್ನಲು 3 ಎಂದು ಉತ್ತರಿಸಿ.\n4. ಊಟದ ಅರುಚಿ? ಹೌದು ಎನ್ನಲು 1, ಇಲ್ಲ ಎನ್ನಲು 2 ಎಂದು ಉತ್ತರಿಸಿ.",
    symptomSevere: "ಇದು ತೀವ್ರ ಲಕ್ಷಣಗಳ ಮುನ್ನೆಚ್ಚರಿಕೆ. ದಯವಿಟ್ಟು ತಕ್ಷಣ ನಿಮ್ಮ ಆರೋಗ್ಯ ಕಾರ್ಯಕರ್ತರನ್ನು ಸಂಪರ್ಕಿಸಿ ಅಥವಾ ಹತ್ತಿರದ DOTS ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.",
  }
};

export async function sendDailyReminder(patientId: string) {
  const p = await getPatientById(patientId);
  if (!p || p.status !== PatientStatus.ACTIVE) return null;

  // Check if treatment has ended
  if (p.treatmentStart && p.treatmentDurationDays) {
    const startDate = new Date(p.treatmentStart);
    const endDate = new Date(startDate.getTime() + p.treatmentDurationDays * 24 * 60 * 60 * 1000);
    const now = new Date();
    
    if (now > endDate) {
      console.log(`Patient ${p.id} has completed their ${p.treatmentDurationDays} day treatment. Auto-completing.`);
      await db.update(patients).set({ status: 'completed', updatedAt: new Date() }).where(eq(patients.id, p.id));
      return null;
    }
  }

  const lang = getNormalizedLanguage(p.language);
  const text = MESSAGES[lang].dailyReminder;

  const { sid, status } = await sendTwilioMessage(p, text);

  const [reminder] = await db.insert(reminders).values({
    patientId: p.id,
    scheduledAt: new Date(),
    sentAt: new Date(),
    channel: p.channelPref,
    status,
    messageContent: text,
    externalId: sid,
  }).returning();

  return reminder;
}

export const triggerAllActiveReminders = async (timeLabel: string) => {
  console.log(`Reminder Engine: Running manual/cron job at ${timeLabel} IST`);
  try {
    const activePatients = await db.select().from(patients).where(eq(patients.status, PatientStatus.ACTIVE));

    // Process in parallel with a simple limit to avoid overwhelming Twilio/DB
    const BATCH_SIZE = 10;
    for (let i = 0; i < activePatients.length; i += BATCH_SIZE) {
      const batch = activePatients.slice(i, i + BATCH_SIZE);
      await Promise.all(batch.map(p => sendDailyReminder(p.id)));
    }
  } catch (e) {
    console.error(`Error running reminder cron (${timeLabel}):`, e);
  }
};

export function startReminderCron() {
  // 8:00 AM
  cron.schedule('0 8 * * *', () => triggerAllActiveReminders('08:00'));
  // 3:00 PM
  cron.schedule('0 15 * * *', () => triggerAllActiveReminders('15:00'));
  // 8:00 PM
  cron.schedule('0 20 * * *', () => triggerAllActiveReminders('20:00'));
}
