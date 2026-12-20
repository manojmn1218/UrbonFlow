import React, { useEffect, useState } from 'react';
import { BarChart3, CloudRain, CalendarDays, AlertTriangle, Loader2 } from 'lucide-react';
import { getDatasetSummary, getHourlyProfile } from '../services/api';
import { TRAINED_LOCATIONS } from '../services/trainedLocations';

export default function DatasetEmpiricalInsights() {
  const [summary, setSummary] = useState(null);
  const [selectedArea, setSelectedArea] = useState('ALL');
  const [profile, setProfile] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredHr, setHoveredHr] = useState(null);

  useEffect(() => {
    let active = true;
    getDatasetSummary().then((data) => {
      if (active) {
        setSummary(data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getHourlyProfile(selectedArea).then((data) => {
      if (active && data?.profile) {
        setProfile(data.profile);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedArea]);

  if (loading) {
    return (
      <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-6 rounded-2xl border border-[#E2DDD2] flex items-center justify-center gap-2 text-xs text-[#4A5A53]">
        <Loader2 className="w-4 h-4 animate-spin text-[#7C5C22]" />
        <span>Computing empirical EDA across 17,536 traffic records...</span>
      </div>
    );
  }

  if (!summary || !summary.total_rows) {
    return (
      <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-5 rounded-2xl border border-dashed border-[#E2DDD2] text-center text-xs text-[#4A5A53]">
        Connect the FastAPI backend to view live empirical EDA computed from the 17,536-row Bengaluru dataset.
      </div>
    );
  }

  const maxSpeed = Math.max(...(profile.map((p) => p.avg_speed_kmph || 0)), 50);
  const weekday = summary.weekday_vs_weekend?.weekday;
  const weekend = summary.weekday_vs_weekend?.weekend;
  const wkDiff = weekday && weekend ? (weekend.avg_speed_kmph - weekday.avg_speed_kmph).toFixed(1) : '0.0';

  return (
    <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E2DDD2] shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2DDD2]/60">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#F4F1EA] border border-[#E2DDD2] text-[#7C5C22]">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#121C18]">
              Empirical Dataset Analytics ({summary.total_rows.toLocaleString()} Real Rows)
            </h3>
            <p className="text-[11px] text-[#4A5A53]">
              Measured directly from the unified 8-corridor CSV — weather impact, weekday vs weekend, incidents &amp; 24h profile
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#F8F3E6] text-[#7C5C22] border border-[#E2D4B0] flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            {summary.total_incidents} incidents ({summary.incident_rate_pct}%)
          </span>
        </div>
      </div>

      {/* Top Row: Weather Impact + Weekday vs Weekend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-7 p-3.5 rounded-xl bg-[#F4F1EA]/80 border border-[#E2DDD2]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-[#121C18] flex items-center gap-1.5">
              <CloudRain className="w-3.5 h-3.5 text-[#7C5C22]" />
              Observed Weather Impact on Speed
            </span>
            <span className="text-[10px] font-mono text-[#4A5A53]">vs Clear baseline</span>
          </div>
          <div className="space-y-2">
            {summary.weather_breakdown.map((w) => {
              const widthPct = Math.min(100, (w.avg_speed_kmph / 55) * 100);
              const isDrop = w.speed_delta_pct < -0.5;
              return (
                <div key={w.condition} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#121C18]">
                      {w.condition} <span className="text-[#4A5A53] font-mono font-normal">({w.count.toLocaleString()} rows)</span>
                    </span>
                    <span className="font-mono font-bold">
                      <span className="text-[#121C18]">{w.avg_speed_kmph.toFixed(1)} km/h</span>
                      {w.condition !== 'Clear' && (
                        <span className={`ml-1.5 ${isDrop ? 'text-[#8B1E2E]' : 'text-[#144A35]'}`}>
                          {w.speed_delta_pct > 0 ? `+${w.speed_delta_pct}%` : `${w.speed_delta_pct}%`}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#E2DDD2] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        w.condition === 'Heavy Rain'
                          ? 'bg-[#8B1E2E]'
                          : w.condition === 'Light Rain'
                            ? 'bg-[#143A2F]'
                            : w.condition === 'Cloudy'
                              ? 'bg-[#4A5A53]'
                              : 'bg-[#1C5E44]'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 p-3.5 rounded-xl bg-[#F4F1EA]/80 border border-[#E2DDD2] flex flex-col justify-between gap-2.5">
          <span className="text-xs font-bold text-[#121C18] flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 text-[#1C5E44]" />
            Weekday vs Weekend Flow
          </span>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-white border border-[#E2DDD2]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A53]">Weekday</span>
              <div className="text-lg font-mono font-black text-[#121C18] mt-0.5">
                {weekday?.avg_speed_kmph?.toFixed(1) || '—'} <span className="text-[10px] font-semibold text-[#4A5A53]">km/h</span>
              </div>
              <span className="text-[10px] font-mono text-[#4A5A53]">
                {weekday?.avg_volume_15m?.toFixed(0)} veh/15m
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#E8F3EE]/70 border border-[#BDD9CC]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#144A35]">Weekend</span>
              <div className="text-lg font-mono font-black text-[#144A35] mt-0.5">
                {weekend?.avg_speed_kmph?.toFixed(1) || '—'} <span className="text-[10px] font-semibold text-[#144A35]">km/h</span>
              </div>
              <span className="text-[10px] font-mono text-[#144A35]">
                {weekend?.avg_volume_15m?.toFixed(0)} veh/15m
              </span>
            </div>
          </div>
          <p className="text-[11px] text-[#4A5A53]">
            Weekend corridors average <strong className="font-mono text-[#144A35]">{Number(wkDiff) >= 0 ? `+${wkDiff}` : wkDiff} km/h</strong> relative to weekday traffic across all 8 nodes.
          </p>
        </div>
      </div>

      {/* Real Sampled Time-Slot Speed Profile */}
      <div className="p-3.5 rounded-xl bg-[#F4F1EA]/80 border border-[#E2DDD2]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <span className="text-xs font-bold text-[#121C18] block">
              Measured Time-Slot Speed Profile ({selectedArea === 'ALL' ? 'Citywide Mean — 4 Slots' : `${selectedArea} — 2 Daily Slots`})
            </span>
            <span className="text-[10px] text-[#4A5A53]">
              {hoveredHr
                ? `${hoveredHr.hour} — Avg ${hoveredHr.avg_speed_kmph} km/h • ${hoveredHr.avg_volume_15m} veh/15m (${hoveredHr.samples.toLocaleString()} obs)`
                : 'Showing only real observed daily slots (HEB/IND/KOR/WHI at 08:00 & 20:00; BEL/HSR/JAY/KRP at 09:00 & 18:00)'}
            </span>
          </div>
          <select
            aria-label="Select corridor for hourly profile"
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="px-2.5 py-1 rounded-lg bg-white border border-[#E2DDD2] text-xs font-bold text-[#121C18] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#A47E3B]/30"
          >
            <option value="ALL">All Corridors (4 Slots)</option>
            {TRAINED_LOCATIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {profile.map((p) => {
            const wPct = Math.max(8, (p.avg_speed_kmph / maxSpeed) * 100);
            const isHovered = hoveredHr?.hour === p.hour;
            const isSlow = p.avg_speed_kmph < 28;
            return (
              <div
                key={p.hour}
                onMouseEnter={() => setHoveredHr(p)}
                onMouseLeave={() => setHoveredHr(null)}
                className={`p-3 rounded-xl border transition-all cursor-pointer ${
                  isHovered
                    ? 'bg-white border-[#A47E3B] shadow-xs'
                    : 'bg-white/90 border-[#E2DDD2]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-mono font-bold text-[#121C18]">{p.hour} IST</span>
                  <span className="text-[10px] font-mono text-[#4A5A53]">
                    {p.samples.toLocaleString()} obs
                  </span>
                </div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className={`text-lg font-mono font-black ${isSlow ? 'text-[#8B1E2E]' : 'text-[#144A35]'}`}>
                    {p.avg_speed_kmph} <span className="text-[10px] font-semibold text-[#4A5A53]">km/h</span>
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-[#4A5A53]">
                    {p.avg_volume_15m} veh/15m
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#E2DDD2] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${isSlow ? 'bg-[#8B1E2E]' : 'bg-[#1C5E44]'}`}
                    style={{ width: `${wPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Corridor Observed Summary Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2DDD2] text-[10px] font-bold uppercase tracking-wider text-[#4A5A53]">
              <th className="pb-2">Corridor</th>
              <th className="pb-2 text-right">Rows</th>
              <th className="pb-2 text-right">Mean Speed</th>
              <th className="pb-2 text-right">Mean Vol / 15m</th>
              <th className="pb-2 text-right">Peak Slow Hour</th>
              <th className="pb-2 text-right">Incidents</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DDD2]/50 font-mono text-[11px]">
            {summary.corridors.map((c) => (
              <tr key={c.code} className="hover:bg-[#F4F1EA]/70 transition-colors">
                <td className="py-1.5 font-sans font-semibold text-[#121C18]">
                  <span className="inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#F4F1EA] border border-[#E2DDD2] mr-2">
                    {c.code}
                  </span>
                  {c.name}
                </td>
                <td className="py-1.5 text-right text-[#4A5A53]">{c.rows.toLocaleString()}</td>
                <td className="py-1.5 text-right font-bold text-[#121C18]">{c.avg_speed_kmph.toFixed(1)} km/h</td>
                <td className="py-1.5 text-right text-[#4A5A53]">{c.avg_volume_15m.toFixed(0)}</td>
                <td className="py-1.5 text-right font-bold text-[#7C5C22]">{c.peak_congestion_hour}</td>
                <td className="py-1.5 text-right text-[#4A5A53]">
                  {c.incidents} <span className="text-[10px]">({c.incident_rate_pct}%)</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
