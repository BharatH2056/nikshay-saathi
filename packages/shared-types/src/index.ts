import { z } from 'zod';

export const PatientSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().min(2).max(100),
  phone: z.string().regex(/^\+91[6-9]\d{9}$/),
  language: z.enum(['en', 'ka']),
  condition: z.string().default('TB'),
  regimen_type: z.enum(['standard_6mo_dots']),
  treatment_start: z.coerce.date(),
  treatment_duration_days: z.number().int().positive().default(180),
  status: z.enum(['active', 'completed', 'dropped', 'opted_out']),
  risk_level: z.enum(['green', 'yellow', 'red']),
  current_streak: z.number().int().min(0),
  channel_pref: z.enum(['whatsapp', 'sms']),
  health_worker_id: z.string().uuid(),
  created_at: z.coerce.date().optional(),
  updated_at: z.coerce.date().optional(),
});

export type Patient = z.infer<typeof PatientSchema>;

export const AdherenceLogSchema = z.object({
  id: z.string().uuid(),
  patient_id: z.string().uuid(),
  log_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.boolean(),
  response_text: z.string().max(50).optional(),
  responded_at: z.coerce.date().optional(),
});

export type AdherenceLog = z.infer<typeof AdherenceLogSchema>;

export const SymptomResponseSchema = z.object({
  vomiting: z.boolean(),
  yellow_eyes: z.boolean(),
  stomach_pain: z.enum(['none', 'mild', 'severe']),
  appetite_loss: z.boolean(),
});

export type SymptomResponse = z.infer<typeof SymptomResponseSchema>;

export const SymptomCheckinSchema = z.object({
  id: z.string().uuid(),
  patient_id: z.string().uuid(),
  checkin_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  responses: SymptomResponseSchema,
  severity_score: z.number().int().min(0).max(4),
  escalated: z.boolean(),
});

export type SymptomCheckin = z.infer<typeof SymptomCheckinSchema>;
