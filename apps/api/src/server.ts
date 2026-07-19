import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { startReminderCron } from './services/reminderEngine';
import { startSymptomCron } from './services/symptomEngine';

// Load environment variables
dotenv.config();

import authRouter from './routes/auth';
import patientsRouter from './routes/patients';
import adherenceRouter from './routes/adherence';
import remindersRouter from './routes/reminders';
import symptomsRouter from './routes/symptoms';
import qaRouter from './routes/qa';
import dashboardRouter from './routes/dashboard';
import escalationsRouter from './routes/escalations';
import visitsRouter from './routes/visits';
import reportsRouter from './routes/reports';
import webhooksRouter from './routes/webhooks';
import simulateRouter from './routes/simulate';

const app = express();
const PORT = process.env.PORT || 3000;

// Security and CORS
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

// Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate Limiters
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many login attempts, please try again in 15 minutes.' },
});

const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 60,
  message: { error: 'Rate limit exceeded on webhook ingestion.' },
});

// Apply global rate limit to everything except webhooks and simulate routes
app.use('/v1', (req, res, next) => {
  if (req.path.startsWith('/webhooks') || req.path.startsWith('/simulate')) {
    return next();
  }
  globalLimiter(req, res, next);
});

// Mount routes
app.use('/v1/auth', authLimiter, authRouter);
app.use('/v1/patients', patientsRouter);
app.use('/v1/adherence', adherenceRouter);
app.use('/v1/reminders', remindersRouter);
app.use('/v1/symptom-checkins', symptomsRouter);
app.use('/v1/qa', qaRouter);
app.use('/v1/dashboard', dashboardRouter);
app.use('/v1/escalations', escalationsRouter);
app.use('/v1/visits', visitsRouter);
app.use('/v1/reports', reportsRouter);
app.use('/v1/webhooks', webhookLimiter, webhooksRouter);
app.use('/v1/simulate', simulateRouter);

// Health check
app.get('/v1/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

// Start Cron schedulers
startReminderCron();
startSymptomCron();

app.listen(PORT, () => {
  console.log(`Nikshay Saathi API running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});
