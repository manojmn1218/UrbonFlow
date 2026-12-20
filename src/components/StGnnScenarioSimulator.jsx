import React, { useState, useEffect } from 'react';
import { Sliders, CloudRain, AlertTriangle, Gauge, Activity, Loader2, RotateCcw } from 'lucide-react';
import { predictAreaScenario } from '../services/api';
import { TRAINED_LOCATIONS } from '../services/trainedLocations';

const WEATHER_LEVELS = [
  { label: 'Clear', value: 0.0 },
  { label: 'Cloudy', value: 0.3 },
  { label: 'Light Rain', value: 0.6 },
  { label: 'Heavy Rain', value: 1.0 },
];

const HORIZONS = ['15m', '30m', '60m'];

export default function StGnnScenarioSimulator() {
  const [area, setArea] = useState('IND');
  const [speedKmph, setSpeedKmph] = useState(34);
  const [volume15m, setVolume15m] = useState(420);
  const [weatherSev, setWeatherSev] = useState(0.0);
  const [incidentFlag, setIncidentFlag] = useState(false);
  const [horizon, setHorizon] = useState('15m');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [offlineNote, setOfflineNote] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      const data = await predictAreaScenario({
        area,
        speedKmph,
        volume15m,
        horizon,
        weatherSev,
        incidentFlag: incidentFlag ? 1.0 : 0.0,
      });
      if (!active) return;
      if (data && data.predicted_speed !== undefined) {
        setResult(data);
        setOfflineNote(false);
      } else {
        setOfflineNote(true);
      }
      setLoading(false);
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [area, speedKmph, volume15m, weatherSev, incidentFlag, horizon]);

  const handleReset = () => {
    setArea('IND');
    setSpeedKmph(34);
    setVolume15m(420);
    setWeatherSev(0.0);
    setIncidentFlag(false);
    setHorizon('15m');
  };

  const predCong = result?.predicted_congestion ?? Math.min(98, Math.max(8, Math.round((1 - speedKmph / 60) * 100 + weatherSev * 18 + (incidentFlag ? 14 : 0))));
  const statusBadge =
    predCong >= 70
      ? { label: 'Critical', cls: 'bg-[#4C0519]/50 text-[#FB7185] border-[#F43F5E]/40' }
      : predCong >= 48
        ? { label: 'Heavy Flow', cls: 'bg-[#0C4A6E]/35 text-[#38BDF8] border-[#38BDF8]/30' }
        : { label: 'Optimal Flow', cls: 'bg-[#064E3B]/45 text-[#34D399] border-[#10B981]/35' };

  return (
    <div className="luxury-card p-4 sm:p-5 rounded-2xl border border-[#232D42] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#232D42]/60">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#0284C7] text-white">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">ST-GNN What-If Scenario Simulator</h3>
            <p className="text-[11px] text-[#94A3B8]">
              Adjust corridor speed, volume, weather severity, and incident flags to test live PyTorch inference
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8]" />}
          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 py-1 rounded-lg bg-[#0F141E] hover:bg-[#161D2B] border border-[#232D42] text-[11px] font-semibold text-[#94A3B8] hover:text-[#F8FAFC] flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Controls Column */}
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sim-corridor" className="block text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1">
                Corridor Node
              </label>
              <select
                id="sim-corridor"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0F141E] border border-[#232D42] text-xs font-semibold text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/30 cursor-pointer"
              >
                {TRAINED_LOCATIONS.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.shortLabel} ({loc.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1">
                Forecast Horizon
              </span>
              <div className="grid grid-cols-3 gap-1 bg-[#0F141E] p-1 rounded-xl border border-[#232D42]">
                {HORIZONS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHorizon(h)}
                    className={`py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      horizon === h
                        ? 'bg-[#0369A1] text-white shadow-2xs'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    +{h}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-[#0F141E] border border-[#232D42]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="sim-speed" className="font-semibold text-[#F8FAFC]">Input Speed</label>
                <span className="font-mono font-bold text-[#38BDF8]">{speedKmph} km/h</span>
              </div>
              <input
                id="sim-speed"
                type="range"
                min="8"
                max="70"
                value={speedKmph}
                onChange={(e) => setSpeedKmph(Number(e.target.value))}
                className="w-full accent-[#38BDF8] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-[#94A3B8] mt-0.5">
                <span>8</span>
                <span>39</span>
                <span>70 km/h</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#0F141E] border border-[#232D42]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="sim-volume" className="font-semibold text-[#F8FAFC]">15m Volume</label>
                <span className="font-mono font-bold text-[#38BDF8]">{volume15m} veh</span>
              </div>
              <input
                id="sim-volume"
                type="range"
                min="60"
                max="1200"
                step="10"
                value={volume15m}
                onChange={(e) => setVolume15m(Number(e.target.value))}
                className="w-full accent-[#38BDF8] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-[#94A3B8] mt-0.5">
                <span>60</span>
                <span>600</span>
                <span>1200 veh</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] flex items-center gap-1 mr-1">
                <CloudRain className="w-3.5 h-3.5 text-[#38BDF8]" />
                Weather:
              </span>
              {WEATHER_LEVELS.map((w) => (
                <button
                  key={w.label}
                  type="button"
                  onClick={() => setWeatherSev(w.value)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                    weatherSev === w.value
                      ? 'bg-[#0284C7] border-[#38BDF8] text-white'
                      : 'bg-[#161D2B] border-[#232D42] text-[#94A3B8] hover:border-[#38BDF8]'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIncidentFlag((prev) => !prev)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                incidentFlag
                  ? 'bg-[#4C0519]/50 border-[#F43F5E]/40 text-[#FB7185]'
                  : 'bg-[#161D2B] border-[#232D42] text-[#94A3B8] hover:border-[#FB7185]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{incidentFlag ? 'Incident Active' : 'No Incident'}</span>
            </button>
          </div>
        </div>

        {/* Output Column */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-2.5 p-3.5 rounded-2xl bg-[#0F141E] border border-[#232D42]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
              Predicted +{horizon} Output ({area})
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadge.cls}`}>
              {statusBadge.label}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-[#161D2B] border border-[#232D42]">
              <span className="text-[10px] text-[#94A3B8] flex items-center gap-1">
                <Gauge className="w-3 h-3 text-[#38BDF8]" />
                Predicted Speed
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl font-mono font-black text-[#F8FAFC]">
                  {result?.predicted_speed !== undefined ? Number(result.predicted_speed).toFixed(1) : '—'}
                </span>
                <span className="text-[10px] font-semibold text-[#94A3B8]">km/h</span>
              </div>
              {result?.speed_change && (
                <span className="text-[10px] font-mono font-bold text-[#38BDF8]">{result.speed_change}</span>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-[#161D2B] border border-[#232D42]">
              <span className="text-[10px] text-[#94A3B8] flex items-center gap-1">
                <Activity className="w-3 h-3 text-[#10B981]" />
                Predicted Volume
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl font-mono font-black text-[#F8FAFC]">
                  {result?.predicted_volume_15m !== undefined ? Math.round(result.predicted_volume_15m) : '—'}
                </span>
                <span className="text-[10px] font-semibold text-[#94A3B8]">veh/15m</span>
              </div>
              <span className="text-[10px] font-mono text-[#94A3B8]">Congestion: {predCong}%</span>
            </div>
          </div>

          {/* Multi-horizon rollout strip */}
          {result?.all_horizons && (
            <div className="grid grid-cols-3 gap-1.5">
              {HORIZONS.map((h) => {
                const hd = result.all_horizons[h];
                if (!hd) return null;
                return (
                  <div
                    key={h}
                    className={`px-2 py-1.5 rounded-lg border text-center ${
                      horizon === h ? 'bg-[#064E3B]/45 border-[#10B981]/35' : 'bg-[#161D2B] border-[#232D42]'
                    }`}
                  >
                    <span className="block text-[9px] font-bold text-[#94A3B8]">+{h}</span>
                    <span className="block font-mono text-xs font-extrabold text-[#F8FAFC]">
                      {Number(hd.speed ?? hd.predicted_speed ?? 0).toFixed(1)}
                    </span>
                    <span className="block text-[9px] text-[#94A3B8]">km/h</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] text-[#94A3B8] pt-1 border-t border-[#232D42]/80">
            <span>
              {offlineNote ? 'Backend offline — awaiting connection' : `Confidence: ${result?.confidence ?? '—'}%`}
            </span>
            <span className="font-mono">
              {result?.inference_latency_ms ? `${Number(result.inference_latency_ms).toFixed(2)} ms` : 'ST-GNN CPU'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
