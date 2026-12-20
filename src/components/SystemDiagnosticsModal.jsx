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
      className="fixed inset-0 z-50 bg-[#111318]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-3xl border border-[#E6E6EA] shadow-2xl overflow-hidden text-[#111318]"
      >
        <div className="px-5 py-4 noir-velvet rounded-t-3xl flex items-center justify-between border-b border-[#C9A45C]/35">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#C9A45C]/20 border border-[#C9A45C]/45 text-[#DFBD74]">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif text-base font-bold text-[#FAFAFC]">System &amp; Database Diagnostics</h3>
              <p className="text-[11px] font-mono text-[#D4D4D8] truncate max-w-[260px]">{API_ORIGIN}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-[#C9A45C]/35 text-[#DFBD74] cursor-pointer disabled:opacity-50"
              title="Refresh diagnostics"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-white/15 text-[#D4D4D8] hover:text-white cursor-pointer"
              aria-label="Close diagnostics"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-3">
          {/* Status Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-2xl bg-[#F4F4F6] border border-[#E6E6EA]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525B] flex items-center gap-1">
                  <Server className="w-3 h-3 text-[#8A651D]" /> FastAPI Backend
                </span>
                {isBackendOk ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#8A651D]" />
                )}
              </div>
              <p className="text-sm font-extrabold">{isBackendOk ? 'Online' : 'Offline / Waking'}</p>
              <p className="text-[10px] font-mono text-[#52525B] mt-0.5">
                Env: {health?.environment || 'unknown'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-[#F4F4F6] border border-[#E6E6EA]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525B] flex items-center gap-1">
                  <Cpu className="w-3 h-3 text-[#8A651D]" /> PyTorch ST-GNN
                </span>
                {isModelOk ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#8A651D]" />
                )}
              </div>
              <p className="text-sm font-extrabold">{isModelOk ? 'Weights Loaded' : 'Fallback Mode'}</p>
              <p className="text-[10px] font-mono text-[#52525B] mt-0.5">8 Nodes • CPU Inference</p>
            </div>
          </div>

          {/* Supabase Section */}
          <div className="p-3.5 rounded-2xl bg-[#F4F4F6] border border-[#E6E6EA]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#111318] flex items-center gap-1.5">
                <Database className="w-4 h-4 text-[#8A651D]" />
                Supabase PostgreSQL
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  isSupaOk
                    ? 'bg-[#ECFDF5] text-[#166534] border-[#A7F3D0]'
                    : 'bg-[#FAF6EC] text-[#8A651D] border-[#E5D3A3]'
                }`}
              >
                {isSupaOk ? 'Connected' : dbStatus?.configured ? 'Unreachable' : 'Local CSV Fallback'}
              </span>
            </div>

            {isSupaOk && dbStatus?.tables ? (
              <div className="grid grid-cols-3 gap-2 text-center mt-2">
                <div className="p-2 rounded-xl bg-white border border-[#E6E6EA]">
                  <span className="text-[10px] text-[#52525B] block">Corridors</span>
                  <span className="text-sm font-mono font-extrabold text-[#111318]">
                    {dbStatus.tables.corridors ?? '—'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-white border border-[#E6E6EA]">
                  <span className="text-[10px] text-[#52525B] block">Sub-Locations</span>
                  <span className="text-sm font-mono font-extrabold text-[#111318]">
                    {dbStatus.tables.sub_locations ?? '—'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-white border border-[#E6E6EA]">
                  <span className="text-[10px] text-[#52525B] block">Observations</span>
                  <span className="text-sm font-mono font-extrabold text-[#111318]">
                    {dbStatus.tables.traffic_observations?.toLocaleString() ?? '—'}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-[#52525B] leading-relaxed">
                Set <code className="font-mono text-[#111318] bg-white px-1 rounded border border-[#E6E6EA]">SUPABASE_URL</code> and{' '}
                <code className="font-mono text-[#111318] bg-white px-1 rounded border border-[#E6E6EA]">SUPABASE_SERVICE_ROLE_KEY</code> in{' '}
                <code className="font-mono text-[#111318]">backend/.env</code> (or Render Env), run <code className="font-mono text-[#111318]">supabase/schema.sql</code>, and execute <code className="font-mono text-[#111318]">python backend/seed_supabase.py</code>.
              </p>
            )}
          </div>

          {/* Routing Engines */}
          <div className="p-3.5 rounded-2xl bg-[#F4F4F6] border border-[#E6E6EA] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Map className="w-4 h-4 text-[#8A651D] shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-[#111318] block">Routing & Geocoding Engine</span>
                <span className="text-[10px] text-[#52525B] block truncate">
                  {health?.routing_default || 'OpenStreetMap (Nominatim + OSRM) + ST-GNN'}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#166534] shrink-0">
              Zero-Key Ready
            </span>
          </div>
        </div>

        <div className="px-5 py-3 bg-[#F4F4F6] border-t border-[#E6E6EA] flex items-center justify-between text-[11px] text-[#52525B]">
          <span>Press <strong>Esc</strong> to close</span>
          <span className="font-mono">Render Blueprint Ready</span>
        </div>
      </div>
    </div>
  );
}
