import React, { useState } from 'react';
import { Cpu, TrendingUp, TrendingDown, Sliders, RotateCw } from 'lucide-react';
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
    <div className="luxury-card rounded-2xl p-6 flex flex-col">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-uf-border/70">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-uf-accent/15 text-uf-accent border border-uf-accent/30 shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-uf-h3 font-bold text-uf-ink">AI Prediction Workbench</h3>
              <p className="text-uf-caption text-uf-muted font-mono">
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

        <div className="grid grid-cols-2 divide-x divide-uf-border/60 border-y border-uf-border/60 my-4 py-4">
          <div className="pr-4">
            <span className="text-xs font-medium text-uf-muted block">Predicted Speed</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-extrabold font-mono text-uf-ink tracking-tight">
                {pred.speed}
              </span>
              <span className="text-xs font-semibold text-uf-muted">km/h</span>
            </div>
            <div className="mt-1 text-[11px] font-semibold flex items-center gap-1">
              {pred.speed < currentSpeed ? (
                <span className="text-uf-err-ink flex items-center gap-0.5">
                  <TrendingDown className="w-3 h-3" /> {pred.change}
                </span>
              ) : (
                <span className="text-uf-ok-ink flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> {pred.change}
                </span>
              )}
              <span className="text-uf-muted truncate">vs {currentSpeed} km/h</span>
            </div>
          </div>

          <div className="pl-4">
            <span className="text-xs font-medium text-uf-muted block">Congestion Index</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-extrabold font-mono text-uf-ink tracking-tight">
                {pred.congestion}%
              </span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                pred.congestion > 70 ? 'bg-uf-err-bg/60 text-uf-err-ink' : 'bg-uf-warn-bg/45 text-uf-accent'
              }`}>
                {pred.risk}
              </span>
            </div>
            <div className="w-full bg-uf-elevated rounded-full h-1.5 mt-2 overflow-hidden">
              <div 
                className={`h-full rounded-full ${pred.congestion > 70 ? 'bg-[#FB7185]' : 'bg-uf-accent'}`}
                style={{ width: `${pred.congestion}%` }}
              />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-uf-accent font-bold text-xs mb-1">
            <Sliders className="w-3.5 h-3.5 text-uf-accent" />
            <span>Recommended Signal Action</span>
          </div>
          <p className="text-xs text-uf-secondary leading-relaxed">
            {pred.action}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-uf-border/70 flex items-center justify-between text-xs mt-4">
        <span className="text-uf-muted font-mono text-[10px] truncate max-w-[180px]">
          {currentLocation?.dataSource || "ST-GNN Corridor Feed"}
        </span>
        <button
          type="button"
          onClick={onOpenFullPredictions}
          className="text-xs font-bold text-uf-accent hover:underline flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          <span>Open Forecast Studio</span>
        </button>
      </div>
    </div>
  );
}
