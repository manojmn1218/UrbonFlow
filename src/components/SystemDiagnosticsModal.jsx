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
      className="fixed inset-0 z-50 bg-[#231E1A]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-3xl border border-[#E8E2D9] shadow-2xl overflow-hidden text-[#231E1A]"
      >
        <div className="px-5 py-4 bg-[#FAF8F5] border-b border-[#E8E2D9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white border border-[#E8E2D9] text-[#A86032]">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold">System & Database Diagnostics</h3>
              <p className="text-[11px] font-mono text-[#64564B] truncate max-w-[260px]">{API_ORIGIN}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="p-1.5 rounded-xl bg-white hover:bg-[#F3EFE9] border border-[#E8E2D9] text-[#4C4138] cursor-pointer disabled:opacity-50"
              title="Refresh diagnostics"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#A86032]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-[#E8E2D9]/60 text-[#4C4138] cursor-pointer"
              aria-label="Close diagnostics"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-3">
          {/* Status Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D9]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C5047] flex items-center gap-1">
                  <Server className="w-3 h-3 text-[#A86032]" /> FastAPI Backend
                </span>
                {isBackendOk ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2D6A4F]" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#A86032]" />
                )}
              </div>
              <p className="text-sm font-extrabold">{isBackendOk ? 'Online' : 'Offline / Waking'}</p>
              <p className="text-[10px] font-mono text-[#64564B] mt-0.5">
                Env: {health?.environment || 'unknown'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D9]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C5047] flex items-center gap-1">
                  <Cpu className="w-3 h-3 text-[#A86032]" /> PyTorch ST-GNN
                </span>
                {isModelOk ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2D6A4F]" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#A86032]" />
                )}
              </div>
              <p className="text-sm font-extrabold">{isModelOk ? 'Weights Loaded' : 'Fallback Mode'}</p>
              <p className="text-[10px] font-mono text-[#64564B] mt-0.5">8 Nodes • CPU Inference</p>
            </div>
          </div>

          {/* Supabase Section */}
          <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D9]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#231E1A] flex items-center gap-1.5">
                <Database className="w-4 h-4 text-[#A86032]" />
                Supabase PostgreSQL
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  isSupaOk
                    ? 'bg-[#EAF2EC] text-[#1E5631] border-[#C4DFC8]'
                    : 'bg-[#FDF2E9] text-[#8E4F28] border-[#E8D5C3]'
                }`}
              >
                {isSupaOk ? 'Connected' : dbStatus?.configured ? 'Unreachable' : 'Local CSV Fallback'}
              </span>
            </div>

            {isSupaOk && dbStatus?.tables ? (
              <div className="grid grid-cols-3 gap-2 text-center mt-2">
                <div className="p-2 rounded-xl bg-white border border-[#E8E2D9]">
                  <span className="text-[10px] text-[#64564B] block">Corridors</span>
                  <span className="text-sm font-mono font-extrabold text-[#231E1A]">
                    {dbStatus.tables.corridors ?? '—'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-white border border-[#E8E2D9]">
                  <span className="text-[10px] text-[#64564B] block">Sub-Locations</span>
                  <span className="text-sm font-mono font-extrabold text-[#231E1A]">
                    {dbStatus.tables.sub_locations ?? '—'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-white border border-[#E8E2D9]">
                  <span className="text-[10px] text-[#64564B] block">Observations</span>
                  <span className="text-sm font-mono font-extrabold text-[#231E1A]">
                    {dbStatus.tables.traffic_observations?.toLocaleString() ?? '—'}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-[#64564B] leading-relaxed">
                Set <code className="font-mono text-[#231E1A] bg-white px-1 rounded border border-[#E8E2D9]">SUPABASE_URL</code> and{' '}
                <code className="font-mono text-[#231E1A] bg-white px-1 rounded border border-[#E8E2D9]">SUPABASE_SERVICE_ROLE_KEY</code> in{' '}
                <code className="font-mono text-[#231E1A]">backend/.env</code> (or Render Env), run <code className="font-mono text-[#231E1A]">supabase/schema.sql</code>, and execute <code className="font-mono text-[#231E1A]">python backend/seed_supabase.py</code>.
              </p>
            )}
          </div>

          {/* Routing Engines */}
          <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D9] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Map className="w-4 h-4 text-[#A86032] shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-[#231E1A] block">Routing & Geocoding Engine</span>
                <span className="text-[10px] text-[#64564B] block truncate">
                  {health?.routing_default || 'OpenStreetMap (Nominatim + OSRM) + ST-GNN'}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#EAF2EC] text-[#1E5631] shrink-0">
              Zero-Key Ready
            </span>
          </div>
        </div>

        <div className="px-5 py-3 bg-[#FAF8F5] border-t border-[#E8E2D9] flex items-center justify-between text-[11px] text-[#64564B]">
          <span>Press <strong>Esc</strong> to close</span>
          <span className="font-mono">Render Blueprint Ready</span>
        </div>
      </div>
    </div>
  );
}
