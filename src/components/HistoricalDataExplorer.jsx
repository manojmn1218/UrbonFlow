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
  if (sev >= 0.9) return { label: 'Heavy Rain', cls: 'bg-[#FBEAEA] text-[#9E2A2B] border-[#F4C7C7]' };
  if (sev >= 0.5) return { label: 'Light Rain', cls: 'bg-[#FDF2E9] text-[#A86032] border-[#E8D5C3]' };
  if (sev >= 0.2) return { label: 'Cloudy', cls: 'bg-[#FAF8F5] text-[#4C4138] border-[#E8E2D9]' };
  return { label: 'Clear', cls: 'bg-[#EAF2EC] text-[#1E5631] border-[#C4DFC8]' };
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
    <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E8E2D9] shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 mb-3 border-b border-[#E8E2D9]/60">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#FAF8F5] text-[#A86032] border border-[#E8E2D9] shrink-0">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-[#231E1A]">
                Historical Traffic Observations Explorer
              </h3>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  data.source === 'supabase'
                    ? 'bg-[#EAF2EC] text-[#1E5631] border-[#C4DFC8]'
                    : 'bg-[#FAF8F5] text-[#5C5047] border-[#E8E2D9]'
                }`}
              >
                {data.source === 'supabase'
                  ? 'Supabase Live'
                  : data.source === 'local_csv'
                    ? 'Local CSV Dataset'
                    : 'Offline'}
              </span>
            </div>
            <p className="text-[11px] text-[#64564B]">
              Query, filter, sort, and export from {total.toLocaleString()} unified 8-corridor records (2023–2026)
            </p>
          </div>
        </div>

        {/* Filters & Export */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#FAF8F5] border border-[#E8E2D9] rounded-xl px-2 py-1">
            <Filter className="w-3.5 h-3.5 text-[#64564B]" />
            <select
              aria-label="Filter by corridor"
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                setOffset(0);
              }}
              className="bg-transparent text-xs font-semibold text-[#231E1A] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Corridors (8)</option>
              {TRAINED_LOCATIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-[#FAF8F5] border border-[#E8E2D9] rounded-xl px-2 py-1">
            <CloudRain className="w-3.5 h-3.5 text-[#64564B]" />
            <select
              aria-label="Filter by weather condition"
              value={weather}
              onChange={(e) => {
                setWeather(e.target.value);
                setOffset(0);
              }}
              className="bg-transparent text-xs font-semibold text-[#231E1A] focus:outline-none cursor-pointer"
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
                ? 'bg-[#FBEAEA] border-[#F4C7C7] text-[#9E2A2B]'
                : 'bg-[#FAF8F5] border-[#E8E2D9] text-[#4C4138] hover:bg-white'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Incidents Only</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!sortedRows.length}
            className="px-3 py-1.5 rounded-xl bg-[#362E28] hover:bg-[#231E1A] text-white text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E8E2D9]/80">
        <table className="w-full text-left text-xs min-w-[680px]">
          <thead className="bg-[#FAF8F5] border-b border-[#E8E2D9] text-[10px] font-bold uppercase tracking-wider text-[#5C5047]">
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
                    className="inline-flex items-center gap-1 hover:text-[#231E1A] cursor-pointer"
                  >
                    <span>{col.label}</span>
                    <ArrowUpDown className={`w-3 h-3 ${sortBy.key === col.key ? 'text-[#A86032]' : 'opacity-50'}`} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E2D9]/50 font-mono text-[11px] bg-white">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#64564B] font-sans">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1.5 text-[#A86032]" />
                  Loading historical traffic records...
                </td>
              </tr>
            ) : sortedRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#64564B] font-sans">
                  No observations match your current filters. Try clearing Weather or Incidents Only.
                </td>
              </tr>
            ) : (
              sortedRows.map((row, idx) => {
                const w = getWeatherLabel(row.weather_sev || 0);
                const hasIncident = (row.incident_flag || 0) >= 0.5;
                return (
                  <tr key={`${row.timestamp}-${row.area}-${idx}`} className="hover:bg-[#FAF8F5]/70 transition-colors">
                    <td className="px-3 py-2 text-[#4C4138] whitespace-nowrap">{String(row.timestamp).replace('T', ' ').slice(0, 16)}</td>
                    <td className="px-3 py-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#EAF2EC] text-[#1E5631] font-bold text-[10px]">
                        {row.area}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-[#231E1A] font-semibold">{Math.round(row.volume_15m)}</td>
                    <td className="px-3 py-2 text-[#231E1A] font-bold">{Number(row.speed_kmph).toFixed(1)} km/h</td>
                    <td className="px-3 py-2 text-[#2D6A4F] font-semibold">{Number(row.target_speed_next_15m).toFixed(1)} km/h</td>
                    <td className="px-3 py-2 font-sans">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${w.cls}`}>
                        {w.label}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-sans">
                      {hasIncident ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FBEAEA] text-[#9E2A2B] border border-[#F4C7C7]">
                          <AlertTriangle className="w-2.5 h-2.5" /> Yes
                        </span>
                      ) : (
                        <span className="text-[#64564B] text-[10px]">None</span>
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
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64564B]">
        <span className="font-mono">
          Showing <strong className="text-[#231E1A]">{pageStart}–{pageEnd}</strong> of{' '}
          <strong className="text-[#231E1A]">{total.toLocaleString()}</strong> records
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!hasPrev || loading}
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            className="px-2.5 py-1 rounded-lg bg-[#FAF8F5] hover:bg-white border border-[#E8E2D9] text-[#231E1A] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>
          <button
            type="button"
            disabled={!hasNext || loading}
            onClick={() => setOffset(offset + PAGE_SIZE)}
            className="px-2.5 py-1 rounded-lg bg-[#FAF8F5] hover:bg-white border border-[#E8E2D9] text-[#231E1A] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
