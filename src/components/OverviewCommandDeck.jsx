import React, { useState } from 'react';
import { 
  Map, 
  BarChart3, 
  Sparkles, 
  Flame, 
  ArrowRight, 
  ChevronRight, 
  Clock, 
  Radio,
  CheckCircle2,
  Activity,
  Zap
} from 'lucide-react';
import CompactAiWorkbench from './CompactAiWorkbench';
import UnifiedSearchBar from './UnifiedSearchBar';
import CitywideCorridorMatrix from './CitywideCorridorMatrix';

export default function OverviewCommandDeck({
  currentLocation,
  onLocationChange,
  activeHorizon,
  setActiveHorizon,
  onSwitchView,
}) {
  const [hoveredTrendHour, setHoveredTrendHour] = useState(null);
  const [activeCurveFilter, setActiveCurveFilter] = useState('both');

  // Fallbacks in case currentLocation is loading
  const kpis = currentLocation?.kpis || {};
  const hourlyTrend = currentLocation?.hourlyTrend || [];
  const peakHours = currentLocation?.peakHours || [];
  const hotspots = currentLocation?.hotspots || [];
  const corridors = currentLocation?.corridors || [];
  const shortName = currentLocation?.shortName || "Selected Area";

  const totalPoints = hourlyTrend.length || 12;
  const stepX = (580 - 55) / (totalPoints - 1 || 1);
  const speedCoords = hourlyTrend.map((p, i) => ({
    x: 55 + i * stepX,
    y: 180 - ((p.speed || 40) / 80) * 160,
    ...p
  }));
  const congCoords = hourlyTrend.map((p, i) => ({
    x: 55 + i * stepX,
    y: 180 - ((p.congestion || 35) / 100) * 160,
    ...p
  }));
  const speedLine = speedCoords.reduce((acc, p, i) => i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`, '');
  const speedArea = speedCoords.length > 0 ? `${speedLine} L ${speedCoords[speedCoords.length - 1].x} 180 L ${speedCoords[0].x} 180 Z` : '';
  const congLine = congCoords.reduce((acc, p, i) => i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`, '');
  const congArea = congCoords.length > 0 ? `${congLine} L ${congCoords[congCoords.length - 1].x} 180 L ${congCoords[0].x} 180 Z` : '';

  return (
    <div className="space-y-3.5">
      {/* 0. UNIFIED GLOBAL SEARCH BAR */}
      <UnifiedSearchBar 
        currentLocation={currentLocation} 
        onLocationChange={onLocationChange} 
      />

      {/* 1. THEME-AWARE SURGE TELEMETRY COMMAND STRIP */}
      <div className="p-3.5 sm:px-5 sm:py-3.5 rounded-2xl noir-velvet flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-uf-accent/15 border border-uf-accent/45 text-uf-accent flex-shrink-0">
            <Sparkles className="w-4 h-4 text-uf-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-uf-accent">
                AI Traffic Telemetry Executive Brief
              </span>
            </div>
            <p className="text-xs font-medium text-uf-chrome-muted mt-0.5">
              <strong className="text-uf-chrome-ink">{shortName}</strong>: {corridors[0]?.name || "Main Corridor"} throughput at <strong className="font-mono text-uf-accent">{currentLocation?.currentSpeed || 42} km/h</strong>. {currentLocation?.predictions?.[activeHorizon]?.action || "Dynamic traffic pacing active."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto flex-shrink-0">
          <button
            type="button"
            onClick={() => onSwitchView('traffic_map')}
            className="px-3.5 py-1.5 rounded-xl bg-uf-chrome-well hover:border-uf-accent/70 text-uf-chrome-ink text-xs font-semibold border border-uf-chrome-border transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Map className="w-3.5 h-3.5 text-uf-accent" />
            <span>Open GIS Map</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchView('predictions')}
            className="px-3.5 py-1.5 rounded-xl bg-uf-cta hover:opacity-90 text-uf-cta-ink text-xs font-extrabold transition-all flex items-center gap-1 whitespace-nowrap shadow-sm cursor-pointer"
          >
            <span>Inference</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* 2. SCULPTED KPI TELEMETRY STRIP WITH SEMANTIC COLOR TRIM */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div 
          onClick={() => onSwitchView('analytics')}
          className="luxury-card p-3.5 rounded-2xl border-t-2 border-t-emerald-500 hover:-translate-y-0.5 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[10px] text-uf-muted font-bold uppercase tracking-widest mb-1.5">
            <span className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center shrink-0">
                <Zap className="w-3 h-3" />
              </span>
              <span>Average Speed</span>
            </span>
            <span className={`font-mono font-bold text-xs ${kpis.avgSpeed?.trend === 'down' ? 'text-uf-err-ink' : 'text-uf-ok-ink'}`}>
              {kpis.avgSpeed?.change || "+2.5%"}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold font-mono text-uf-ink tracking-tight">
              {kpis.avgSpeed?.value || 42.6}
            </span>
            <span className="text-xs font-semibold text-uf-muted">km/h</span>
          </div>
          <span className="text-[10px] text-uf-muted block mt-0.5">Free-Flow: {kpis.avgSpeed?.optimal || 60} km/h target</span>
        </div>

        <div 
          onClick={() => onSwitchView('analytics')}
          className={`luxury-card p-3.5 rounded-2xl border-t-2 hover:-translate-y-0.5 transition-all cursor-pointer group ${
            (kpis.congestionLevel?.value || 30) > 70 ? 'border-t-rose-500' : (kpis.congestionLevel?.value || 30) > 40 ? 'border-t-amber-500' : 'border-t-emerald-500'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] text-uf-muted font-bold uppercase tracking-widest mb-1.5">
            <span className="flex items-center gap-1.5">
              <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                (kpis.congestionLevel?.value || 30) > 70
                  ? 'bg-rose-500/15 border-rose-500/30 text-rose-500'
                  : (kpis.congestionLevel?.value || 30) > 40
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-500'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
              }`}>
                <Activity className="w-3 h-3" />
              </span>
              <span>Congestion Level</span>
            </span>
            <span className={`font-bold text-xs ${
              (kpis.congestionLevel?.value || 30) > 70 ? 'text-uf-err-ink' : (kpis.congestionLevel?.value || 30) > 40 ? 'text-uf-accent' : 'text-uf-ok-ink'
            }`}>
              {kpis.congestionLevel?.status || "Moderate"}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold font-mono text-uf-ink tracking-tight">
              {kpis.congestionLevel?.value || 35}%
            </span>
            <span className="text-xs font-semibold text-uf-muted">{kpis.congestionLevel?.change || "-3.2%"}</span>
          </div>
          <div className="w-full bg-uf-elevated rounded-full h-1.5 mt-1.5 overflow-hidden">
            <div 
              className="h-full rounded-full transition-all duration-500" 
              style={{ 
                width: `${kpis.congestionLevel?.value || 35}%`,
                backgroundColor: kpis.congestionLevel?.color || "#38BDF8"
              }} 
            />
          </div>
        </div>

        <div 
          onClick={() => onSwitchView('traffic_map')}
          className="luxury-card p-3.5 rounded-2xl border-t-2 border-t-sky-500 hover:-translate-y-0.5 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[10px] text-uf-muted font-bold uppercase tracking-widest mb-1.5">
            <span className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-500 flex items-center justify-center shrink-0">
                <Radio className="w-3 h-3" />
              </span>
              <span>Active Sector Probes</span>
            </span>
            <span className="text-uf-ok-ink font-mono font-bold text-xs">
              {kpis.activeSensors?.rate || 98.4}% Rate
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold font-mono text-uf-ink tracking-tight">
              {kpis.activeSensors?.online || 840}
            </span>
            <span className="text-xs text-uf-muted">/ {kpis.activeSensors?.total || 860}</span>
          </div>
          <span className="text-[10px] text-uf-muted block mt-0.5 truncate">
            {currentLocation?.isRealtime ? "TomTom Flow API Verified" : "Autonomous Radar Loops"}
          </span>
        </div>

        <div 
          onClick={() => onSwitchView('predictions')}
          className="luxury-card p-3.5 rounded-2xl border-t-2 border-t-indigo-500 hover:-translate-y-0.5 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[10px] text-uf-muted font-bold uppercase tracking-widest mb-1.5">
            <span className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-500 flex items-center justify-center shrink-0">
                <BarChart3 className="w-3 h-3" />
              </span>
              <span>Forecast Surge</span>
            </span>
            <span className="text-uf-accent font-mono font-bold text-xs">
              +{activeHorizon}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-extrabold font-mono text-uf-ink tracking-tight truncate">
              {currentLocation?.predictions?.[activeHorizon]?.speed ? `${currentLocation.predictions[activeHorizon].speed} km/h` : (kpis.predictedTraffic?.value || "Moderate")}
            </span>
            <span className="text-xs font-semibold text-uf-accent font-mono">
              {currentLocation?.predictions?.[activeHorizon]?.confidence ? `${currentLocation.predictions[activeHorizon].confidence}%` : (kpis.predictedTraffic?.confidence || "95.4%")}
            </span>
          </div>
          <span className="text-[10px] text-uf-muted block mt-0.5 truncate">
            {currentLocation?.predictions?.[activeHorizon]?.risk || kpis.predictedTraffic?.description || "ST-GNN forecast profile"}
          </span>
        </div>
      </div>

      {/* 3. MIDDLE DUAL STAGE: PERFECTLY BALANCED COLUMNS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* LEFT COLUMN (7 COLS): 24-HOUR DYNAMICS + CONNECTED CORRIDORS */}
        <div className="lg:col-span-7 flex flex-col gap-3.5">
          {/* Card 1: 24-Hour Velocity & Delay Dynamics */}
          <div className="luxury-card p-4 sm:p-5 rounded-2xl border border-uf-border shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-uf-border/70">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-uf-accent/15 border border-uf-accent/30 text-uf-accent shrink-0">
                      <BarChart3 className="w-4 h-4" />
                    </span>
                    <h3 className="text-base font-bold text-uf-ink">
                      {shortName} — Traffic Velocity & Delay Dynamics
                    </h3>
                  </div>
                  <p className="text-xs text-uf-muted mt-0.5">
                    Continuous 24-hour speed (km/h) vs congestion delay (%) across monitored arteries
                  </p>
                </div>
                <div className="flex items-center gap-1.5 bg-uf-well border border-uf-border p-1 rounded-xl text-xs">
                  {['both', 'speed', 'congestion'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setActiveCurveFilter(f)}
                      className={`px-2.5 py-1 rounded-lg font-semibold capitalize transition-all ${
                        activeCurveFilter === f 
                          ? f === 'congestion' ? 'bg-[#BE123C] text-white shadow-xs' : 'bg-uf-cta text-uf-cta-ink shadow-xs' 
                          : 'text-uf-muted hover:text-uf-ink'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-uf-muted mt-3 mb-1.5">
                <div className="flex items-center gap-4">
                  {(activeCurveFilter === 'both' || activeCurveFilter === 'speed') && (
                    <span className="flex items-center gap-1.5 text-uf-ink font-semibold">
                      <span className="w-3.5 h-1 bg-uf-accent rounded-full"></span> Flow Speed (km/h)
                    </span>
                  )}
                  {(activeCurveFilter === 'both' || activeCurveFilter === 'congestion') && (
                    <span className="flex items-center gap-1.5 text-uf-ink font-semibold">
                      <span className="w-3.5 h-1 bg-[#FB7185] rounded-full border-dashed border-b"></span> Congestion Index (%)
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-uf-muted font-medium">
                  {currentLocation?.dataSource || "Real-Time Telemetry"}
                </span>
              </div>

              {/* High-Contrast Velocity Curve SVG */}
              <div className="relative w-full h-48 mt-1">
                <svg viewBox="0 0 600 200" className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="speedAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgb(var(--uf-accent))" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="rgb(var(--uf-accent))" stopOpacity="0.01" />
                    </linearGradient>
                    <linearGradient id="congAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FB7185" stopOpacity="0.20" />
                      <stop offset="100%" stopColor="#FB7185" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {/* Clean, visible gridlines */}
                  <line x1="45" y1="20" x2="585" y2="20" stroke="rgb(var(--uf-grid))" strokeDasharray="3 3" />
                  <line x1="45" y1="73" x2="585" y2="73" stroke="rgb(var(--uf-grid))" strokeDasharray="3 3" />
                  <line x1="45" y1="126" x2="585" y2="126" stroke="rgb(var(--uf-grid))" strokeDasharray="3 3" />
                  <line x1="45" y1="180" x2="585" y2="180" stroke="rgb(var(--uf-border-strong))" />

                  <text x="35" y="24" fill="rgb(var(--uf-muted))" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">80</text>
                  <text x="35" y="77" fill="rgb(var(--uf-muted))" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">50</text>
                  <text x="35" y="130" fill="rgb(var(--uf-muted))" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">25</text>
                  <text x="35" y="183" fill="rgb(var(--uf-muted))" fontSize="10" fontWeight="600" textAnchor="end" fontFamily="monospace">0</text>

                  {(activeCurveFilter === 'both' || activeCurveFilter === 'speed') && (
                    <g>
                      <path d={speedArea} fill="url(#speedAreaGrad)" />
                      <path d={speedLine} fill="none" stroke="rgb(var(--uf-accent))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      {speedCoords.map((p, i) => (
                        <circle
                          key={i}
                          cx={p.x}
                          cy={p.y}
                          r={hoveredTrendHour === i ? "6" : "3.5"}
                          fill="rgb(var(--uf-dot))"
                          stroke="rgb(var(--uf-accent))"
                          strokeWidth="2.5"
                          onMouseEnter={() => setHoveredTrendHour(i)}
                          onMouseLeave={() => setHoveredTrendHour(null)}
                          className="cursor-pointer transition-all"
                        />
                      ))}
                    </g>
                  )}

                  {(activeCurveFilter === 'both' || activeCurveFilter === 'congestion') && (
                    <g>
                      <path d={congArea} fill="url(#congAreaGrad)" />
                      <path d={congLine} fill="none" stroke="#FB7185" strokeWidth="2.2" strokeDasharray="4 4" strokeLinecap="round" strokeLinejoin="round" />
                      {congCoords.map((p, i) => (
                        <circle
                          key={i}
                          cx={p.x}
                          cy={p.y}
                          r={hoveredTrendHour === i ? "5.5" : "3"}
                          fill="rgb(var(--uf-dot))"
                          stroke="#FB7185"
                          strokeWidth="2"
                          onMouseEnter={() => setHoveredTrendHour(i)}
                          onMouseLeave={() => setHoveredTrendHour(null)}
                          className="cursor-pointer"
                        />
                      ))}
                    </g>
                  )}

                  {hourlyTrend.map((p, i) => {
                    const x = 55 + i * stepX;
                    return (
                      <text key={i} x={x} y="196" fill="rgb(var(--uf-muted))" fontSize="10" fontWeight="600" textAnchor="middle" fontFamily="monospace">
                        {p.hour}
                      </text>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-uf-border/70 flex items-center justify-between text-xs text-uf-muted">
              {hoveredTrendHour !== null && hourlyTrend[hoveredTrendHour] ? (
                <span className="font-semibold text-uf-ink">
                  At {hourlyTrend[hoveredTrendHour].hour} — Speed: <strong className="text-uf-accent">{hourlyTrend[hoveredTrendHour].speed} km/h</strong> | Congestion: <strong className="text-uf-err-ink">{hourlyTrend[hoveredTrendHour].congestion}%</strong>
                </span>
              ) : (
                <span>Hover over points to inspect specific velocity & congestion levels</span>
              )}
              <button
                onClick={() => onSwitchView('analytics')}
                className="text-xs font-bold text-uf-accent hover:text-uf-accent flex items-center gap-1"
              >
                <span>Analytics</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Card 2: Connected Arterial Corridors */}
          <div className="luxury-card p-4 rounded-2xl border border-uf-border shadow-xs">
            <div className="flex items-center justify-between mb-2.5 px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-uf-muted">
                Connected Arterial Corridors ({shortName})
              </span>
              <span className="text-[10px] font-mono text-uf-muted">Real-Time Speed & Delays</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(corridors.length > 0 ? corridors : [
                { id: "CR-01", name: 'Main Expressway Spine', speed: 48, length: '6.4 km', delay: '+2m', colorClass: 'bg-emerald-500' },
                { id: "CR-02", name: 'Central Transit Boulevard', speed: 32, length: '4.8 km', delay: '+6m', colorClass: 'bg-amber-500' },
                { id: "CR-03", name: 'North Ring Road Bypass', speed: 54, length: '9.2 km', delay: 'Normal', colorClass: 'bg-emerald-500' },
                { id: "CR-04", name: 'Financial Commercial Avenue', speed: 22, length: '3.1 km', delay: '+11m', colorClass: 'bg-red-500' },
              ]).map((route) => (
                <div key={route.id} className="p-2.5 rounded-xl bg-uf-well border border-uf-border flex items-center justify-between gap-2 shadow-2xs hover:bg-uf-card transition-all">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${route.colorClass || 'bg-[#CBD5E1]'}`}></span>
                    <div className="min-w-0">
                      <h5 className="font-bold text-uf-ink text-xs truncate">{route.name}</h5>
                      <span className="text-[10px] text-uf-muted">{route.length}</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="font-mono font-bold text-uf-ink text-xs block">{route.speed} km/h</span>
                    <span className={`text-[10px] font-bold ${route.status === 'Severe' ? 'text-uf-err-ink' : route.status === 'Heavy' ? 'text-uf-accent' : 'text-uf-ok-ink'}`}>
                      {route.delay}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 COLS): AI PREDICTION WORKBENCH + CONGESTION HOTSPOTS */}
        <div className="lg:col-span-5 flex flex-col gap-3.5">
          <CompactAiWorkbench 
            activeHorizon={activeHorizon}
            setActiveHorizon={setActiveHorizon}
            onOpenFullPredictions={() => onSwitchView('predictions')}
            currentLocation={currentLocation}
            onLocationChange={onLocationChange}
          />

          <div className="luxury-card p-4 rounded-2xl border border-uf-border shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-uf-border/70">
                <div className="flex items-center gap-1.5">
                  <span className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-uf-err-ink shrink-0">
                    <Flame className="w-4 h-4" />
                  </span>
                  <h4 className="text-xs font-bold text-uf-ink">Critical Congestion Hotspots ({shortName})</h4>
                </div>
                <button
                  onClick={() => onSwitchView('analytics')}
                  className="text-[11px] font-bold text-uf-accent hover:text-uf-accent flex items-center gap-0.5"
                >
                  <span>All Hotspots</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-2">
                {hotspots.slice(0, 4).map((hotspot, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-uf-well border border-uf-border flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-5 h-5 rounded-md font-mono font-bold flex items-center justify-center text-[10px] flex-shrink-0 ${
                        idx === 0 ? 'bg-uf-err-bg/60 text-uf-err-ink' : 'bg-uf-warn-bg/45 text-uf-accent'
                      }`}>
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <span className="font-bold text-uf-ink block text-xs truncate">{hotspot.name}</span>
                        <span className="text-[10px] text-uf-muted">{hotspot.speed} km/h • {hotspot.action}</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="font-mono font-bold text-uf-err-ink text-xs block">{hotspot.trend}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Ingestion & Telemetry Health Strip */}
            <div className="mt-3 pt-2 border-t border-uf-border/70 flex items-center justify-between text-[11px] text-uf-muted">
              <span className="flex items-center gap-1.5 text-uf-ok-ink font-semibold">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></span>
                Sensor Stream: 1,420 pkts/s
              </span>
              <span className="font-mono text-uf-muted">Drift: 0.012 PSI</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. FULL-WIDTH DAYTIME HOURLY LOAD DISTRIBUTION */}
      <div className="luxury-card p-4 rounded-2xl border border-uf-border shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-uf-muted flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-uf-accent" />
            {shortName} Daytime Hourly Load (06:00 – 20:00)
          </span>
          <span className="text-[10px] font-mono text-uf-muted">Congestion Relative Index</span>
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 sm:gap-2">
          {peakHours.map((hour, idx) => (
            <div key={idx} className="bg-uf-well p-2 rounded-xl border border-uf-border text-center">
              <span className="text-[10px] font-mono text-uf-muted block truncate">{hour.hour}</span>
              <span className={`text-xs font-mono font-bold block mt-0.5 ${
                hour.level === 'critical' ? 'text-uf-err-ink' : hour.level === 'high' ? 'text-uf-accent' : 'text-uf-ink'
              }`}>
                {hour.count}%
              </span>
              <div className="w-full bg-uf-elevated rounded-full h-1 mt-1 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    hour.level === 'critical' ? 'bg-[#FB7185]' : hour.level === 'high' ? 'bg-[#0284C7]' : 'bg-[#CBD5E1]'
                  }`}
                  style={{ width: `${Math.min(100, hour.count)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4.5 CITYWIDE 8-CORRIDOR LIVE HEALTH MATRIX */}
      <CitywideCorridorMatrix
        currentLocation={currentLocation}
        onLocationChange={onLocationChange}
      />

      {/* 5. METROPOLITAN NETWORK PACING & INFRASTRUCTURE TELEMETRY STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="luxury-card p-3 rounded-2xl border border-uf-border shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-uf-well text-uf-ok-ink border border-uf-border">
              <Radio className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-uf-muted block">Signal Headway</span>
              <span className="text-sm font-mono font-extrabold text-uf-ink block">+14s Green Wave</span>
            </div>
          </div>
        </div>

        <div className="luxury-card p-3 rounded-2xl border border-uf-border shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-uf-well text-uf-ink border border-uf-border">
              <Activity className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-uf-muted block">Dynamic VSL</span>
              <span className="text-sm font-mono font-extrabold text-uf-ink block">45 km/h Pacing</span>
            </div>
          </div>
        </div>

        <div className="luxury-card p-3 rounded-2xl border border-uf-border shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-uf-well text-uf-accent border border-uf-border">
              <Zap className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-uf-muted block">Ramp Ingress</span>
              <span className="text-sm font-mono font-extrabold text-uf-ink block">18 veh / min</span>
            </div>
          </div>
        </div>

        <div className="luxury-card p-3 rounded-2xl border border-uf-border shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-uf-well text-uf-ok-ink border border-uf-border">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-uf-muted block">Idle Conserved</span>
              <span className="text-sm font-mono font-extrabold text-uf-ink block">-15.4% Emissions</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
