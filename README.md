# Nikshay Saathi — TB Medication Adherence Platform

**IBM SkillsBuild x AICTE x CSRBOX Internship Capstone Project**
Track: AI Automation & Intelligent Solutions

## Overview

Nikshay Saathi is an automated tuberculosis (TB) medication adherence system built for community health workers (ASHA workers) in rural India. TB treatment lasts 6–24 months, and in-person patient visits — once the primary way to check adherence — have dropped sharply due to funding and staffing constraints. This leaves a dangerous gap where patients quietly stop taking medication, risking relapse and drug-resistant TB.

Nikshay Saathi closes that gap by automating the daily "did you take your medicine?" check-in via WhatsApp/SMS, using an AI-driven risk engine to flag which patients actually need a visit — so a health worker's limited time goes to the patients who need it most.

## The Problem

- TB treatment requires strict daily adherence for 6+ months.
- Health worker visit frequency has dropped from ~2x/month to ~1x every 3 months.
- In that gap, patients miss doses, feel "cured" early, or forget — increasing the risk of drug-resistant TB.
- Health workers have no way to know who's at risk without visiting everyone equally.

## The Solution

An automated, AI-assisted adherence pipeline with three components:

### 1. Automated Reminder & Adherence Engine
- A scheduled job (cron) automatically messages every active patient via WhatsApp (SMS fallback) at set times daily.
- Patient replies (e.g. "DONE" or "1") are received via a Twilio webhook and logged automatically.
- A risk engine recalculates each patient's status (Green / Yellow / Red) based on adherence history and missed doses — no manual review required.
- Missed doses or severe symptoms automatically generate an **escalation** for the health worker to act on.

### 2. AI Q&A Assistant
- Patients can text questions about their treatment (diet, side effects, general TB education).
- Powered by an LLM (Grok API) with a TB knowledge base for context.
- Strict guardrails ensure the AI never diagnoses, prescribes, or advises stopping/changing medication — these queries are refused and redirected to the patient's health worker.

### 3. Health Worker Dashboard
- A web dashboard shows a prioritized patient list based on risk level.
- Includes patient detail views (adherence history, compliance matrix), an open escalation queue, and reporting.
- Built for quick scanning on tablets in clinical settings.

## How This Meets the Internship Requirement

| Requirement | Implementation |
|---|---|
| Automated workflow | Cron-based reminder engine + Twilio webhook-driven adherence logging |
| AI model integration | Grok LLM for patient Q&A with retrieval-augmented context |
| API integration | Twilio (WhatsApp/SMS), Grok API |
| Decision-making / decision support | Automated risk classification (Green/Yellow/Red) and escalation generation |

## Tech Stack

**Frontend:** React 18, Vite, Tailwind CSS, TanStack Query, Zustand, Recharts
**Backend:** Node.js, Express, PostgreSQL, Drizzle ORM, node-cron
**Integrations:** Twilio (WhatsApp/SMS), Grok API (LLM)
**Auth:** JWT-based authentication

## Project Structure

```
nikshay-saathi/
├── apps/
│   ├── api/          # Express backend — routes, services, cron jobs
│   └── web/           # React frontend — dashboard, patient views, simulator
├── packages/
│   ├── db/             # Drizzle schema & migrations
│   └── shared-types/   # Shared TypeScript types across apps
```

## Key Features

- **Automated daily reminders** — no manual intervention required once a patient is enrolled
- **Risk-based prioritization** — health workers see who needs attention first, not a flat list
- **AI-guarded Q&A** — patients get real answers without risk of unsafe medical advice
- **Escalation queue** — missed doses/symptoms auto-generate actionable alerts
- **Interactive Simulator** — demonstrates the full patient-bot-dashboard loop for testing/demo purposes without needing live WhatsApp access
- **Adherence reporting** — exportable metrics for program tracking

## Running Locally

```bash
# Install dependencies
npm install

# Start the backend
npm run dev:api

# Start the frontend (separate terminal)
npm run dev:web
```

Environment variables required (see `.env.example`):
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
- `GROK_API_KEY` (or `OPENAI_API_KEY` if using an OpenAI-compatible provider)
- Database connection string

## Future Roadmap

This capstone implements the core adherence and automation loop. Planned enhancements beyond the current scope:

**Technical Hardening**
- Move from Twilio's WhatsApp Sandbox to a verified WhatsApp Business API number, removing the current opt-in join-code requirement so any enrolled patient can receive messages directly.
- Add SMS fallback retry logic for failed WhatsApp deliveries (e.g. no signal, phone off).
- Full role-based access control separating Field Health Worker and District TB Officer views.

**Product Depth**
- Expand beyond TB to support other chronic condition adherence programs (diabetes, hypertension), using the existing `condition` and `treatment_duration_days` fields already built into the schema.
- Voice-note support for low-literacy patients to reply without typing.
- Optional caregiver/family notifications when a patient's risk status turns Red.
- Direct API integration with India's national Ni-kshay TB portal, replacing manual CSV export.

**AI & Automation**
- Predictive risk modeling — flag patients likely to disengage *before* they miss a dose, using historical adherence patterns rather than reacting after the fact.
- Smarter escalation routing based on health worker caseload and location, instead of a flat alert queue.
- Sentiment-aware Q&A that can detect signs of distress or disengagement in patient messages and proactively escalate.

**Scale**
- Additional regional language support beyond English and Kannada.
- Aggregate, anonymized analytics dashboard for district/state-level policymakers to inform resource allocation.

## Disclaimer

This software is an adherence analytics and outreach tool. It does not provide medical diagnosis, treatment, or prescriptions. For any medical concern, patients are directed to contact their assigned health worker or public health center.

## Acknowledgements

Built as part of the **IBM SkillsBuild Academic Internship** in partnership with **AICTE** and **CSRBOX**, under the AI Automation & Intelligent Solutions track.
