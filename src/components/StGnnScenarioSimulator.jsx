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
      ? { label: 'Critical', cls: 'bg-uf-err-bg/60 text-uf-err-ink border-uf-err-bdr/45' }
      : predCong >= 48
        ? { label: 'Heavy Flow', cls: 'bg-uf-warn-bg/45 text-uf-accent border-uf-accent/30' }
        : { label: 'Optimal Flow', cls: 'bg-uf-ok-bg/45 text-uf-ok-ink border-uf-ok-bdr/45' };

  return (
    <div className="luxury-card p-4 sm:p-5 rounded-2xl border border-uf-border shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-uf-border/60">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-uf-accent/15 text-uf-accent border border-uf-accent/30 shrink-0">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-uf-ink">ST-GNN What-If Scenario Simulator</h3>
            <p className="text-[11px] text-uf-muted">
              Adjust corridor speed, volume, weather severity, and incident flags to test live PyTorch inference
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-uf-accent" />}
          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 py-1 rounded-lg bg-uf-well hover:bg-uf-card border border-uf-border text-[11px] font-semibold text-uf-muted hover:text-uf-ink flex items-center gap-1 cursor-pointer transition-colors"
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
              <label htmlFor="sim-corridor" className="block text-[10px] font-bold uppercase tracking-wider text-uf-muted mb-1">
                Corridor Node
              </label>
              <select
                id="sim-corridor"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-uf-well border border-uf-border text-xs font-semibold text-uf-ink focus:outline-none focus:ring-2 focus:ring-uf-accent/30 cursor-pointer"
              >
                {TRAINED_LOCATIONS.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.shortLabel} ({loc.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-uf-muted mb-1">
                Forecast Horizon
              </span>
              <div className="grid grid-cols-3 gap-1 bg-uf-well p-1 rounded-xl border border-uf-border">
                {HORIZONS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHorizon(h)}
                    className={`py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      horizon === h
                        ? 'bg-uf-cta text-uf-cta-ink shadow-2xs'
                        : 'text-uf-muted hover:text-uf-ink'
                    }`}
                  >
                    +{h}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-uf-well border border-uf-border">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="sim-speed" className="font-semibold text-uf-ink">Input Speed</label>
                <span className="font-mono font-bold text-uf-accent">{speedKmph} km/h</span>
              </div>
              <input
                id="sim-speed"
                type="range"
                min="8"
                max="70"
                value={speedKmph}
                onChange={(e) => setSpeedKmph(Number(e.target.value))}
                className="w-full accent-uf-accent cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-uf-muted mt-0.5">
                <span>8</span>
                <span>39</span>
                <span>70 km/h</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-uf-well border border-uf-border">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="sim-volume" className="font-semibold text-uf-ink">15m Volume</label>
                <span className="font-mono font-bold text-uf-accent">{volume15m} veh</span>
              </div>
              <input
                id="sim-volume"
                type="range"
                min="60"
                max="1200"
                step="10"
                value={volume15m}
                onChange={(e) => setVolume15m(Number(e.target.value))}
                className="w-full accent-uf-accent cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-uf-muted mt-0.5">
                <span>60</span>
                <span>600</span>
                <span>1200 veh</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-uf-muted flex items-center gap-1 mr-1">
                <CloudRain className="w-3.5 h-3.5 text-uf-accent" />
                Weather:
              </span>
              {WEATHER_LEVELS.map((w) => (
                <button
                  key={w.label}
                  type="button"
                  onClick={() => setWeatherSev(w.value)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                    weatherSev === w.value
                      ? 'bg-uf-cta border-uf-cta text-uf-cta-ink'
                      : 'bg-uf-card border-uf-border text-uf-muted hover:border-uf-accent'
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
                  ? 'bg-uf-err-bg/60 border-uf-err-bdr/45 text-uf-err-ink'
                  : 'bg-uf-card border-uf-border text-uf-muted hover:border-[#FB7185]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{incidentFlag ? 'Incident Active' : 'No Incident'}</span>
            </button>
          </div>
        </div>

        {/* Output Column */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-2.5 p-3.5 rounded-2xl bg-uf-well border border-uf-border">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-uf-muted">
              Predicted +{horizon} Output ({area})
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadge.cls}`}>
              {statusBadge.label}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-uf-card border border-uf-border">
              <span className="text-[10px] text-uf-muted flex items-center gap-1">
                <Gauge className="w-3 h-3 text-uf-accent" />
                Predicted Speed
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl font-mono font-black text-uf-ink">
                  {result?.predicted_speed !== undefined ? Number(result.predicted_speed).toFixed(1) : '—'}
                </span>
                <span className="text-[10px] font-semibold text-uf-muted">km/h</span>
              </div>
              {result?.speed_change && (
                <span className="text-[10px] font-mono font-bold text-uf-accent">{result.speed_change}</span>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-uf-card border border-uf-border">
              <span className="text-[10px] text-uf-muted flex items-center gap-1">
                <Activity className="w-3 h-3 text-uf-ok-ink" />
                Predicted Volume
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl font-mono font-black text-uf-ink">
                  {result?.predicted_volume_15m !== undefined ? Math.round(result.predicted_volume_15m) : '—'}
                </span>
                <span className="text-[10px] font-semibold text-uf-muted">veh/15m</span>
              </div>
              <span className="text-[10px] font-mono text-uf-muted">Congestion: {predCong}%</span>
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
                      horizon === h ? 'bg-uf-ok-bg/45 border-uf-ok-bdr/45' : 'bg-uf-card border-uf-border'
                    }`}
                  >
                    <span className="block text-[9px] font-bold text-uf-muted">+{h}</span>
                    <span className="block font-mono text-xs font-extrabold text-uf-ink">
                      {Number(hd.speed ?? hd.predicted_speed ?? 0).toFixed(1)}
                    </span>
                    <span className="block text-[9px] text-uf-muted">km/h</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] text-uf-muted pt-1 border-t border-uf-border/80">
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
