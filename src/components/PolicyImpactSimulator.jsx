import React, { useState } from 'react';
import { Leaf, Sliders, Sparkles, RotateCcw } from 'lucide-react';

export default function PolicyImpactSimulator({ currentLocation }) {
  const [greenWavePct, setGreenWavePct] = useState(40);
  const [freightShiftPct, setFreightShiftPct] = useState(25);
  const [transitPriorityPct, setTransitPriorityPct] = useState(30);

  const baseSpeed = Number(currentLocation?.currentSpeed || 34.0);
  const baseCong = Number(currentLocation?.congestionPct || 40);
  const shortName = currentLocation?.shortName || 'Selected Corridor';

  // Transparent heuristic impact model for urban planning demonstration
  const speedGain =
    (greenWavePct / 100) * 5.2 +
    (freightShiftPct / 100) * 3.4 +
    (transitPriorityPct / 100) * 2.1;
  const congDrop = Math.min(
    baseCong - 5,
    (greenWavePct / 100) * 11 +
      (freightShiftPct / 100) * 8 +
      (transitPriorityPct / 100) * 5
  );
  const projectedSpeed = Math.min(Number(currentLocation?.freeFlowSpeed || 60), baseSpeed + speedGain);
  const projectedCong = Math.max(5, Math.round(baseCong - congDrop));
  const dailyCo2SavedKg = Math.round(congDrop * 22.5 + freightShiftPct * 1.4);
  const delayReductionPct = Math.min(48, Math.round((congDrop / Math.max(baseCong, 1)) * 100));

  const handleOptimalPreset = () => {
    setGreenWavePct(75);
    setFreightShiftPct(60);
    setTransitPriorityPct(70);
  };

  const handleReset = () => {
    setGreenWavePct(0);
    setFreightShiftPct(0);
    setTransitPriorityPct(0);
  };

  return (
    <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E2DDD2] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#E2DDD2]/60">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#E8F3EE] text-[#144A35] border border-[#BDD9CC]">
            <Leaf className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#121C18]">Signal Pacing & CO₂ Policy Impact Simulator</h3>
            <p className="text-[11px] text-[#4A5A53]">
              Model how signal coordination, freight shifting, and transit priority affect {shortName}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleOptimalPreset}
            className="px-2.5 py-1 rounded-lg bg-[#1C5E44] hover:bg-[#144A35] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Sparkles className="w-3 h-3" />
            Optimal Mix
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 py-1 rounded-lg bg-[#F4F1EA] hover:bg-white border border-[#E2DDD2] text-[#4A5A53] hover:text-[#121C18] text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Baseline
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-2.5">
          {[
            { id: 'gw', label: 'Adaptive Green-Wave Pacing', value: greenWavePct, set: setGreenWavePct, desc: 'Sync upstream/downstream junction phases' },
            { id: 'fr', label: 'Off-Peak Freight Diversion', value: freightShiftPct, set: setFreightShiftPct, desc: 'Shift heavy commercial vehicles outside rush hours' },
            { id: 'tp', label: 'Transit Signal Priority (BMTC)', value: transitPriorityPct, set: setTransitPriorityPct, desc: 'Extend green intervals for approaching buses' },
          ].map((ctrl) => (
            <div key={ctrl.id} className="p-2.5 rounded-xl bg-[#F4F1EA]/80 border border-[#E2DDD2]">
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor={`policy-${ctrl.id}`} className="font-bold text-[#121C18] flex items-center gap-1.5">
                  <Sliders className="w-3 h-3 text-[#7C5C22]" />
                  {ctrl.label}
                </label>
                <span className="font-mono font-bold text-[#144A35]">{ctrl.value}%</span>
              </div>
              <input
                id={`policy-${ctrl.id}`}
                type="range"
                min="0"
                max="100"
                value={ctrl.value}
                onChange={(e) => ctrl.set(Number(e.target.value))}
                className="w-full accent-[#1C5E44] cursor-pointer"
              />
              <span className="text-[10px] text-[#4A5A53] block">{ctrl.desc}</span>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl bg-[#F4F1EA] border border-[#E2DDD2] flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A53]">Projected Speed</span>
            <div className="mt-1">
              <span className="text-xl font-mono font-black text-[#121C18]">{projectedSpeed.toFixed(1)}</span>
              <span className="text-[10px] font-semibold text-[#4A5A53] ml-1">km/h</span>
            </div>
            <span className="text-[10px] font-mono font-bold text-[#144A35]">
              +{(projectedSpeed - baseSpeed).toFixed(1)} km/h vs baseline
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#F4F1EA] border border-[#E2DDD2] flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A53]">Congestion Load</span>
            <div className="mt-1">
              <span className="text-xl font-mono font-black text-[#121C18]">{projectedCong}%</span>
            </div>
            <span className="text-[10px] font-mono font-bold text-[#144A35]">
              -{Math.max(0, Math.round(baseCong - projectedCong))}% load index
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#E8F3EE]/70 border border-[#BDD9CC] flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#144A35]">Delay Reduction</span>
            <div className="mt-1">
              <span className="text-xl font-mono font-black text-[#144A35]">-{delayReductionPct}%</span>
            </div>
            <span className="text-[10px] text-[#144A35]">Modeled corridor impact</span>
          </div>

          <div className="p-3 rounded-xl bg-[#E8F3EE]/70 border border-[#BDD9CC] flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#144A35]">CO₂ Saved / Day</span>
            <div className="mt-1">
              <span className="text-xl font-mono font-black text-[#144A35]">{dailyCo2SavedKg}</span>
              <span className="text-[10px] font-semibold text-[#144A35] ml-1">kg</span>
            </div>
            <span className="text-[10px] text-[#144A35]">Idle-emission estimate</span>
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-[10px] text-[#4A5A53] italic">
        Note: Policy projections are illustrative planning estimates derived from the corridor&apos;s current speed and congestion baseline.
      </p>
    </div>
  );
}
