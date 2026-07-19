import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import RiskCounters from '../components/dashboard/RiskCounters';
import PatientCard from '../components/dashboard/PatientCard';
import AdherenceTrend from '../components/dashboard/AdherenceTrend';
import { RefreshCw, Users, AlertTriangle, ArrowUpRight, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../hooks/useAuthStore';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const { data: dashboardData, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await apiClient.get('/dashboard');
      return res.data;
    },
    refetchInterval: 30_000,
  });

  const stats = dashboardData?.stats ?? { total: 0, red: 0, yellow: 0, green: 0 };
  const priorityPatients = dashboardData?.priorityPatients ?? [];
  const adherenceTrend = dashboardData?.adherenceTrend ?? [];

  return (
    <div className="space-y-8 page-enter">

      {/* ── Page Header ── */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-border">
        <div>
          <h1 className="text-white" style={{ fontSize: '2rem', letterSpacing: '0.06em' }}>DASHBOARD</h1>
          <p className="font-mono text-[0.875rem] mt-1.5 flex items-center gap-2 whitespace-nowrap overflow-hidden" style={{ color: 'var(--muted)' }}>
            <span className="live-dot" />
            <span style={{ color: 'var(--pale)' }}>{user?.region ?? 'Regional'} Adherence Overview</span>
            <span style={{ opacity: 0.35 }}>·</span>
            <span style={{ color: 'var(--coral)' }}>Real-Time Engine</span>
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <button
            id="dashboard-refresh"
            onClick={() => refetch()}
            disabled={isFetching}
            className="btn-ghost flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
            {isFetching ? 'Syncing...' : 'Sync'}
          </button>
          <button
            id="dashboard-enroll"
            onClick={() => navigate('/patients/new')}
            className="btn-primary flex items-center gap-2"
          >
            <Users size={13} />
            Enroll Patient
          </button>
        </div>
      </div>

      {/* ── Advisory Banner ── */}
      <div
        className="flex items-center justify-between px-4 py-3 gap-4"
        style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.18)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangle size={13} style={{ color: 'var(--risk-red)', flexShrink: 0 }} className="animate-pulse" />
          <span className="font-mono text-[0.8125rem] whitespace-nowrap overflow-hidden text-ellipsis" style={{ color: 'rgba(239,68,68,0.85)' }}>
            ADVISORY — Red alerts require immediate clinical contact and visit logs.
          </span>
        </div>
        <button
          onClick={() => navigate('/escalations')}
          className="hidden sm:flex items-center gap-1 font-mono text-[0.75rem] uppercase tracking-wider flex-shrink-0 transition-colors"
          style={{ color: 'var(--risk-red)' }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '0.7')}
          onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
        >
          Manage Alerts <ArrowUpRight size={11} />
        </button>
      </div>

      {/* ── Risk Counters ── */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="border border-border h-[130px] skeleton" style={{ background: 'var(--charcoal)' }} />
          ))}
        </div>
      ) : (
        <RiskCounters stats={stats} />
      )}

      {/* ── Main Layout ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Priority Queue — 2 cols */}
        <div className="xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <div
                className="w-6 h-6 flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}
              >
                <AlertTriangle size={12} style={{ color: 'var(--risk-red)' }} />
              </div>
              <h4 style={{ color: 'var(--white)', fontSize: '0.8125rem' }}>Priority Attention Queue</h4>
            </div>
            <span className="font-mono text-[0.6875rem] uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
              {priorityPatients.length} flagged
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="border border-border h-20 skeleton" style={{ background: 'var(--charcoal)' }} />
              ))}
            </div>
          ) : priorityPatients.length === 0 ? (
            <div
              className="p-12 text-center space-y-3"
              style={{ background: 'var(--charcoal)', border: '1px solid rgba(52,211,153,0.15)' }}
            >
              <div
                className="inline-flex items-center justify-center w-10 h-10 mx-auto mb-2"
                style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.3)' }}
              >
                <span className="font-mono font-bold text-base" style={{ color: 'var(--risk-green)' }}>✓</span>
              </div>
              <p className="font-mono text-sm font-semibold text-white uppercase tracking-wider">All Patients Stable</p>
              <p className="font-mono text-[0.8125rem] uppercase tracking-wider leading-relaxed" style={{ color: 'var(--muted)' }}>
                Adherence signals within target thresholds.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {priorityPatients.map((patient: any) => (
                <PatientCard key={patient.id} patient={patient} />
              ))}
            </div>
          )}
        </div>

        {/* Trend Chart — 1 col */}
        <div className="xl:col-span-1 space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <div
              className="w-6 h-6 flex items-center justify-center flex-shrink-0"
              style={{ background: 'var(--coral-dim)', border: '1px solid rgba(255,107,74,0.25)' }}
            >
              <TrendingUp size={12} style={{ color: 'var(--coral)' }} />
            </div>
            <h4 style={{ color: 'var(--white)', fontSize: '0.8125rem' }}>7-Day Trend</h4>
          </div>
          {isLoading ? (
            <div className="border border-border h-72 skeleton" style={{ background: 'var(--charcoal)' }} />
          ) : (
            <AdherenceTrend data={adherenceTrend} />
          )}
        </div>

      </div>

      {/* ── Footer Diagnostics ── */}
      <div className="flex items-center justify-between border-t border-border pt-4 mt-2">
        <div className="flex items-center gap-2">
          <div className="live-dot" />
          <p className="font-mono text-[0.6875rem] uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
            Ni-Kshay API Stable · 30s refresh
          </p>
        </div>
        <p className="font-mono text-[0.6875rem] uppercase tracking-wider hidden sm:block" style={{ color: 'var(--muted)', opacity: 0.5 }}>
          Last sync: {new Date().toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}
