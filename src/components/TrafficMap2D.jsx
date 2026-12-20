import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  Navigation, 
  Search, 
  MapPin, 
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Move,
  ZoomIn,
  ZoomOut,
  Crosshair, 
  Loader2, 
  X,
  ArrowUpDown,
  Route,
  Car,
  Compass,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Sparkles,
  Bookmark,
  Copy,
  Check,
  Clock,
  Trash2,
  Layers
} from 'lucide-react';
import { API_BASE, searchLocations, getLocationTraffic, calculateRoutes } from '../services/api';
import { generateLocationTelemetry } from '../services/trafficGenerator';
import { TRAINED_LOCATIONS, ALL_LOCATIONS, filterTrainedLocations, getSubLocations, mergeSearchResults } from '../services/trainedLocations';
import { formatDuration, ensureAccurateBadges } from '../utils/routeUtils';

const FAVORITE_ROUTES_KEY = 'urbanflow_favorite_routes_v1';

const loadFavoriteRoutes = () => {
  try {
    const raw = window.localStorage.getItem(FAVORITE_ROUTES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveFavoriteRoutes = (items) => {
  try {
    window.localStorage.setItem(FAVORITE_ROUTES_KEY, JSON.stringify(items.slice(0, 12)));
  } catch {}
};

export default function TrafficMap2D({ 
  currentLocation, 
  onLocationChange,
  isVisible = true
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const targetMarkerRef = useRef(null);
  const routePolylinesRef = useRef([]);
  const routeMarkersRef = useRef([]);
  const corridorMarkersRef = useRef([]);
  const routeReqSeqRef = useRef(0);
  const selectOriginRef = useRef(null);
  const selectDestRef = useRef(null);
  const destInputRef = useRef(null);
  const plannerDockRef = useRef(null);

  // Map Modes & High-Clarity Visual Styles
  const [mapMode, setMapMode] = useState('planner'); // 'planner' | 'telemetry'
  const [tileMode, setTileMode] = useState('osm'); // 'osm' | 'satellite' | 'esri_streets' | 'esri_canvas' | 'tomtom'
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);

  // Single location search (for Telemetry mode)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Origin & Destination state - starts clean without hardcoded preset bias
  const [origin, setOrigin] = useState(() => {
    if (currentLocation?.name && currentLocation?.lat && currentLocation?.lon) {
      return {
        name: currentLocation.name,
        lat: currentLocation.lat,
        lon: currentLocation.lon
      };
    }
    return null;
  });

  const [destination, setDestination] = useState(null);

  // Independent text inputs for typing & clearing
  const [originInput, setOriginInput] = useState(() => currentLocation?.name || '');
  const [destInput, setDestInput] = useState('');

  // Autocomplete suggestion lists
  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [isSearchingOrigin, setIsSearchingOrigin] = useState(false);
  const [isSearchingDest, setIsSearchingDest] = useState(false);
  const [activeSearchField, setActiveSearchField] = useState(null); // 'origin' | 'dest' | null

  // Route calculation results
  const [routesData, setRoutesData] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [isCalculatingRoutes, setIsCalculatingRoutes] = useState(false);
  const [plannerExpandedCorridor, setPlannerExpandedCorridor] = useState(null);
  const [showCorridorPins, setShowCorridorPins] = useState(true);
  const [favoriteRoutes, setFavoriteRoutes] = useState(() => loadFavoriteRoutes());
  const [copiedRouteFeedback, setCopiedRouteFeedback] = useState(false);
  const [routeError, setRouteError] = useState(null);

  // Active location telemetry stats
  const lat = currentLocation?.lat || 12.9784;
  const lon = currentLocation?.lon || 77.6408;
  const name = currentLocation?.name || "Indiranagar, Bengaluru";
  const currentSpeed = currentLocation?.currentSpeed || 34.6;
  const congestion = currentLocation?.congestionPct || 40;

  // Clear existing polylines and marker pins
  const clearRouteLayers = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    routePolylinesRef.current.forEach((layer) => {
      try {
        if (map.hasLayer(layer)) map.removeLayer(layer);
      } catch {}
    });
    routePolylinesRef.current = [];

    routeMarkersRef.current.forEach((marker) => {
      try {
        if (map.hasLayer(marker)) map.removeLayer(marker);
      } catch {}
    });
    routeMarkersRef.current = [];
  };

  // Invalidate any in-flight route request & wipe stale route state/layers
  const resetActiveRoutes = () => {
    routeReqSeqRef.current += 1;
    setIsCalculatingRoutes(false);
    setRouteError(null);
    clearRouteLayers();
    setRoutesData(null);
    setSelectedRouteId(null);
  };

  // Render Target Marker for single telemetry mode
  const renderTargetMarker = (map, targetLat, targetLon, targetName, speed, cong) => {
    if (!map) return;
    if (targetMarkerRef.current) {
      try {
        if (map.hasLayer(targetMarkerRef.current)) map.removeLayer(targetMarkerRef.current);
      } catch {}
      targetMarkerRef.current = null;
    }

    const targetHtml = `
      <div class="relative flex items-center justify-center">
        <span class="absolute w-12 h-12 rounded-full bg-blue-500 opacity-30 animate-ping"></span>
        <span class="absolute w-8 h-8 rounded-full bg-blue-600 opacity-50 animate-pulse"></span>
        <div class="relative w-9 h-9 rounded-full bg-blue-600 border-2 border-white flex items-center justify-center text-white shadow-xl shadow-blue-500/50 font-mono text-[10px] font-bold">
          ${speed}
        </div>
      </div>
    `;

    const targetIcon = L.divIcon({
      className: 'custom-target-div',
      html: targetHtml,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });

    const marker = L.marker([targetLat, targetLon], { icon: targetIcon })
      .addTo(map)
      .bindPopup(`
        <div style="min-width: 200px; font-family: sans-serif; padding: 4px;">
          <span style="font-size: 10px; font-weight: 700; color: #2563eb; text-transform: uppercase;">Real-Time Monitored Area</span>
          <div style="font-weight: 700; font-size: 13px; color: #0f172a; margin: 2px 0 6px 0;">${targetName}</div>
          <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">${targetLat.toFixed(4)}, ${targetLon.toFixed(4)}</div>
          <div style="display: flex; justify-content: space-between; font-size: 11px; color: #334155; border-top: 1px solid #e2e8f0; padding-top: 6px;">
            <span>Speed: <strong>${speed} km/h</strong></span>
            <span>Congestion: <strong>${cong}%</strong></span>
          </div>
        </div>
      `);

    targetMarkerRef.current = marker;
  };

  // Draw routes with casing and anti-aliased polylines
  const drawRoutesOnMap = (data, activeId = null) => {
    const map = mapInstanceRef.current;
    if (!map || !data || !data.routes || data.routes.length === 0) return;

    clearRouteLayers();

    const activeRoute = data.routes.find((r) => r.id === (activeId || selectedRouteId)) || data.routes[0];
    const newLayers = [];

    // Draw alternative routes first (muted, secondary styling)
    data.routes.forEach((route) => {
      if (route.id === activeRoute.id) return;
      const validCoords = (route.coordinates || []).filter(
        (pt) => Array.isArray(pt) && pt.length === 2 && !isNaN(pt[0]) && !isNaN(pt[1])
      );
      if (validCoords.length < 2) return;

      // Subtle underlay for clean contrast
      const halo = L.polyline(validCoords, {
        color: '#ffffff',
        weight: 6,
        opacity: 0.6,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
      newLayers.push(halo);

      const altPolyline = L.polyline(validCoords, {
        color: '#64748b',
        weight: 4,
        opacity: 0.8,
        dashArray: '6, 8',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);

      altPolyline.bindTooltip(`
        <div style="font-family: sans-serif; font-size: 11px;">
          <strong>${route.name}</strong><br/>
          ${route.duration_min} min • ${route.distance_km} km
        </div>
      `, { sticky: true });

      altPolyline.on('click', () => {
        setSelectedRouteId(route.id);
        drawRoutesOnMap(data, route.id);
      });

      newLayers.push(altPolyline);
    });

    // Draw active selected route with crisp white casing
    const activeValidCoords = (activeRoute.coordinates || []).filter(
      (pt) => Array.isArray(pt) && pt.length === 2 && !isNaN(pt[0]) && !isNaN(pt[1])
    );

    if (activeValidCoords.length >= 2) {
      // 1. Crisp white underlay casing (halo)
      const casing = L.polyline(activeValidCoords, {
        color: '#ffffff',
        weight: 9,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
      newLayers.push(casing);

      // 2. High-vibrancy core route polyline
      const activePolyline = L.polyline(activeValidCoords, {
        color: activeRoute.color || '#2563eb',
        weight: 5.5,
        opacity: 1,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);

      activePolyline.bindTooltip(`
        <div style="font-family: sans-serif; font-size: 12px; font-weight: bold; color: #0f172a;">
          ${activeRoute.name} (${activeRoute.badge})<br/>
          <span style="color: #2563eb;">${activeRoute.duration_min} min</span> • ${activeRoute.distance_km} km
        </div>
      `, { sticky: true });

      newLayers.push(activePolyline);

      // Smoothly zoom and frame the route
      try {
        const bounds = activePolyline.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, {
            padding: [60, 60],
            maxZoom: 15,
            animate: true,
            duration: 0.8
          });
        }
      } catch {}
    }

    routePolylinesRef.current = newLayers;

    // Origin Marker (Pin A - Crisp Emerald Beacon)
    if (data.origin && !isNaN(data.origin.lat) && !isNaN(data.origin.lon)) {
      const originIcon = L.divIcon({
        className: 'route-origin-marker',
        html: `
          <div class="relative flex items-center justify-center">
            <span class="absolute w-8 h-8 rounded-full bg-emerald-500 opacity-40 animate-ping"></span>
            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 border-2 border-white flex items-center justify-center text-white shadow-xl shadow-emerald-700/50 font-black text-xs">
              A
            </div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const originMarker = L.marker([data.origin.lat, data.origin.lon], { icon: originIcon })
        .addTo(map)
        .bindPopup(`
          <div style="font-family: sans-serif; padding: 4px;">
            <span style="font-size: 10px; font-weight: 700; color: #059669; text-transform: uppercase;">Origin (Point A)</span>
            <div style="font-weight: 700; font-size: 13px; color: #0f172a; margin-top: 2px;">${data.origin.name}</div>
          </div>
        `);
      routeMarkersRef.current.push(originMarker);
    }

    // Destination Marker (Pin B - Crisp Rose/Red Beacon)
    if (data.destination && !isNaN(data.destination.lat) && !isNaN(data.destination.lon)) {
      const destIcon = L.divIcon({
        className: 'route-dest-marker',
        html: `
          <div class="relative flex items-center justify-center">
            <span class="absolute w-8 h-8 rounded-full bg-rose-500 opacity-40 animate-ping"></span>
            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-rose-500 to-red-600 border-2 border-white flex items-center justify-center text-white shadow-xl shadow-rose-600/50 font-black text-xs">
              B
            </div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const destMarker = L.marker([data.destination.lat, data.destination.lon], { icon: destIcon })
        .addTo(map)
        .bindPopup(`
          <div style="font-family: sans-serif; padding: 4px;">
            <span style="font-size: 10px; font-weight: 700; color: #e11d48; text-transform: uppercase;">Destination (Point B)</span>
            <div style="font-weight: 700; font-size: 13px; color: #0f172a; margin-top: 2px;">${data.destination.name}</div>
          </div>
        `);
      routeMarkersRef.current.push(destMarker);
    }
  };

  // Fetch routes from backend (guarded against stale out-of-order responses)
  const fetchAndDrawRoutes = async (orig = origin, dest = destination) => {
    if (!orig?.lat || !orig?.lon || !dest?.lat || !dest?.lon) {
      resetActiveRoutes();
      return;
    }
    const reqId = ++routeReqSeqRef.current;
    setRouteError(null);
    setIsCalculatingRoutes(true);
    try {
      const data = await calculateRoutes(
        orig.lat,
        orig.lon,
        dest.lat,
        dest.lon,
        orig.name,
        dest.name
      );

      if (reqId !== routeReqSeqRef.current) return;

      if (data && data.routes && data.routes.length > 0) {
        const validatedRoutes = ensureAccurateBadges(data.routes);
        const accurateData = { ...data, routes: validatedRoutes };
        setRoutesData(accurateData);
        const defaultRoute = validatedRoutes[0];
        setSelectedRouteId(defaultRoute.id);
        drawRoutesOnMap(accurateData, defaultRoute.id);
      } else {
        setRouteError('No drivable routes returned for this pair.');
      }
    } catch (err) {
      if (reqId !== routeReqSeqRef.current) return;
      console.warn('Error calculating routes:', err);
      setRouteError('Unable to reach routing service right now.');
    } finally {
      if (reqId === routeReqSeqRef.current) {
        setIsCalculatingRoutes(false);
      }
    }
  };

  // 100% Free, High-Definition, Watermark-Free Basemap Tile Configurations
  // Configured with maxNativeZoom so zooming into deep street levels (zoom 18-22)
  // NEVER disappears, times out, or turns blank.
  const getTileConfig = (mode) => {
    switch (mode) {
      case 'satellite':
        return {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          options: {
            maxZoom: 22,
            maxNativeZoom: 18,
            keepBuffer: 8,
            attribution: 'Tiles &copy; Esri &mdash; World Imagery',
          }
        };
      case 'tomtom':
        return {
          url: `${API_BASE}/map/tile/{z}/{x}/{y}.png`,
          options: {
            maxZoom: 22,
            maxNativeZoom: 18,
            keepBuffer: 8,
            attribution: '&copy; TomTom &copy; UrbanFlow AI',
          }
        };
      case 'esri_streets':
        return {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
          options: {
            maxZoom: 22,
            maxNativeZoom: 17, // Native tiles stop at 17 outside US; upscales smoothly for 18-22
            keepBuffer: 8,
            attribution: 'Tiles &copy; Esri &mdash; World Street Map',
          }
        };
      case 'esri_canvas':
        return {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
          options: {
            maxZoom: 22,
            maxNativeZoom: 16, // Canvas only has native tiles up to 16; upscales smoothly for 17-22
            keepBuffer: 8,
            attribution: 'Tiles &copy; Esri &mdash; Light Gray Canvas',
          }
        };
      case 'osm':
      default:
        return {
          url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          options: {
            maxZoom: 22,
            maxNativeZoom: 19, // Deep street/lane/house detail up to 19, upscales smoothly for 20-22
            keepBuffer: 8,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          }
        };
    }
  };

  // Initialize Leaflet Map with Canvas acceleration & smooth animation
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch {}
      mapInstanceRef.current = null;
    }

    if (container._leaflet_id) {
      delete container._leaflet_id;
    }

    try {
      const initialCenter = [origin?.lat || lat, origin?.lon || lon];
      const map = L.map(container, {
        center: initialCenter,
        zoom: 14,
        minZoom: 2,
        maxZoom: 22,
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: true,  // Smooth mouse-wheel zoom
        wheelDebounceTime: 40,
        wheelPxPerZoomLevel: 80,
        zoomSnap: 0.5,
        zoomDelta: 0.5,
        doubleClickZoom: true,  // Double click zoom
        touchZoom: true,        // Trackpad / touch pinch zoom
        boxZoom: true,          // Shift + drag box zoom
        dragging: true,         // Allows smooth dragging / moving in all directions
        inertia: true,          // Smooth momentum panning
        inertiaDeceleration: 2800,
        inertiaMaxSpeed: 2400,
        easeLinearity: 0.2,
        preferCanvas: true,     // Hardware-accelerated canvas vector rendering
        fadeAnimation: true,
        zoomAnimation: true,
      });

      const initialCfg = getTileConfig(tileMode);
      L.tileLayer(initialCfg.url, initialCfg.options).addTo(map);

      mapInstanceRef.current = map;

      // Invalidate map size after DOM layout stabilizes
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      }, 150);

      // Render initial mode layers
      if (mapMode === 'planner') {
        if (origin?.lat && destination?.lat) {
          fetchAndDrawRoutes(origin, destination);
        }
      } else {
        renderTargetMarker(map, lat, lon, name, currentSpeed, congestion);
      }
    } catch (err) {
      console.warn('Leaflet initialization caught:', err);
    }

    return () => {
      try {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }
        if (container && container._leaflet_id) {
          delete container._leaflet_id;
        }
      } catch {}
    };
  }, []);

  // Invalidate map size when tab becomes visible or window resizes
  useEffect(() => {
    if (isVisible && mapInstanceRef.current) {
      const t1 = setTimeout(() => {
        if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
      }, 200);
      const t2 = setTimeout(() => {
        if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
      }, 750);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [isVisible]);

  useEffect(() => {
    const handleResize = () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('focus', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('focus', handleResize);
    };
  }, []);

  // Update base tiles smoothly
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        map.removeLayer(layer);
      }
    });

    const cfg = getTileConfig(tileMode);
    L.tileLayer(cfg.url, cfg.options).addTo(map);

    setTimeout(() => map.invalidateSize(), 100);
  }, [tileMode]);

  // Sync with global currentLocation updates
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !currentLocation?.lat || !currentLocation?.lon) return;

    const newCenter = {
      name: currentLocation.name || "Selected Location",
      lat: currentLocation.lat,
      lon: currentLocation.lon
    };

    if (mapMode === 'telemetry') {
      map.flyTo([currentLocation.lat, currentLocation.lon], 14, {
        animate: true,
        duration: 1.0,
      });
      renderTargetMarker(map, currentLocation.lat, currentLocation.lon, currentLocation.name, currentLocation.currentSpeed || 42, currentLocation.congestionPct || 35);
    } else {
      setOrigin(newCenter);
      setOriginInput(newCenter.name);
      if (destination?.lat) {
        fetchAndDrawRoutes(newCenter, destination);
      } else {
        resetActiveRoutes();
        map.flyTo([newCenter.lat, newCenter.lon], 13, { animate: true, duration: 0.8 });
      }
    }
  }, [currentLocation?.lat, currentLocation?.lon, currentLocation?.name]);

  // Toggleable 8 Trained Bengaluru Corridor Pins layer with 1-click Origin/Dest actions
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    corridorMarkersRef.current.forEach((m) => {
      try {
        if (map.hasLayer(m)) map.removeLayer(m);
      } catch {}
    });
    corridorMarkersRef.current = [];

    if (!showCorridorPins) return;

    TRAINED_LOCATIONS.forEach((loc) => {
      const pinIcon = L.divIcon({
        className: 'trained-corridor-pin',
        html: `
          <div style="display:flex;align-items:center;gap:4px;background:rgba(255,255,255,0.94);border:1.5px solid #A47E3B;color:#121C18;border-radius:9999px;padding:2px 7px;box-shadow:0 2px 8px rgba(35,30,26,0.18);font-family:ui-monospace,monospace;font-size:10px;font-weight:800;white-space:nowrap;cursor:pointer;">
            <span style="width:6px;height:6px;border-radius:9999px;background:#1C5E44;display:inline-block;"></span>
            ${loc.code}
          </div>
        `,
        iconSize: [52, 22],
        iconAnchor: [26, 11],
      });

      const popupEl = document.createElement('div');
      popupEl.style.cssText = 'font-family:sans-serif;min-width:190px;padding:2px;';
      popupEl.innerHTML = `
        <div style="font-size:10px;font-weight:700;color:#1C5E44;text-transform:uppercase;letter-spacing:0.04em;">ST-GNN Node • ${loc.code}</div>
        <div style="font-size:13px;font-weight:800;color:#121C18;margin:2px 0 2px 0;">${loc.shortLabel}</div>
        <div style="font-size:10px;color:#4A5A53;margin-bottom:8px;">${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)} • ${(loc.subLocations || []).length} sub-spots</div>
        <div style="display:flex;gap:6px;">
          <button data-role="set-a" style="flex:1;padding:5px 6px;border-radius:8px;border:none;background:#1C5E44;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">Set Origin A</button>
          <button data-role="set-b" style="flex:1;padding:5px 6px;border-radius:8px;border:none;background:#8B1E2E;color:#fff;font-size:10px;font-weight:700;cursor:pointer;">Set Dest B</button>
        </div>
      `;

      const marker = L.marker([loc.lat, loc.lon], { icon: pinIcon, zIndexOffset: -50 })
        .addTo(map)
        .bindPopup(popupEl);

      marker.on('popupopen', () => {
        const btnA = popupEl.querySelector('[data-role="set-a"]');
        const btnB = popupEl.querySelector('[data-role="set-b"]');
        if (btnA) {
          btnA.onclick = () => {
            setMapMode('planner');
            selectOriginRef.current?.(loc);
            marker.closePopup();
          };
        }
        if (btnB) {
          btnB.onclick = () => {
            setMapMode('planner');
            selectDestRef.current?.(loc);
            marker.closePopup();
          };
        }
      });

      corridorMarkersRef.current.push(marker);
    });

    return () => {
      corridorMarkersRef.current.forEach((m) => {
        try {
          if (map.hasLayer(m)) map.removeLayer(m);
        } catch {}
      });
      corridorMarkersRef.current = [];
    };
  }, [showCorridorPins]);

  // Mode change handler
  const handleModeChange = (newMode) => {
    setMapMode(newMode);
    const map = mapInstanceRef.current;
    if (!map) return;

    setTimeout(() => map.invalidateSize(), 100);

    if (newMode === 'telemetry') {
      clearRouteLayers();
      renderTargetMarker(map, lat, lon, name, currentSpeed, congestion);
      map.flyTo([lat, lon], 14, { animate: true, duration: 0.8 });
    } else {
      if (targetMarkerRef.current) {
        try {
          if (map.hasLayer(targetMarkerRef.current)) map.removeLayer(targetMarkerRef.current);
        } catch {}
        targetMarkerRef.current = null;
      }
      if (routesData) {
        drawRoutesOnMap(routesData, selectedRouteId);
      } else if (origin?.lat && destination?.lat) {
        fetchAndDrawRoutes(origin, destination);
      }
    }
  };

  // Swap Origin and Destination
  const handleSwapLocations = () => {
    if (!origin && !destination) return;
    const nextOrigin = destination ? { ...destination } : null;
    const nextDest = origin ? { ...origin } : null;
    setOrigin(nextOrigin);
    setDestination(nextDest);
    setOriginInput(nextOrigin?.name || '');
    setDestInput(nextDest?.name || '');
    setOriginSuggestions([]);
    setDestSuggestions([]);
    if (nextOrigin?.lat && nextDest?.lat) {
      fetchAndDrawRoutes(nextOrigin, nextDest);
    } else {
      clearRouteLayers();
      setRoutesData(null);
    }
  };

  // Clear both A & B inputs and route graphics cleanly
  const handleClearOrigin = () => {
    setOriginInput('');
    setOrigin(null);
    setOriginSuggestions(ALL_LOCATIONS);
    setActiveSearchField('origin');
    resetActiveRoutes();
  };

  const handleClearDest = () => {
    setDestInput('');
    setDestination(null);
    setDestSuggestions(ALL_LOCATIONS);
    setActiveSearchField('dest');
    resetActiveRoutes();
  };

  const handleClearAllRoutes = () => {
    setOriginInput('');
    setDestInput('');
    setOrigin(null);
    setDestination(null);
    setOriginSuggestions([]);
    setDestSuggestions([]);
    setActiveSearchField(null);
    resetActiveRoutes();
  };

  const handleToggleFavoriteRoute = () => {
    if (!origin?.lat || !destination?.lat) return;
    const key = `${origin.name}__${destination.name}`;
    const exists = favoriteRoutes.some((f) => f.key === key);
    let next;
    if (exists) {
      next = favoriteRoutes.filter((f) => f.key !== key);
    } else {
      const entry = {
        key,
        origin: { name: origin.name, lat: origin.lat, lon: origin.lon },
        destination: { name: destination.name, lat: destination.lat, lon: destination.lon },
        savedAt: Date.now(),
      };
      next = [entry, ...favoriteRoutes].slice(0, 8);
    }
    setFavoriteRoutes(next);
    saveFavoriteRoutes(next);
  };

  const handleLoadFavoriteRoute = (fav) => {
    setOrigin(fav.origin);
    setDestination(fav.destination);
    setOriginInput(fav.origin.name);
    setDestInput(fav.destination.name);
    setOriginSuggestions([]);
    setDestSuggestions([]);
    setActiveSearchField(null);
    fetchAndDrawRoutes(fav.origin, fav.destination);
  };

  const handleRemoveFavoriteRoute = (key) => {
    const next = favoriteRoutes.filter((f) => f.key !== key);
    setFavoriteRoutes(next);
    saveFavoriteRoutes(next);
  };

  const handleCopyRouteSummary = async () => {
    if (!routesData?.routes?.length) return;
    const activeRoute = routesData.routes.find((r) => r.id === (selectedRouteId || routesData.routes[0].id)) || routesData.routes[0];
    const summary = [
      `UrbanFlow Route: ${routesData.origin?.name || origin?.name} -> ${routesData.destination?.name || destination?.name}`,
      `Recommended: ${activeRoute.name} (${activeRoute.badge})`,
      `ETA: ${formatDuration(activeRoute.duration_min)} (+${activeRoute.delay_min || 0}m delay) | Distance: ${activeRoute.distance_km} km`,
      `Status: ${activeRoute.traffic_status}${activeRoute.stgnn_predicted_speed ? ` | ST-GNN: ${activeRoute.stgnn_predicted_speed} km/h` : ''}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedRouteFeedback(true);
      setTimeout(() => setCopiedRouteFeedback(false), 1800);
    } catch {
      setCopiedRouteFeedback(false);
    }
  };

  // Optimize route selection: picks lowest travel time & lowest traffic delay
  const handleOptimizeRoute = () => {
    if (!routesData?.routes?.length) {
      if (origin?.lat && destination?.lat) {
        fetchAndDrawRoutes(origin, destination);
      }
      return;
    }
    const sorted = [...routesData.routes].sort(
      (a, b) => (a.duration_min - b.duration_min) || ((a.delay_min || 0) - (b.delay_min || 0)) || ((a.distance_km || 0) - (b.distance_km || 0))
    );
    const validatedRoutes = ensureAccurateBadges(sorted);
    const best = validatedRoutes[0];
    const updatedData = { ...routesData, routes: validatedRoutes };
    setRoutesData(updatedData);
    setSelectedRouteId(best.id);
    drawRoutesOnMap(updatedData, best.id);
  };

  // Focus handlers always reveal trained locations cleanly
  const handleOriginFocus = () => {
    setActiveSearchField('origin');
    if (!originInput.trim() || origin) {
      setOriginSuggestions(ALL_LOCATIONS);
    } else {
      setOriginSuggestions(filterTrainedLocations(originInput));
    }
  };

  const handleDestFocus = () => {
    setActiveSearchField('dest');
    if (!destInput.trim() || destination) {
      setDestSuggestions(ALL_LOCATIONS);
    } else {
      setDestSuggestions(filterTrainedLocations(destInput));
    }
  };

  // Quick-pick a trained Bengaluru corridor into the active or next empty slot
  const handleQuickCorridorSelect = (place) => {
    if (activeSearchField === 'dest' || (origin?.lat && !destination?.lat && activeSearchField !== 'origin')) {
      handleSelectDest(place);
    } else {
      handleSelectOrigin(place);
    }
  };

  // Debounced search for Origin input
  const originTimerRef = useRef(null);
  const handleOriginInputChange = (val) => {
    setOriginInput(val);
    setActiveSearchField('origin');
    if (origin && val.trim() !== origin.name) {
      setOrigin(null);
      resetActiveRoutes();
    } else if (!val.trim() && routesData) {
      resetActiveRoutes();
    }
    if (originTimerRef.current) clearTimeout(originTimerRef.current);

    if (!val.trim()) {
      setOriginSuggestions(ALL_LOCATIONS);
      return;
    }

    const localMatches = filterTrainedLocations(val);
    if (localMatches.length > 0) {
      setOriginSuggestions(localMatches);
    }

    originTimerRef.current = setTimeout(async () => {
      setIsSearchingOrigin(true);
      const results = await searchLocations(val);
      setOriginSuggestions(mergeSearchResults(localMatches, results));
      setIsSearchingOrigin(false);
    }, 220);
  };

  // Debounced search for Destination input
  const destTimerRef = useRef(null);
  const handleDestInputChange = (val) => {
    setDestInput(val);
    setActiveSearchField('dest');
    if (destination && val.trim() !== destination.name) {
      setDestination(null);
      resetActiveRoutes();
    } else if (!val.trim() && routesData) {
      resetActiveRoutes();
    }
    if (destTimerRef.current) clearTimeout(destTimerRef.current);

    if (!val.trim()) {
      setDestSuggestions(ALL_LOCATIONS);
      return;
    }

    const localMatches = filterTrainedLocations(val);
    if (localMatches.length > 0) {
      setDestSuggestions(localMatches);
    }

    destTimerRef.current = setTimeout(async () => {
      setIsSearchingDest(true);
      const results = await searchLocations(val);
      setDestSuggestions(mergeSearchResults(localMatches, results));
      setIsSearchingDest(false);
    }, 220);
  };

  // Select Origin
  const handleSelectOrigin = (place) => {
    const newOrigin = { name: place.name, lat: place.lat, lon: place.lon };
    setOrigin(newOrigin);
    setOriginInput(place.name);
    setOriginSuggestions([]);
    setActiveSearchField(null);
    if (destination?.lat && destination?.lon) {
      fetchAndDrawRoutes(newOrigin, destination);
    } else {
      clearRouteLayers();
      setRoutesData(null);
      mapInstanceRef.current?.flyTo([newOrigin.lat, newOrigin.lon], 13);
      setTimeout(() => destInputRef.current?.focus(), 150);
    }
  };

  // Select Destination
  const handleSelectDest = (place) => {
    const newDest = { name: place.name, lat: place.lat, lon: place.lon };
    setDestination(newDest);
    setDestInput(place.name);
    setDestSuggestions([]);
    setActiveSearchField(null);
    if (origin?.lat && origin?.lon) {
      fetchAndDrawRoutes(origin, newDest);
    } else {
      resetActiveRoutes();
      mapInstanceRef.current?.flyTo([newDest.lat, newDest.lon], 13);
    }
  };

  // Keep refs pointing to latest origin/dest handlers for Leaflet map popups
  useEffect(() => {
    selectOriginRef.current = handleSelectOrigin;
    selectDestRef.current = handleSelectDest;
  });

  // Keydown Enter handler for Origin
  const handleOriginKeyDown = async (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (originSuggestions.length > 0) {
        handleSelectOrigin(originSuggestions[0]);
      } else if (originInput.trim()) {
        setIsSearchingOrigin(true);
        const results = await searchLocations(originInput);
        setIsSearchingOrigin(false);
        if (results && results.length > 0) {
          handleSelectOrigin(results[0]);
        }
      }
    }
  };

  // Keydown Enter handler for Destination
  const handleDestKeyDown = async (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (destSuggestions.length > 0) {
        handleSelectDest(destSuggestions[0]);
      } else if (destInput.trim()) {
        setIsSearchingDest(true);
        const results = await searchLocations(destInput);
        setIsSearchingDest(false);
        if (results && results.length > 0) {
          handleSelectDest(results[0]);
        }
      }
    }
  };

  // Single location search (for Telemetry mode)
  const handleSingleSearchSubmit = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const localMatches = filterTrainedLocations(searchQuery);
    setIsSearching(true);
    const results = await searchLocations(searchQuery);
    setSearchResults(mergeSearchResults(localMatches, results));
    setIsSearching(false);
  };

  const handleSelectSearchedResult = async (res) => {
    setSearchResults([]);
    setSearchQuery('');
    setIsSearching(true);
    const raw = await getLocationTraffic(res.lat, res.lon, res.name, '15m');
    const fullTelemetry = generateLocationTelemetry(res, raw);
    setIsSearching(false);

    if (onLocationChange) onLocationChange(fullTelemetry);
    if (mapMode === 'planner') {
      handleSelectDest(res);
    }
  };

  const panIntervalRef = useRef(null);

  const handlePan = (dx, dy) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.panBy([dx, dy], { animate: true, duration: 0.28, easeLinearity: 0.2 });
  };

  const startContinuousPan = (dx, dy) => {
    handlePan(dx, dy);
    if (panIntervalRef.current) clearInterval(panIntervalRef.current);
    panIntervalRef.current = setInterval(() => {
      handlePan(dx * 0.75, dy * 0.75);
    }, 140);
  };

  const stopContinuousPan = () => {
    if (panIntervalRef.current) {
      clearInterval(panIntervalRef.current);
      panIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (panIntervalRef.current) clearInterval(panIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (plannerDockRef.current && !plannerDockRef.current.contains(e.target)) {
        setOriginSuggestions([]);
        setDestSuggestions([]);
        setActiveSearchField(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (mapMode === 'telemetry') {
      map.flyTo([lat, lon], 14, { animate: true, duration: 0.8 });
    } else if (routesData && routePolylinesRef.current.length > 0) {
      try {
        const activePoly = routePolylinesRef.current[routePolylinesRef.current.length - 1];
        if (activePoly && activePoly.getBounds().isValid()) {
          map.fitBounds(activePoly.getBounds(), { padding: [50, 50], animate: true, duration: 0.8 });
        }
      } catch {}
    }
  };

  return (
    <div className="relative w-full h-full flex-1 min-h-0 rounded-2xl overflow-hidden bg-white border border-[#C9A45C]/40 shadow-[0_14px_34px_-12px_rgba(10,30,23,0.3)] flex flex-col">
      {/* Luxury Emerald Velvet GIS Top Bar */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#0A1E17] via-[#102820] to-[#15362B] border-b border-[#C9A45C]/35 flex items-center justify-between gap-2 z-20 shrink-0 text-[#F7F3EA]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-xl bg-[#C9A45C]/20 text-[#DFBD74] border border-[#C9A45C]/45 shrink-0">
            <Route className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-serif text-xs sm:text-sm font-bold text-[#F7F3EA] tracking-tight truncate">
                {mapMode === 'planner' ? 'Point-to-Point Trip Navigation' : 'Live GIS Traffic Grid'}
              </h3>
            </div>
            <p className="text-[11px] text-[#C9C2B2] truncate max-w-[180px] sm:max-w-xs md:max-w-sm">
              {mapMode === 'planner' 
                ? (origin?.name && destination?.name 
                    ? `${origin.name.split(',')[0]} ➔ ${destination.name.split(',')[0]}`
                    : 'Search A & B below to calculate route')
                : `Tracking: ${name}`}
            </p>
          </div>
        </div>

        {/* Global Single Search (Available in Telemetry Mode) */}
        {mapMode === 'telemetry' && (
          <div className="relative w-40 sm:w-56 md:w-64 shrink-0">
            <form onSubmit={handleSingleSearchSubmit} className="flex gap-1">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Search area / city..."
                  value={searchQuery}
                  onFocus={() => {
                    if (!searchQuery.trim()) setSearchResults(ALL_LOCATIONS);
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (!val.trim()) setSearchResults(ALL_LOCATIONS);
                    else {
                      const matches = filterTrainedLocations(val);
                      if (matches.length > 0) setSearchResults(matches);
                    }
                  }}
                  className="w-full bg-[#F4F1EA] hover:bg-white border border-[#E2DDD2] text-[#121C18] text-xs font-medium rounded-lg pl-7 pr-2 py-1 focus:outline-none focus:ring-1 focus:ring-[#A47E3B] focus:bg-white transition-all placeholder:text-[#4A5A53]"
                />
                <Search className="w-3 h-3 text-[#4A5A53] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <button
                type="submit"
                disabled={isSearching || !searchQuery.trim()}
                className="px-2.5 py-1 rounded-lg bg-[#102820] hover:bg-[#121C18] text-white text-xs font-semibold disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isSearching ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Find'}
              </button>
            </form>

            {/* Autocomplete Dropdown */}
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white/95 backdrop-blur-2xl border border-[#E2DDD2] rounded-xl shadow-xl z-50 max-h-56 overflow-y-auto divide-y divide-[#E2DDD2]/50">
                <div className="p-2 bg-[#F4F1EA] text-[10px] font-bold uppercase tracking-wider text-[#4A5A53] flex justify-between items-center">
                  <span>{searchQuery.trim() ? 'Select Target Coordinates' : 'Trained Corridors'}</span>
                  <button type="button" onClick={() => setSearchResults([])}><X className="w-3 h-3 text-[#4A5A53]" /></button>
                </div>
                {searchResults.map((res, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSelectSearchedResult(res)}
                    className="w-full p-2.5 text-left hover:bg-[#F4F1EA] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[#121C18] block truncate">{res.name}</span>
                      <span className="text-[10px] text-[#4A5A53] block truncate">{res.address}</span>
                    </div>
                    {res.code && (
                      <span className="shrink-0 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#E8F3EE] text-[#1C5E44]">
                        {res.code}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Mode Switcher & HD Basemap Selectors */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Planner vs Telemetry toggle */}
          <div className="flex items-center bg-[#081611]/70 p-0.5 rounded-xl border border-[#C9A45C]/30">
            <button
              type="button"
              onClick={() => handleModeChange('planner')}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mapMode === 'planner'
                  ? 'bg-gradient-to-r from-[#DFBD74] to-[#B89040] text-[#0A1E17] shadow-xs'
                  : 'text-[#D6CEBC] hover:text-white'
              }`}
            >
              <Compass className="w-3 h-3" />
              <span className="hidden sm:inline">Planner</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('telemetry')}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mapMode === 'telemetry'
                  ? 'bg-gradient-to-r from-[#DFBD74] to-[#B89040] text-[#0A1E17] shadow-xs'
                  : 'text-[#D6CEBC] hover:text-white'
              }`}
            >
              <Navigation className="w-3 h-3" />
              <span className="hidden sm:inline">Telemetry</span>
            </button>
          </div>

          {/* Compact Basemap Selector */}
          <div className="hidden sm:flex items-center bg-[#081611]/70 p-0.5 rounded-xl border border-[#C9A45C]/30">
            {[
              { id: 'osm', label: 'OSM' },
              { id: 'satellite', label: 'Sat' },
              { id: 'esri_canvas', label: 'Canvas' },
              { id: 'tomtom', label: 'TomTom' }
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setTileMode(b.id)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
                  tileMode === b.id ? 'bg-white/20 text-[#DFBD74] font-bold shadow-xs' : 'text-[#C9C2B2] hover:text-white'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Toggle Trained Corridor Pins */}
          <button
            type="button"
            onClick={() => setShowCorridorPins((prev) => !prev)}
            className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
              showCorridorPins
                ? 'bg-[#174636] border-[#58B98D]/50 text-[#D7F5E6]'
                : 'bg-white/10 border-[#C9A45C]/30 text-[#D6CEBC] hover:text-white'
            }`}
            title="Show or hide the 8 trained Bengaluru ST-GNN corridor markers on the map"
          >
            <Layers className="w-3 h-3" />
            <span>8 Pins</span>
          </button>

          {/* Quick Recenter */}
          <button 
            type="button"
            onClick={handleRecenter} 
            className="p-1.5 rounded-xl bg-white/10 text-[#DFBD74] hover:bg-white/20 border border-[#C9A45C]/35 transition-all shadow-xs cursor-pointer" 
            title="Recenter Map"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Map Body Canvas with Floating Controls */}
      <div className="relative flex-1 w-full h-full min-h-0 overflow-hidden">
        {/* Leaflet Canvas Container */}
        <div 
          ref={mapContainerRef} 
          className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" 
        />

        {/* Floating 4-Way Directional Navigator & Zoom Pad on Map */}
        <div className="hidden sm:flex absolute top-4 right-4 z-[400] bg-white/95 backdrop-blur-2xl rounded-2xl border border-[#E2DDD2] shadow-lg p-2.5 flex-col items-center select-none">
          <div className="flex items-center justify-between w-full pb-1 mb-1.5 border-b border-[#E2DDD2]/70">
            <span className="text-[9px] font-bold uppercase tracking-wider text-[#7C5C22] font-mono flex items-center gap-1">
              <Move className="w-3 h-3 text-[#7C5C22]" />
              Move & Zoom
            </span>
          </div>
          
          <div className="relative w-20 h-20 flex items-center justify-center">
            {/* North */}
            <button
              onMouseDown={() => startContinuousPan(0, -220)}
              onMouseUp={stopContinuousPan}
              onMouseLeave={stopContinuousPan}
              onClick={() => handlePan(0, -220)}
              className="absolute top-0 p-1.5 rounded-lg bg-[#F4F1EA] hover:bg-[#102820] hover:text-white text-[#4A5A53] border border-[#E2DDD2] transition-all active:scale-90 shadow-2xs"
              title="Move Up (North)"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>

            {/* West */}
            <button
              onMouseDown={() => startContinuousPan(-220, 0)}
              onMouseUp={stopContinuousPan}
              onMouseLeave={stopContinuousPan}
              onClick={() => handlePan(-220, 0)}
              className="absolute left-0 p-1.5 rounded-lg bg-[#F4F1EA] hover:bg-[#102820] hover:text-white text-[#4A5A53] border border-[#E2DDD2] transition-all active:scale-90 shadow-2xs"
              title="Move Left (West)"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>

            {/* Center Recenter Button */}
            <button
              onClick={handleRecenter}
              className="p-2 rounded-full bg-[#102820] hover:bg-[#121C18] text-white transition-all active:scale-90 shadow-xs"
              title="Recenter on Target"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>

            {/* East */}
            <button
              onMouseDown={() => startContinuousPan(220, 0)}
              onMouseUp={stopContinuousPan}
              onMouseLeave={stopContinuousPan}
              onClick={() => handlePan(220, 0)}
              className="absolute right-0 p-1.5 rounded-lg bg-[#F4F1EA] hover:bg-[#102820] hover:text-white text-[#4A5A53] border border-[#E2DDD2] transition-all active:scale-90 shadow-2xs"
              title="Move Right (East)"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* South */}
            <button
              onMouseDown={() => startContinuousPan(0, 220)}
              onMouseUp={stopContinuousPan}
              onMouseLeave={stopContinuousPan}
              onClick={() => handlePan(0, 220)}
              className="absolute bottom-0 p-1.5 rounded-lg bg-[#F4F1EA] hover:bg-[#102820] hover:text-white text-[#4A5A53] border border-[#E2DDD2] transition-all active:scale-90 shadow-2xs"
              title="Move Down (South)"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Dedicated Zoom In & Out Cluster on Pad */}
          <div className="flex items-center gap-1.5 w-full mt-2 pt-1.5 border-t border-[#E2DDD2]/70">
            <button
              onClick={() => mapInstanceRef.current?.zoomOut(1)}
              className="flex-1 py-1 px-1.5 rounded-lg bg-[#F4F1EA] hover:bg-[#102820] hover:text-white text-[#4A5A53] border border-[#E2DDD2] transition-all active:scale-90 flex items-center justify-center gap-1 text-[10px] font-bold shadow-2xs"
              title="Zoom Out (-)"
            >
              <ZoomOut className="w-3 h-3" />
              <span>Out</span>
            </button>
            <button
              onClick={() => mapInstanceRef.current?.zoomIn(1)}
              className="flex-1 py-1 px-1.5 rounded-lg bg-[#F4F1EA] hover:bg-[#102820] hover:text-white text-[#4A5A53] border border-[#E2DDD2] transition-all active:scale-90 flex items-center justify-center gap-1 text-[10px] font-bold shadow-2xs"
              title="Zoom In (+)"
            >
              <ZoomIn className="w-3 h-3" />
              <span>In</span>
            </button>
          </div>
          <span className="text-[8px] font-mono text-[#4A5A53] mt-1">Pan, Drag or Zoom</span>
        </div>

        {/* ======================================================== */}
        {/* REDESIGNED 2-LOCATION TRIP & ROUTE PLANNER DOCK PANEL    */}
        {/* ======================================================== */}
        {mapMode === 'planner' && (
          <div ref={plannerDockRef} className="absolute top-3 left-3 z-[400] w-[calc(100%-24px)] sm:w-[376px] max-h-[calc(100%-24px)] overflow-y-auto glass-floating rounded-2xl p-3.5 flex flex-col gap-2.5 animate-in fade-in slide-in-from-left-4">
            {/* Emerald Velvet Cockpit Header for Trip Planner */}
            <div className="flex items-center justify-between -mx-3.5 -mt-3.5 px-3.5 py-2.5 bg-gradient-to-r from-[#0A1E17] to-[#143A2F] border-b border-[#C9A45C]/35 rounded-t-2xl text-[#F7F3EA]">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#C9A45C]/20 text-[#DFBD74] border border-[#C9A45C]/45">
                  <Compass className="w-4 h-4" />
                </span>
                <div>
                  <span className="font-serif text-xs font-bold text-[#F7F3EA] tracking-wide block leading-tight">
                    Trip Route Planner
                  </span>
                  <span className="text-[10px] text-[#C9C2B2] block">
                    Select Origin A &amp; Destination B
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPanelCollapsed(!isPanelCollapsed)}
                className="text-[#DFBD74] hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title={isPanelCollapsed ? "Expand Panel" : "Collapse Panel"}
              >
                {isPanelCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>

            {!isPanelCollapsed && (
              <>
                {/* 2-Location Inputs Stack with Clean Connector Line & Floating Swap */}
                <div className="relative space-y-2 p-2.5 rounded-2xl bg-[#F4F1EA]/90 border border-[#E2DDD2]">
                  {/* Vertical Route Dotted Connecting Line aligned to badge centers */}
                  <div className="absolute left-[31px] top-[34px] bottom-[34px] w-0.5 border-l-2 border-dashed border-[#CFC7B6] pointer-events-none z-0" />

                  {/* Origin (A) Field */}
                  <div className="relative z-10">
                    <div className={`flex items-center gap-2.5 px-2.5 py-2 pr-9 bg-white border rounded-xl transition-all shadow-xs ${
                      activeSearchField === 'origin'
                        ? 'border-[#1C5E44] ring-2 ring-[#1C5E44]/20'
                        : 'border-[#E2DDD2] focus-within:border-[#1C5E44] focus-within:ring-2 focus-within:ring-[#1C5E44]/20'
                    }`}>
                      <div className="w-6 h-6 rounded-full bg-[#1C5E44] text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-xs">
                        A
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-[#4A5A53] leading-none mb-0.5">
                          Starting Location {origin?.lat ? '• Selected' : ''}
                        </span>
                        <input
                          type="text"
                          placeholder="Choose or type origin..."
                          value={originInput}
                          onFocus={handleOriginFocus}
                          onChange={(e) => handleOriginInputChange(e.target.value)}
                          onKeyDown={handleOriginKeyDown}
                          className="w-full bg-transparent text-xs font-semibold text-[#121C18] placeholder-[#4A5A53] focus:outline-none truncate"
                        />
                      </div>
                      {isSearchingOrigin && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4A5A53] shrink-0" />}
                      {originInput && !isSearchingOrigin && (
                        <button
                          type="button"
                          onClick={handleClearOrigin}
                          className="text-[#4A5A53] hover:text-[#121C18] shrink-0 p-0.5 cursor-pointer"
                          title="Clear Origin"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Floating Centered Swap Button */}
                  <button
                    type="button"
                    onClick={handleSwapLocations}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-white border border-[#E2DDD2] text-[#7C5C22] hover:text-[#121C18] hover:border-[#A47E3B] shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
                    title="Swap Origin and Destination"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>

                  {/* Destination (B) Field */}
                  <div className="relative z-10">
                    <div className={`flex items-center gap-2.5 px-2.5 py-2 pr-9 bg-white border rounded-xl transition-all shadow-xs ${
                      activeSearchField === 'dest'
                        ? 'border-[#8B1E2E] ring-2 ring-[#8B1E2E]/20'
                        : 'border-[#E2DDD2] focus-within:border-[#8B1E2E] focus-within:ring-2 focus-within:ring-[#8B1E2E]/20'
                    }`}>
                      <div className="w-6 h-6 rounded-full bg-[#8B1E2E] text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-xs">
                        B
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-[#4A5A53] leading-none mb-0.5">
                          Destination {destination?.lat ? '• Selected' : ''}
                        </span>
                        <input
                          ref={destInputRef}
                          type="text"
                          placeholder="Choose or type destination..."
                          value={destInput}
                          onFocus={handleDestFocus}
                          onChange={(e) => handleDestInputChange(e.target.value)}
                          onKeyDown={handleDestKeyDown}
                          className="w-full bg-transparent text-xs font-semibold text-[#121C18] placeholder-[#4A5A53] focus:outline-none truncate"
                        />
                      </div>
                      {isSearchingDest && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4A5A53] shrink-0" />}
                      {destInput && !isSearchingDest && (
                        <button
                          type="button"
                          onClick={handleClearDest}
                          className="text-[#4A5A53] hover:text-[#121C18] shrink-0 p-0.5 cursor-pointer"
                          title="Clear Destination"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Visible Trained Corridor Locations Quick-Pick Strip with Sub-Locations */}
                <div className="px-2.5 py-2 rounded-xl bg-[#F4F1EA]/80 border border-[#E2DDD2]/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A53] flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#7C5C22]" />
                      Trained Corridors ({ALL_LOCATIONS.length} spots)
                    </span>
                    <span className="text-[10px] font-semibold text-[#7C5C22]">
                      Sets {activeSearchField === 'dest' || (origin?.lat && !destination?.lat && activeSearchField !== 'origin') ? 'Dest (B)' : 'Origin (A)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {TRAINED_LOCATIONS.map((loc) => {
                      const origName = origin?.name?.toLowerCase() || '';
                      const destName = destination?.name?.toLowerCase() || '';
                      const matchesCorridor = (n) =>
                        n.includes(loc.shortLabel.toLowerCase()) ||
                        (loc.subLocations || []).some((s) => s.name.toLowerCase() === n);
                      const isOrigin = matchesCorridor(origName);
                      const isDest = matchesCorridor(destName);
                      const isExpanded = plannerExpandedCorridor === loc.code;
                      return (
                        <div
                          key={loc.code}
                          className={`rounded-lg border transition-all flex flex-col ${
                            isOrigin
                              ? 'bg-[#E8F3EE] border-[#1C5E44]/50 text-[#121C18]'
                              : isDest
                                ? 'bg-[#F9ECEE] border-[#8B1E2E]/40 text-[#121C18]'
                                : isExpanded
                                  ? 'bg-white border-[#A47E3B] ring-1 ring-[#A47E3B]/20'
                                  : 'bg-white border-[#E2DDD2] hover:border-[#A47E3B] text-[#121C18]'
                          }`}
                        >
                          <div className="px-2 py-1 flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => handleQuickCorridorSelect(loc)}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                              title={`Select ${loc.shortLabel} main corridor node`}
                            >
                              <span className="text-[11px] font-bold block truncate leading-tight">{loc.shortLabel}</span>
                              <span className="text-[9px] font-mono text-[#4A5A53]">{loc.code}</span>
                            </button>
                            <div className="flex items-center gap-0.5 shrink-0">
                              {isOrigin && (
                                <span className="w-4 h-4 rounded-full bg-[#1C5E44] text-white text-[9px] font-black flex items-center justify-center">A</span>
                              )}
                              {isDest && (
                                <span className="w-4 h-4 rounded-full bg-[#8B1E2E] text-white text-[9px] font-black flex items-center justify-center">B</span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPlannerExpandedCorridor(isExpanded ? null : loc.code);
                                }}
                                className={`p-0.5 rounded transition-colors cursor-pointer ${
                                  isExpanded ? 'text-[#7C5C22] bg-[#F4F1EA]' : 'text-[#4A5A53] hover:text-[#7C5C22] hover:bg-black/5'
                                }`}
                                title={`Show ${loc.shortLabel} sub-locations`}
                              >
                                {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Expanded Corridor Sub-Locations Strip */}
                  {plannerExpandedCorridor && (
                    <div className="mt-2 pt-2 border-t border-[#E2DDD2]/80 animate-in fade-in slide-in-from-top-1">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[#7C5C22] flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5 text-[#7C5C22]" />
                          {TRAINED_LOCATIONS.find(c => c.code === plannerExpandedCorridor)?.shortLabel} Sub-Locations:
                        </span>
                        <button
                          type="button"
                          onClick={() => setPlannerExpandedCorridor(null)}
                          className="text-[9px] font-medium text-[#4A5A53] hover:text-[#121C18] cursor-pointer"
                        >
                          Hide
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-1">
                        {getSubLocations(plannerExpandedCorridor).map((sub) => {
                          const isSubOrigin = origin?.name?.toLowerCase() === sub.name.toLowerCase();
                          const isSubDest = destination?.name?.toLowerCase() === sub.name.toLowerCase();
                          return (
                            <button
                              key={sub.name}
                              type="button"
                              onClick={() => handleQuickCorridorSelect(sub)}
                              className={`px-2 py-1 rounded-md text-left transition-all cursor-pointer flex items-center justify-between border ${
                                isSubOrigin
                                  ? 'bg-[#E8F3EE] border-[#1C5E44] text-[#121C18]'
                                  : isSubDest
                                    ? 'bg-[#F9ECEE] border-[#8B1E2E] text-[#121C18]'
                                    : 'bg-white border-[#E2DDD2] hover:border-[#1C5E44] hover:bg-[#F4F1EA]'
                              }`}
                              title={`Select ${sub.name}`}
                            >
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold text-[#121C18] block truncate">{sub.shortName}</span>
                                <span className="text-[9px] text-[#4A5A53] block truncate">{sub.landmark}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isSubOrigin && (
                                  <span className="w-3.5 h-3.5 rounded-full bg-[#1C5E44] text-white text-[8px] font-black flex items-center justify-center">A</span>
                                )}
                                {!isSubOrigin && isSubDest && (
                                  <span className="w-3.5 h-3.5 rounded-full bg-[#8B1E2E] text-white text-[8px] font-black flex items-center justify-center">B</span>
                                )}
                                <span className="text-[8px] font-mono text-[#4A5A53]">
                                  {sub.lat.toFixed(3)}, {sub.lon.toFixed(3)}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* DEDICATED AUTOCOMPLETE SUGGESTIONS CONTAINER (NON-COLLIDING) */}
                {activeSearchField === 'origin' && originSuggestions.length > 0 && (
                  <div className="bg-white rounded-xl border border-[#E2DDD2] shadow-md max-h-52 overflow-y-auto divide-y divide-[#E2DDD2]/60 animate-in fade-in slide-in-from-top-1">
                    <div className="px-2.5 py-2 bg-[#F4F1EA] text-[10px] font-bold text-[#4A5A53] uppercase tracking-wider flex justify-between items-center sticky top-0 z-10 border-b border-[#E2DDD2]/60">
                      <span className="flex items-center gap-1.5 text-[#1C5E44]">
                        <span className="w-4 h-4 rounded-full bg-[#1C5E44] text-white text-[9px] font-black flex items-center justify-center">A</span>
                        {originInput.trim() ? 'Matching Origins' : 'Select Starting Point'}
                      </span>
                      <button type="button" onClick={() => setOriginSuggestions([])} className="text-[#4A5A53] hover:text-[#121C18] p-0.5 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {originSuggestions.map((place, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSelectOrigin(place)}
                        className="w-full px-2.5 py-2 text-left hover:bg-[#F4F1EA] transition-colors flex items-center justify-between gap-2 group cursor-pointer"
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          {place.isSubLocation && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1C5E44] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#121C18] group-hover:text-[#7C5C22] block truncate">
                              {place.shortName ? `${place.shortName} (${place.name})` : place.name}
                            </span>
                            <span className="text-[10px] text-[#4A5A53] block truncate">
                              {place.landmark ? `${place.landmark} • ${place.parentCorridor || ''} (${place.code})` : place.address}
                            </span>
                          </div>
                        </div>
                        {place.code && (
                          <span className="shrink-0 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#E8F3EE] text-[#1C5E44]">
                            {place.code}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {activeSearchField === 'dest' && destSuggestions.length > 0 && (
                  <div className="bg-white rounded-xl border border-[#E2DDD2] shadow-md max-h-52 overflow-y-auto divide-y divide-[#E2DDD2]/60 animate-in fade-in slide-in-from-top-1">
                    <div className="px-2.5 py-2 bg-[#F4F1EA] text-[10px] font-bold text-[#4A5A53] uppercase tracking-wider flex justify-between items-center sticky top-0 z-10 border-b border-[#E2DDD2]/60">
                      <span className="flex items-center gap-1.5 text-[#8B1E2E]">
                        <span className="w-4 h-4 rounded-full bg-[#8B1E2E] text-white text-[9px] font-black flex items-center justify-center">B</span>
                        {destInput.trim() ? 'Matching Destinations' : 'Select Destination Point'}
                      </span>
                      <button type="button" onClick={() => setDestSuggestions([])} className="text-[#4A5A53] hover:text-[#121C18] p-0.5 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {destSuggestions.map((place, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSelectDest(place)}
                        className="w-full px-2.5 py-2 text-left hover:bg-[#F4F1EA] transition-colors flex items-center justify-between gap-2 group cursor-pointer"
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          {place.isSubLocation && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#8B1E2E] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#121C18] group-hover:text-[#7C5C22] block truncate">
                              {place.shortName ? `${place.shortName} (${place.name})` : place.name}
                            </span>
                            <span className="text-[10px] text-[#4A5A53] block truncate">
                              {place.landmark ? `${place.landmark} • ${place.parentCorridor || ''} (${place.code})` : place.address}
                            </span>
                          </div>
                        </div>
                        {place.code && (
                          <span className="shrink-0 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#E8F3EE] text-[#1C5E44]">
                            {place.code}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {/* Saved Favorite Routes */}
                {favoriteRoutes.length > 0 && (
                  <div className="px-2.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2DDD2]/80">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A53] flex items-center gap-1">
                        <Bookmark className="w-3 h-3 text-[#7C5C22]" />
                        Saved Routes ({favoriteRoutes.length})
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 max-h-24 overflow-y-auto pr-0.5">
                      {favoriteRoutes.map((fav) => (
                        <div
                          key={fav.key}
                          className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-[#F4F1EA] border border-[#E2DDD2]/70 hover:border-[#A47E3B] transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => handleLoadFavoriteRoute(fav)}
                            className="text-[10px] font-semibold text-[#121C18] truncate flex-1 text-left cursor-pointer"
                            title={`${fav.origin.name} → ${fav.destination.name}`}
                          >
                            {fav.origin.name.split(',')[0]} → {fav.destination.name.split(',')[0]}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveFavoriteRoute(fav.key)}
                            className="text-[#4A5A53] hover:text-[#8B1E2E] p-0.5 cursor-pointer shrink-0"
                            title="Remove saved route"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Calculate & Optimize Actions Row */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fetchAndDrawRoutes(origin, destination)}
                    disabled={isCalculatingRoutes || !origin?.lat || !destination?.lat}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#0A1E17] via-[#143A2F] to-[#102820] hover:from-[#102820] hover:to-[#1C5E44] text-[#DFBD74] border border-[#C9A45C]/45 text-xs font-bold shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:bg-none disabled:bg-[#E2DDD2] disabled:border-[#CFC7B6] disabled:text-[#4A5A53] disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isCalculatingRoutes ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Calculating...
                      </>
                    ) : (
                      <>
                        <Car className="w-4 h-4" />
                        Calculate Route
                      </>
                    )}
                  </button>
                  {routesData?.routes?.length > 1 && (
                    <button
                      type="button"
                      onClick={handleOptimizeRoute}
                      className="py-2.5 px-3 rounded-xl bg-[#1C5E44] hover:bg-[#103D2C] text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shrink-0"
                      title="Select & sort by fastest low-delay route"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Optimize
                    </button>
                  )}
                </div>

                {routeError && (
                  <div className="px-3 py-2 rounded-xl bg-[#F9ECEE] border border-[#E6C2C8] text-[#8B1E2E] text-[11px] font-medium">
                    {routeError}
                  </div>
                )}

                {/* Empty State / Prompt if no routes yet */}
                {!routesData && (
                  <div className="p-3.5 rounded-2xl bg-[#F4F1EA]/60 backdrop-blur-md border border-dashed border-[#E2DDD2] text-center space-y-1">
                    <Route className="w-5 h-5 text-[#4A5A53] mx-auto" />
                    <p className="text-xs font-bold text-[#121C18]">Select A & B to Calculate</p>
                    <p className="text-[11px] text-[#4A5A53] leading-relaxed">
                      Pick a trained Bengaluru corridor above, click any green pin on the map, or search any address to compare live routes.
                    </p>
                  </div>
                )}

                {/* Route Options Comparison List (only shown when tied to current A & B) */}
                {routesData && routesData.routes && routesData.routes.length > 0 && origin?.lat && destination?.lat && (
                  <div className="space-y-2 mt-0.5 pr-0.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#4A5A53] uppercase tracking-wider">
                      <span className="truncate">
                        Available Routes ({routesData.routes.length})
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[#4A5A53] lowercase font-normal font-mono">
                          direct {routesData.direct_distance_km} km
                        </span>
                        <button
                          type="button"
                          onClick={handleToggleFavoriteRoute}
                          className={`p-1 rounded-md border transition-colors cursor-pointer ${
                            favoriteRoutes.some((f) => f.key === `${origin.name}__${destination.name}`)
                              ? 'bg-[#F8F3E6] border-[#A47E3B] text-[#7C5C22]'
                              : 'bg-white border-[#E2DDD2] text-[#4A5A53] hover:text-[#7C5C22]'
                          }`}
                          title="Save this route to favorites"
                        >
                          <Bookmark className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyRouteSummary}
                          className="p-1 rounded-md border bg-white border-[#E2DDD2] text-[#4A5A53] hover:text-[#121C18] transition-colors cursor-pointer"
                          title="Copy route summary"
                        >
                          {copiedRouteFeedback ? <Check className="w-3 h-3 text-[#1C5E44]" /> : <Copy className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={handleClearAllRoutes}
                          className="text-[10px] normal-case font-semibold text-[#4A5A53] hover:text-[#8B1E2E] px-1.5 py-0.5 rounded-md border border-[#E2DDD2] bg-white cursor-pointer"
                          title="Clear A, B, and active routes"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="text-[10px] font-semibold text-[#4A5A53] bg-[#F4F1EA] border border-[#E2DDD2]/80 rounded-lg px-2 py-1 truncate">
                      {routesData.origin?.name?.split(',')[0]} → {routesData.destination?.name?.split(',')[0]}
                    </div>

                    {/* Optimal Departure Time Advisor */}
                    {(() => {
                      const activeRoute = routesData.routes.find((r) => r.id === (selectedRouteId || routesData.routes[0].id)) || routesData.routes[0];
                      const cong = Number(routesData.stgnn_context?.predicted_avg_congestion ?? 32);
                      const baseEta = Number(activeRoute?.duration_min || 15);
                      const hourNow = new Date().getHours();
                      const isPeak = (hourNow >= 8 && hourNow <= 10) || (hourNow >= 17 && hourNow <= 20);
                      const windows = [
                        { label: 'Now', mult: 1.0 },
                        { label: '+15m', mult: isPeak ? 1.04 : 0.99 },
                        { label: '+30m', mult: isPeak ? 0.95 : 1.02 },
                        { label: '+60m', mult: isPeak ? 0.87 : (cong > 50 ? 0.92 : 1.01) },
                      ].map((w) => ({
                        ...w,
                        eta: Math.max(2, Math.round(baseEta * w.mult)),
                      }));
                      const bestWindow = windows.reduce((best, cur) => (cur.eta < best.eta ? cur : best), windows[0]);
                      return (
                        <div className="p-2 rounded-xl bg-[#F4F1EA] border border-[#E2DDD2]">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-[#4A5A53] flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#7C5C22]" />
                              Departure Time Advisor
                            </span>
                            <span className="text-[9px] font-bold text-[#144A35] bg-[#E8F3EE] px-1.5 py-0.5 rounded">
                              Best: {bestWindow.label}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {windows.map((w) => {
                              const isBest = w.label === bestWindow.label;
                              return (
                                <div
                                  key={w.label}
                                  className={`rounded-lg px-1 py-1 text-center border text-[10px] ${
                                    isBest
                                      ? 'bg-[#E8F3EE] border-[#BDD9CC] text-[#144A35]'
                                      : 'bg-white border-[#E2DDD2] text-[#4A5A53]'
                                  }`}
                                >
                                  <span className="block font-bold">{w.label}</span>
                                  <span className="block font-mono text-[10px]">{formatDuration(w.eta)}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    <div className="space-y-2">
                      {routesData.routes.map((route) => {
                        const isSelected = route.id === (selectedRouteId || routesData.routes[0].id);
                        return (
                          <div
                            key={route.id}
                            onClick={() => {
                              setSelectedRouteId(route.id);
                              drawRoutesOnMap(routesData, route.id);
                            }}
                            className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-[#F4F1EA]/95 border-[#A47E3B] shadow-sm ring-2 ring-[#A47E3B]/20 backdrop-blur-md'
                                : 'bg-[#FFFFFF]/80 border-[#E2DDD2] hover:bg-[#FFFFFF] backdrop-blur-md'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#121C18] truncate">
                                {route.name}
                              </span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                isSelected 
                                  ? 'bg-[#143A2F] text-[#FFFFFF]' 
                                  : 'bg-[#E2DDD2] text-[#35443E]'
                              }`}>
                                {route.badge}
                              </span>
                            </div>

                            {/* Route Metrics: Duration & Distance */}
                            <div className="mt-2 flex items-baseline justify-between gap-2">
                              <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className="text-xl font-mono font-black text-[#121C18]">
                                  {formatDuration(route.duration_min)}
                                </span>
                                {route.delay_min > 0 && (
                                  <span className="text-[10px] font-semibold text-[#7C5C22]">
                                    (+{route.delay_min}m delay)
                                  </span>
                                )}
                              </div>

                              <div className="text-right shrink-0">
                                <span className="text-sm font-mono font-bold text-[#102820]">
                                  {route.distance_km}
                                </span>
                                <span className="text-[10px] text-[#4A5A53] ml-0.5">km</span>
                              </div>
                            </div>

                            {/* Traffic Status Indicator */}
                            <div className="mt-1.5 flex items-center justify-between text-[10px] pt-1.5 border-t border-[#E2DDD2]/60 text-[#4A5A53] gap-1.5">
                              <span className="flex items-center gap-1 font-medium truncate">
                                <span className={`w-2 h-2 rounded-full shrink-0 ${
                                  route.traffic_status === 'Optimal Flow' 
                                    ? 'bg-[#1C5E44]' 
                                    : (route.traffic_status === 'Steady Flow' ? 'bg-[#143A2F]' : 'bg-[#A47E3B]')
                                }`}></span>
                                {route.traffic_status}
                                {route.stgnn_predicted_speed && routesData.direct_distance_km <= 80 && (
                                  <span className="ml-1 font-mono text-[9px] px-1.5 py-0.5 rounded bg-[#E8F3EE] text-[#144A35] font-semibold">
                                    ST-GNN {route.stgnn_predicted_speed} km/h
                                  </span>
                                )}
                              </span>
                              <span className={`font-semibold shrink-0 ${isSelected ? 'text-[#7C5C22]' : 'text-[#4A5A53]'}`}>
                                {isSelected ? 'Active Route' : 'Click to select'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* SINGLE AREA TELEMETRY HUD (When in 'telemetry' mode)     */}
        {/* ======================================================== */}
        {mapMode === 'telemetry' && (
          <div className="absolute bottom-4 left-4 z-[400] max-w-xs sm:max-w-sm emerald-velvet backdrop-blur-2xl rounded-2xl p-3.5 animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#C9A45C]/30">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#DFBD74]">
                  Target Area Telemetry
                </span>
              </div>
              <span className="text-[10px] font-mono font-bold text-[#DFBD74] bg-white/10 border border-[#C9A45C]/35 px-1.5 py-0.5 rounded">
                {lat.toFixed(3)}, {lon.toFixed(3)}
              </span>
            </div>

            <h4 className="font-serif text-sm font-bold text-[#F7F3EA] truncate mb-2">
              {name}
            </h4>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-white/8 border border-[#C9A45C]/25">
                <span className="text-[10px] text-[#C9C2B2] font-medium block">Current Speed</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-lg font-mono font-extrabold text-[#F7F3EA]">
                    {currentSpeed}
                  </span>
                  <span className="text-[10px] font-semibold text-[#C9C2B2]">km/h</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white/8 border border-[#C9A45C]/25">
                <span className="text-[10px] text-[#C9C2B2] font-medium block">Congestion Index</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-lg font-mono font-extrabold text-[#F7F3EA]">
                    {congestion}%
                  </span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                    congestion > 70 
                      ? 'bg-[#8B1E2E] text-white' 
                      : 'bg-[#1C5E44] text-[#D7F5E6]'
                  }`}>
                    {congestion > 70 ? 'High' : 'Optimal'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-2 text-[10px] text-[#C9C2B2] font-medium flex items-center justify-between">
              <span className="truncate max-w-[200px]">Source: {currentLocation?.dataSource || 'TomTom GIS Engine'}</span>
              <span className="text-[#DFBD74] font-bold">Live Flow Sync</span>
            </div>
          </div>
        )}

        {/* Floating Royal Emerald Route Legend on Bottom Right */}
        <div className="hidden sm:flex absolute bottom-4 right-4 z-[400] emerald-velvet backdrop-blur-md rounded-2xl px-3.5 py-2 items-center gap-3.5 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-1.5 rounded-full bg-[#60A5FA] shadow-sm"></span>
            <span className="text-[#F7F3EA] text-[11px] font-bold">Selected Route</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-[#C9C2B2]"></span>
            <span className="text-[#D6CEBC] text-[11px]">Alternative</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            <span className="text-[#D6CEBC] text-[11px]">Origin A</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
            <span className="text-[#D6CEBC] text-[11px]">Dest B</span>
          </div>
        </div>
      </div>
    </div>
  );
}
