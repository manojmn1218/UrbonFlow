import React, { useState, useEffect } from 'react';
import { X, Database, Server, Cpu, Map, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { API_ORIGIN, getHealthStatus, getDbStatus } from '../services/api';

export default function SystemDiagnosticsModal({ isOpen, onClose, initialHealth }) {
  const [health, setHealth] = useState(initialHealth);
  const [dbStatus, setDbStatus] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    const [h, d] = await Promise.all([getHealthStatus(), getDbStatus()]);
    if (h) setHealth(h);
    if (d) setDbStatus(d);
    setRefreshing(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    Promise.all([getHealthStatus(), getDbStatus()]).then(([h, d]) => {
      if (!active) return;
      if (h) setHealth(h);
      if (d) setDbStatus(d);
    });
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isBackendOk = health?.status === 'ok';
  const isModelOk = Boolean(health?.model_ready);
  const isSupaOk = Boolean(dbStatus?.connected ?? health?.supabase?.connected);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#05070B]/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-uf-card rounded-3xl border border-uf-border shadow-2xl overflow-hidden text-uf-ink"
      >
        <div className="px-5 py-4 noir-velvet rounded-t-3xl flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-uf-accent/15 border border-uf-accent/45 text-uf-accent">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-uf-chrome-ink">System &amp; Database Diagnostics</h3>
              <p className="text-[11px] font-mono text-uf-chrome-muted truncate max-w-[260px]">{API_ORIGIN}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="p-1.5 rounded-xl bg-uf-chrome-well hover:border-uf-accent/50 border border-uf-chrome-border text-uf-accent cursor-pointer disabled:opacity-50"
              title="Refresh diagnostics"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-uf-chrome-well text-uf-chrome-muted hover:text-uf-chrome-ink cursor-pointer"
              aria-label="Close diagnostics"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-3">
          {/* Status Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-2xl bg-uf-well border border-uf-border">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-uf-muted flex items-center gap-1">
                  <Server className="w-3 h-3 text-uf-accent" /> FastAPI Backend
                </span>
                {isBackendOk ? (
                  <CheckCircle2 className="w-4 h-4 text-uf-ok-ink" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-uf-accent" />
                )}
              </div>
              <p className="text-sm font-extrabold">{isBackendOk ? 'Online' : 'Offline / Waking'}</p>
              <p className="text-[10px] font-mono text-uf-muted mt-0.5">
                Env: {health?.environment || 'unknown'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-uf-well border border-uf-border">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-uf-muted flex items-center gap-1">
                  <Cpu className="w-3 h-3 text-uf-accent" /> PyTorch ST-GNN
                </span>
                {isModelOk ? (
                  <CheckCircle2 className="w-4 h-4 text-uf-ok-ink" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-uf-accent" />
                )}
              </div>
              <p className="text-sm font-extrabold">{isModelOk ? 'Weights Loaded' : 'Fallback Mode'}</p>
              <p className="text-[10px] font-mono text-uf-muted mt-0.5">8 Nodes • CPU Inference</p>
            </div>
          </div>

          {/* Supabase Section */}
          <div className="p-3.5 rounded-2xl bg-uf-well border border-uf-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-uf-ink flex items-center gap-1.5">
                <Database className="w-4 h-4 text-uf-accent" />
                Supabase PostgreSQL
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  isSupaOk
                    ? 'bg-uf-ok-bg/45 text-uf-ok-ink border-uf-ok-bdr/45'
                    : 'bg-uf-warn-bg/45 text-uf-accent border-uf-accent/30'
                }`}
              >
                {isSupaOk ? 'Connected' : dbStatus?.configured ? 'Unreachable' : 'Local CSV Fallback'}
              </span>
            </div>

            {isSupaOk && dbStatus?.tables ? (
              <div className="grid grid-cols-3 gap-2 text-center mt-2">
                <div className="p-2 rounded-xl bg-uf-card border border-uf-border">
                  <span className="text-[10px] text-uf-muted block">Corridors</span>
                  <span className="text-sm font-mono font-extrabold text-uf-ink">
                    {dbStatus.tables.corridors ?? '—'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-uf-card border border-uf-border">
                  <span className="text-[10px] text-uf-muted block">Sub-Locations</span>
                  <span className="text-sm font-mono font-extrabold text-uf-ink">
                    {dbStatus.tables.sub_locations ?? '—'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-uf-card border border-uf-border">
                  <span className="text-[10px] text-uf-muted block">Observations</span>
                  <span className="text-sm font-mono font-extrabold text-uf-ink">
                    {dbStatus.tables.traffic_observations?.toLocaleString() ?? '—'}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-uf-muted leading-relaxed">
                Set <code className="font-mono text-uf-ink bg-uf-card px-1 rounded border border-uf-border">SUPABASE_URL</code> and{' '}
                <code className="font-mono text-uf-ink bg-uf-card px-1 rounded border border-uf-border">SUPABASE_SERVICE_ROLE_KEY</code> in{' '}
                <code className="font-mono text-uf-ink">backend/.env</code> (or Render Env), run <code className="font-mono text-uf-ink">supabase/schema.sql</code>, and execute <code className="font-mono text-uf-ink">python backend/seed_supabase.py</code>.
              </p>
            )}
          </div>

          {/* Routing Engines */}
          <div className="p-3.5 rounded-2xl bg-uf-well border border-uf-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Map className="w-4 h-4 text-uf-accent shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-uf-ink block">Routing & Geocoding Engine</span>
                <span className="text-[10px] text-uf-muted block truncate">
                  {health?.routing_default || 'OpenStreetMap (Nominatim + OSRM) + ST-GNN'}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-uf-ok-bg/45 text-uf-ok-ink shrink-0">
              Zero-Key Ready
            </span>
          </div>
        </div>

        <div className="px-5 py-3 bg-uf-well border-t border-uf-border flex items-center justify-between text-[11px] text-uf-muted">
          <span>Press <strong>Esc</strong> to close</span>
          <span className="font-mono">Render Blueprint Ready</span>
        </div>
      </div>
    </div>
  );
}
