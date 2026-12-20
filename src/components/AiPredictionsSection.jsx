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

      <div className="luxury-card rounded-2xl border border-[#E2DDD2] shadow-sm p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[#E2DDD2]/50">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#F4F1EA] text-[#7C5C22] border border-[#E2DDD2]">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-lg font-bold text-[#102820] tracking-tight">AI Predictive Inference Engine</h2>
              </div>
              <p className="text-xs text-[#4A5A53]">
                Spatial-Temporal Graph Neural Network (ST-GNN) inference for {currentLocation?.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Forecast Horizon Tabs */}
            <div className="flex items-center bg-[#F4F1EA] border border-[#E2DDD2]/60 p-1 rounded-xl">
              {['15m', '30m', '60m'].map((horizon) => (
                <button
                  key={horizon}
                  type="button"
                  onClick={() => setActiveHorizon(horizon)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeHorizon === horizon ? 'bg-[#143A2F] text-[#FFFFFF] shadow-sm' : 'text-[#4A5A53] hover:text-[#121C18]'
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
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#143A2F] to-[#143A2F] hover:from-[#143A2F] hover:to-[#0B1D17] text-[#FFFFFF] text-xs font-semibold flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin text-[#CFC7B6]' : ''}`} />
              <span>{isSimulating ? 'Computing...' : 'Recalculate'}</span>
            </button>
          </div>
        </div>

        {simulationSuccess && (
          <div role="status" aria-live="polite" className="mt-3.5 p-3 rounded-xl bg-[#E8F3EE] border border-[#BDD9CC] text-[#144A35] text-xs flex items-center justify-between animate-in fade-in slide-in-from-top-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#144A35]" />
              <span className="font-medium">
                Forecast refreshed with latest ST-GNN corridor telemetry.
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#144A35] font-bold">{latencyMs} ({currentLocation?.dataSource})</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mt-3.5">
          <div className="p-3.5 rounded-xl bg-[#F4F1EA]/50 backdrop-blur-md border border-[#E2DDD2]/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-[#4A5A53] mb-1.5">
              <span className="font-medium">Predicted Speed (+{activeHorizon})</span>
              <Clock className="w-3.5 h-3.5 text-[#7C5C22]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-[#121C18] tracking-tight">{pred.speed}</span>
              <span className="text-xs font-semibold text-[#4A5A53]">km/h</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 text-xs font-medium">
              {pred.speed < currentSpeed ? (
                <span className="text-[#8B1E2E] flex items-center gap-0.5"><TrendingDown className="w-3.5 h-3.5" />{pred.change} drop</span>
              ) : (
                <span className="text-[#1C5E44] flex items-center gap-0.5"><TrendingUp className="w-3.5 h-3.5" />{pred.change} recovery</span>
              )}
              <span className="text-[#4A5A53]">vs current {currentSpeed} km/h</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F4F1EA]/50 backdrop-blur-md border border-[#E2DDD2]/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-[#4A5A53] mb-1.5">
              <span className="font-medium">Forecast Congestion</span>
              <AlertOctagon className="w-3.5 h-3.5 text-[#7C5C22]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-[#121C18] tracking-tight">{pred.congestion}%</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                pred.congestion > 70 ? 'bg-[#F9ECEE] text-[#8B1E2E]' : 'bg-[#F8F3E6] text-[#7C5C22]'
              }`}>
                {pred.risk}
              </span>
            </div>
            <div className="w-full bg-[#E2DDD2] rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  pred.congestion > 70 ? 'bg-[#8B1E2E]' : 'bg-[#A47E3B]'
                }`}
                style={{ width: `${pred.congestion}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F4F1EA]/50 backdrop-blur-md border border-[#E2DDD2]/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-[#4A5A53] mb-1.5">
              <span className="font-medium">Model Confidence</span>
              <ShieldCheck className="w-3.5 h-3.5 text-[#1C5E44]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-[#121C18] tracking-tight">{pred.confidence}%</span>
            </div>
            <p className="text-[10px] text-[#4A5A53] mt-1.5">Bayesian ensemble variance &lt; 1.2%</p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F4F1EA]/50 backdrop-blur-md border border-[#E2DDD2]/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-[#4A5A53] mb-1.5">
              <span className="font-medium">Monitored Area</span>
            </div>
            <h4 className="text-xs font-bold text-[#121C18] truncate">
              {shortName}
            </h4>
            <div className="flex items-center justify-between text-xs text-[#4A5A53] mt-1.5 pt-1.5 border-t border-[#E2DDD2]/60">
              <span>Current: <strong className="text-[#121C18]">{currentSpeed} km/h</strong></span>
              <span>Free-Flow: <strong className="text-[#121C18]">{freeFlow} km/h</strong></span>
            </div>
          </div>
        </div>

        <div className="mt-3 p-3.5 rounded-xl emerald-velvet flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <div className="p-2 rounded-lg bg-[#C9A45C]/20 text-[#DFBD74] border border-[#C9A45C]/45 shadow-sm mt-0.5">
              <Sparkles className="w-3.5 h-3.5 text-[#DFBD74]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#DFBD74]">AI Prescriptive Recommendation</span>
                <span className="text-[10px] bg-white/10 text-[#F7F3EA] border border-[#C9A45C]/30 font-mono px-1.5 py-0.5 rounded font-semibold">Autonomous Level 3</span>
              </div>
              <p className="text-xs font-medium text-[#F7F3EA] mt-0.5">"{pred.action}"</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExecuteOverride}
            className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold shadow-sm transition-all whitespace-nowrap self-start sm:self-auto cursor-pointer ${
              policyOverrideActive
                ? 'bg-[#1C5E44] border-[#58B98D]/60 text-white'
                : 'bg-gradient-to-r from-[#DFBD74] to-[#B89040] hover:from-[#EAD092] hover:to-[#C9A45C] border-[#EAD092]/50 text-[#0A1E17]'
            }`}
          >
            {policyOverrideActive ? 'Override Engaged (4/4 Active)' : 'Execute Policy Override'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 mt-3.5">
          <div className="p-3.5 rounded-xl bg-[#F4F1EA]/50 backdrop-blur-md border border-[#E2DDD2]/60">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#121C18]">Prediction Factor Breakdown</h3>
                <p className="text-xs text-[#4A5A53]">Shapley value contributions for {shortName}</p>
              </div>
              <Sliders className="w-4 h-4 text-[#4A5A53]" />
            </div>
            <div className="space-y-3.5">
              {influences.map((inf, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#121C18]">{inf.factor}</span>
                    <span className="font-mono font-bold text-[#121C18]">{inf.weight}%</span>
                  </div>
                  <div className="w-full bg-[#E2DDD2] rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${idx === 0 ? 'bg-[#143A2F]' : idx === 1 ? 'bg-[#4A5A53]' : idx === 2 ? 'bg-[#A47E3B]' : 'bg-[#1C5E44]'}`}
                      style={{ width: `${inf.weight}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-[#E2DDD2]/60 flex items-center justify-between text-[11px] text-[#4A5A53]">
              <span>Spatial Graph Weight: <strong className="text-[#121C18]">0.84</strong></span>
              <span>Periodicity Fit: <strong className="text-[#121C18]">0.92</strong></span>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[#F4F1EA]/50 backdrop-blur-md border border-[#E2DDD2]/60 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#121C18]">Projected 60-Minute Velocity Trajectory</h3>
                <p className="text-xs text-[#4A5A53]">Forecasted velocity (km/h) across time horizons in {shortName}</p>
              </div>
              <span className="text-[10px] font-mono bg-[#E2DDD2] text-[#35443E] px-2 py-0.5 rounded font-semibold">
                ST-GNN Feed
              </span>
            </div>

            <div className="relative w-full h-44">
              <svg viewBox="0 0 400 150" className="w-full h-full overflow-visible">
                <defs>
                  <linearGradient id="predCurveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A47E3B" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#A47E3B" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="40" y1="20" x2="380" y2="20" stroke="#E2DDD2" strokeDasharray="3 3" />
                <line x1="40" y1="65" x2="380" y2="65" stroke="#E2DDD2" strokeDasharray="3 3" />
                <line x1="40" y1="110" x2="380" y2="110" stroke="#E2DDD2" strokeDasharray="3 3" />
                <text x="32" y="24" fill="#4A5A53" fontSize="10" textAnchor="end" fontFamily="monospace">80</text>
                <text x="32" y="69" fill="#4A5A53" fontSize="10" textAnchor="end" fontFamily="monospace">40</text>
                <text x="32" y="114" fill="#4A5A53" fontSize="10" textAnchor="end" fontFamily="monospace">0</text>

                <g>
                  <path d={areaPath} fill="url(#predCurveGrad)" />
                  <path d={dPath} fill="none" stroke="#A47E3B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {points.map((p, i) => (
                    <g key={i}>
                      <circle cx={p.x} cy={p.y} r="4.5" fill="#FFFFFF" stroke="#A47E3B" strokeWidth="2.5" />
                      <text x={p.x} y={p.y - 9} fill="#121C18" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="monospace">{p.speed}</text>
                      <text x={p.x} y="130" fill="#4A5A53" fontSize="10" textAnchor="middle" fontWeight="500">{p.time}</text>
                    </g>
                  ))}
                </g>
              </svg>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[#4A5A53]">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#143A2F]"></span>Predicted velocity trajectory</span>
              <span className="font-mono text-[11px] text-[#4A5A53]">Telemetry: {currentLocation?.dataSource || "Live"}</span>
            </div>
          </div>
        </div>

        {/* DENSE LOWER VIEWPORT SECTION: AUTONOMOUS MITIGATION POLICY SIMULATION DECK */}
        <div className="mt-3.5 pt-3.5 border-t border-[#E2DDD2]/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#143A2F] text-[#FFFFFF]">
                <Layers className="w-4 h-4 text-[#CFC7B6]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#121C18]">Autonomous Mitigation Policy Simulation Deck</h3>
                <p className="text-[11px] text-[#4A5A53]">Real-time scenario testing for automated signal and flow intervention</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#4A5A53] font-medium">Active Interventions:</span>
              <span className="font-mono font-bold text-[#1C5E44]">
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
                  ? 'bg-[#E8F3EE]/70 border-[#1C5E44]/40 shadow-sm' 
                  : 'bg-[#F4F1EA]/40 border-[#E2DDD2]/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A53]">Strategy #1</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.greenWave ? 'bg-[#1C5E44] text-[#FFFFFF]' : 'bg-[#E2DDD2] text-[#4A5A53]'
                }`}>
                  {activePolicies.greenWave ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-[#121C18]">Coordinated Green Wave</h4>
              <p className="text-[10px] text-[#4A5A53] mt-1">Extends phase timing by +14s along primary arterial to dissipate platoons.</p>
              <div className="mt-2 pt-2 border-t border-[#E2DDD2]/60 flex items-center justify-between text-[11px]">
                <span className="text-[#4A5A53]">Queue Delay</span>
                <span className="font-mono font-bold text-[#1C5E44]">-24% Drop</span>
              </div>
            </div>

            {/* Policy 2: VSL Dynamic Speed */}
            <div 
              onClick={() => togglePolicy('vsl')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.vsl 
                  ? 'bg-[#E8F3EE]/70 border-[#1C5E44]/40 shadow-sm' 
                  : 'bg-[#F4F1EA]/40 border-[#E2DDD2]/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A53]">Strategy #2</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.vsl ? 'bg-[#1C5E44] text-[#FFFFFF]' : 'bg-[#E2DDD2] text-[#4A5A53]'
                }`}>
                  {activePolicies.vsl ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-[#121C18]">Dynamic Speed Harmonization</h4>
              <p className="text-[10px] text-[#4A5A53] mt-1">Harmonizes inbound speed to 45 km/h to prevent shockwave propagation.</p>
              <div className="mt-2 pt-2 border-t border-[#E2DDD2]/60 flex items-center justify-between text-[11px]">
                <span className="text-[#4A5A53]">Shockwave Risk</span>
                <span className="font-mono font-bold text-[#1C5E44]">-88% Mitigated</span>
              </div>
            </div>

            {/* Policy 3: Ramp Metering */}
            <div 
              onClick={() => togglePolicy('rampMetering')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.rampMetering 
                  ? 'bg-[#E8F3EE]/70 border-[#1C5E44]/40 shadow-sm' 
                  : 'bg-[#F4F1EA]/40 border-[#E2DDD2]/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A53]">Strategy #3</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.rampMetering ? 'bg-[#1C5E44] text-[#FFFFFF]' : 'bg-[#E2DDD2] text-[#4A5A53]'
                }`}>
                  {activePolicies.rampMetering ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-[#121C18]">Adaptive Ramp Metering</h4>
              <p className="text-[10px] text-[#4A5A53] mt-1">Regulates merge ingress to 16 veh/min to preserve expressway capacity.</p>
              <div className="mt-2 pt-2 border-t border-[#E2DDD2]/60 flex items-center justify-between text-[11px]">
                <span className="text-[#4A5A53]">Mainline Speed</span>
                <span className="font-mono font-bold text-[#1C5E44]">+8.2 km/h</span>
              </div>
            </div>

            {/* Policy 4: Corridor Diversion */}
            <div 
              onClick={() => togglePolicy('corridorDiversion')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.corridorDiversion 
                  ? 'bg-[#E8F3EE]/70 border-[#1C5E44]/40 shadow-sm' 
                  : 'bg-[#F4F1EA]/40 border-[#E2DDD2]/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A53]">Strategy #4</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.corridorDiversion ? 'bg-[#1C5E44] text-[#FFFFFF]' : 'bg-[#E2DDD2] text-[#4A5A53]'
                }`}>
                  {activePolicies.corridorDiversion ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-[#121C18]">VMS Corridor Diversion</h4>
              <p className="text-[10px] text-[#4A5A53] mt-1">Re-routes 14% of non-local through traffic via dynamic digital signs.</p>
              <div className="mt-2 pt-2 border-t border-[#E2DDD2]/60 flex items-center justify-between text-[11px]">
                <span className="text-[#4A5A53]">Corridor Load</span>
                <span className="font-mono font-bold text-[#1C5E44]">-18% Volume</span>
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
