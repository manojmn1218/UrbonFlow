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

      <div className="luxury-card rounded-2xl border border-[#232D42] shadow-sm p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[#232D42]/50">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#0F141E] text-[#38BDF8] border border-[#232D42]">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#F8FAFC] tracking-tight">AI Predictive Inference Engine</h2>
              </div>
              <p className="text-xs text-[#94A3B8]">
                Spatial-Temporal Graph Neural Network (ST-GNN) inference for {currentLocation?.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Forecast Horizon Tabs */}
            <div className="flex items-center bg-[#0F141E] border border-[#232D42]/60 p-1 rounded-xl">
              {['15m', '30m', '60m'].map((horizon) => (
                <button
                  key={horizon}
                  type="button"
                  onClick={() => setActiveHorizon(horizon)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeHorizon === horizon ? 'bg-[#0284C7] text-[#FFFFFF] shadow-sm' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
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
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0284C7] hover:from-[#0284C7] hover:to-[#0284C7] text-[#FFFFFF] text-xs font-semibold flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin text-[#334155]' : ''}`} />
              <span>{isSimulating ? 'Computing...' : 'Recalculate'}</span>
            </button>
          </div>
        </div>

        {simulationSuccess && (
          <div role="status" aria-live="polite" className="mt-3.5 p-3 rounded-xl bg-[#064E3B]/45 border border-[#10B981]/35 text-[#34D399] text-xs flex items-center justify-between animate-in fade-in slide-in-from-top-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
              <span className="font-medium">
                Forecast refreshed with latest ST-GNN corridor telemetry.
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#34D399] font-bold">{latencyMs} ({currentLocation?.dataSource})</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mt-3.5">
          <div className="p-3.5 rounded-xl bg-[#0F141E] backdrop-blur-md border border-[#232D42]/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-[#94A3B8] mb-1.5">
              <span className="font-medium">Predicted Speed (+{activeHorizon})</span>
              <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-[#F8FAFC] tracking-tight">{pred.speed}</span>
              <span className="text-xs font-semibold text-[#94A3B8]">km/h</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 text-xs font-medium">
              {pred.speed < currentSpeed ? (
                <span className="text-[#FB7185] flex items-center gap-0.5"><TrendingDown className="w-3.5 h-3.5" />{pred.change} drop</span>
              ) : (
                <span className="text-[#10B981] flex items-center gap-0.5"><TrendingUp className="w-3.5 h-3.5" />{pred.change} recovery</span>
              )}
              <span className="text-[#94A3B8]">vs current {currentSpeed} km/h</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0F141E] backdrop-blur-md border border-[#232D42]/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-[#94A3B8] mb-1.5">
              <span className="font-medium">Forecast Congestion</span>
              <AlertOctagon className="w-3.5 h-3.5 text-[#38BDF8]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-[#F8FAFC] tracking-tight">{pred.congestion}%</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                pred.congestion > 70 ? 'bg-[#4C0519]/50 text-[#FB7185]' : 'bg-[#0C4A6E]/35 text-[#38BDF8]'
              }`}>
                {pred.risk}
              </span>
            </div>
            <div className="w-full bg-[#1E293B] rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  pred.congestion > 70 ? 'bg-[#FB7185]' : 'bg-[#38BDF8]'
                }`}
                style={{ width: `${pred.congestion}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0F141E] backdrop-blur-md border border-[#232D42]/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-[#94A3B8] mb-1.5">
              <span className="font-medium">Model Confidence</span>
              <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold font-mono text-[#F8FAFC] tracking-tight">{pred.confidence}%</span>
            </div>
            <p className="text-[10px] text-[#94A3B8] mt-1.5">Bayesian ensemble variance &lt; 1.2%</p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0F141E] backdrop-blur-md border border-[#232D42]/60 shadow-subtle">
            <div className="flex items-center justify-between text-xs text-[#94A3B8] mb-1.5">
              <span className="font-medium">Monitored Area</span>
            </div>
            <h4 className="text-xs font-bold text-[#F8FAFC] truncate">
              {shortName}
            </h4>
            <div className="flex items-center justify-between text-xs text-[#94A3B8] mt-1.5 pt-1.5 border-t border-[#232D42]/60">
              <span>Current: <strong className="text-[#F8FAFC]">{currentSpeed} km/h</strong></span>
              <span>Free-Flow: <strong className="text-[#F8FAFC]">{freeFlow} km/h</strong></span>
            </div>
          </div>
        </div>

        <div className="mt-3 p-3.5 rounded-xl noir-velvet flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <div className="p-2 rounded-lg bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/45 shadow-sm mt-0.5">
              <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#38BDF8]">AI Prescriptive Recommendation</span>
                <span className="text-[10px] bg-[#161D2B]/10 text-[#F8FAFC] border border-[#38BDF8]/30 font-mono px-1.5 py-0.5 rounded font-semibold">Autonomous Level 3</span>
              </div>
              <p className="text-xs font-medium text-[#F8FAFC] mt-0.5">"{pred.action}"</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExecuteOverride}
            className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold shadow-sm transition-all whitespace-nowrap self-start sm:self-auto cursor-pointer ${
              policyOverrideActive
                ? 'bg-[#10B981] border-[#34D399]/60 text-white'
                : 'bg-gradient-to-r from-[#38BDF8] to-[#0284C7] hover:from-[#7DD3FC] hover:to-[#0EA5E9] border-[#7DD3FC]/50 text-[#F8FAFC]'
            }`}
          >
            {policyOverrideActive ? 'Override Engaged (4/4 Active)' : 'Execute Policy Override'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 mt-3.5">
          <div className="p-3.5 rounded-xl bg-[#0F141E] backdrop-blur-md border border-[#232D42]/60">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#F8FAFC]">Prediction Factor Breakdown</h3>
                <p className="text-xs text-[#94A3B8]">Shapley value contributions for {shortName}</p>
              </div>
              <Sliders className="w-4 h-4 text-[#94A3B8]" />
            </div>
            <div className="space-y-3.5">
              {influences.map((inf, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F8FAFC]">{inf.factor}</span>
                    <span className="font-mono font-bold text-[#F8FAFC]">{inf.weight}%</span>
                  </div>
                  <div className="w-full bg-[#1E293B] rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${idx === 0 ? 'bg-[#0284C7]' : idx === 1 ? 'bg-[#94A3B8]' : idx === 2 ? 'bg-[#38BDF8]' : 'bg-[#10B981]'}`}
                      style={{ width: `${inf.weight}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-[#232D42]/60 flex items-center justify-between text-[11px] text-[#94A3B8]">
              <span>Spatial Graph Weight: <strong className="text-[#F8FAFC]">0.84</strong></span>
              <span>Periodicity Fit: <strong className="text-[#F8FAFC]">0.92</strong></span>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[#0F141E] backdrop-blur-md border border-[#232D42]/60 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#F8FAFC]">Projected 60-Minute Velocity Trajectory</h3>
                <p className="text-xs text-[#94A3B8]">Forecasted velocity (km/h) across time horizons in {shortName}</p>
              </div>
              <span className="text-[10px] font-mono bg-[#1E293B] text-[#CBD5E1] px-2 py-0.5 rounded font-semibold">
                ST-GNN Feed
              </span>
            </div>

            <div className="relative w-full h-44">
              <svg viewBox="0 0 400 150" className="w-full h-full overflow-visible">
                <defs>
                  <linearGradient id="predCurveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="40" y1="20" x2="380" y2="20" stroke="#232D42" strokeDasharray="3 3" />
                <line x1="40" y1="65" x2="380" y2="65" stroke="#232D42" strokeDasharray="3 3" />
                <line x1="40" y1="110" x2="380" y2="110" stroke="#232D42" strokeDasharray="3 3" />
                <text x="32" y="24" fill="#94A3B8" fontSize="10" textAnchor="end" fontFamily="monospace">80</text>
                <text x="32" y="69" fill="#94A3B8" fontSize="10" textAnchor="end" fontFamily="monospace">40</text>
                <text x="32" y="114" fill="#94A3B8" fontSize="10" textAnchor="end" fontFamily="monospace">0</text>

                <g>
                  <path d={areaPath} fill="url(#predCurveGrad)" />
                  <path d={dPath} fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {points.map((p, i) => (
                    <g key={i}>
                      <circle cx={p.x} cy={p.y} r="4.5" fill="#0B0E14" stroke="#38BDF8" strokeWidth="2.5" />
                      <text x={p.x} y={p.y - 9} fill="#F8FAFC" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="monospace">{p.speed}</text>
                      <text x={p.x} y="130" fill="#94A3B8" fontSize="10" textAnchor="middle" fontWeight="500">{p.time}</text>
                    </g>
                  ))}
                </g>
              </svg>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]"></span>Predicted velocity trajectory</span>
              <span className="font-mono text-[11px] text-[#94A3B8]">Telemetry: {currentLocation?.dataSource || "Live"}</span>
            </div>
          </div>
        </div>

        {/* DENSE LOWER VIEWPORT SECTION: AUTONOMOUS MITIGATION POLICY SIMULATION DECK */}
        <div className="mt-3.5 pt-3.5 border-t border-[#232D42]/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#0284C7] text-[#FFFFFF]">
                <Layers className="w-4 h-4 text-[#334155]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#F8FAFC]">Autonomous Mitigation Policy Simulation Deck</h3>
                <p className="text-[11px] text-[#94A3B8]">Real-time scenario testing for automated signal and flow intervention</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#94A3B8] font-medium">Active Interventions:</span>
              <span className="font-mono font-bold text-[#10B981]">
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
                  ? 'bg-[#064E3B]/45 border-[#10B981]/40 shadow-sm' 
                  : 'bg-[#0F141E] border-[#232D42]/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">Strategy #1</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.greenWave ? 'bg-[#047857] text-[#FFFFFF]' : 'bg-[#1E293B] text-[#94A3B8]'
                }`}>
                  {activePolicies.greenWave ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-[#F8FAFC]">Coordinated Green Wave</h4>
              <p className="text-[10px] text-[#94A3B8] mt-1">Extends phase timing by +14s along primary arterial to dissipate platoons.</p>
              <div className="mt-2 pt-2 border-t border-[#232D42]/60 flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Queue Delay</span>
                <span className="font-mono font-bold text-[#10B981]">-24% Drop</span>
              </div>
            </div>

            {/* Policy 2: VSL Dynamic Speed */}
            <div 
              onClick={() => togglePolicy('vsl')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.vsl 
                  ? 'bg-[#064E3B]/45 border-[#10B981]/40 shadow-sm' 
                  : 'bg-[#0F141E] border-[#232D42]/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">Strategy #2</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.vsl ? 'bg-[#047857] text-[#FFFFFF]' : 'bg-[#1E293B] text-[#94A3B8]'
                }`}>
                  {activePolicies.vsl ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-[#F8FAFC]">Dynamic Speed Harmonization</h4>
              <p className="text-[10px] text-[#94A3B8] mt-1">Harmonizes inbound speed to 45 km/h to prevent shockwave propagation.</p>
              <div className="mt-2 pt-2 border-t border-[#232D42]/60 flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Shockwave Risk</span>
                <span className="font-mono font-bold text-[#10B981]">-88% Mitigated</span>
              </div>
            </div>

            {/* Policy 3: Ramp Metering */}
            <div 
              onClick={() => togglePolicy('rampMetering')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.rampMetering 
                  ? 'bg-[#064E3B]/45 border-[#10B981]/40 shadow-sm' 
                  : 'bg-[#0F141E] border-[#232D42]/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">Strategy #3</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.rampMetering ? 'bg-[#047857] text-[#FFFFFF]' : 'bg-[#1E293B] text-[#94A3B8]'
                }`}>
                  {activePolicies.rampMetering ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-[#F8FAFC]">Adaptive Ramp Metering</h4>
              <p className="text-[10px] text-[#94A3B8] mt-1">Regulates merge ingress to 16 veh/min to preserve expressway capacity.</p>
              <div className="mt-2 pt-2 border-t border-[#232D42]/60 flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Mainline Speed</span>
                <span className="font-mono font-bold text-[#10B981]">+8.2 km/h</span>
              </div>
            </div>

            {/* Policy 4: Corridor Diversion */}
            <div 
              onClick={() => togglePolicy('corridorDiversion')}
              className={`p-3 rounded-2xl border transition-all cursor-pointer backdrop-blur-md ${
                activePolicies.corridorDiversion 
                  ? 'bg-[#064E3B]/45 border-[#10B981]/40 shadow-sm' 
                  : 'bg-[#0F141E] border-[#232D42]/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">Strategy #4</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  activePolicies.corridorDiversion ? 'bg-[#047857] text-[#FFFFFF]' : 'bg-[#1E293B] text-[#94A3B8]'
                }`}>
                  {activePolicies.corridorDiversion ? 'Engaged' : 'Standby'}
                </span>
              </div>
              <h4 className="text-xs font-bold text-[#F8FAFC]">VMS Corridor Diversion</h4>
              <p className="text-[10px] text-[#94A3B8] mt-1">Re-routes 14% of non-local through traffic via dynamic digital signs.</p>
              <div className="mt-2 pt-2 border-t border-[#232D42]/60 flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Corridor Load</span>
                <span className="font-mono font-bold text-[#10B981]">-18% Volume</span>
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
