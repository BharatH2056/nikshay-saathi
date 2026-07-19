import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import RiskBadge from '../components/shared/RiskBadge';
import { useAuthStore } from '../hooks/useAuthStore';
import { Search, UserPlus, X, ChevronRight, Phone, Globe, Calendar, Hash, ClipboardList, Layers } from 'lucide-react';

interface PatientsPageProps {
  showNew?: boolean;
}

const REGIMENS = ['2HRZE/4HR', '2HRZE/4HRE', '9H', 'B-Pal'];
const LANGUAGES = ['en', 'kn'] as const;
const LANG_LABELS: Record<string, string> = { en: 'English', kn: 'Kannada (ka)' };
const LANG_TO_BACKEND: Record<string, string> = { en: 'en', kn: 'ka' };
const REGIMEN_TO_BACKEND = (_: string) => 'standard_6mo_dots';

function normalizePhone(raw: string): string {
  const clean = raw.trim();
  if (clean.startsWith('+91')) {
    const digits = clean.substring(3).replace(/\D/g, '');
    return `+91${digits}`;
  }
  const digits = clean.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return clean;
}

export default function PatientsPage({ showNew = false }: PatientsPageProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [showForm, setShowForm] = useState(showNew);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');

  const [form, setForm] = useState({
    fullName: '', phone: '', language: 'en',
    treatmentStartDate: '', regimenType: '2HRZE/4HR',
    assignedHWId: '', nikshayId: '', channelPref: 'sms',
    condition: 'TB', treatmentDurationDays: 180
  });

  const { data: patients = [], isLoading } = useQuery({
    queryKey: ['patients'],
    queryFn: async () => (await apiClient.get('/patients')).data,
  });

  const { data: workers = [] } = useQuery({
    queryKey: ['workers'],
    queryFn: async () => {
      try {
        const res = await apiClient.get('/auth/workers');
        return res.data;
      } catch { return []; }
    },
  });

  const enrollMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const payload = {
        full_name: data.fullName.trim(),
        phone: normalizePhone(data.phone),
        language: LANG_TO_BACKEND[data.language] ?? 'en',
        condition: data.condition,
        regimen_type: REGIMEN_TO_BACKEND(data.regimenType),
        treatment_start: data.treatmentStartDate,
        treatment_duration_days: Number(data.treatmentDurationDays),
        channel_pref: data.channelPref || 'sms',
        health_worker_id: data.assignedHWId || user?.id || '11111111-1111-1111-1111-111111111111',
      };
      const res = await apiClient.post('/patients', payload);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setShowForm(false);
      setForm({ fullName: '', phone: '', language: 'en', treatmentStartDate: '', regimenType: '2HRZE/4HR', assignedHWId: '', nikshayId: '', channelPref: 'sms', condition: 'TB', treatmentDurationDays: 180 });
      const patientId = data?.id ?? data?.patient?.id;
      if (patientId) navigate(`/patients/${patientId}`);
    }
  });

  const filtered = patients
    .filter((p: any) => riskFilter === 'all' || p.riskLevel === riskFilter)
    .filter((p: any) =>
      !search ||
      p.fullName.toLowerCase().includes(search.toLowerCase()) ||
      p.phone.includes(search) ||
      (p.nikshayId || '').toLowerCase().includes(search.toLowerCase())
    );

  const RISK_FILTERS = [
    { key: 'all',    label: 'All' },
    { key: 'red',    label: 'Critical' },
    { key: 'yellow', label: 'Warning' },
    { key: 'green',  label: 'Stable' },
  ];

  return (
    <div className="space-y-8 page-enter">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-border">
        <div>
          <h1 className="text-white" style={{ fontSize: '2rem', letterSpacing: '0.06em' }}>PATIENT ROSTER</h1>
          <p className="font-mono text-[0.875rem] mt-1.5" style={{ color: 'var(--muted)' }}>
            {patients.length} Enrolled TB Cases · Active Cohort Panel
          </p>
        </div>
        <button
          id="patients-enroll-btn"
          onClick={() => setShowForm(true)}
          className="btn-primary flex items-center gap-2 flex-shrink-0"
        >
          <UserPlus size={14} /> Enroll New Patient
        </button>
      </div>

      {/* Enrollment Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark/90 backdrop-blur-md">
          <div
            className="w-full max-w-lg relative overflow-hidden"
            style={{ background: 'var(--charcoal)', border: '1px solid var(--border)' }}
          >
            {/* Coral top line */}
            <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'var(--coral)' }} />

            <div className="flex items-center justify-between p-6 border-b border-border">
              <div className="flex items-center gap-2">
                <ClipboardList size={15} style={{ color: 'var(--coral)' }} />
                <h3 style={{ color: 'var(--coral)', fontSize: '0.9375rem' }}>New Patient Registration</h3>
              </div>
              <button onClick={() => setShowForm(false)} style={{ color: 'var(--muted)' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--white)')}
                onMouseLeave={e => (e.currentTarget.style.color = 'var(--muted)')}
              >
                <X size={18} />
              </button>
            </div>

            <form
              className="p-6 space-y-4 max-h-[75vh] overflow-y-auto"
              onSubmit={(e) => { e.preventDefault(); enrollMutation.mutate(form); }}
            >
              <div className="space-y-1.5">
                <label className="field-label">Full Name</label>
                <input type="text" placeholder="e.g., Ramesh Kumar" value={form.fullName}
                  onChange={(e) => setForm(prev => ({ ...prev, fullName: e.target.value }))} required />
              </div>

              <div className="space-y-1.5">
                <label className="field-label"><Phone size={9} /> Phone Number</label>
                <input type="tel" placeholder="9876543210 or +919876543210" value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))} required />
                <p className="font-mono text-[0.6875rem]" style={{ color: 'var(--muted)' }}>
                  10-digit number — +91 added automatically
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="field-label">Disease/Condition</label>
                <input type="text" placeholder="e.g., TB, HIV, Asthma" value={form.condition}
                  onChange={(e) => setForm(prev => ({ ...prev, condition: e.target.value }))} required />
              </div>

              <div className="space-y-1.5">
                <label className="field-label"><Calendar size={9} /> Treatment Start Date</label>
                <input type="date" value={form.treatmentStartDate}
                  onChange={(e) => setForm(prev => ({ ...prev, treatmentStartDate: e.target.value }))} required />
              </div>

              <div className="space-y-1.5">
                <label className="field-label">Treatment Duration (days)</label>
                <input type="number" min="1" value={form.treatmentDurationDays}
                  onChange={(e) => setForm(prev => ({ ...prev, treatmentDurationDays: parseInt(e.target.value) || 0 }))} required />
              </div>

              <div className="space-y-1.5">
                <label className="field-label"><Hash size={9} /> Nikshay ID (optional)</label>
                <input type="text" placeholder="e.g., KA-12345" value={form.nikshayId}
                  onChange={(e) => setForm(prev => ({ ...prev, nikshayId: e.target.value }))} />
              </div>

              <div className="space-y-1.5">
                <label className="field-label"><Globe size={9} /> Language</label>
                <select value={form.language} onChange={(e) => setForm(prev => ({ ...prev, language: e.target.value }))}>
                  {LANGUAGES.map(l => <option key={l} value={l}>{LANG_LABELS[l]}</option>)}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="field-label"><Layers size={9} /> Regimen Type</label>
                <select value={form.regimenType} onChange={(e) => setForm(prev => ({ ...prev, regimenType: e.target.value }))}>
                  {REGIMENS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              {workers.length > 0 && (
                <div className="space-y-1.5">
                  <label className="field-label">Assign Health Worker</label>
                  <select value={form.assignedHWId} onChange={(e) => setForm(prev => ({ ...prev, assignedHWId: e.target.value }))}>
                    <option value="">-- Self Assign --</option>
                    {workers.map((w: any) => (
                      <option key={w.id} value={w.id}>{w.fullName} ({w.region})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="field-label">Notification Channel</label>
                <select value={form.channelPref} onChange={(e) => setForm(prev => ({ ...prev, channelPref: e.target.value }))}>
                  <option value="sms">SMS</option>
                  <option value="whatsapp">WhatsApp</option>
                </select>
              </div>

              {enrollMutation.error && (() => {
                const errData = (enrollMutation.error as any)?.response?.data;
                const zodErrors: Array<{ message: string; path: string[] }> = errData?.errors ?? [];
                const genericMsg: string = errData?.error ?? 'Enrollment failed';
                return (
                  <div className="p-3 font-mono text-[0.8125rem] space-y-1"
                    style={{ border: '1px solid rgba(239,68,68,0.35)', background: 'rgba(239,68,68,0.07)', color: 'var(--risk-red)' }}>
                    {zodErrors.length > 0
                      ? zodErrors.map((e, i) => <p key={i}>⚠ <strong>{e.path.join('.')}</strong>: {e.message}</p>)
                      : <p>⚠ {genericMsg}</p>
                    }
                  </div>
                );
              })()}

              <div className="flex gap-3 pt-4 border-t border-border mt-6">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 btn-ghost py-3 justify-center">
                  Cancel
                </button>
                <button type="submit" disabled={enrollMutation.isPending} className="flex-1 btn-primary py-3 justify-center">
                  {enrollMutation.isPending ? 'Enrolling...' : 'Enroll Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search + Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-grow">
          <Search size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
          <input
            id="patients-search"
            type="text"
            placeholder="Search by name, phone, or Nikshay ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4"
          />
        </div>
        <div className="flex gap-1.5 flex-shrink-0">
          {RISK_FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setRiskFilter(key)}
              className="px-4 py-2 font-mono text-[0.75rem] uppercase tracking-widest transition-all duration-200"
              style={{
                border: `1px solid ${riskFilter === key ? 'var(--coral)' : 'var(--border)'}`,
                background: riskFilter === key ? 'var(--coral-dim)' : 'transparent',
                color: riskFilter === key ? 'var(--coral)' : 'var(--muted)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Patient Table */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="border border-border h-16 skeleton" style={{ background: 'var(--charcoal)' }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center space-y-3" style={{ background: 'var(--charcoal)', border: '1px solid var(--border)' }}>
          <div className="inline-flex items-center justify-center w-10 h-10 mx-auto mb-2"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <Search size={18} style={{ color: 'var(--muted)' }} />
          </div>
          <p className="font-mono text-sm font-semibold text-white uppercase tracking-wider">No Patient Records</p>
          <p className="font-mono text-[0.8125rem] uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
            {search || riskFilter !== 'all' ? 'Adjust search filters' : 'Begin enrollment flow'}
          </p>
        </div>
      ) : (
        <div className="border border-border overflow-x-auto" style={{ background: 'var(--charcoal)' }}>
          <table className="w-full border-collapse text-left min-w-[700px]">
            <thead>
              <tr className="border-b border-border" style={{ background: 'rgba(0,0,0,0.3)' }}>
                {['Patient', 'Contact', 'Language', 'Risk', 'Streak', 'Regimen', ''].map((h, i) => (
                  <th key={i} className="p-3 font-mono text-[0.6875rem] uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((patient: any) => {
                const isRed    = patient.riskLevel === 'red';
                const isYellow = patient.riskLevel === 'yellow';
                const leftColor = isRed ? 'var(--risk-red)' : isYellow ? 'var(--risk-yellow)' : 'var(--risk-green)';
                return (
                  <tr
                    key={patient.id}
                    id={`patient-row-${patient.id}`}
                    onClick={() => navigate(`/patients/${patient.id}`)}
                    className="table-row cursor-pointer group"
                    style={{ borderLeft: `3px solid ${leftColor}` }}
                  >
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 flex items-center justify-center font-mono font-bold text-sm flex-shrink-0"
                          style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: leftColor }}
                        >
                          {patient.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-mono text-[0.9375rem] text-white font-medium group-hover:text-coral transition-colors" style={{ lineHeight: 1.3 }}>
                            {patient.fullName}
                          </p>
                          <p className="font-mono text-[0.6875rem]" style={{ color: 'var(--muted)' }}>
                            {patient.nikshayId || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5 font-mono text-[0.875rem]" style={{ color: 'var(--pale)' }}>
                        <Phone size={10} style={{ color: 'var(--muted)' }} />
                        {patient.phone}
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="font-mono text-[0.75rem] uppercase tracking-wider" style={{ color: 'var(--pale)' }}>
                        {patient.language}
                      </span>
                    </td>
                    <td className="p-3">
                      <RiskBadge level={patient.riskLevel} />
                    </td>
                    <td className="p-3">
                      <span className="font-mono text-[0.875rem] font-semibold" style={{ color: 'var(--risk-green)' }}>
                        {patient.currentStreak}d
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="font-mono text-[0.8125rem]" style={{ color: 'var(--pale)' }}>
                        {patient.regimenType}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <ChevronRight size={14} className="inline transition-all duration-200 group-hover:translate-x-1"
                        style={{ color: 'var(--muted)' }} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-right" style={{ color: 'var(--muted)' }}>
        Showing {filtered.length} of {patients.length} enrolled patients
      </p>
    </div>
  );
}
