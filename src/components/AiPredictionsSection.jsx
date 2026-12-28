import React, { useState } from 'react';
import { 
  Cpu, 
  Clock, 
  TrendingUp, 
  TrendingDown, 
  ShieldCheck, 
  AlertOctagon, 
  Sparkles, 
  RotateCw, 
  Sliders, 
  CheckCircle2, 
  Layers
} from 'lucide-react';
import UnifiedSearchBar from './UnifiedSearchBar';
import PolicyImpactSimulator from './PolicyImpactSimulator';
import { getLocationTraffic } from '../services/api';
import { generateLocationTelemetry } from '../services/trafficGenerator';

export default function AiPredictionsSection({ 
  activeHorizon, 
  setActiveHorizon,
  currentLocation,
  onLocationChange 
}) {
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationSuccess, setSimulationSuccess] = useState(false);
  const [policyOverrideActive, setPolicyOverrideActive] = useState(false);
  const [latencyMs, setLatencyMs] = useState('16.4ms');
  const [activePolicies, setActivePolicies] = useState({
    greenWave: true,
    vsl: true,
    rampMetering: false,
    corridorDiversion: true,
  });

  const handleExecuteOverride = () => {
    setPolicyOverrideActive(true);
    setActivePolicies({
      greenWave: true,
      vsl: true,
      rampMetering: true,
      corridorDiversion: true,
    });
    setTimeout(() => setPolicyOverrideActive(false), 4000);
  };

  const togglePolicy = (policyKey) => {
    setActivePolicies(prev => ({ ...prev, [policyKey]: !prev[policyKey] }));
  };

  const shortName = currentLocation?.shortName || "Selected Area";
  const currentSpeed = currentLocation?.currentSpeed || 42.0;
  const freeFlow = currentLocation?.freeFlowSpeed || 60.0;
  const congestion = currentLocation?.congestionPct || 35;
  const pred = currentLocation?.predictions?.[activeHorizon] || currentLocation?.predictions?.['15m'] || {
    speed: 40.0,
    congestion: 35,
    change: "+1.2 km/h",
    confidence: 95.4,
    risk: "Optimal Flow",
    action: "Steady corridor throughput; maintain active baseline timing"
  };

  const influences = currentLocation?.influences || [
    { factor: "Real-Time Road Segment Flow", weight: 46 },
    { factor: "Upstream Vehicle Inflow (t-15)", weight: 26 },
    { factor: "Spatial Intersection Topology", weight: 18 },
    { factor: "Rush-Hour Commuter Distribution", weight: 10 },
  ];

  const speed30 = currentLocation?.predictions?.['30m']?.speed || Math.round(currentSpeed * 0.91 * 10) / 10;
  const speed60 = currentLocation?.predictions?.['60m']?.speed || Math.round(currentSpeed * 1.05 * 10) / 10;
  const cong30 = currentLocation?.predictions?.['30m']?.congestion || congestion + 5;
  const cong60 = currentLocation?.predictions?.['60m']?.congestion || Math.max(10, congestion - 8);

  const forecastTimeline = [
    { time: 'Now', speed: currentSpeed, congestion: congestion },
    { time: '+15m', speed: currentLocation?.predictions?.['15m']?.speed || Math.round(currentSpeed * 0.96 * 10) / 10, congestion: currentLocation?.predictions?.['15m']?.congestion || congestion },
    { time: '+30m', speed: speed30, congestion: cong30 },
    { 
      time: '+45m', 
      speed: Math.round(((speed30 + speed60) / 2) * 10) / 10, 
      congestion: Math.round((cong30 + cong60) / 2) 
    },
    { time: '+60m', speed: speed60, congestion: cong60 },
  ];

  const handleRunSimulation = async () => {
    if (!currentLocation) return;
    setIsSimulating(true);
    setSimulationSuccess(false);
    const start = performance.now();

    const raw = await getLocationTraffic(currentLocation.lat, currentLocation.lon, currentLocation.name, activeHorizon);
    const updated = generateLocationTelemetry(currentLocation, raw);
    if (onLocationChange) onLocationChange(updated);

    const duration = (performance.now() - start).toFixed(1);
    setLatencyMs(`${duration}ms`);
    setIsSimulating(false);
    setSimulationSuccess(true);
    setTimeout(() => setSimulationSuccess(false), 3500);
  };

  const points = forecastTimeline.map((item, i) => ({
    x: 50 + i * 75,
    y: 110 - ((item.speed || 40) / 80) * 90,
    speed: item.speed,
    time: item.time
  }));
  const dPath = points.reduce((acc, p, i) => i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`, '');
  const areaPath = points.length > 0 ? `${dPath} L ${points[points.length - 1].x} 110 L ${points[0].x} 110 Z` : '';

  return (
    <div className="space-y-3.5">
      {/* Search Header across all pages */}
      <UnifiedSearchBar 
        currentLocation={currentLocation} 
        onLocationChange={onLocationChange} 
      />

      <div className="luxury-card rounded-2xl border border-uf-border shadow-sm p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-uf-border/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-uf-accent/15 text-uf-accent border border-uf-accent/30 shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-uf-ink tracking-tight">AI Predictive Inference Engine</h2>
              </div>
              <p className="text-xs text-uf-muted">
                Spatial-Temporal Graph Neural Network (ST-GNN) inference for {currentLocation?.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Forecast Horizon Tabs */}
            <div className="flex items-center bg-uf-well border border-uf-border/60 p-1 rounded-xl">
              {['15m', '30m', '60m'].map((horizon) => (
                <button
                  key={horizon}
                  type="button"
                  onClick={() => setActiveHorizon(horizon)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeHorizon === horizon ? 'bg-uf-cta text-uf-cta-ink shadow-sm' : 'text-uf-muted hover:text-uf-ink'
                  }`}
                >
                  {horizon === '15m' ? '+15 Mins' : horizon === '30m' ? '+30 Mins' : '+60 Mins'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRunSimulation}
              disabled={isSimulating}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] hover:from-[#1D4ED8] hover:to-[#0369A1] text-[#FFFFFF] text-xs font-semibold flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin text-white/80' : ''}`} />
              <span>{isSimulating ? 'Computing...' : 'Recalculate'}</span>
            </button>
          </div>
        </div>

        {simulationSuccess && (
          <div role="status" aria-live="polite" className="mt-3.5 p-3 rounded-xl bg-uf-ok-bg/45 border border-uf-ok-bdr/45 text-uf-ok-ink text-xs flex items-center justify-between animate-in fade-in slide-in-from-top-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-uf-ok-ink" />
              <span className="font-medium">
                Forecast refreshed with latest ST-GNN corridor telemetry.
              </span>
            </div>
            <span className="text-[11px] font-mono text-uf-ok-ink font-bold">{latencyMs} ({currentLocation?.dataSource})</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mt-3.5">
          <div className="p-3.5 rounded-xl bg-uf-well backdrop-blur-md border border-uf-border/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-uf-muted mb-1.5">
              <span className="font-medium">Predicted Speed (+{activeHorizon})</span>
              <Clock className="w-3.5 h-3.5 text-uf-accent" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-uf-ink tracking-tight">{pred.speed}</span>
              <span className="text-xs font-semibold text-uf-muted">km/h</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 text-xs font-medium">
              {pred.speed < currentSpeed ? (
                <span className="text-uf-err-ink flex items-center gap-0.5"><TrendingDown className="w-3.5 h-3.5" />{pred.change} drop</span>
              ) : (
                <span className="text-uf-ok-ink flex items-center gap-0.5"><TrendingUp className="w-3.5 h-3.5" />{pred.change} recovery</span>
              )}
              <span className="text-uf-muted">vs current {currentSpeed} km/h</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-uf-well backdrop-blur-md border border-uf-border/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-uf-muted mb-1.5">
              <span className="font-medium">Forecast Congestion</span>
              <AlertOctagon className="w-3.5 h-3.5 text-uf-accent" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-uf-ink tracking-tight">{pred.congestion}%</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                pred.congestion > 70 ? 'bg-uf-err-bg/60 text-uf-err-ink' : 'bg-uf-warn-bg/45 text-uf-accent'
              }`}>
                {pred.risk}
              </span>
            </div>
            <div className="w-full bg-uf-elevated rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  pred.congestion > 70 ? 'bg-[#FB7185]' : 'bg-uf-accent'
                }`}
                style={{ width: `${pred.congestion}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-uf-well backdrop-blur-md border border-uf-border/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-uf-muted mb-1.5">
              <span className="font-medium">Model Confidence</span>
              <ShieldCheck className="w-3.5 h-3.5 text-uf-ok-ink" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-uf-ink tracking-tight">{pred.confidence}%</span>
            </div>
            <p className="text-[10px] text-uf-muted mt-1.5">Bayesian ensemble variance &lt; 1.2%</p>
          </div>

          <div className="p-3.5 rounded-xl bg-uf-well backdrop-blur-md border border-uf-border/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-uf-muted mb-1.5">
              <span className="font-medium">Monitored Area</span>
            </div>
            <h4 className="text-xs font-bold text-uf-ink truncate">
              {shortName}
            </h4>
            <div className="flex items-center justify-between text-xs text-uf-muted mt-1.5 pt-1.5 border-t border-uf-border/60">
              <span>Current: <strong className="text-uf-ink">{currentSpeed} km/h</strong></span>
              <span>Free-Flow: <strong className="text-uf-ink">{freeFlow} km/h</strong></span>
            </div>
          </div>
        </div>

        <div className="mt-3 p-3.5 rounded-xl noir-velvet flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <div className="p-2 rounded-lg bg-uf-accent/15 text-uf-accent border border-uf-accent/45 shadow-sm mt-0.5">
              <Sparkles className="w-3.5 h-3.5 text-uf-accent" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-uf-accent">AI Prescriptive Recommendation</span>
                <span className="text-[10px] bg-uf-chrome-well text-uf-chrome-ink border border-uf-chrome-border font-mono px-1.5 py-0.5 rounded font-semibold">Autonomous Level 3</span>
              </div>
              <p className="text-xs font-medium text-uf-chrome-ink mt-0.5">"{pred.action}"</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExecuteOverride}
            className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold shadow-sm transition-all whitespace-nowrap self-start sm:self-auto cursor-pointer ${
              policyOverrideActive
                ? 'bg-emerald-700 border-emerald-500/60 text-white'
                : 'bg-uf-cta hover:opacity-90 border-transparent text-uf-cta-ink'
            }`}
          >
            {policyOverrideActive ? 'Override Engaged (4/4 Active)' : 'Execute Policy Override'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 mt-3.5">
          <div className="p-3.5 rounded-xl bg-uf-well backdrop-blur-md border border-uf-border/60">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-uf-ink">Prediction Factor Breakdown</h3>
                <p className="text-xs text-uf-muted">Shapley value contributions for {shortName}</p>
              </div>
              <Sliders className="w-4 h-4 text-uf-muted" />
            </div>
            <div className="space-y-3.5">
              {influences.map((inf, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-uf-ink">{inf.factor}</span>
                    <span className="font-mono font-bold text-uf-ink">{inf.weight}%</span>
                  </div>
                  <div className="w-full bg-uf-elevated rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${idx === 0 ? 'bg-[#0284C7]' : idx === 1 ? 'bg-[#94A3B8]' : idx === 2 ? 'bg-uf-accent' : 'bg-[#10B981]'}`}
                      style={{ width: `${inf.weight}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-uf-border/60 flex items-center justify-between text-[11px] text-uf-muted">
              <span>Spatial Graph Weight: <strong className="text-uf-ink">0.84</strong></span>
              <span>Periodicity Fit: <strong className="text-uf-ink">0.92</strong></span>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-uf-well backdrop-blur-md border border-uf-border/60 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-uf-ink">Projected 60-Minute Velocity Trajectory</h3>
                <p className="text-xs text-uf-muted">Forecasted velocity (km/h) across time horizons in {shortName}</p>
              </div>
              <span className="text-[10px] font-mono bg-uf-elevated text-uf-secondary px-2 py-0.5 rounded font-semibold">
                ST-GNN Feed
              </span>
            </div>

            <div className="relative w-full h-44">
              <svg viewBox="0 0 400 150" className="w-full h-full overflow-visible">
                <defs>
                  <linearGradient id="predCurveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgb(var(--uf-accent))" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="rgb(var(--uf-accent))" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="40" y1="20" x2="380" y2="20" stroke="rgb(var(--uf-grid))" strokeDasharray="3 3" />
                <line x1="40" y1="65" x2="380" y2="65" stroke="rgb(var(--uf-grid))" strokeDasharray="3 3" />
                <line x1="40" y1="110" x2="380" y2="110" stroke="rgb(var(--uf-grid))" strokeDasharray="3 3" />
                <text x="32" y="24" fill="rgb(var(--uf-muted))" fontSize="10" textAnchor="end" fontFamily="monospace">80</text>
                <text x="32" y="69" fill="rgb(var(--uf-muted))" fontSize="10" textAnchor="end" fontFamily="monospace">40</text>
                <text x="32" y="114" fill="rgb(var(--uf-muted))" fontSize="10" textAnchor="end" fontFamily="monospace">0</text>

                <g>
                  <path d={areaPath} fill="url(#predCurveGrad)" />
                  <path d={dPath} fill="none" stroke="rgb(var(--uf-accent))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {points.map((p, i) => (
                    <g key={i}>
                      <circle cx={p.x} cy={p.y} r="4.5" fill="rgb(var(--uf-dot))" stroke="rgb(var(--uf-accent))" strokeWidth="2.5" />
                      <text x={p.x} y={p.y - 9} fill="rgb(var(--uf-ink))" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="monospace">{p.speed}</text>
                      <text x={p.x} y="130" fill="rgb(var(--uf-muted))" fontSize="10" textAnchor="middle" fontWeight="500">{p.time}</text>
                    </g>
                  ))}
                </g>
              </svg>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-uf-muted">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-uf-accent"></span>Predicted velocity trajectory</span>
              <span className="font-mono text-[11px] text-uf-muted">Telemetry: {currentLocation?.dataSource || "Live"}</span>
            </div>
          </div>
        </div>

        {/* DENSE LOWER VIEWPORT SECTION: AUTONOMOUS MITIGATION POLICY SIMULATION DECK */}
        <div className="mt-3.5 pt-3.5 border-t border-uf-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-uf-accent/15 text-uf-accent border border-uf-accent/30 shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-uf-ink">Autonomous Mitigation Policy Simulation Deck</h3>
                <p className="text-[11px] text-uf-muted">Real-time scenario testing for automated signal and flow intervention</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-uf-muted font-medium">Active Interventions:</span>
              <span className="font-mono font-bold text-uf-ok-ink">
                {Object.values(activePolicies).filter(Boolean).length} / 4 Engaged
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Policy 1: Green Wave */}
            <div 
              onClick={() => togglePolicy('greenWave')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.greenWave 
                  ? 'bg-uf-ok-bg/45 border-uf-ok-bdr/45 shadow-sm' 
                  : 'bg-uf-well border-uf-border/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-uf-muted">Strategy #1</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.greenWave ? 'bg-emerald-700 text-[#FFFFFF]' : 'bg-uf-elevated text-uf-muted'
                }`}>
                  {activePolicies.greenWave ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-uf-ink">Coordinated Green Wave</h4>
              <p className="text-[10px] text-uf-muted mt-1">Extends phase timing by +14s along primary arterial to dissipate platoons.</p>
              <div className="mt-2 pt-2 border-t border-uf-border/60 flex items-center justify-between text-[11px]">
                <span className="text-uf-muted">Queue Delay</span>
                <span className="font-mono font-bold text-uf-ok-ink">-24% Drop</span>
              </div>
            </div>

            {/* Policy 2: VSL Dynamic Speed */}
            <div 
              onClick={() => togglePolicy('vsl')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.vsl 
                  ? 'bg-uf-ok-bg/45 border-uf-ok-bdr/45 shadow-sm' 
                  : 'bg-uf-well border-uf-border/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-uf-muted">Strategy #2</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.vsl ? 'bg-emerald-700 text-[#FFFFFF]' : 'bg-uf-elevated text-uf-muted'
                }`}>
                  {activePolicies.vsl ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-uf-ink">Dynamic Speed Harmonization</h4>
              <p className="text-[10px] text-uf-muted mt-1">Harmonizes inbound speed to 45 km/h to prevent shockwave propagation.</p>
              <div className="mt-2 pt-2 border-t border-uf-border/60 flex items-center justify-between text-[11px]">
                <span className="text-uf-muted">Shockwave Risk</span>
                <span className="font-mono font-bold text-uf-ok-ink">-88% Mitigated</span>
              </div>
            </div>

            {/* Policy 3: Ramp Metering */}
            <div 
              onClick={() => togglePolicy('rampMetering')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.rampMetering 
                  ? 'bg-uf-ok-bg/45 border-uf-ok-bdr/45 shadow-sm' 
                  : 'bg-uf-well border-uf-border/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-uf-muted">Strategy #3</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.rampMetering ? 'bg-emerald-700 text-[#FFFFFF]' : 'bg-uf-elevated text-uf-muted'
                }`}>
                  {activePolicies.rampMetering ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-uf-ink">Adaptive Ramp Metering</h4>
              <p className="text-[10px] text-uf-muted mt-1">Regulates merge ingress to 16 veh/min to preserve expressway capacity.</p>
              <div className="mt-2 pt-2 border-t border-uf-border/60 flex items-center justify-between text-[11px]">
                <span className="text-uf-muted">Mainline Speed</span>
                <span className="font-mono font-bold text-uf-ok-ink">+8.2 km/h</span>
              </div>
            </div>

            {/* Policy 4: Corridor Diversion */}
            <div 
              onClick={() => togglePolicy('corridorDiversion')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.corridorDiversion 
                  ? 'bg-uf-ok-bg/45 border-uf-ok-bdr/45 shadow-sm' 
                  : 'bg-uf-well border-uf-border/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-uf-muted">Strategy #4</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.corridorDiversion ? 'bg-emerald-700 text-[#FFFFFF]' : 'bg-uf-elevated text-uf-muted'
                }`}>
                  {activePolicies.corridorDiversion ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-uf-ink">VMS Corridor Diversion</h4>
              <p className="text-[10px] text-uf-muted mt-1">Re-routes 14% of non-local through traffic via dynamic digital signs.</p>
              <div className="mt-2 pt-2 border-t border-uf-border/60 flex items-center justify-between text-[11px]">
                <span className="text-uf-muted">Corridor Load</span>
                <span className="font-mono font-bold text-uf-ok-ink">-18% Volume</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Signal Pacing & CO2 Policy Impact Simulator */}
      <PolicyImpactSimulator currentLocation={currentLocation} />
    </div>
  );
}
