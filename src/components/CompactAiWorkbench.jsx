import React, { useState } from 'react';
import { Cpu, TrendingUp, TrendingDown, Sparkles, RotateCw, ArrowRight } from 'lucide-react';
import { getLocationTraffic } from '../services/api';
import { generateLocationTelemetry } from '../services/trafficGenerator';

export default function CompactAiWorkbench({ 
  activeHorizon, 
  setActiveHorizon,
  onOpenFullPredictions,
  currentLocation,
  onLocationChange 
}) {
  const [isSimulating, setIsSimulating] = useState(false);

  const pred = currentLocation?.predictions?.[activeHorizon] || currentLocation?.predictions?.['15m'] || {
    speed: 40.0,
    congestion: 35,
    change: "+1.2 km/h",
    confidence: 95.4,
    risk: "Optimal Flow",
    action: "Steady corridor throughput; maintain active baseline timing"
  };

  const handleSimulate = async () => {
    if (!currentLocation) return;
    setIsSimulating(true);
    const raw = await getLocationTraffic(currentLocation.lat, currentLocation.lon, currentLocation.name, activeHorizon);
    const updated = generateLocationTelemetry(currentLocation, raw);
    if (onLocationChange) onLocationChange(updated);
    setIsSimulating(false);
  };

  const currentSpeed = currentLocation?.currentSpeed || 42.0;

  return (
    <div className="bg-white/90 backdrop-blur-xl rounded-2xl border border-[#E2DDD2] shadow-xs p-4 flex flex-col">
      <div>
        <div className="flex items-center justify-between pb-2.5 border-b border-[#E2DDD2]/70">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-[#F4F1EA] text-[#7C5C22] border border-[#E2DDD2]">
              <Cpu className="w-4 h-4 text-[#7C5C22]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#121C18] tracking-tight">AI Prediction Workbench</h3>
              <p className="text-[11px] text-[#4A5A53] font-mono">
                {currentLocation?.isRealtime ? 'TomTom Live Telemetry' : 'PyTorch ST-GNN (8 Nodes)'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#F4F1EA] border border-[#E2DDD2] p-0.5 rounded-lg">
              {['15m', '30m', '60m'].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setActiveHorizon(h)}
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition-all cursor-pointer ${
                    activeHorizon === h ? 'bg-[#102820] text-white shadow-xs' : 'text-[#4A5A53] hover:text-[#121C18]'
                  }`}
                >
                  +{h}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleSimulate}
              disabled={isSimulating}
              className="p-1.5 rounded-xl bg-[#F4F1EA] hover:bg-white text-[#35443E] text-xs transition-colors border border-[#E2DDD2] cursor-pointer disabled:opacity-50"
              title="Recalculate Inference"
              aria-label="Recalculate Inference"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin text-[#7C5C22]' : ''}`} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <div className="p-2.5 rounded-xl bg-[#F4F1EA]/80 border border-[#E2DDD2]">
            <span className="text-[10px] text-[#4A5A53] font-bold block uppercase tracking-wider">PREDICTED SPEED</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-extrabold font-mono text-[#121C18] tracking-tight">
                {pred.speed}
              </span>
              <span className="text-[11px] font-semibold text-[#4A5A53]">km/h</span>
            </div>
            <div className="mt-1 text-[10px] font-semibold flex items-center gap-0.5">
              {pred.speed < currentSpeed ? (
                <span className="text-[#8B1E2E] flex items-center">
                  <TrendingDown className="w-3 h-3" /> {pred.change}
                </span>
              ) : (
                <span className="text-[#1C5E44] flex items-center">
                  <TrendingUp className="w-3 h-3" /> {pred.change}
                </span>
              )}
              <span className="text-[#4A5A53] truncate">vs {currentSpeed} km/h</span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#F4F1EA]/80 border border-[#E2DDD2]">
            <span className="text-[10px] text-[#4A5A53] font-bold block uppercase tracking-wider">CONGESTION INDEX</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-extrabold font-mono text-[#121C18] tracking-tight">
                {pred.congestion}%
              </span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                pred.congestion > 70 ? 'bg-[#F9ECEE] text-[#8B1E2E]' : 'bg-[#F8F3E6] text-[#7C5C22]'
              }`}>
                {pred.risk}
              </span>
            </div>
            <div className="w-full bg-[#E2DDD2] rounded-full h-1.5 mt-2 overflow-hidden">
              <div 
                className={`h-full rounded-full ${pred.congestion > 70 ? 'bg-[#8B1E2E]' : 'bg-[#143A2F]'}`}
                style={{ width: `${pred.congestion}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-2.5 p-2.5 rounded-xl bg-[#F8F3E6]/90 border border-[#E2D4B0]">
          <div className="flex items-center gap-1.5 text-[#7C5C22] font-bold text-xs mb-0.5">
            <Sparkles className="w-3.5 h-3.5 text-[#7C5C22]" />
            <span>Autonomous Mitigation:</span>
          </div>
          <p className="text-[11px] text-[#102820] leading-snug font-medium">
            "{pred.action}"
          </p>
        </div>
      </div>

      <div className="pt-2.5 border-t border-[#E2DDD2]/70 flex items-center justify-between text-xs mt-2.5">
        <span className="text-[#4A5A53] font-mono text-[10px] truncate max-w-[180px]">
          {currentLocation?.dataSource || "Real-Time Telemetry"}
        </span>
        <button
          type="button"
          onClick={onOpenFullPredictions}
          className="text-xs font-bold text-[#7C5C22] hover:text-[#7C5C22] flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          <span>Deep Forecast Studio</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
