import { pgTable, uuid, varchar, boolean, timestamp, text, integer, date, jsonb, uniqueIndex, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const healthWorkers = pgTable('health_workers', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  fullName: varchar('full_name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  phone: varchar('phone', { length: 15 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: varchar('role', { length: 20 }).notNull().default('hw'),
  region: varchar('region', { length: 100 }),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const patients = pgTable('patients', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  fullName: varchar('full_name', { length: 100 }).notNull(),
  phone: varchar('phone', { length: 15 }).notNull().unique(),
  language: varchar('language', { length: 10 }).notNull().default('en'),
  condition: varchar('condition', { length: 100 }).notNull().default('TB'),
  regimenType: varchar('regimen_type', { length: 50 }).notNull().default('standard_6mo_dots'),
  treatmentStart: date('treatment_start').notNull(),
  treatmentDurationDays: integer('treatment_duration_days').notNull().default(180),
  status: varchar('status', { length: 20 }).notNull().default('active'),
  healthWorkerId: uuid('health_worker_id').references(() => healthWorkers.id),
  riskLevel: varchar('risk_level', { length: 10 }).notNull().default('green'),
  currentStreak: integer('current_streak').notNull().default(0),
  channelPref: varchar('channel_pref', { length: 20 }).notNull().default('whatsapp'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => {
  return {
    hwIdx: index('idx_patients_hw').on(table.healthWorkerId),
    riskActiveIdx: index('idx_patients_risk').on(table.riskLevel).where(sql`status = 'active'`),
  };
});

export const reminders = pgTable('reminders', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  patientId: uuid('patient_id').references(() => patients.id).notNull(),
  scheduledAt: timestamp('scheduled_at', { withTimezone: true }).notNull(),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  channel: varchar('channel', { length: 20 }).notNull(),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
  messageContent: text('message_content').notNull(),
  externalId: varchar('external_id', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => {
  return {
    scheduledPendingIdx: index('idx_reminders_scheduled').on(table.scheduledAt).where(sql`status = 'pending'`),
  };
});

export const adherenceLogs = pgTable('adherence_logs', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  patientId: uuid('patient_id').references(() => patients.id).notNull(),
  reminderId: uuid('reminder_id').references(() => reminders.id),
  logDate: date('log_date').notNull(),
  status: boolean('status').notNull(),
  responseText: varchar('response_text', { length: 50 }),
  respondedAt: timestamp('responded_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => {
  return {
    patientDateUnique: uniqueIndex('uq_patient_date').on(table.patientId, table.logDate),
    patientDateIdx: index('idx_adherence_patient_date').on(table.patientId, table.logDate),
  };
});

export const symptomCheckins = pgTable('symptom_checkins', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  patientId: uuid('patient_id').references(() => patients.id).notNull(),
  checkinDate: date('checkin_date').notNull(),
  responses: jsonb('responses').notNull(),
  severityScore: integer('severity_score').notNull().default(0),
  escalated: boolean('escalated').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const escalations = pgTable('escalations', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  patientId: uuid('patient_id').references(() => patients.id).notNull(),
  healthWorkerId: uuid('health_worker_id').references(() => healthWorkers.id).notNull(),
  type: varchar('type', { length: 30 }).notNull(), // 'MISSED_DOSES' | 'SYMPTOM_SEVERE'
  reason: text('reason').notNull(),
  status: varchar('status', { length: 20 }).notNull().default('open'), // 'open' | 'acknowledged' | 'resolved' | 'auto_resolved'
  openedAt: timestamp('opened_at', { withTimezone: true }).defaultNow(),
  acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  resolvedBy: uuid('resolved_by').references(() => healthWorkers.id),
}, (table) => {
  return {
    statusOpenIdx: index('idx_escalations_open').on(table.status).where(sql`status = 'open'`),
  };
});

export const qaSessions = pgTable('qa_sessions', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  patientId: uuid('patient_id').references(() => patients.id).notNull(),
  messages: jsonb('messages').notNull().default([]), // JSON array of message history
  guardrailTriggered: boolean('guardrail_triggered').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export const visits = pgTable('visits', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  patientId: uuid('patient_id').references(() => patients.id).notNull(),
  healthWorkerId: uuid('health_worker_id').references(() => healthWorkers.id).notNull(),
  visitedAt: timestamp('visited_at', { withTimezone: true }).defaultNow(),
  notes: text('notes'),
  followUpDate: date('follow_up_date'),
});

export const llmLogs = pgTable('llm_logs', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  patientId: uuid('patient_id').references(() => patients.id).notNull(),
  query: text('query').notNull(),
  response: text('response').notNull(),
  guardrailTriggered: integer('guardrail_triggered').notNull().default(0),
  model: varchar('model', { length: 50 }).notNull().default('mock-rag-kb'),
  latencyMs: integer('latency_ms').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});
