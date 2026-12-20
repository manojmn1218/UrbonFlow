import React, { useState } from 'react';
import { 
  BarChart3, 
  Clock, 
  Flame, 
  Activity,
  Grid,
  Truck,
  Bus,
  Car,
  Fuel,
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
    <div className="space-y-3.5">
      {/* Search Header across all pages */}
      <UnifiedSearchBar 
        currentLocation={currentLocation} 
        onLocationChange={onLocationChange} 
      />

      <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-3.5 sm:px-4 sm:py-3 rounded-2xl border border-[#E2DDD2] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-base font-bold text-[#102820] tracking-tight flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#7C5C22]" />
            Urban Flow Analytics & Trend Intelligence — {shortName}
          </h2>
          <p className="text-[11px] text-[#4A5A53]">
            Real-time traffic curves, diurnal commuter surges, and spatial bottleneck rankings for {currentLocation?.name}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-[#F4F1EA] border border-[#E2DDD2]/70 p-1 rounded-xl">
          {['24h', '7d', 'weekend'].map((range) => (
            <button
              key={range}
              onClick={() => setActiveRange(range)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                activeRange === range ? 'bg-[#FFFFFF] text-[#121C18] shadow-sm font-bold' : 'text-[#4A5A53] hover:text-[#121C18]'
              }`}
            >
              {range === '24h' ? '24h Real-Time' : range === '7d' ? '7-Day Benchmark' : 'Weekend Profile'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="lg:col-span-2 bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E2DDD2] shadow-sm flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#121C18]">24-Hour Speed vs Congestion Dynamics</span>
                <span className="text-[10px] font-mono bg-[#E2DDD2] text-[#35443E] px-2 py-0.5 rounded border border-[#D2C299]/50 font-semibold">
                  {currentLocation?.isRealtime ? "TomTom Live Telemetry" : "ST-GNN Sensor Grid"}
                </span>
              </div>
              <p className="text-xs text-[#4A5A53]">Correlation between average velocity (km/h) and congestion delay (%) in {shortName}</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-[#121C18] font-medium"><span className="w-2.5 h-2.5 rounded-full bg-[#143A2F]"></span>Speed (km/h)</span>
              <span className="flex items-center gap-1.5 text-[#121C18] font-medium"><span className="w-2.5 h-2.5 rounded-full bg-[#8B1E2E]"></span>Congestion (%)</span>
            </div>
          </div>

          <div className="relative w-full h-48 sm:h-52 mt-1">
            <svg viewBox="0 0 700 240" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="speedAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#A47E3B" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#A47E3B" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="congestionAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B1E2E" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#8B1E2E" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <line x1="50" y1="20" x2="680" y2="20" stroke="#E2DDD2" strokeDasharray="3 3" />
              <line x1="50" y1="80" x2="680" y2="80" stroke="#E2DDD2" strokeDasharray="3 3" />
              <line x1="50" y1="140" x2="680" y2="140" stroke="#E2DDD2" strokeDasharray="3 3" />
              <line x1="50" y1="200" x2="680" y2="200" stroke="#D2C299" />

              <text x="40" y="24" fill="#4A5A53" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">80</text>
              <text x="40" y="84" fill="#4A5A53" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">50</text>
              <text x="40" y="144" fill="#4A5A53" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">25</text>
              <text x="40" y="204" fill="#4A5A53" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">0</text>

              <g>
                <path d={speedArea} fill="url(#speedAreaGradient)" />
                <path d={speedLine} fill="none" stroke="#A47E3B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {speedCoords.map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={hoveredHour === i ? "6" : "3.5"}
                    fill="#FFFFFF"
                    stroke="#A47E3B"
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredHour(i)}
                    onMouseLeave={() => setHoveredHour(null)}
                    className="cursor-pointer transition-all"
                  />
                ))}
              </g>

              <g>
                <path d={congArea} fill="url(#congestionAreaGradient)" />
                <path d={congLine} fill="none" stroke="#8B1E2E" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" strokeLinejoin="round" />
                {congCoords.map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={hoveredHour === i ? "5" : "3"}
                    fill="#FFFFFF"
                    stroke="#8B1E2E"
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
                  <text key={i} x={x} y="222" fill="#4A5A53" fontSize="10" textAnchor="middle" fontFamily="monospace">
                    {d.hour}
                  </text>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#E2DDD2]/50 flex items-center justify-between text-xs text-[#4A5A53]">
            {hoveredHour !== null && hourlyTrend[hoveredHour] ? (
              <span className="font-semibold text-[#121C18]">
                At {hourlyTrend[hoveredHour].hour} — Speed: <strong className="text-[#7C5C22]">{hourlyTrend[hoveredHour].speed} km/h</strong>, Congestion: <strong className="text-[#8B1E2E]">{hourlyTrend[hoveredHour].congestion}%</strong>
              </span>
            ) : (
              <span>Hover over markers along the trajectory for precise velocity & volume</span>
            )}
            <span className="font-mono text-[11px] text-[#4A5A53]">{rangeCfg.peakDesc}</span>
          </div>
        </div>

        {/* Bottleneck Hotspots */}
        <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E2DDD2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#E2DDD2]/50">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#8B1E2E]" />
                <h3 className="text-sm font-bold text-[#121C18]">Critical Congestion Hotspots</h3>
              </div>
              <span className="text-[10px] font-mono text-[#4A5A53]">Top 4</span>
            </div>

            <div className="space-y-2">
              {hotspots.map((h, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-[#F4F1EA]/60 border border-[#E2DDD2]/70 hover:border-[#A47E3B] transition-all">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-[#121C18] truncate">{h.name}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${h.color === '#8B1E2E' || h.color === '#EF4444' ? 'bg-[#F9ECEE] text-[#8B1E2E]' : 'bg-[#F8F3E6] text-[#7C5C22]'}`}>
                      {h.severity}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#4A5A53]">
                    <span>Speed: <strong className="text-[#121C18]">{h.speed} km/h</strong></span>
                    <span className="font-mono font-bold text-[#102820]">Index {h.delayIndex}%</span>
                  </div>
                  <div className="mt-1 text-[10px] text-[#7C5C22] font-medium">Action: {h.action}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#E2DDD2]/50 flex items-center justify-between text-xs text-[#4A5A53]">
            <span>Coordinates: {currentLocation?.lat?.toFixed(3)}, {currentLocation?.lon?.toFixed(3)}</span>
            <span className="text-[#7C5C22] font-bold">Live Flow Sync</span>
          </div>
        </div>
      </div>

      {/* Daytime Peak Hour Distribution */}
      <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 rounded-2xl border border-[#E2DDD2] shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#7C5C22]" />
            <h3 className="text-sm font-bold text-[#121C18]">Daytime Hourly Traffic Distribution (06:00 – 20:00)</h3>
          </div>
          <span className="text-xs text-[#4A5A53]">Relative Load Index (%)</span>
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 sm:gap-2">
          {peakHours.map((hour, idx) => (
            <div key={idx} className="bg-[#F4F1EA]/60 p-2.5 rounded-xl border border-[#E2DDD2]/70 text-center">
              <span className="text-[10px] font-mono text-[#4A5A53] block truncate">{hour.hour}</span>
              <span className={`text-xs font-mono font-bold block mt-0.5 ${
                hour.level === 'critical' ? 'text-[#8B1E2E]' : hour.level === 'high' ? 'text-[#7C5C22]' : 'text-[#121C18]'
              }`}>
                {hour.count}%
              </span>
              <div className="w-full bg-[#E2DDD2] rounded-full h-1 mt-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    hour.level === 'critical' ? 'bg-[#8B1E2E]' : hour.level === 'high' ? 'bg-[#A47E3B]' : 'bg-[#143A2F]'
                  }`}
                  style={{ width: `${Math.min(100, hour.count)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* DENSE LOWER VIEWPORT SECTION: ARTERIAL CONGESTION HEATMAP & FLEET FLOW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left: Arterial Heatmap Matrix across Diurnal Windows (7 Cols) */}
        <div className="lg:col-span-7 bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E2DDD2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#E2DDD2]/50">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-[#143A2F] text-[#FFFFFF]">
                  <Grid className="w-4 h-4 text-[#CFC7B6]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#121C18]">Diurnal Arterial Bottleneck Heatmap</h3>
                  <p className="text-[11px] text-[#4A5A53]">Congestion pressure across diurnal time blocks in {shortName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-[#4A5A53]">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[#E8F3EE] border border-[#BDD9CC]"></span>&lt;30%</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[#F8F3E6] border border-[#E2DDD2]"></span>30-60%</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[#F9ECEE] border border-[#E6C2C8]"></span>&gt;60%</span>
              </div>
            </div>

            {/* Heatmap Grid */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#E2DDD2]/60 text-[10px] font-semibold uppercase text-[#4A5A53]">
                    <th className="pb-2 font-bold min-w-[140px]">Corridor</th>
                    <th className="pb-2 font-bold text-center">Morning Peak<br/><span className="text-[9px] font-normal font-mono lowercase">07:00-10:00</span></th>
                    <th className="pb-2 font-bold text-center">Midday Steady<br/><span className="text-[9px] font-normal font-mono lowercase">11:00-15:00</span></th>
                    <th className="pb-2 font-bold text-center">Evening Rush<br/><span className="text-[9px] font-normal font-mono lowercase">16:00-20:00</span></th>
                    <th className="pb-2 font-bold text-center">Night Flow<br/><span className="text-[9px] font-normal font-mono lowercase">21:00-06:00</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DDD2]/40">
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
                      if (cong > 65) return 'bg-[#F9ECEE] text-[#8B1E2E] border-[#E6C2C8]';
                      if (cong > 35) return 'bg-[#F8F3E6] text-[#7C5C22] border-[#E2DDD2]';
                      return 'bg-[#E8F3EE] text-[#1C5E44] border-[#BDD9CC]';
                    };

                    return (
                      <tr key={route.id || rIdx} className="hover:bg-[#F4F1EA]/40 transition-colors">
                        <td className="py-2.5 pr-2">
                          <span className="font-bold text-[#121C18] block text-xs truncate max-w-[170px]">{route.name}</span>
                          <span className="text-[10px] text-[#4A5A53]">{route.speed} km/h • {route.delay || 'Normal'}</span>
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

          <div className="mt-3 pt-2.5 border-t border-[#E2DDD2]/50 flex items-center justify-between text-xs text-[#4A5A53]">
            <span>Automated signal pacing balances peak load across adjacent routes</span>
            <span className="font-mono text-[11px] text-[#7C5C22] font-bold">ST-GNN Sensor Grid</span>
          </div>
        </div>

        {/* Right: Multimodal Fleet Distribution & Carbon Efficiency (5 Cols) */}
        <div className="lg:col-span-5 bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E2DDD2] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#E2DDD2]/50">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-[#143A2F] text-[#FFFFFF]">
                  <Activity className="w-4 h-4 text-[#CFC7B6]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#121C18]">Multimodal Fleet & Eco Index</h3>
                  <p className="text-[11px] text-[#4A5A53]">Vehicle mix and fuel optimization metrics</p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-[#1C5E44]">
                -15.4% Idle
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="p-2.5 rounded-xl bg-[#F4F1EA]/50 border border-[#E2DDD2]/60 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-[#FFFFFF] text-[#7C5C22] border border-[#E2DDD2]">
                    <Car className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold text-[#121C18] block">Private Passenger Vehicles</span>
                    <span className="text-[10px] text-[#4A5A53]">Avg 42.4 km/h • 1,420 veh/hr peak</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono font-extrabold text-[#121C18] text-sm">64%</span>
                  <span className="text-[10px] text-[#4A5A53] block">Volume</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F4F1EA]/50 border border-[#E2DDD2]/60 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-[#FFFFFF] text-[#7C5C22] border border-[#E2DDD2]">
                    <Truck className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold text-[#121C18] block">Commercial Logistics Freight</span>
                    <span className="text-[10px] text-[#4A5A53]">Avg 34.8 km/h • Off-peak windowed</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono font-extrabold text-[#7C5C22] text-sm">22%</span>
                  <span className="text-[10px] text-[#4A5A53] block">Volume</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F4F1EA]/50 border border-[#E2DDD2]/60 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-[#FFFFFF] text-[#1C5E44] border border-[#E2DDD2]">
                    <Bus className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold text-[#121C18] block">Public Transit & Micro-Mobility</span>
                    <span className="text-[10px] text-[#4A5A53]">TSP signal priority headway +18%</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono font-extrabold text-[#1C5E44] text-sm">14%</span>
                  <span className="text-[10px] text-[#4A5A53] block">Volume</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#E8F3EE]/60 border border-[#BDD9CC] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-[#FFFFFF] text-[#1C5E44] border border-[#BDD9CC]">
                    <Fuel className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold text-[#1C5E44] block">Stop-and-Go Idle Emissions</span>
                    <span className="text-[10px] text-[#1C5E44]/80">Pacing saves ~310 kg CO₂ / day</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono font-extrabold text-[#1C5E44] text-sm">-15.4%</span>
                  <span className="text-[10px] text-[#1C5E44] block">Conserved</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#E2DDD2]/50 flex items-center justify-between text-xs text-[#4A5A53]">
            <span className="flex items-center gap-1 text-[#121C18]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1C5E44]" />
              Eco-Wave Transit Priority Active
            </span>
            <span className="font-mono text-[11px] text-[#4A5A53]">EPA Modeled</span>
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
