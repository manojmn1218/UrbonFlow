import React, { useState, useEffect, useMemo } from 'react';
import {
  Database,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  CloudRain,
  AlertTriangle,
  Loader2,
  Filter,
} from 'lucide-react';
import { getObservations } from '../services/api';
import { TRAINED_LOCATIONS } from '../services/trainedLocations';

const PAGE_SIZE = 20;

const WEATHER_OPTIONS = [
  { id: 'all', label: 'All Weather' },
  { id: 'clear', label: 'Clear' },
  { id: 'cloudy', label: 'Cloudy' },
  { id: 'light_rain', label: 'Light Rain' },
  { id: 'heavy_rain', label: 'Heavy Rain' },
];

function getWeatherLabel(sev) {
  if (sev >= 0.9) return { label: 'Heavy Rain', cls: 'bg-[#F9ECEE] text-[#8B1E2E] border-[#E6C2C8]' };
  if (sev >= 0.5) return { label: 'Light Rain', cls: 'bg-[#F8F3E6] text-[#7C5C22] border-[#E2D4B0]' };
  if (sev >= 0.2) return { label: 'Cloudy', cls: 'bg-[#F4F1EA] text-[#35443E] border-[#E2DDD2]' };
  return { label: 'Clear', cls: 'bg-[#E8F3EE] text-[#144A35] border-[#BDD9CC]' };
}

export default function HistoricalDataExplorer() {
  const [area, setArea] = useState('ALL');
  const [weather, setWeather] = useState('all');
  const [incidentOnly, setIncidentOnly] = useState(false);
  const [offset, setOffset] = useState(0);
  const [sortBy, setSortBy] = useState({ key: 'timestamp', dir: 'desc' });
  const [data, setData] = useState({ source: 'loading', total: 0, rows: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const res = await getObservations(area, PAGE_SIZE, offset, weather, incidentOnly);
      if (active) {
        setData(res || { source: 'offline', total: 0, rows: [] });
        setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [area, offset, weather, incidentOnly]);

  const sortedRows = useMemo(() => {
    const rows = [...(data.rows || [])];
    rows.sort((a, b) => {
      const av = a[sortBy.key];
      const bv = b[sortBy.key];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortBy.dir === 'asc' ? av - bv : bv - av;
      }
      return sortBy.dir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return rows;
  }, [data.rows, sortBy]);

  const toggleSort = (key) => {
    setSortBy((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc',
    }));
  };

  const handleExportCsv = () => {
    if (!sortedRows.length) return;
    const headers = [
      'timestamp',
      'area',
      'volume_15m',
      'speed_kmph',
      'target_volume_next_15m',
      'target_speed_next_15m',
      'weather_sev',
      'incident_flag',
      'data_status',
    ];
    const csvEscape = (v) => {
      const s = String(v ?? '');
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      headers.join(','),
      ...sortedRows.map((row) => headers.map((h) => csvEscape(row[h])).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `urbanflow_${area.toLowerCase()}_observations.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const total = data.total || 0;
  const pageStart = total === 0 ? 0 : offset + 1;
  const pageEnd = Math.min(total, offset + sortedRows.length);
  const hasPrev = offset > 0;
  const hasNext = offset + PAGE_SIZE < total;

  return (
    <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E2DDD2] shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 mb-3 border-b border-[#E2DDD2]/60">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#F4F1EA] text-[#7C5C22] border border-[#E2DDD2] shrink-0">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-[#121C18]">
                Historical Traffic Observations Explorer
              </h3>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  data.source === 'supabase'
                    ? 'bg-[#E8F3EE] text-[#144A35] border-[#BDD9CC]'
                    : 'bg-[#F4F1EA] text-[#4A5A53] border-[#E2DDD2]'
                }`}
              >
                {data.source === 'supabase'
                  ? 'Supabase Live'
                  : data.source === 'local_csv'
                    ? 'Local CSV Dataset'
                    : 'Offline'}
              </span>
            </div>
            <p className="text-[11px] text-[#4A5A53]">
              Query, filter, sort, and export from {total.toLocaleString()} unified 8-corridor records (2023–2026)
            </p>
          </div>
        </div>

        {/* Filters & Export */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#F4F1EA] border border-[#E2DDD2] rounded-xl px-2 py-1">
            <Filter className="w-3.5 h-3.5 text-[#4A5A53]" />
            <select
              aria-label="Filter by corridor"
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                setOffset(0);
              }}
              className="bg-transparent text-xs font-semibold text-[#121C18] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Corridors (8)</option>
              {TRAINED_LOCATIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-[#F4F1EA] border border-[#E2DDD2] rounded-xl px-2 py-1">
            <CloudRain className="w-3.5 h-3.5 text-[#4A5A53]" />
            <select
              aria-label="Filter by weather condition"
              value={weather}
              onChange={(e) => {
                setWeather(e.target.value);
                setOffset(0);
              }}
              className="bg-transparent text-xs font-semibold text-[#121C18] focus:outline-none cursor-pointer"
            >
              {WEATHER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setIncidentOnly((prev) => !prev);
              setOffset(0);
            }}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
              incidentOnly
                ? 'bg-[#F9ECEE] border-[#E6C2C8] text-[#8B1E2E]'
                : 'bg-[#F4F1EA] border-[#E2DDD2] text-[#35443E] hover:bg-white'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Incidents Only</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!sortedRows.length}
            className="px-3 py-1.5 rounded-xl bg-[#102820] hover:bg-[#121C18] text-white text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E2DDD2]/80">
        <table className="w-full text-left text-xs min-w-[680px]">
          <thead className="bg-[#F4F1EA] border-b border-[#E2DDD2] text-[10px] font-bold uppercase tracking-wider text-[#4A5A53]">
            <tr>
              {[
                { key: 'timestamp', label: 'Timestamp' },
                { key: 'area', label: 'Corridor' },
                { key: 'volume_15m', label: 'Vol / 15m' },
                { key: 'speed_kmph', label: 'Speed' },
                { key: 'target_speed_next_15m', label: 'Next 15m Speed' },
                { key: 'weather_sev', label: 'Weather' },
                { key: 'incident_flag', label: 'Incident' },
              ].map((col) => (
                <th key={col.key} className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className="inline-flex items-center gap-1 hover:text-[#121C18] cursor-pointer"
                  >
                    <span>{col.label}</span>
                    <ArrowUpDown className={`w-3 h-3 ${sortBy.key === col.key ? 'text-[#7C5C22]' : 'opacity-50'}`} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DDD2]/50 font-mono text-[11px] bg-white">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#4A5A53] font-sans">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1.5 text-[#7C5C22]" />
                  Loading historical traffic records...
                </td>
              </tr>
            ) : sortedRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#4A5A53] font-sans">
                  No observations match your current filters. Try clearing Weather or Incidents Only.
                </td>
              </tr>
            ) : (
              sortedRows.map((row, idx) => {
                const w = getWeatherLabel(row.weather_sev || 0);
                const hasIncident = (row.incident_flag || 0) >= 0.5;
                return (
                  <tr key={`${row.timestamp}-${row.area}-${idx}`} className="hover:bg-[#F4F1EA]/70 transition-colors">
                    <td className="px-3 py-2 text-[#35443E] whitespace-nowrap">{String(row.timestamp).replace('T', ' ').slice(0, 16)}</td>
                    <td className="px-3 py-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#E8F3EE] text-[#144A35] font-bold text-[10px]">
                        {row.area}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-[#121C18] font-semibold">{Math.round(row.volume_15m)}</td>
                    <td className="px-3 py-2 text-[#121C18] font-bold">{Number(row.speed_kmph).toFixed(1)} km/h</td>
                    <td className="px-3 py-2 text-[#1C5E44] font-semibold">{Number(row.target_speed_next_15m).toFixed(1)} km/h</td>
                    <td className="px-3 py-2 font-sans">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${w.cls}`}>
                        {w.label}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-sans">
                      {hasIncident ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F9ECEE] text-[#8B1E2E] border border-[#E6C2C8]">
                          <AlertTriangle className="w-2.5 h-2.5" /> Yes
                        </span>
                      ) : (
                        <span className="text-[#4A5A53] text-[10px]">None</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#4A5A53]">
        <span className="font-mono">
          Showing <strong className="text-[#121C18]">{pageStart}–{pageEnd}</strong> of{' '}
          <strong className="text-[#121C18]">{total.toLocaleString()}</strong> records
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!hasPrev || loading}
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            className="px-2.5 py-1 rounded-lg bg-[#F4F1EA] hover:bg-white border border-[#E2DDD2] text-[#121C18] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>
          <button
            type="button"
            disabled={!hasNext || loading}
            onClick={() => setOffset(offset + PAGE_SIZE)}
            className="px-2.5 py-1 rounded-lg bg-[#F4F1EA] hover:bg-white border border-[#E2DDD2] text-[#121C18] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
