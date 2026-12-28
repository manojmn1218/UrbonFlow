import React, { useState } from 'react';
import { 
  Map, 
  BarChart3, 
  Cpu, 
  Flame, 
  ChevronRight, 
  Clock, 
  Radio,
  Activity,
  Zap
} from 'lucide-react';
import CompactAiWorkbench from './CompactAiWorkbench';
import UnifiedSearchBar from './UnifiedSearchBar';
import CitywideCorridorMatrix from './CitywideCorridorMatrix';

const HERO_GRAPH_NODES = [
  { code: 'HEB', label: 'Hebbal', x: 76, y: 36 },
  { code: 'KRP', label: 'KR Puram', x: 220, y: 46 },
  { code: 'IND', label: 'Indiranagar', x: 146, y: 88 },
  { code: 'WHI', label: 'Whitefield', x: 312, y: 94 },
  { code: 'JAY', label: 'Jayanagar', x: 64, y: 142 },
  { code: 'KOR', label: 'Koramangala', x: 128, y: 132 },
  { code: 'HSR', label: 'HSR', x: 174, y: 162 },
  { code: 'BEL', label: 'Bellandur', x: 244, y: 144 },
];

const HERO_GRAPH_EDGES = [
  ['HEB', 'IND'], ['HEB', 'KRP'], ['HEB', 'JAY'],
  ['KRP', 'IND'], ['KRP', 'WHI'], ['KRP', 'BEL'],
  ['IND', 'KOR'], ['IND', 'BEL'],
  ['KOR', 'JAY'], ['KOR', 'HSR'], ['HSR', 'BEL'], ['BEL', 'WHI'],
];

const HERO_NODE_MAP = Object.fromEntries(HERO_GRAPH_NODES.map((n) => [n.code, n]));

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

  const currentSpeedVal = currentLocation?.currentSpeed ?? kpis.avgSpeed?.value ?? 42.6;
  const optimalSpeedVal = kpis.avgSpeed?.optimal || 60;
  const congestionVal = currentLocation?.congestionPct ?? kpis.congestionLevel?.value ?? 35;
  const congestionStatus = kpis.congestionLevel?.status || (congestionVal > 70 ? 'Critical' : congestionVal > 40 ? 'Moderate' : 'Optimal Flow');
  const heroPred = currentLocation?.predictions?.[activeHorizon] || currentLocation?.predictions?.['15m'] || {};
  const heroPredSpeed = heroPred.speed ?? currentSpeedVal;
  const heroConfidence = heroPred.confidence ? `${heroPred.confidence}%` : (kpis.predictedTraffic?.confidence || "95.4%");
  const heroAction = heroPred.action || "Dynamic traffic pacing active across core Bengaluru arteries.";
  const speedSaturationPct = Math.min(100, Math.max(8, Math.round((Number(currentSpeedVal) / Number(optimalSpeedVal || 60)) * 100)));

  const locNameLower = (currentLocation?.name || '').toLowerCase();
  const activeNodeCode =
    currentLocation?.code ||
    (locNameLower.includes('indiranagar') ? 'IND'
      : locNameLower.includes('koramangala') ? 'KOR'
      : locNameLower.includes('whitefield') ? 'WHI'
      : locNameLower.includes('hebbal') ? 'HEB'
      : locNameLower.includes('bellandur') ? 'BEL'
      : locNameLower.includes('hsr') ? 'HSR'
      : locNameLower.includes('jayanagar') ? 'JAY'
      : locNameLower.includes('puram') ? 'KRP'
      : 'IND');
  const flowDurationSec = Math.max(1.8, Math.min(5.2, 160 / Number(currentSpeedVal || 40))).toFixed(2);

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
    <div className="w-full">
      {/* FULL-BLEED SWISS ARCHITECTURAL HERO WITH Z-AXIS LIVING SPECIMEN */}
      <section className="w-full uf-hero-band">
        <div className="absolute inset-0 uf-grid-8 pointer-events-none opacity-65" aria-hidden="true" />
        <div className="absolute inset-0 uf-studio-keylight pointer-events-none" aria-hidden="true" />

        {/* Hero Inner Swiss Grid */}
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:pt-14 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center relative">
            {/* Hero Editorial Lead (7 cols — generous negative space around monumental type) */}
            <div className="lg:col-span-7 relative z-10 space-y-6 lg:pr-8">
              <div className="space-y-4">
                <p className="text-uf-caption font-semibold text-uf-chrome-muted tracking-wide">
                  {currentLocation?.isRealtime ? 'Bengaluru Live Telemetry' : 'Bengaluru 8-Corridor Spatial Graph'}
                </p>
                <h1 className="text-uf-display text-uf-chrome-ink break-words">
                  {shortName}
                  <span className="block text-uf-accent font-bold opacity-90">
                    Corridor
                  </span>
                </h1>
                <p className="text-uf-body text-uf-chrome-muted max-w-xl leading-relaxed pt-1">
                  Primary arterial movement along <strong className="text-uf-chrome-ink font-semibold">{corridors[0]?.name || 'Main Corridor'}</strong> is{' '}
                  <strong className="font-mono text-uf-accent">{currentSpeedVal} km/h</strong>. {heroAction}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onSwitchView('traffic_map')}
                  className="px-5 py-2.5 rounded-xl bg-uf-cta hover:opacity-90 text-uf-cta-ink text-xs font-extrabold transition-all flex items-center gap-2 whitespace-nowrap shadow-glass-sm cursor-pointer"
                >
                  <Map className="w-4 h-4" />
                  <span>Open GIS Router</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchView('predictions')}
                  className="px-5 py-2.5 rounded-xl bg-uf-chrome-well/80 hover:border-uf-accent/60 text-uf-chrome-ink text-xs font-bold border border-uf-chrome-border transition-all flex items-center gap-2 whitespace-nowrap backdrop-blur-md cursor-pointer"
                >
                  <Cpu className="w-3.5 h-3.5 text-uf-accent" />
                  <span>Neural Forecast Studio</span>
                </button>

                {/* Inline Horizon Quick Switcher */}
                <div className="flex items-center bg-uf-chrome-well/80 border border-uf-chrome-border p-1 rounded-xl backdrop-blur-md">
                  {['15m', '30m', '60m'].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setActiveHorizon(h)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        activeHorizon === h
                          ? 'bg-uf-cta text-uf-cta-ink shadow-xs'
                          : 'text-uf-chrome-muted hover:text-uf-chrome-ink'
                      }`}
                    >
                      +{h}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Hero Right (5 cols): Z-Axis Breaking Image Specimen + Living Flow Graph + Foreground Liquid Readout */}
            <div className="lg:col-span-5 relative mt-4 lg:mt-0">
              {/* Background Architectural Corridor Index Motif behind the Z-axis Specimen */}
              <div
                aria-hidden="true"
                className="hidden lg:block absolute -top-12 -right-2 text-[152px] font-black font-mono tracking-tighter leading-none text-uf-chrome-ink/[0.06] pointer-events-none select-none z-0"
              >
                {activeNodeCode}
              </div>

              {/* Z-Axis Visual Plane 1: Framed Aerial Backdrop + Living 8-Node Graph (breaks leftward over grid border) */}
              <div className="relative z-20 lg:-ml-12 rounded-2xl overflow-hidden uf-real-shadow border border-uf-chrome-border/80 bg-[#0A0F1A] aspect-[16/10]">
                <picture aria-hidden="true">
                  <source srcSet="/images/traffic-bg.webp" type="image/webp" />
                  <img
                    src="/images/traffic-bg.jpg"
                    alt="Bengaluru arterial traffic corridor telemetry frame"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-45 scale-[1.03] pointer-events-none select-none"
                  />
                </picture>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-tr from-[#070B14]/92 via-[#0F172A]/68 to-[#0B1220]/45"
                />

                {/* ONE LIVING HERO MOMENT: Real-Speed Calibrated 8-Node ST-GNN Flow Topology */}
                <svg
                  viewBox="0 0 360 190"
                  className="relative z-10 w-full h-full"
                  role="img"
                  aria-label={`Live Bengaluru 8-corridor ST-GNN graph highlighting ${shortName}`}
                >
                  {HERO_GRAPH_EDGES.map(([a, b]) => {
                    const na = HERO_NODE_MAP[a];
                    const nb = HERO_NODE_MAP[b];
                    const touchesActive = a === activeNodeCode || b === activeNodeCode;
                    return (
                      <g key={`${a}-${b}`}>
                        <line
                          x1={na.x}
                          y1={na.y}
                          x2={nb.x}
                          y2={nb.y}
                          stroke={touchesActive ? 'rgba(56, 189, 248, 0.35)' : 'rgba(148, 163, 184, 0.22)'}
                          strokeWidth={touchesActive ? '1.8' : '1'}
                        />
                        {touchesActive && (
                          <line
                            x1={na.x}
                            y1={na.y}
                            x2={nb.x}
                            y2={nb.y}
                            stroke="#38BDF8"
                            strokeWidth="2.2"
                            strokeDasharray="6 6"
                            strokeLinecap="round"
                            className="uf-flow-path"
                            style={{ animationDuration: `${flowDurationSec}s` }}
                          />
                        )}
                      </g>
                    );
                  })}

                  {HERO_GRAPH_NODES.map((node) => {
                    const isFocused = node.code === activeNodeCode;
                    return (
                      <g key={node.code}>
                        {isFocused && (
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r="11"
                            fill="rgba(56, 189, 248, 0.16)"
                            stroke="rgba(56, 189, 248, 0.45)"
                            strokeWidth="1"
                          />
                        )}
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={isFocused ? '5' : '3.2'}
                          fill={isFocused ? '#38BDF8' : '#E2E8F0'}
                          stroke="#0A0F1A"
                          strokeWidth="1.5"
                        />
                        <text
                          x={node.x}
                          y={node.y - (isFocused ? 14 : 8)}
                          fill={isFocused ? '#38BDF8' : 'rgba(226, 232, 240, 0.72)'}
                          fontSize={isFocused ? '9.5' : '8'}
                          fontWeight={isFocused ? '700' : '600'}
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          {node.code}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-[#090D16]/75 backdrop-blur-md border border-white/10 text-[10px] font-mono text-slate-200">
                  ST-GNN Spatial Mesh ({activeNodeCode})
                </div>
              </div>

              {/* Z-Axis Visual Plane 2: Frosted Liquid Glass Readout overlapping bottom image edge */}
              <div className="relative z-30 -mt-10 sm:-mt-12 mx-3 sm:mx-4 lg:-ml-16 lg:mr-6 glass-hero uf-real-shadow p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-uf-accent flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" />
                    Corridor Flow Velocity
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    congestionVal > 70
                      ? 'bg-uf-err-bg/65 border-uf-err-bdr/45 text-uf-err-ink'
                      : congestionVal > 40
                        ? 'bg-uf-warn-bg/65 border-uf-accent/35 text-uf-accent'
                        : 'bg-uf-ok-bg/65 border-uf-ok-bdr/45 text-uf-ok-ink'
                  }`}>
                    {congestionStatus}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-uf-metric font-mono text-uf-chrome-ink">
                      {currentSpeedVal}
                    </span>
                    <span className="text-sm font-semibold text-uf-chrome-muted">km/h</span>
                  </div>
                  <span className={`font-mono text-xs font-bold ${
                    kpis.avgSpeed?.trend === 'down' ? 'text-uf-err-ink' : 'text-uf-ok-ink'
                  }`}>
                    {kpis.avgSpeed?.change || '+2.5%'} vs baseline
                  </span>
                </div>

                {/* Throughput Saturation Meter */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] text-uf-chrome-muted mb-1">
                    <span>Throughput Efficiency</span>
                    <span className="font-mono font-bold text-uf-chrome-ink">{speedSaturationPct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-uf-chrome-well/90 overflow-hidden border border-uf-chrome-border/60">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0EA5E9] to-[#10B981] transition-all duration-500"
                      style={{ width: `${speedSaturationPct}%` }}
                    />
                  </div>
                </div>

                {/* 3 Frosted Telemetry Cells */}
                <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-uf-chrome-border/60">
                  <div className="p-2 rounded-xl bg-uf-chrome-well/65 border border-uf-chrome-border/70">
                    <span className="text-[10px] uppercase tracking-wider text-uf-chrome-muted block">Free-Flow</span>
                    <span className="text-xs font-mono font-bold text-uf-chrome-ink mt-0.5 block">
                      {optimalSpeedVal} km/h
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-uf-chrome-well/65 border border-uf-chrome-border/70">
                    <span className="text-[10px] uppercase tracking-wider text-uf-chrome-muted block">+{activeHorizon} Forecast</span>
                    <span className="text-xs font-mono font-bold text-uf-accent mt-0.5 block">
                      {heroPredSpeed} km/h
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-uf-chrome-well/65 border border-uf-chrome-border/70">
                    <span className="text-[10px] uppercase tracking-wider text-uf-chrome-muted block">Confidence</span>
                    <span className="text-xs font-mono font-bold text-uf-ok-ink mt-0.5 block">
                      {heroConfidence}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DOCKED GLASS SEARCH & NODE SELECTOR BRIDGING HERO AND WORKSPACE */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-30">
        <UnifiedSearchBar 
          currentLocation={currentLocation} 
          onLocationChange={onLocationChange}
          variant="docked"
        />
      </div>

      {/* ALIGNED SWISS-GRID ANALYTICAL WORKSPACE CONTAINER (generous vertical breathing space) */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-10">
        {/* TELEMETRY KPI STRIP */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-uf-h3 font-bold text-uf-ink">Corridor Telemetry</h2>
            <span className="text-uf-caption font-mono text-uf-muted">{currentLocation?.dataSource || 'ST-GNN 8-Node Model'}</span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div 
              onClick={() => onSwitchView('analytics')}
              className="luxury-card p-4 rounded-2xl hover:-translate-y-0.5 hover:border-uf-accent/45 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-uf-muted mb-2">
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
                <span className="text-uf-h1 font-mono text-uf-ink">
                  {kpis.avgSpeed?.value || 42.6}
                </span>
                <span className="text-xs font-semibold text-uf-muted">km/h</span>
              </div>
              <span className="text-uf-caption text-uf-muted block mt-1">Free-Flow: {kpis.avgSpeed?.optimal || 60} km/h target</span>
            </div>

            <div 
              onClick={() => onSwitchView('analytics')}
              className="luxury-card p-4 rounded-2xl hover:-translate-y-0.5 hover:border-uf-accent/45 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-uf-muted mb-2">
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
                <span className="text-uf-h1 font-mono text-uf-ink">
                  {kpis.congestionLevel?.value || 35}%
                </span>
                <span className="text-xs font-semibold text-uf-muted">{kpis.congestionLevel?.change || "-3.2%"}</span>
              </div>
              <div className="w-full bg-uf-elevated rounded-full h-1.5 mt-2 overflow-hidden">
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
              className="luxury-card p-4 rounded-2xl hover:-translate-y-0.5 hover:border-uf-accent/45 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-uf-muted mb-2">
                <span className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-500 flex items-center justify-center shrink-0">
                    <Radio className="w-3 h-3" />
                  </span>
                  <span>Active Probes</span>
                </span>
                <span className="text-uf-ok-ink font-mono font-bold text-xs">
                  {kpis.activeSensors?.rate || 98.4}%
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-uf-h1 font-mono text-uf-ink">
                  {kpis.activeSensors?.online || 840}
                </span>
                <span className="text-xs text-uf-muted">/ {kpis.activeSensors?.total || 860}</span>
              </div>
              <span className="text-uf-caption text-uf-muted block mt-1 truncate">
                {currentLocation?.isRealtime ? "TomTom Flow API Verified" : "Corridor Sensor Mesh"}
              </span>
            </div>

            <div 
              onClick={() => onSwitchView('predictions')}
              className="luxury-card p-4 rounded-2xl hover:-translate-y-0.5 hover:border-uf-accent/45 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-uf-muted mb-2">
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
                <span className="text-uf-h1 font-mono text-uf-ink truncate">
                  {heroPred.speed ? `${heroPred.speed} km/h` : (kpis.predictedTraffic?.value || "Moderate")}
                </span>
                <span className="text-xs font-semibold text-uf-accent font-mono">
                  {heroConfidence}
                </span>
              </div>
              <span className="text-uf-caption text-uf-muted block mt-1 truncate">
                {heroPred.risk || kpis.predictedTraffic?.description || "ST-GNN forecast profile"}
              </span>
            </div>
          </div>
        </div>

        {/* TIER 2: DUAL ANALYTICAL STAGE (6-PT GRID RHYTHM gap-6) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN (7 COLS): 24-HOUR DYNAMICS + CONNECTED CORRIDORS */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Card 1: 24-Hour Velocity & Delay Dynamics */}
            <div className="luxury-card p-6 rounded-2xl flex flex-col justify-between">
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
                      type="button"
                      onClick={() => setActiveCurveFilter(f)}
                      className={`px-2.5 py-1 rounded-lg font-semibold capitalize transition-all cursor-pointer ${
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
                type="button"
                onClick={() => onSwitchView('analytics')}
                className="text-xs font-bold text-uf-accent hover:text-uf-accent flex items-center gap-1 cursor-pointer"
              >
                <span>Analytics</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Card 2: Connected Arterial Corridors */}
          <div className="luxury-card p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-uf-h3 font-bold text-uf-ink">
                Connected Arterial Corridors ({shortName})
              </h3>
              <span className="text-uf-caption font-mono text-uf-muted">Current Speed &amp; Delay</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(corridors.length > 0 ? corridors : [
                { id: "CR-01", name: 'Main Expressway Spine', speed: 48, length: '6.4 km', delay: '+2m', colorClass: 'bg-emerald-500' },
                { id: "CR-02", name: 'Central Transit Boulevard', speed: 32, length: '4.8 km', delay: '+6m', colorClass: 'bg-amber-500' },
                { id: "CR-03", name: 'North Ring Road Bypass', speed: 54, length: '9.2 km', delay: 'Normal', colorClass: 'bg-emerald-500' },
                { id: "CR-04", name: 'Financial Commercial Avenue', speed: 22, length: '3.1 km', delay: '+11m', colorClass: 'bg-red-500' },
              ]).map((route) => (
                <div key={route.id} className="p-3 rounded-xl glass-well flex items-center justify-between gap-2 shadow-2xs hover:bg-uf-card hover:border-uf-accent/45 transition-all">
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
        <div className="lg:col-span-5 flex flex-col gap-6">
          <CompactAiWorkbench 
            activeHorizon={activeHorizon}
            setActiveHorizon={setActiveHorizon}
            onOpenFullPredictions={() => onSwitchView('predictions')}
            currentLocation={currentLocation}
            onLocationChange={onLocationChange}
          />

          <div className="luxury-card p-6 rounded-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-uf-border/70">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-uf-err-ink shrink-0">
                    <Flame className="w-4 h-4" />
                  </span>
                  <h4 className="text-uf-h3 font-bold text-uf-ink">Critical Congestion Hotspots ({shortName})</h4>
                </div>
                <button
                  type="button"
                  onClick={() => onSwitchView('analytics')}
                  className="text-xs font-bold text-uf-accent hover:text-uf-accent flex items-center gap-1 cursor-pointer"
                >
                  <span>All Hotspots</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-2">
                {hotspots.slice(0, 4).map((hotspot, idx) => (
                  <div key={idx} className="p-3 rounded-xl glass-well flex items-center justify-between text-xs hover:border-uf-accent/40 transition-all">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                        idx === 0 ? 'bg-rose-500' : 'bg-uf-accent'
                      }`} />
                      <div className="min-w-0">
                        <span className="font-bold text-uf-ink block text-xs truncate">{hotspot.name}</span>
                        <span className="text-[11px] text-uf-muted">{hotspot.speed} km/h — {hotspot.action}</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="font-mono font-bold text-uf-err-ink text-xs block">{hotspot.trend}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Model Grounding Summary */}
            <div className="mt-3 pt-2 border-t border-uf-border/70 flex items-center justify-between text-[11px] text-uf-muted">
              <span>ST-GNN Test MAE: <strong className="font-mono text-uf-ink">2.11 km/h</strong></span>
              <span className="font-mono text-uf-muted">8 Corridors (2023–2026)</span>
            </div>
          </div>
        </div>
      </div>

      {/* FULL-WIDTH DAYTIME HOURLY LOAD DISTRIBUTION */}
      <div className="luxury-card p-6 rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-uf-h3 font-bold text-uf-ink flex items-center gap-2">
            <Clock className="w-4 h-4 text-uf-accent" />
            {shortName} Daytime Hourly Load (06:00 – 20:00)
          </h3>
          <span className="text-uf-caption font-mono text-uf-muted">Congestion Relative Index</span>
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-[repeat(15,minmax(0,1fr))] gap-2">
          {peakHours.map((hour, idx) => (
            <div key={idx} className="glass-well p-2 rounded-xl text-center">
              <span className="text-[10px] font-mono text-uf-muted block truncate">{hour.hour}</span>
              <span className={`text-xs font-mono font-bold block mt-0.5 ${
                hour.level === 'critical' ? 'text-uf-err-ink' : hour.level === 'high' ? 'text-uf-accent' : 'text-uf-ink'
              }`}>
                {hour.count}%
              </span>
              <div className="w-full bg-uf-elevated rounded-full h-1 mt-1 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    hour.level === 'critical' ? 'bg-[#FB7185]' : hour.level === 'high' ? 'bg-uf-accent' : 'bg-uf-strong'
                  }`}
                  style={{ width: `${Math.min(100, hour.count)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CITYWIDE 8-CORRIDOR LIVE HEALTH MATRIX */}
      <CitywideCorridorMatrix
        currentLocation={currentLocation}
        onLocationChange={onLocationChange}
      />
      </div>
    </div>
  );
}
