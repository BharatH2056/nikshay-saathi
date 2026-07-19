import { Router } from 'express';
import { db } from '@nikshay/db';
import { patients, adherenceLogs } from '@nikshay/db/src/schema';
import { eq, and } from 'drizzle-orm';
import { computeRisk } from '../services/riskClassifier';
import { checkAndAutoResolve } from '../services/escalationEngine';
import { handlePatientQA } from '../services/llmService';
import { processSymptomReply } from '../services/symptomEngine';
import { MESSAGES } from '../services/reminderEngine';

const router = Router();

// ── Normalize any phone format to E.164 (+91XXXXXXXXXX) ──────────────────
function normalizeIncomingPhone(raw: string): string {
  // Strip Twilio WhatsApp prefix
  let phone = raw.replace('whatsapp:', '').trim();
  // Remove all non-digit characters except leading +
  const hasPlus = phone.startsWith('+');
  const digits = phone.replace(/\D/g, '');
  if (hasPlus) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return `+${digits}`;
}

router.post('/twilio', async (req, res) => {
  const { From, Body } = req.body;

  console.log('──────────────────────────────────────────');
  console.log('[Webhook] Incoming Twilio message');
  console.log(`[Webhook] From (raw)  : ${From}`);
  console.log(`[Webhook] Body        : ${Body}`);

  if (!From || !Body) {
    console.warn('[Webhook] Missing From or Body — rejecting');
    return res.status(400).send('From and Body are required');
  }

  const phone = normalizeIncomingPhone(From);
  const bodyText = Body.trim().toUpperCase();

  console.log(`[Webhook] Phone (normalized): ${phone}`);
  console.log(`[Webhook] Body (uppercased) : ${bodyText}`);

  res.header('Content-Type', 'text/xml');

  try {
    // Primary lookup — exact E.164 match
    let patientRecord = await db.select().from(patients).where(eq(patients.phone, phone)).limit(1);

    // Fallback — try without leading +, or last 10 digits, in case DB has different format
    if (patientRecord.length === 0) {
      const digits10 = phone.replace(/\D/g, '').slice(-10);
      console.warn(`[Webhook] Exact match failed. Trying last-10-digit fallback: ${digits10}`);
      const all = await db.select().from(patients);
      patientRecord = all.filter(p => p.phone.replace(/\D/g, '').slice(-10) === digits10).slice(0, 1);
    }

    if (patientRecord.length === 0) {
      console.warn(`[Webhook] No patient found for phone: ${phone}`);
      return res.send('<Response><Message>Phone number not enrolled in Nikshay Saathi.</Message></Response>');
    }

    const p = patientRecord[0];
    const lang = p.language === 'ka' ? 'ka' : 'en';

    console.log(`[Webhook] Matched patient: ${p.fullName} (${p.id}) | status: ${p.status} | lang: ${lang}`);

    // ── Route 1: Adherence confirmation ─────────────────────────────────────
    if (['DONE', 'YES', '1', 'ಹೌದು'].includes(bodyText)) {
      console.log('[Webhook] → Route: ADHERENCE CONFIRMATION');
      const todayStr = new Date().toISOString().split('T')[0];

      const existing = await db.select()
        .from(adherenceLogs)
        .where(and(
          eq(adherenceLogs.patientId, p.id),
          eq(adherenceLogs.logDate, todayStr)
        ))
        .limit(1);

      if (existing.length > 0) {
        await db.update(adherenceLogs)
          .set({ status: true, responseText: Body, respondedAt: new Date() })
          .where(eq(adherenceLogs.id, existing[0].id));
        console.log('[Webhook] Updated existing adherence log → TAKEN');
      } else {
        await db.insert(adherenceLogs).values({
          patientId: p.id,
          logDate: todayStr,
          status: true,
          responseText: Body,
          respondedAt: new Date()
        });
        console.log('[Webhook] Inserted new adherence log → TAKEN');
      }

      await computeRisk(p.id);
      await checkAndAutoResolve(p.id);

      const successReply = lang === 'ka'
        ? 'ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಇಂದಿನ ಡೋಸ್ ದಾಖಲಾಗಿದೆ.'
        : 'Thank you! Your dose for today has been logged. Keep it up! 💊';
      console.log(`[Webhook] Replying: ${successReply}`);
      return res.send(`<Response><Message>${successReply}</Message></Response>`);
    }

    // ── Route 2: Opt-out ────────────────────────────────────────────────────
    if (bodyText === 'STOP') {
      console.log('[Webhook] → Route: OPT-OUT');
      await db.update(patients).set({ status: 'opted_out' }).where(eq(patients.id, p.id));
      const stopReply = lang === 'ka'
        ? 'ಚಂದಾದಾರಿಕೆಯನ್ನು ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ.'
        : 'You have been opted out of reminders.';
      return res.send(`<Response><Message>${stopReply}</Message></Response>`);
    }

    // ── Route 3: Symptom survey reply (4 space-separated digits: "1 2 3 2") ─
    const parts = bodyText.split(/\s+/);
    console.log(`[Webhook] Checking symptom pattern: parts=${JSON.stringify(parts)}`);
    if (parts.length === 4 && parts.every((val: string) => ['1', '2', '3'].includes(val))) {
      console.log('[Webhook] → Route: SYMPTOM SURVEY');
      const answers = {
        vomiting: parts[0] === '1',
        yellow_eyes: parts[1] === '1',
        stomach_pain: parts[2] === '1' ? 'severe' : (parts[2] === '2' ? 'mild' : 'none'),
        appetite_loss: parts[3] === '1',
      } as const;

      console.log('[Webhook] Symptom answers:', answers);
      await processSymptomReply(p.id, answers);

      const surveySuccess = lang === 'ka'
        ? 'ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಲಕ್ಷಣಗಳ ಸಮೀಕ್ಷೆ ಪೂರ್ಣಗೊಂಡಿದೆ.'
        : 'Thank you! Your weekly symptom check-in has been logged.';
      console.log(`[Webhook] Replying: ${surveySuccess}`);
      return res.send(`<Response><Message>${surveySuccess}</Message></Response>`);
    }

    // ── Route 4: Q&A / LLM fallback ────────────────────────────────────────
    console.log(`[Webhook] → Route: Q&A LLM (condition: ${p.condition || 'TB'})`);
    const reply = await handlePatientQA(p.id, Body, lang, p.condition);
    console.log(`[Webhook] LLM reply: ${reply?.substring(0, 100)}...`);
    return res.send(`<Response><Message>${reply}</Message></Response>`);

  } catch (error) {
    console.error('[Webhook] ERROR:', error);
    return res.send('<Response><Message>An error occurred processing your request. Please try again.</Message></Response>');
  }
});

router.get('/whatsapp', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.META_WEBHOOK_VERIFY_TOKEN) {
    res.status(200).send(challenge);
  } else {
    res.status(403).send('Verification failed');
  }
});

router.post('/twilio/status', (req, res) => {
  res.status(200).send('OK');
});

export default router;
