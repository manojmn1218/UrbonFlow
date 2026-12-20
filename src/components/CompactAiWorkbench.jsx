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
    <div className="luxury-card rounded-2xl border border-uf-border shadow-xs p-4 flex flex-col">
      <div>
        <div className="flex items-center justify-between pb-2.5 border-b border-uf-border/70">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-uf-well text-uf-accent border border-uf-border">
              <Cpu className="w-4 h-4 text-uf-accent" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-uf-ink tracking-tight">AI Prediction Workbench</h3>
              <p className="text-[11px] text-uf-muted font-mono">
                {currentLocation?.isRealtime ? 'TomTom Live Telemetry' : 'PyTorch ST-GNN (8 Nodes)'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-uf-well border border-uf-border p-0.5 rounded-lg">
              {['15m', '30m', '60m'].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setActiveHorizon(h)}
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition-all cursor-pointer ${
                    activeHorizon === h ? 'bg-uf-cta text-uf-cta-ink shadow-xs' : 'text-uf-muted hover:text-uf-ink'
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
              className="p-1.5 rounded-xl bg-uf-well hover:bg-uf-card text-uf-secondary text-xs transition-colors border border-uf-border cursor-pointer disabled:opacity-50"
              title="Recalculate Inference"
              aria-label="Recalculate Inference"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin text-uf-accent' : ''}`} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <div className="p-2.5 rounded-xl bg-uf-well border border-uf-border">
            <span className="text-[10px] text-uf-muted font-bold block uppercase tracking-wider">PREDICTED SPEED</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-extrabold font-mono text-uf-ink tracking-tight">
                {pred.speed}
              </span>
              <span className="text-[11px] font-semibold text-uf-muted">km/h</span>
            </div>
            <div className="mt-1 text-[10px] font-semibold flex items-center gap-0.5">
              {pred.speed < currentSpeed ? (
                <span className="text-uf-err-ink flex items-center">
                  <TrendingDown className="w-3 h-3" /> {pred.change}
                </span>
              ) : (
                <span className="text-uf-ok-ink flex items-center">
                  <TrendingUp className="w-3 h-3" /> {pred.change}
                </span>
              )}
              <span className="text-uf-muted truncate">vs {currentSpeed} km/h</span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-uf-well border border-uf-border">
            <span className="text-[10px] text-uf-muted font-bold block uppercase tracking-wider">CONGESTION INDEX</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-extrabold font-mono text-uf-ink tracking-tight">
                {pred.congestion}%
              </span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                pred.congestion > 70 ? 'bg-uf-err-bg/60 text-uf-err-ink' : 'bg-uf-warn-bg/45 text-uf-accent'
              }`}>
                {pred.risk}
              </span>
            </div>
            <div className="w-full bg-uf-elevated rounded-full h-1.5 mt-2 overflow-hidden">
              <div 
                className={`h-full rounded-full ${pred.congestion > 70 ? 'bg-[#FB7185]' : 'bg-[#0284C7]'}`}
                style={{ width: `${pred.congestion}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-2.5 p-2.5 rounded-xl bg-uf-warn-bg/45 border border-uf-accent/30">
          <div className="flex items-center gap-1.5 text-uf-accent font-bold text-xs mb-0.5">
            <Sparkles className="w-3.5 h-3.5 text-uf-accent" />
            <span>Autonomous Mitigation:</span>
          </div>
          <p className="text-[11px] text-uf-ink leading-snug font-medium">
            "{pred.action}"
          </p>
        </div>
      </div>

      <div className="pt-2.5 border-t border-uf-border/70 flex items-center justify-between text-xs mt-2.5">
        <span className="text-uf-muted font-mono text-[10px] truncate max-w-[180px]">
          {currentLocation?.dataSource || "Real-Time Telemetry"}
        </span>
        <button
          type="button"
          onClick={onOpenFullPredictions}
          className="text-xs font-bold text-uf-accent hover:text-uf-accent flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          <span>Deep Forecast Studio</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
