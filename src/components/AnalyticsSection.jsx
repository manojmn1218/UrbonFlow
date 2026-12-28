import React, { useState } from 'react';
import { 
  Clock, 
  Flame, 
  Activity,
  Grid,
  CheckCircle2
} from 'lucide-react';
import UnifiedSearchBar from './UnifiedSearchBar';
import HistoricalDataExplorer from './HistoricalDataExplorer';
import CorridorComparisonLab from './CorridorComparisonLab';
import DatasetEmpiricalInsights from './DatasetEmpiricalInsights';

export default function AnalyticsSection({ currentLocation, onLocationChange }) {
  const [hoveredHour, setHoveredHour] = useState(null);
  const [activeRange, setActiveRange] = useState('24h');

  const rangeMultipliers = {
    '24h': { speed: 1.0, cong: 1.0, peakDesc: 'Peak delay: ~18:00' },
    '7d': { speed: 1.04, cong: 0.94, peakDesc: '7-Day mean peak: ~18:00' },
    'weekend': { speed: 1.18, cong: 0.72, peakDesc: 'Weekend peak: ~17:00' },
  };
  const rangeCfg = rangeMultipliers[activeRange] || rangeMultipliers['24h'];

  const hourlyTrend = (currentLocation?.hourlyTrend || []).map((d) => ({
    ...d,
    speed: Math.min(80, Math.round((d.speed || 40) * rangeCfg.speed * 10) / 10),
    congestion: Math.min(98, Math.max(5, Math.round((d.congestion || 35) * rangeCfg.cong))),
  }));
  const peakHours = (currentLocation?.peakHours || []).map((h) => ({
    ...h,
    count: Math.min(99, Math.max(5, Math.round((h.count || 30) * rangeCfg.cong))),
  }));
  const hotspots = currentLocation?.hotspots || [];
  const shortName = currentLocation?.shortName || "Selected Area";

  const bucketStats = (hoursList) => {
    const matches = hourlyTrend.filter((h) => hoursList.includes(parseInt(String(h.hour).split(':')[0], 10)));
    const source = matches.length > 0 ? matches : hourlyTrend;
    if (!source.length) return { avgSpeed: 40, avgCong: 35 };
    const avgSpeed = Math.round((source.reduce((sum, x) => sum + (x.speed || 0), 0) / source.length) * 10) / 10;
    const avgCong = Math.round(source.reduce((sum, x) => sum + (x.congestion || 0), 0) / source.length);
    return { avgSpeed, avgCong };
  };

  const morningBucket = bucketStats([6, 7, 8, 9, 10]);
  const middayBucket = bucketStats([11, 12, 13, 14, 15]);
  const eveningBucket = bucketStats([16, 17, 18, 19, 20]);
  const nightBucket = bucketStats([21, 22, 23, 0, 1, 2, 3, 4, 5]);

  const totalPoints = hourlyTrend.length || 12;
  const stepX = (680 - 60) / (totalPoints - 1 || 1);
  const speedCoords = hourlyTrend.map((d, i) => ({
    x: 60 + i * stepX,
    y: 200 - ((d.speed || 40) / 80) * 180,
    ...d,
  }));
  const congCoords = hourlyTrend.map((d, i) => ({
    x: 60 + i * stepX,
    y: 200 - ((d.congestion || 35) / 100) * 180,
    ...d,
  }));
  const speedLine = speedCoords.reduce((acc, p, i) => i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`, '');
  const speedArea = speedCoords.length > 0 ? `${speedLine} L ${speedCoords[speedCoords.length - 1].x} 200 L ${speedCoords[0].x} 200 Z` : '';
  const congLine = congCoords.reduce((acc, p, i) => i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`, '');
  const congArea = congCoords.length > 0 ? `${congLine} L ${congCoords[congCoords.length - 1].x} 200 L ${congCoords[0].x} 200 Z` : '';

  return (
    <div className="space-y-6">
      {/* Search Header across all pages */}
      <UnifiedSearchBar 
        currentLocation={currentLocation} 
        onLocationChange={onLocationChange} 
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-uf-border/60">
        <div>
          <h2 className="text-uf-h2 text-uf-ink">
            Urban Flow Analytics &amp; Trend Intelligence — {shortName}
          </h2>
          <p className="text-uf-caption text-uf-muted mt-1">
            Traffic speed curves, diurnal surges, and bottleneck rankings for {currentLocation?.name}
          </p>
        </div>
        <div className="flex items-center gap-4 border-b border-uf-border/40 self-start sm:self-auto">
          {['24h', '7d', 'weekend'].map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setActiveRange(range)}
              className={`pb-2 text-xs font-semibold border-b-2 -mb-px transition-all cursor-pointer ${
                activeRange === range ? 'border-uf-accent text-uf-ink font-bold' : 'border-transparent text-uf-muted hover:text-uf-ink'
              }`}
            >
              {range === '24h' ? '24h Profile' : range === '7d' ? '7-Day Benchmark' : 'Weekend Profile'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 luxury-card p-6 rounded-2xl flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-uf-ink">24-Hour Speed vs Congestion Dynamics</span>
                <span className="text-[10px] font-mono bg-uf-elevated text-uf-secondary px-2 py-0.5 rounded border border-uf-border/70 font-semibold">
                  {currentLocation?.isRealtime ? "TomTom Live Telemetry" : "ST-GNN Sensor Grid"}
                </span>
              </div>
              <p className="text-xs text-uf-muted">Correlation between average velocity (km/h) and congestion delay (%) in {shortName}</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-uf-ink font-medium"><span className="w-2.5 h-2.5 rounded-full bg-uf-accent"></span>Speed (km/h)</span>
              <span className="flex items-center gap-1.5 text-uf-ink font-medium"><span className="w-2.5 h-2.5 rounded-full bg-[#FB7185]"></span>Congestion (%)</span>
            </div>
          </div>

          <div className="relative w-full h-48 sm:h-52 mt-1">
            <svg viewBox="0 0 700 240" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="speedAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgb(var(--uf-accent))" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="rgb(var(--uf-accent))" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="congestionAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FB7185" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#FB7185" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <line x1="50" y1="20" x2="680" y2="20" stroke="rgb(var(--uf-grid))" strokeDasharray="3 3" />
              <line x1="50" y1="80" x2="680" y2="80" stroke="rgb(var(--uf-grid))" strokeDasharray="3 3" />
              <line x1="50" y1="140" x2="680" y2="140" stroke="rgb(var(--uf-grid))" strokeDasharray="3 3" />
              <line x1="50" y1="200" x2="680" y2="200" stroke="rgb(var(--uf-border-strong))" />

              <text x="40" y="24" fill="rgb(var(--uf-muted))" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">80</text>
              <text x="40" y="84" fill="rgb(var(--uf-muted))" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">50</text>
              <text x="40" y="144" fill="rgb(var(--uf-muted))" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">25</text>
              <text x="40" y="204" fill="rgb(var(--uf-muted))" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">0</text>

              <g>
                <path d={speedArea} fill="url(#speedAreaGradient)" />
                <path d={speedLine} fill="none" stroke="rgb(var(--uf-accent))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {speedCoords.map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={hoveredHour === i ? "6" : "3.5"}
                    fill="rgb(var(--uf-dot))"
                    stroke="rgb(var(--uf-accent))"
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredHour(i)}
                    onMouseLeave={() => setHoveredHour(null)}
                    className="cursor-pointer transition-all"
                  />
                ))}
              </g>

              <g>
                <path d={congArea} fill="url(#congestionAreaGradient)" />
                <path d={congLine} fill="none" stroke="#FB7185" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" strokeLinejoin="round" />
                {congCoords.map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={hoveredHour === i ? "5" : "3"}
                    fill="rgb(var(--uf-dot))"
                    stroke="#FB7185"
                    strokeWidth="2"
                    onMouseEnter={() => setHoveredHour(i)}
                    onMouseLeave={() => setHoveredHour(null)}
                    className="cursor-pointer"
                  />
                ))}
              </g>

              {hourlyTrend.map((d, i) => {
                const x = 60 + i * stepX;
                return (
                  <text key={i} x={x} y="222" fill="rgb(var(--uf-muted))" fontSize="10" textAnchor="middle" fontFamily="monospace">
                    {d.hour}
                  </text>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 pt-2.5 border-t border-uf-border/50 flex items-center justify-between text-xs text-uf-muted">
            {hoveredHour !== null && hourlyTrend[hoveredHour] ? (
              <span className="font-semibold text-uf-ink">
                At {hourlyTrend[hoveredHour].hour} — Speed: <strong className="text-uf-accent">{hourlyTrend[hoveredHour].speed} km/h</strong>, Congestion: <strong className="text-uf-err-ink">{hourlyTrend[hoveredHour].congestion}%</strong>
              </span>
            ) : (
              <span>Hover over markers along the trajectory for precise velocity & volume</span>
            )}
            <span className="font-mono text-[11px] text-uf-muted">{rangeCfg.peakDesc}</span>
          </div>
        </div>

        {/* Bottleneck Hotspots */}
        <div className="luxury-card p-4 sm:p-5 rounded-2xl border border-uf-border shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-uf-border/50">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-uf-err-ink shrink-0">
                  <Flame className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-bold text-uf-ink">Critical Congestion Hotspots</h3>
              </div>
              <span className="text-[10px] font-mono text-uf-muted">Top 4</span>
            </div>

            <div className="space-y-2">
              {hotspots.map((h, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-uf-well border border-uf-border/70 hover:border-uf-accent transition-all">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-uf-ink truncate">{h.name}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${h.color === '#FB7185' || h.color === '#EF4444' ? 'bg-uf-err-bg/60 text-uf-err-ink' : 'bg-uf-warn-bg/45 text-uf-accent'}`}>
                      {h.severity}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-uf-muted">
                    <span>Speed: <strong className="text-uf-ink">{h.speed} km/h</strong></span>
                    <span className="font-mono font-bold text-uf-ink">Index {h.delayIndex}%</span>
                  </div>
                  <div className="mt-1 text-[10px] text-uf-accent font-medium">Action: {h.action}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-uf-border/50 flex items-center justify-between text-xs text-uf-muted">
            <span>Coordinates: {currentLocation?.lat?.toFixed(3)}, {currentLocation?.lon?.toFixed(3)}</span>
            <span className="text-uf-accent font-bold">Live Flow Sync</span>
          </div>
        </div>
      </div>

      {/* Daytime Peak Hour Distribution (Open Swiss Histogram) */}
      <div className="luxury-card p-6 rounded-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-uf-accent/15 border border-uf-accent/30 text-uf-accent shrink-0">
              <Clock className="w-4 h-4" />
            </span>
            <h3 className="text-uf-h3 font-bold text-uf-ink">Daytime Hourly Traffic Distribution (06:00 – 20:00)</h3>
          </div>
          <span className="text-xs font-mono text-uf-muted">Relative Load Index (%)</span>
        </div>
        <div className="overflow-x-auto no-scrollbar">
          <div className="min-w-[540px]">
            <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] items-end gap-2 h-28 pt-5 border-b border-uf-border/70">
              {peakHours.map((hour, idx) => (
                <div key={idx} className="h-full flex flex-col justify-end items-center">
                  <span className={`text-[10px] font-mono font-bold mb-1 ${
                    hour.level === 'critical' ? 'text-uf-err-ink' : hour.level === 'high' ? 'text-uf-accent' : 'text-uf-muted'
                  }`}>
                    {hour.count}%
                  </span>
                  <div
                    className={`w-full max-w-[20px] rounded-t-md transition-all duration-300 ${
                      hour.level === 'critical' ? 'bg-[#FB7185]' : hour.level === 'high' ? 'bg-uf-accent' : 'bg-uf-strong/75'
                    }`}
                    style={{ height: `${Math.max(12, Math.min(100, hour.count))}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-2 pt-2 text-center">
              {peakHours.map((hour, idx) => (
                <span key={idx} className="text-[10px] font-mono text-uf-muted truncate">
                  {hour.hour.replace(':00', '')}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* DENSE LOWER VIEWPORT SECTION: ARTERIAL CONGESTION HEATMAP & FLEET FLOW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left: Arterial Heatmap Matrix across Diurnal Windows (7 Cols) */}
        <div className="lg:col-span-7 luxury-card p-4 sm:p-5 rounded-2xl border border-uf-border shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-uf-border/50">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-uf-accent/15 text-uf-accent border border-uf-accent/30 shrink-0">
                  <Grid className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-uf-ink">Diurnal Arterial Bottleneck Heatmap</h3>
                  <p className="text-[11px] text-uf-muted">Congestion pressure across diurnal time blocks in {shortName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-uf-muted">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-uf-ok-bg/45 border border-uf-ok-bdr/45"></span>&lt;30%</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-uf-warn-bg/45 border border-uf-border"></span>30-60%</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-uf-err-bg/60 border border-uf-err-bdr/45"></span>&gt;60%</span>
              </div>
            </div>

            {/* Heatmap Grid */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-uf-border/60 text-[10px] font-semibold uppercase text-uf-muted">
                    <th className="pb-2 font-bold min-w-[140px]">Corridor</th>
                    <th className="pb-2 font-bold text-center">Morning Peak<br/><span className="text-[9px] font-normal font-mono lowercase">07:00-10:00</span></th>
                    <th className="pb-2 font-bold text-center">Midday Steady<br/><span className="text-[9px] font-normal font-mono lowercase">11:00-15:00</span></th>
                    <th className="pb-2 font-bold text-center">Evening Rush<br/><span className="text-[9px] font-normal font-mono lowercase">16:00-20:00</span></th>
                    <th className="pb-2 font-bold text-center">Night Flow<br/><span className="text-[9px] font-normal font-mono lowercase">21:00-06:00</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-uf-border/40">
                  {((currentLocation?.corridors && currentLocation.corridors.length > 0) 
                    ? currentLocation.corridors 
                    : [
                        { id: 1, name: 'North Arterial Boulevard', speed: 38, delay: '+4m' },
                        { id: 2, name: 'Central Transit Ring Road', speed: 29, delay: '+9m' },
                        { id: 3, name: 'Westside Expressway Bypass', speed: 52, delay: '+1m' },
                        { id: 4, name: 'East Financial Corridor', speed: 24, delay: '+12m' },
                      ]
                  ).map((route, rIdx) => {
                    // Diurnal variation model based on corridor speed
                    const baseCong = Math.min(85, Math.max(15, Math.round((70 - (route.speed || 40)) * 1.5)));
                    const morningCong = Math.min(95, Math.round(baseCong * 1.25));
                    const middayCong = Math.max(15, Math.round(baseCong * 0.75));
                    const eveningCong = Math.min(98, Math.round(baseCong * 1.4));
                    const nightCong = Math.max(10, Math.round(baseCong * 0.35));

                    const getCellBadge = (cong) => {
                      if (cong > 65) return 'bg-uf-err-bg/60 text-uf-err-ink border-uf-err-bdr/45';
                      if (cong > 35) return 'bg-uf-warn-bg/45 text-uf-accent border-uf-border';
                      return 'bg-uf-ok-bg/45 text-uf-ok-ink border-uf-ok-bdr/45';
                    };

                    return (
                      <tr key={route.id || rIdx} className="hover:bg-uf-well transition-colors">
                        <td className="py-2.5 pr-2">
                          <span className="font-bold text-uf-ink block text-xs truncate max-w-[170px]">{route.name}</span>
                          <span className="text-[11px] text-uf-muted">{route.speed} km/h ({route.delay || 'Normal'})</span>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <span className={`inline-block px-2 py-1 rounded-lg font-mono font-bold text-xs border ${getCellBadge(morningCong)}`}>
                            {morningCong}%
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <span className={`inline-block px-2 py-1 rounded-lg font-mono font-bold text-xs border ${getCellBadge(middayCong)}`}>
                            {middayCong}%
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <span className={`inline-block px-2 py-1 rounded-lg font-mono font-bold text-xs border ${getCellBadge(eveningCong)}`}>
                            {eveningCong}%
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <span className={`inline-block px-2 py-1 rounded-lg font-mono font-bold text-xs border ${getCellBadge(nightCong)}`}>
                            {nightCong}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-uf-border/50 flex items-center justify-between text-xs text-uf-muted">
            <span>Automated signal pacing balances peak load across adjacent routes</span>
            <span className="font-mono text-[11px] text-uf-accent font-bold">ST-GNN Sensor Grid</span>
          </div>
        </div>

        {/* Right: Corridor Diurnal Window Summary (5 Cols — computed from selected corridor curve) */}
        <div className="lg:col-span-5 luxury-card p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-uf-border/50">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-uf-accent/15 text-uf-accent border border-uf-accent/30 shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-uf-ink">Diurnal Corridor Window Summary</h3>
                  <p className="text-[11px] text-uf-muted">Aggregated velocity &amp; congestion across {shortName} periods</p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-uf-accent">
                {activeRange === 'weekend' ? 'Weekend' : activeRange === '7d' ? '7-Day' : '24h Curve'}
              </span>
            </div>

            <div className="divide-y divide-uf-border/55">
              {[
                { label: 'Morning Peak (06:00–10:00)', data: morningBucket },
                { label: 'Midday Window (11:00–15:00)', data: middayBucket },
                { label: 'Evening Rush (16:00–20:00)', data: eveningBucket },
                { label: 'Overnight Flow (21:00–05:00)', data: nightBucket },
              ].map((win) => (
                <div key={win.label} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-uf-ink block">{win.label}</span>
                    <span className="text-[11px] text-uf-muted">Mean corridor congestion {win.data.avgCong}%</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-extrabold text-uf-ink text-sm">{win.data.avgSpeed} km/h</span>
                    <span className={`text-[11px] font-semibold block ${
                      win.data.avgCong >= 60 ? 'text-uf-err-ink' : win.data.avgCong >= 35 ? 'text-uf-accent' : 'text-uf-ok-ink'
                    }`}>
                      {win.data.avgCong >= 60 ? 'Heavy Load' : win.data.avgCong >= 35 ? 'Moderate' : 'Smooth'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-uf-border/50 flex items-center justify-between text-xs text-uf-muted">
            <span className="flex items-center gap-1.5 text-uf-ink">
              <CheckCircle2 className="w-3.5 h-3.5 text-uf-ok-ink" />
              Computed from active {shortName} curve
            </span>
            <span className="font-mono text-[11px] text-uf-muted">{currentLocation?.freeFlowSpeed || 60} km/h free-flow</span>
          </div>
        </div>
      </div>

      {/* Real Empirical Dataset Analytics (17,536 unified records) */}
      <DatasetEmpiricalInsights />

      {/* Side-by-Side Corridor Comparison Lab */}
      <CorridorComparisonLab />

      {/* Historical Traffic Observations Explorer (Supabase Live / Local CSV Fallback) */}
      <HistoricalDataExplorer />
    </div>
  );
}
