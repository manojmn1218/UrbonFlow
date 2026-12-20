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
      <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-6 rounded-2xl border border-[#E8E2D9] flex items-center justify-center gap-2 text-xs text-[#5C5047]">
        <Loader2 className="w-4 h-4 animate-spin text-[#A86032]" />
        <span>Computing empirical EDA across 17,536 traffic records...</span>
      </div>
    );
  }

  if (!summary || !summary.total_rows) {
    return (
      <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-5 rounded-2xl border border-dashed border-[#E8E2D9] text-center text-xs text-[#5C5047]">
        Connect the FastAPI backend to view live empirical EDA computed from the 17,536-row Bengaluru dataset.
      </div>
    );
  }

  const maxSpeed = Math.max(...(profile.map((p) => p.avg_speed_kmph || 0)), 50);
  const weekday = summary.weekday_vs_weekend?.weekday;
  const weekend = summary.weekday_vs_weekend?.weekend;
  const wkDiff = weekday && weekend ? (weekend.avg_speed_kmph - weekday.avg_speed_kmph).toFixed(1) : '0.0';

  return (
    <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E8E2D9] shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8E2D9]/60">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#FAF8F5] border border-[#E8E2D9] text-[#A86032]">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#231E1A]">
              Empirical Dataset Analytics ({summary.total_rows.toLocaleString()} Real Rows)
            </h3>
            <p className="text-[11px] text-[#5C5047]">
              Measured directly from the unified 8-corridor CSV — weather impact, weekday vs weekend, incidents &amp; 24h profile
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#FDF2E9] text-[#8E4F28] border border-[#E8D5C3] flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            {summary.total_incidents} incidents ({summary.incident_rate_pct}%)
          </span>
        </div>
      </div>

      {/* Top Row: Weather Impact + Weekday vs Weekend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-7 p-3.5 rounded-xl bg-[#FAF8F5]/80 border border-[#E8E2D9]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-[#231E1A] flex items-center gap-1.5">
              <CloudRain className="w-3.5 h-3.5 text-[#A86032]" />
              Observed Weather Impact on Speed
            </span>
            <span className="text-[10px] font-mono text-[#5C5047]">vs Clear baseline</span>
          </div>
          <div className="space-y-2">
            {summary.weather_breakdown.map((w) => {
              const widthPct = Math.min(100, (w.avg_speed_kmph / 55) * 100);
              const isDrop = w.speed_delta_pct < -0.5;
              return (
                <div key={w.condition} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#231E1A]">
                      {w.condition} <span className="text-[#5C5047] font-mono font-normal">({w.count.toLocaleString()} rows)</span>
                    </span>
                    <span className="font-mono font-bold">
                      <span className="text-[#231E1A]">{w.avg_speed_kmph.toFixed(1)} km/h</span>
                      {w.condition !== 'Clear' && (
                        <span className={`ml-1.5 ${isDrop ? 'text-[#9E2A2B]' : 'text-[#1E5631]'}`}>
                          {w.speed_delta_pct > 0 ? `+${w.speed_delta_pct}%` : `${w.speed_delta_pct}%`}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#E8E2D9] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        w.condition === 'Heavy Rain'
                          ? 'bg-[#9E2A2B]'
                          : w.condition === 'Light Rain'
                            ? 'bg-[#A86032]'
                            : w.condition === 'Cloudy'
                              ? 'bg-[#64564B]'
                              : 'bg-[#2D6A4F]'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 p-3.5 rounded-xl bg-[#FAF8F5]/80 border border-[#E8E2D9] flex flex-col justify-between gap-2.5">
          <span className="text-xs font-bold text-[#231E1A] flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 text-[#2D6A4F]" />
            Weekday vs Weekend Flow
          </span>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-white border border-[#E8E2D9]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C5047]">Weekday</span>
              <div className="text-lg font-mono font-black text-[#231E1A] mt-0.5">
                {weekday?.avg_speed_kmph?.toFixed(1) || '—'} <span className="text-[10px] font-semibold text-[#5C5047]">km/h</span>
              </div>
              <span className="text-[10px] font-mono text-[#5C5047]">
                {weekday?.avg_volume_15m?.toFixed(0)} veh/15m
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#EAF2EC]/70 border border-[#C4DFC8]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E5631]">Weekend</span>
              <div className="text-lg font-mono font-black text-[#1E5631] mt-0.5">
                {weekend?.avg_speed_kmph?.toFixed(1) || '—'} <span className="text-[10px] font-semibold text-[#1E5631]">km/h</span>
              </div>
              <span className="text-[10px] font-mono text-[#1E5631]">
                {weekend?.avg_volume_15m?.toFixed(0)} veh/15m
              </span>
            </div>
          </div>
          <p className="text-[11px] text-[#5C5047]">
            Weekend corridors average <strong className="font-mono text-[#1E5631]">{Number(wkDiff) >= 0 ? `+${wkDiff}` : wkDiff} km/h</strong> relative to weekday traffic across all 8 nodes.
          </p>
        </div>
      </div>

      {/* Real Sampled Time-Slot Speed Profile */}
      <div className="p-3.5 rounded-xl bg-[#FAF8F5]/80 border border-[#E8E2D9]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <span className="text-xs font-bold text-[#231E1A] block">
              Measured Time-Slot Speed Profile ({selectedArea === 'ALL' ? 'Citywide Mean — 4 Slots' : `${selectedArea} — 2 Daily Slots`})
            </span>
            <span className="text-[10px] text-[#5C5047]">
              {hoveredHr
                ? `${hoveredHr.hour} — Avg ${hoveredHr.avg_speed_kmph} km/h • ${hoveredHr.avg_volume_15m} veh/15m (${hoveredHr.samples.toLocaleString()} obs)`
                : 'Showing only real observed daily slots (HEB/IND/KOR/WHI at 08:00 & 20:00; BEL/HSR/JAY/KRP at 09:00 & 18:00)'}
            </span>
          </div>
          <select
            aria-label="Select corridor for hourly profile"
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E2D9] text-xs font-bold text-[#231E1A] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#A86032]/30"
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
                    ? 'bg-white border-[#A86032] shadow-xs'
                    : 'bg-white/90 border-[#E8E2D9]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-mono font-bold text-[#231E1A]">{p.hour} IST</span>
                  <span className="text-[10px] font-mono text-[#5C5047]">
                    {p.samples.toLocaleString()} obs
                  </span>
                </div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className={`text-lg font-mono font-black ${isSlow ? 'text-[#9E2A2B]' : 'text-[#1E5631]'}`}>
                    {p.avg_speed_kmph} <span className="text-[10px] font-semibold text-[#5C5047]">km/h</span>
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-[#5C5047]">
                    {p.avg_volume_15m} veh/15m
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#E8E2D9] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${isSlow ? 'bg-[#9E2A2B]' : 'bg-[#2D6A4F]'}`}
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
            <tr className="border-b border-[#E8E2D9] text-[10px] font-bold uppercase tracking-wider text-[#5C5047]">
              <th className="pb-2">Corridor</th>
              <th className="pb-2 text-right">Rows</th>
              <th className="pb-2 text-right">Mean Speed</th>
              <th className="pb-2 text-right">Mean Vol / 15m</th>
              <th className="pb-2 text-right">Peak Slow Hour</th>
              <th className="pb-2 text-right">Incidents</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E2D9]/50 font-mono text-[11px]">
            {summary.corridors.map((c) => (
              <tr key={c.code} className="hover:bg-[#FAF8F5]/70 transition-colors">
                <td className="py-1.5 font-sans font-semibold text-[#231E1A]">
                  <span className="inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#FAF8F5] border border-[#E8E2D9] mr-2">
                    {c.code}
                  </span>
                  {c.name}
                </td>
                <td className="py-1.5 text-right text-[#5C5047]">{c.rows.toLocaleString()}</td>
                <td className="py-1.5 text-right font-bold text-[#231E1A]">{c.avg_speed_kmph.toFixed(1)} km/h</td>
                <td className="py-1.5 text-right text-[#5C5047]">{c.avg_volume_15m.toFixed(0)}</td>
                <td className="py-1.5 text-right font-bold text-[#8E4F28]">{c.peak_congestion_hour}</td>
                <td className="py-1.5 text-right text-[#5C5047]">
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
