import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  Navigation, 
  MapPin, 
  Play, 
  Pause, 
  CheckCircle, 
  Star,
  Timer,
  Clock,
  Shield,
  FileText,
  Plus,
  Bookmark,
  ThumbsUp,
  Award
} from 'lucide-react';
import { useSync } from '../../contexts/SyncContext';
import { notificationService } from '../../services/notifications';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Textarea from '../../components/ui/Textarea';

export const JourneyModule: React.FC = () => {
  const { journeys, saveJourney, addActivity, profile, updateProfile } = useSync();

  // Active Journey state (active or paused)
  const activeJourney = journeys.find((j) => j.status === 'active' || j.status === 'paused');

  // View state tab: active tracking HUD vs Personal Safety Map
  const [activeTab, setActiveTab] = useState<'tracking' | 'map'>('tracking');

  // Input fields for search
  const [startLoc, setStartLoc] = useState('');
  const [destLoc, setDestLoc] = useState('');
  const [startLocationCoords, setStartLocationCoords] = useState<{ lat: number, lng: number } | null>(null);
  const [destLocationCoords, setDestLocationCoords] = useState<{ lat: number, lng: number } | null>(null);

  const startInputRef = useRef<HTMLInputElement | null>(null);
  const destInputRef = useRef<HTMLInputElement | null>(null);

  // Search suggestion states
  const [startSuggestions, setStartSuggestions] = useState<any[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<any[]>([]);
  const [showStartSuggestions, setShowStartSuggestions] = useState(false);
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);

  // User location details for search biasing
  const [userCity, setUserCity] = useState('');
  const [userState, setUserState] = useState('');
  const [userCountryCode, setUserCountryCode] = useState('in');

  // Container references for click-outside check
  const startContainerRef = useRef<HTMLDivElement | null>(null);
  const destContainerRef = useRef<HTMLDivElement | null>(null);

  const [recentPlacesList, setRecentPlacesList] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('sakhi_recent_places_list');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const addRecentSearch = (name: string, city: string, state: string, lat: number, lng: number) => {
    const newItem = { name, city, state, lat, lng };
    setRecentPlacesList(prev => {
      const updated = [newItem, ...prev.filter(x => x.name !== name || x.city !== city)].slice(0, 5);
      localStorage.setItem('sakhi_recent_places_list', JSON.stringify(updated));
      return updated;
    });
  };

  // Traveling configuration modes
  const [transitMode, setTransitMode] = useState<'walking' | 'driving' | 'public' | 'taxi'>('walking');
  const [selectedRouteType, setSelectedRouteType] = useState<'safest' | 'fastest'>('safest');

  // Calculated route statistics from OSRM
  const [routeStats, setRouteStats] = useState<{
    distance: string;
    duration: string;
    eta: string;
    turnByTurn: string[];
  } | null>(null);

  // Active track timing logs
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [arrivalCountdown, setArrivalCountdown] = useState(600); // 10 minutes default
  const [checkinTimer, setCheckinTimer] = useState(300); // 5 minutes default
  const [countdown, setCountdown] = useState(15); // Are You Safe 15s checkout

  // Deviation checking & safe zone detection
  const [isCheckinOpen, setIsCheckinOpen] = useState(false);
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const [completedJourneyId, setCompletedJourneyId] = useState<string | null>(null);

  // Map overlays toggles
  const [showHistoryOverlay, setShowHistoryOverlay] = useState(true);
  const [showTrustedPlacesOverlay, setShowTrustedPlacesOverlay] = useState(true);
  const [showSafeZonesOverlay, setShowSafeZonesOverlay] = useState(true);

  // Comfort feeling selections
  const [comfortJournal, setComfortJournal] = useState<'safe' | 'uncomfortable' | 'unsafe'>('safe');
  const [comfortScore, setComfortScore] = useState(5);
  const [journalNotes, setJournalNotes] = useState('');

  // Trusted Place addition states
  const [isAddTrustedPlaceOpen, setIsAddTrustedPlaceOpen] = useState(false);
  const [trustedPlaceName, setTrustedPlaceName] = useState('');
  const [trustedPlaceAddress, setTrustedPlaceAddress] = useState('');

  // Replay animation state
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayProgress, setReplayProgress] = useState(0);

  // Map instances storage
  const [mapsLoaded, setMapsLoaded] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any | null>(null);
  const routingLineRef = useRef<any | null>(null);
  const userMarkerRef = useRef<any | null>(null);
  const destinationMarkerRef = useRef<any | null>(null);
  const trustedPlaceMarkersRef = useRef<any[]>([]);
  const safeZoneCirclesRef = useRef<any[]>([]);
  const historyPolylinesRef = useRef<any[]>([]);
  const lastRoutedCoordsRef = useRef<{ lat: number, lng: number } | null>(null);
  const lastProfileUpdateRef = useRef<number>(0);
  const lastRouteUpdateRef = useRef<number>(0);

  // Poller checking for window.L script readiness
  useEffect(() => {
    if (typeof L !== 'undefined') {
      setMapsLoaded(true);
      return;
    }

    const interval = setInterval(() => {
      if (typeof L !== 'undefined') {
        setMapsLoaded(true);
        clearInterval(interval);
      }
    }, 200);

    return () => clearInterval(interval);
  }, []);

  // Click outside listener for start/destination suggestion menus
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (startContainerRef.current && !startContainerRef.current.contains(e.target as Node)) {
        setShowStartSuggestions(false);
      }
      if (destContainerRef.current && !destContainerRef.current.contains(e.target as Node)) {
        setShowDestSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Try to resolve current location on mount
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setStartLocationCoords(coords);

        // Fetch location name using Nominatim reverse lookup with address details
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&addressdetails=1`, {
          headers: {
            'User-Agent': 'Sakhi-Safety-Companion-App'
          }
        })
          .then(res => res.json())
          .then(data => {
            if (data) {
              const addr = data.address || {};
              const city = addr.city || addr.town || addr.village || addr.suburb || addr.municipality || addr.county || '';
              const state = addr.state || '';
              const countryCode = addr.country_code || 'in';
              setUserCity(city);
              setUserState(state);
              setUserCountryCode(countryCode);

              if (data.display_name) {
                setStartLoc(data.display_name);
              } else {
                setStartLoc(`${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`);
              }
            } else {
              setStartLoc(`${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`);
            }
          })
          .catch(() => {
            setStartLoc(`${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`);
          });
      },
      () => {
        notificationService.info('Location Access Needed', 'Please allow GPS access to center the map on your exact coordinates.');
      }
    );
  }, []);

  // Initialize leafet map
  useEffect(() => {
    if (!mapsLoaded || typeof L === 'undefined' || !mapContainerRef.current) return;

    const initialCenter = startLocationCoords || { lat: 12.9716, lng: 77.5946 };

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [initialCenter.lat, initialCenter.lng],
        zoom: 14,
        zoomControl: false
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([initialCenter.lat, initialCenter.lng]);
    }

    // Configure user marker
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }

    const userIcon = L.divIcon({
      html: `
        <div class="relative flex items-center justify-center">
          <div class="absolute w-8 h-8 rounded-full bg-[#7BC8A4]/25 animate-ping"></div>
          <div class="w-6 h-6 rounded-full bg-[#7BC8A4] border-2 border-white flex items-center justify-center text-white font-extrabold text-[10px] shadow-md">
            Y
          </div>
        </div>
      `,
      className: 'custom-leaflet-icon',
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });

    const userMarker = L.marker([initialCenter.lat, initialCenter.lng], { icon: userIcon })
      .bindPopup('<b>You are here</b>')
      .addTo(mapInstanceRef.current);
    userMarkerRef.current = userMarker;

    // Overlay Trusted Places markers
    trustedPlaceMarkersRef.current.forEach(m => m.remove());
    trustedPlaceMarkersRef.current = [];
    if (showTrustedPlacesOverlay && profile?.trustedPlaces) {
      const validPlaces = profile.trustedPlaces.filter(p => p.latitude !== undefined && p.longitude !== undefined);
      trustedPlaceMarkersRef.current = validPlaces.map((place) => {
        const placeIcon = L.divIcon({
          html: `
            <div class="w-6 h-6 rounded-full bg-[#A8D8EA] border-2 border-white flex items-center justify-center text-slate-800 font-extrabold text-[10px] shadow-md">
              TP
            </div>
          `,
          className: 'custom-leaflet-icon',
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });

        return L.marker([place.latitude!, place.longitude!], { icon: placeIcon })
          .bindPopup(`<b>${place.name}</b><br/>${place.address}`)
          .addTo(mapInstanceRef.current);
      });
    }

    // Overlay Safe Zones circles
    safeZoneCirclesRef.current.forEach(c => c.remove());
    safeZoneCirclesRef.current = [];
    if (showSafeZonesOverlay && profile?.safeZones) {
      safeZoneCirclesRef.current = profile.safeZones.map((zone) => {
        return L.circle([zone.latitude, zone.longitude], {
          color: '#7BC8A4',
          fillColor: '#7BC8A4',
          fillOpacity: 0.12,
          radius: zone.radius
        }).addTo(mapInstanceRef.current);
      });
    }

    // Overlay completed journey history paths
    historyPolylinesRef.current.forEach(p => p.remove());
    historyPolylinesRef.current = [];
    if (activeTab === 'map' && showHistoryOverlay && journeys) {
      const completed = journeys.filter(j => j.status === 'completed' && j.pathCoords && j.pathCoords.length > 0);
      historyPolylinesRef.current = completed.map((journey) => {
        const color = journey.comfortJournal === 'safe' 
          ? '#6BCB77' 
          : journey.comfortJournal === 'uncomfortable' 
            ? '#FFD6A5' 
            : '#FF6B6B';
            
        return L.polyline(journey.pathCoords!, {
          color: color,
          weight: 5,
          opacity: 0.75
        }).addTo(mapInstanceRef.current)
          .bindPopup(`
            <div class="p-2 flex flex-col gap-1 font-sans">
              <span class="text-[10px] font-black uppercase text-slate-400">Past Journey History</span>
              <span class="font-extrabold text-sm text-[#2D3748]">${journey.startLocation.split(',')[0]} → ${journey.destination.split(',')[0]}</span>
              <span class="text-xs text-slate-500 font-bold mt-1">Comfort Score: ${journey.comfortJournal || 'safe'} (${journey.comfortScore || 5} ★)</span>
              <span class="text-[10px] text-slate-400 font-semibold font-mono">${new Date(journey.createdAt).toLocaleDateString()}</span>
            </div>
          `);
      });
    }

    // Calculate directions if both coordinates resolved
    if (startLocationCoords && destLocationCoords) {
      calculateOSRMRoute(startLocationCoords, destLocationCoords);
    }
  }, [mapsLoaded, startLocationCoords, destLocationCoords, showTrustedPlacesOverlay, showSafeZonesOverlay, showHistoryOverlay, selectedRouteType, activeTab]);

  // Invalidate map size on tab change to handle transition smoothly without unmounting
  useEffect(() => {
    if (mapInstanceRef.current) {
      const timer = setTimeout(() => {
        mapInstanceRef.current.invalidateSize();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [activeTab]);

  // Helper to calculate distance in km using Haversine formula
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Nominatim Autocomplete Handler
  const handleSearchNominatim = async (query: string, type: 'start' | 'dest') => {
    if (type === 'start') {
      setStartLoc(query);
      if (query.trim().length < 3) {
        setStartSuggestions([]);
        return;
      }
    } else {
      setDestLoc(query);
      if (query.trim().length < 3) {
        setDestSuggestions([]);
        return;
      }
    }

    try {
      let results: any[] = [];
      const limit = 8;
      
      const lat = startLocationCoords?.lat || 12.9716; // default Bengaluru center
      const lng = startLocationCoords?.lng || 77.5946;
      
      const deltaLat = 0.45; // ~50km
      const deltaLng = 0.5;  // ~50km
      const left = lng - deltaLng;
      const right = lng + deltaLng;
      const top = lat + deltaLat;
      const bottom = lat - deltaLat;

      const headers = { 'User-Agent': 'Sakhi-Safety-Companion-App' };
      
      // Restrict search to India by default (default 'in')
      const searchCountryCode = userCountryCode || 'in';

      // Step 1: Query with bounded=1 to strictly prioritize user's local 50km radius first (restricted to country code)
      const localUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=${limit}&addressdetails=1&countrycodes=${searchCountryCode}&viewbox=${left},${top},${right},${bottom}&bounded=1`;
      
      const response = await fetch(localUrl, { headers });
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          results = data.map((item: any) => {
            const addr = item.address || {};
            const placeName = item.name || item.display_name.split(',')[0];
            const city = addr.city || addr.town || addr.village || addr.suburb || addr.municipality || addr.county || '';
            const state = addr.state || '';
            const itemLat = parseFloat(item.lat);
            const itemLng = parseFloat(item.lon);
            const dist = startLocationCoords 
              ? getDistance(startLocationCoords.lat, startLocationCoords.lng, itemLat, itemLng)
              : getDistance(lat, lng, itemLat, itemLng); // Bias with default center if GPS not resolved yet

            return {
              name: placeName,
              city,
              state,
              fullName: item.display_name,
              lat: itemLat,
              lng: itemLng,
              distance: dist
            };
          });
        }
      }

      // Step 2: Fallback to whole country biasing (bounded=0) if no local results are found
      if (results.length === 0) {
        const globalUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=${limit}&addressdetails=1&countrycodes=${searchCountryCode}&viewbox=${left},${top},${right},${bottom}&bounded=0`;
        const globalResponse = await fetch(globalUrl, { headers });
        if (globalResponse.ok) {
          const globalData = await globalResponse.json();
          results = globalData.map((item: any) => {
            const addr = item.address || {};
            const placeName = item.name || item.display_name.split(',')[0];
            const city = addr.city || addr.town || addr.village || addr.suburb || addr.municipality || addr.county || '';
            const state = addr.state || '';
            const itemLat = parseFloat(item.lat);
            const itemLng = parseFloat(item.lon);
            const dist = startLocationCoords 
              ? getDistance(startLocationCoords.lat, startLocationCoords.lng, itemLat, itemLng)
              : getDistance(lat, lng, itemLat, itemLng); // Bias with default center if GPS not resolved yet

            return {
              name: placeName,
              city,
              state,
              fullName: item.display_name,
              lat: itemLat,
              lng: itemLng,
              distance: dist
            };
          });
        }
      }

      // Sort results by proximity and city/state matches so nearby matches rank higher (location-aware ranking)
      results.sort((a, b) => {
        const aIsNear = a.distance <= 50;
        const bIsNear = b.distance <= 50;
        if (aIsNear && !bIsNear) return -1;
        if (!aIsNear && bIsNear) return 1;

        const aSameCity = userCity && a.city?.toLowerCase() === userCity.toLowerCase();
        const bSameCity = userCity && b.city?.toLowerCase() === userCity.toLowerCase();
        if (aSameCity && !bSameCity) return -1;
        if (!aSameCity && bSameCity) return 1;

        const aSameState = userState && a.state?.toLowerCase() === userState.toLowerCase();
        const bSameState = userState && b.state?.toLowerCase() === userState.toLowerCase();
        if (aSameState && !bSameState) return -1;
        if (!aSameState && bSameState) return 1;

        return a.distance - b.distance;
      });

      if (type === 'start') {
        setStartSuggestions(results);
        setShowStartSuggestions(true);
      } else {
        setDestSuggestions(results);
        setShowDestSuggestions(true);
      }
    } catch (error) {
      console.error('Nominatim query error:', error);
    }
  };

  // Select search suggestion
  const handleSelectSuggestion = (item: any, type: 'start' | 'dest') => {
    const coords = { lat: item.lat, lng: item.lng };
    const displayName = `${item.name}${item.city ? ', ' + item.city : ''}${item.state ? ', ' + item.state : ''}`;
    
    if (type === 'start') {
      setStartLoc(displayName);
      setStartLocationCoords(coords);
      setStartSuggestions([]);
      setShowStartSuggestions(false);
    } else {
      setDestLoc(displayName);
      setDestLocationCoords(coords);
      setDestSuggestions([]);
      setShowDestSuggestions(false);
    }
    notificationService.success('Location Selected', 'GPS Coordinates resolved.');
  };

  // Real OSRM Routing logic
  const calculateOSRMRoute = async (start: { lat: number, lng: number }, dest: { lat: number, lng: number }) => {
    if (typeof L === 'undefined' || !mapInstanceRef.current) return;

    const routeProfile = transitMode === 'walking' ? 'foot' : 'driving';
    // OSRM expects coordinates in lng,lat format
    const url = `https://router.project-osrm.org/route/v1/${routeProfile}/${start.lng},${start.lat};${dest.lng},${dest.lat}?geometries=geojson&steps=true`;

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('OSRM routing request failed');
      const data = await response.json();

      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        // Leaflet expects coordinates in lat,lng format
        const coordinates = route.geometry.coordinates.map((coord: [number, number]) => [coord[1], coord[0]]);

        // Clear existing line
        if (routingLineRef.current) {
          routingLineRef.current.remove();
        }

        const color = selectedRouteType === 'safest' ? '#7BC8A4' : '#A8D8EA';
        const polyline = L.polyline(coordinates, {
          color: color,
          weight: 6,
          opacity: 0.8
        }).addTo(mapInstanceRef.current);
        
        routingLineRef.current = polyline;

        // Auto-center map around route boundaries
        mapInstanceRef.current.fitBounds(polyline.getBounds(), { padding: [40, 40] });

        // Calculate statistics
        const distanceMeters = route.distance;
        let durationSeconds = route.duration;
        
        if (transitMode === 'public') {
          durationSeconds = durationSeconds * 1.5; // Simulate public transport transfers delay
        }

        const distanceKm = (distanceMeters / 1000).toFixed(1) + ' km';
        const durationMin = Math.ceil(durationSeconds / 60);
        const durationText = durationMin + ' mins';

        const now = new Date();
        const etaTime = new Date(now.getTime() + durationSeconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const steps = route.legs[0].steps.map((step: any) => step.maneuver.instruction);

        setRouteStats({
          distance: distanceKm,
          duration: durationText,
          eta: etaTime,
          turnByTurn: steps
        });

        setArrivalCountdown(durationMin * 60);
        setCheckinTimer(transitMode === 'walking' ? 180 : 300);

        // Update destination marker pin
        if (destinationMarkerRef.current) {
          destinationMarkerRef.current.remove();
        }

        const destIcon = L.divIcon({
          html: `
            <div class="relative flex items-center justify-center">
              <div class="absolute w-8 h-8 rounded-full bg-[#FFD6A5]/25 animate-ping"></div>
              <div class="w-6 h-6 rounded-full bg-[#FFD6A5] border-2 border-white flex items-center justify-center text-[#2D3748] font-black text-xs shadow-md">
                D
              </div>
            </div>
          `,
          className: 'custom-leaflet-icon',
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });

        const destMarker = L.marker([dest.lat, dest.lng], { icon: destIcon })
          .bindPopup('<b>Destination Point</b>')
          .addTo(mapInstanceRef.current);
        destinationMarkerRef.current = destMarker;
      }
    } catch (err) {
      console.error('OSRM fetch failed:', err);
      notificationService.error('Routing Request Failed', 'OSRM server did not return route data.');
    }
  };

  // Helpers to update tracking info
  const updateProfileTracking = async (coords: { lat: number, lng: number }) => {
    const now = Date.now();
    if (now - lastProfileUpdateRef.current < 15000) return; // limit to once every 15s
    lastProfileUpdateRef.current = now;

    let batteryLevel = 100;
    try {
      if ('getBattery' in navigator) {
        const battery: any = await (navigator as any).getBattery();
        batteryLevel = Math.round(battery.level * 100);
      }
    } catch {}

    if (profile) {
      updateProfile({
        name: profile.name,
        photoUrl: profile.photoUrl,
        bloodGroup: profile.bloodGroup,
        allergies: profile.allergies,
        medicalConditions: profile.medicalConditions,
        homeAddress: profile.homeAddress,
        collegeAddress: profile.collegeAddress,
        workAddress: profile.workAddress,
        emergencyNotes: profile.emergencyNotes,
        trustedPlaces: profile.trustedPlaces,
        safeZones: profile.safeZones,
        lastLatitude: coords.lat,
        lastLongitude: coords.lng,
        lastUpdated: now,
        batteryLevel,
        activeJourneyId: activeJourney?.id
      } as any);
    }
  };

  const updateRealRouteAndETA = async (coords: { lat: number, lng: number }, nextPath: [number, number][]) => {
    const now = Date.now();
    if (now - lastRouteUpdateRef.current < 20000) return; // recalculate route at most every 20s
    lastRouteUpdateRef.current = now;

    if (destLocationCoords && activeJourney) {
      const routeProfileMode = transitMode === 'walking' ? 'foot' : 'driving';
      const url = `https://router.project-osrm.org/route/v1/${routeProfileMode}/${coords.lng},${coords.lat};${destLocationCoords.lng},${destLocationCoords.lat}?geometries=geojson`;
      
      try {
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const distanceKm = (route.distance / 1000).toFixed(1) + ' km';
            const durationSeconds = route.duration;
            const durationMin = Math.ceil(durationSeconds / 60);
            
            const etaTime = new Date(now + durationSeconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            if (routingLineRef.current && mapInstanceRef.current) {
              const coordinates = route.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]);
              routingLineRef.current.setLatLngs(coordinates);
            }

            saveJourney({
              id: activeJourney.id,
              startLocation: activeJourney.startLocation,
              destination: activeJourney.destination,
              distance: distanceKm,
              eta: etaTime,
              duration: `${Math.floor(elapsedSeconds / 60)} mins`,
              comfortModeActive: activeJourney.comfortModeActive,
              status: 'active',
              startLat: activeJourney.startLat,
              startLng: activeJourney.startLng,
              destLat: activeJourney.destLat,
              destLng: activeJourney.destLng,
              pathCoords: nextPath
            });

            setRouteStats(prev => prev ? {
              ...prev,
              distance: distanceKm,
              duration: durationMin + ' mins',
              eta: etaTime
            } : null);

            setArrivalCountdown(durationMin * 60);
          }
        }
      } catch (err) {
        console.error('Dynamic route update failed:', err);
      }
    }
  };

  // Continuous Geolocation Watch
  useEffect(() => {
    let watchId: number;

    if (activeJourney && activeJourney.status === 'active' && typeof L !== 'undefined' && mapInstanceRef.current) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          
          if (userMarkerRef.current) {
            userMarkerRef.current.setLatLng([userCoords.lat, userCoords.lng]);
          }

          // Smart Arrival: Detect proximity (< 35 meters)
          if (destLocationCoords) {
            const userLatLng = L.latLng(userCoords.lat, userCoords.lng);
            const destLatLng = L.latLng(destLocationCoords.lat, destLocationCoords.lng);
            const distance = userLatLng.distanceTo(destLatLng);

            if (distance < 35) {
              notificationService.success('Smart Arrival Detected', 'You have arrived safely inside your destination boundary.');
              endJourney();
            }
          }

          // Safe Zone Automated detection
          if (profile?.safeZones) {
            profile.safeZones.forEach((zone) => {
              const userLatLng = L.latLng(userCoords.lat, userCoords.lng);
              const zoneLatLng = L.latLng(zone.latitude, zone.longitude);
              const distance = userLatLng.distanceTo(zoneLatLng);

              if (distance < zone.radius) {
                notificationService.info('Safe Zone Entered', `🛡️ Safe Zone borders reached: ${zone.name}.`);
              }
            });
          }

          // Record path and update ETA/profile
          const currentPath = activeJourney.pathCoords || [];
          let shouldAppend = false;
          if (currentPath.length === 0) {
            shouldAppend = true;
          } else {
            const lastPt = currentPath[currentPath.length - 1];
            const dist = getDistance(lastPt[0], lastPt[1], userCoords.lat, userCoords.lng) * 1000;
            if (dist > 10) {
              shouldAppend = true;
            }
          }

          const nextPath = shouldAppend ? [...currentPath, [userCoords.lat, userCoords.lng] as [number, number]] : currentPath;
          
          updateProfileTracking(userCoords);
          updateRealRouteAndETA(userCoords, nextPath);
        },
        () => {},
        { enableHighAccuracy: true }
      );
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [activeJourney, destLocationCoords, profile, mapsLoaded]);

  // Trigger safety check if countdown reaches 0 and journey is still active
  useEffect(() => {
    if (activeJourney && activeJourney.status === 'active' && arrivalCountdown === 0 && !isCheckinOpen) {
      setIsCheckinOpen(true);
      setCountdown(15);
    }
  }, [arrivalCountdown, activeJourney, isCheckinOpen]);

  // Elapsed timers
  useEffect(() => {
    let interval: any;
    if (activeJourney && activeJourney.status === 'active') {
      interval = setInterval(() => {
        setElapsedSeconds((s) => s + 1);
        setArrivalCountdown((c) => Math.max(0, c - 1));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeJourney]);

  // Missed Checkin escalation
  useEffect(() => {
    let checkinInterval: any;
    if (activeJourney && activeJourney.status === 'active') {
      checkinInterval = setInterval(() => {
        setIsCheckinOpen(true);
        setCountdown(15);
      }, checkinTimer * 1000);
    }
    return () => clearInterval(checkinInterval);
  }, [activeJourney, checkinTimer]);

  useEffect(() => {
    let timeout: any;
    if (isCheckinOpen) {
      timeout = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            clearInterval(timeout);
            handleEscalationSos();
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timeout);
  }, [isCheckinOpen]);

  function handleEscalationSos() {
    setIsCheckinOpen(false);
    notificationService.sos('Checkin Missed', 'Automatic emergency alert dispatched to Trusted Circle.');
    addActivity('sos', 'Distress escalated automatically due to unresponsive check-in.');
  }

  const startJourney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startLoc || !destLoc || !destLocationCoords) {
      notificationService.error('Missing Locations', 'Please submit starting and destination coordinates.');
      return;
    }

    setElapsedSeconds(0);
    lastRoutedCoordsRef.current = startLocationCoords;
    await saveJourney({
      startLocation: startLoc,
      destination: destLoc,
      distance: routeStats?.distance || '3.2 km',
      eta: routeStats?.eta || '15 mins',
      duration: '0 mins',
      comfortModeActive: selectedRouteType === 'safest',
      status: 'active',
      startLat: startLocationCoords?.lat,
      startLng: startLocationCoords?.lng,
      destLat: destLocationCoords?.lat,
      destLng: destLocationCoords?.lng,
      pathCoords: startLocationCoords ? [[startLocationCoords.lat, startLocationCoords.lng]] : []
    });

    addActivity('journey', `Began tracking ${transitMode} route to ${destLoc}. Selection: ${selectedRouteType}.`);
    notificationService.success('Surveillance Engaged', 'Transit coordinates continuously monitored.');
  };

  const pauseJourney = async () => {
    if (!activeJourney) return;
    await saveJourney({
      id: activeJourney.id,
      startLocation: activeJourney.startLocation,
      destination: activeJourney.destination,
      distance: activeJourney.distance,
      eta: activeJourney.eta,
      duration: activeJourney.duration,
      comfortModeActive: activeJourney.comfortModeActive,
      status: 'paused'
    });
    notificationService.warning('Journey Paused', 'Surveillance checks temporarily suspended.');
  };

  const resumeJourney = async () => {
    if (!activeJourney) return;
    await saveJourney({
      id: activeJourney.id,
      startLocation: activeJourney.startLocation,
      destination: activeJourney.destination,
      distance: activeJourney.distance,
      eta: activeJourney.eta,
      duration: activeJourney.duration,
      comfortModeActive: activeJourney.comfortModeActive,
      status: 'active'
    });
    notificationService.success('Journey Resumed', 'Route surveillance re-activated.');
  };

  function endJourney() {
    if (!activeJourney) return;
    setCompletedJourneyId(activeJourney.id);
    setIsRatingOpen(true);
  }

  const submitComfortJournal = async () => {
    if (!completedJourneyId) return;
    const targetJourney = journeys.find(j => j.id === completedJourneyId);
    if (!targetJourney) return;

    await saveJourney({
      id: completedJourneyId,
      startLocation: targetJourney.startLocation,
      destination: targetJourney.destination,
      distance: targetJourney.distance,
      eta: targetJourney.eta,
      duration: `${Math.floor(elapsedSeconds / 60)} mins`,
      comfortModeActive: targetJourney.comfortModeActive,
      status: 'completed',
      comfortScore,
      comfortJournal,
      startLat: targetJourney.startLat,
      startLng: targetJourney.startLng,
      destLat: targetJourney.destLat,
      destLng: targetJourney.destLng,
      pathCoords: targetJourney.pathCoords
    });

    await addActivity('journey', `Logged Comfort Journal: Comfort rating is ${comfortJournal} (${comfortScore}/5 stars).`);
    
    setIsRatingOpen(false);
    setCompletedJourneyId(null);
    setJournalNotes('');
    notificationService.success('Journal Logged Successfully', 'Commute feedback registered.');
  };

  const handleAddTrustedPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trustedPlaceName.trim() || !trustedPlaceAddress.trim()) return;

    let latitude: number | undefined;
    let longitude: number | undefined;

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(trustedPlaceAddress.trim())}&limit=1&countrycodes=in`,
        { headers: { 'User-Agent': 'Sakhi-Safety-Companion-App' } }
      );
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          latitude = parseFloat(data[0].lat);
          longitude = parseFloat(data[0].lon);
        }
      }
    } catch (err) {
      console.error('Failed to geocode trusted place:', err);
    }

    const currentPlaces = profile?.trustedPlaces || [];
    const newPlace = {
      id: Math.random().toString(36).substring(7),
      name: trustedPlaceName.trim(),
      address: trustedPlaceAddress.trim(),
      latitude,
      longitude
    };

    await updateProfile({
      name: profile?.name || 'User',
      photoUrl: profile?.photoUrl || '',
      bloodGroup: profile?.bloodGroup || '',
      allergies: profile?.allergies || '',
      medicalConditions: profile?.medicalConditions || '',
      homeAddress: profile?.homeAddress || '',
      collegeAddress: profile?.collegeAddress || '',
      workAddress: profile?.workAddress || '',
      emergencyNotes: profile?.emergencyNotes || '',
      trustedPlaces: [...currentPlaces, newPlace],
      safeZones: profile?.safeZones || []
    });

    setIsAddTrustedPlaceOpen(false);
    setTrustedPlaceName('');
    setTrustedPlaceAddress('');
    notificationService.success('Trusted Place Saved', `"${newPlace.name}" added to map dashboard overlay.`);
  };

  // Replay route taken
  const triggerReplay = () => {
    if (!startLocationCoords || !destLocationCoords || !routingLineRef.current) return;
    setIsReplaying(true);
    setReplayProgress(0);

    const latlngs = routingLineRef.current.getLatLngs();
    if (latlngs.length === 0) return;

    let index = 0;
    const totalSteps = latlngs.length;

    const interval = setInterval(() => {
      index += 1;
      const progress = index / totalSteps;
      setReplayProgress(progress);

      if (index < totalSteps) {
        const point = latlngs[index];
        if (userMarkerRef.current) {
          userMarkerRef.current.setLatLng(point);
        }
      } else {
        clearInterval(interval);
        setIsReplaying(false);
        // Reset marker position
        if (userMarkerRef.current) {
          userMarkerRef.current.setLatLng([startLocationCoords.lat, startLocationCoords.lng]);
        }
        notificationService.success('Replay Complete', 'Animated journey replay completed.');
      }
    }, Math.max(50, Math.min(200, 3000 / totalSteps)));
  };

  const formatElapsed = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const totalCompletedJourneys = journeys.filter(j => j.status === 'completed').length;
  const safeJourneysCount = journeys.filter(j => j.comfortJournal === 'safe').length;
  const averageComfortScore = journeys.reduce((acc, curr) => acc + (curr.comfortScore || 5), 0) / (journeys.length || 1);

  return (
    <div className="flex flex-col gap-8 w-full font-sans pb-10">
      
      {/* 1. H1 Header Title (H1: 42px) */}
      <div className="flex flex-col gap-2 pl-1 select-none">
        <h1 className="text-[42px] font-black tracking-tight text-[#2D3748] leading-tight flex items-center gap-3">
          <Navigation className="text-[#7BC8A4] w-10 h-10" />
          Safety Route Tracker
        </h1>
        <p className="text-slate-550 text-lg font-semibold max-w-[90%] leading-relaxed">
          OpenStreetMap navigation platform featuring Nominatim location search, real OSRM routing, continuous Geolocation watch, and safety indicators.
        </p>
      </div>

      {/* Tabs Selector Navigation Grid (H2: 32px) */}
      <div className="flex bg-[#FFFDF8] p-1.5 rounded-3xl border-2 border-[#FFD6A5]/30">
        <button
          onClick={() => setActiveTab('tracking')}
          className={`flex-1 py-3.5 px-6 rounded-2xl text-lg font-black uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'tracking' 
              ? 'bg-[#7BC8A4] text-white shadow-md' 
              : 'text-slate-550 hover:text-slate-700'
          }`}
        >
          Active Tracking
        </button>
        <button
          onClick={() => setActiveTab('map')}
          className={`flex-1 py-3.5 px-6 rounded-2xl text-lg font-black uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'map' 
              ? 'bg-[#7BC8A4] text-white shadow-md' 
              : 'text-slate-550 hover:text-slate-700'
          }`}
        >
          Safety Insights Map
        </button>
      </div>
      
      {/* Main Full-Screen Map Container (Always Mounted to prevent Leaflet initialization glitches) */}
      <div className={`relative w-full rounded-[32px] border-4 border-[#FFD6A5]/25 overflow-hidden shadow-premium bg-[#FFFDF8] flex flex-col justify-end transition-all duration-300 ${
        activeTab === 'tracking' ? 'h-[650px] md:h-[750px]' : 'h-[400px]'
      }`}>
        {/* Leaflet OSM Map Canvas container (Always Mounted) */}
        <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

        {/* --- TRACKING MODE FLOATING OVERLAYS --- */}
        {activeTab === 'tracking' && (
          <>
            {/* Travel Mode Toggle Overlays Floating Button Panels */}
            {!activeJourney && (
              <div className="absolute top-6 left-6 right-6 z-10 flex bg-white/95 backdrop-blur-md p-1.5 rounded-2xl border border-[#FFD6A5]/40 shadow-lg gap-1 select-none">
                {(['walking', 'driving', 'public', 'taxi'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTransitMode(mode)}
                    className={`flex-1 py-3 text-sm font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
                      transitMode === mode 
                        ? 'bg-[#7BC8A4] text-white border border-[#7BC8A4]/15 shadow' 
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {mode === 'walking' ? '🚶 Walk' : mode === 'driving' ? '🚗 Drive' : mode === 'public' ? '🚇 Transit' : '🚕 Taxi'}
                  </button>
                ))}
              </div>
            )}

            {/* Floating Navigation HUD / Planner Bottom Sheet */}
            {!activeJourney ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute bottom-6 left-6 right-6 md:right-auto md:w-[480px] z-10 bg-white/95 backdrop-blur-md p-6 rounded-3xl border-2 border-[#FFD6A5]/25 shadow-2xl flex flex-col gap-4"
              >
                <h2 className="text-[30px] font-black tracking-tight text-[#2D3748] leading-tight select-none">
                  Safety Route Planner
                </h2>
                
                <form onSubmit={startJourney} className="flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
                  <div className="flex flex-col gap-3">
                    {/* Start Location input with Nominatim suggestions */}
                    <div ref={startContainerRef} className="relative">
                      <Input
                        ref={startInputRef}
                        label="Select Starting Location"
                        placeholder="Start location..."
                        value={startLoc}
                        onChange={(e) => handleSearchNominatim(e.target.value, 'start')}
                        required
                        leftIcon={<MapPin size={18} className="text-[#7BC8A4]" />}
                        className="text-lg py-4 font-bold"
                      />
                      {showStartSuggestions && startSuggestions.length > 0 && (
                        <div className="absolute top-[85px] left-0 right-0 z-50 bg-white border border-[#FFD6A5]/35 shadow-2xl rounded-2xl max-h-48 overflow-y-auto p-1.5 flex flex-col gap-1">
                          {startSuggestions.map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSelectSuggestion(item, 'start')}
                              className="w-full text-left p-3 hover:bg-[#7BC8A4]/10 rounded-xl text-xs font-bold text-slate-700 flex flex-col gap-0.5 cursor-pointer"
                            >
                              <span className="font-bold text-sm text-[#2D3748] truncate">{item.name}</span>
                              <span className="text-[10px] text-slate-500 truncate">
                                {item.city ? `${item.city}, ` : ''}{item.state}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Destination Input with Nominatim suggestions */}
                    <div ref={destContainerRef} className="relative">
                      <Input
                        ref={destInputRef}
                        label="Select Destination Location"
                        placeholder="e.g. Airport, College, Hospital..."
                        value={destLoc}
                        onChange={(e) => handleSearchNominatim(e.target.value, 'dest')}
                        onFocus={() => setShowDestSuggestions(true)}
                        required
                        leftIcon={<Navigation size={18} className="text-[#7BC8A4]" />}
                        className="text-lg py-4 font-bold"
                      />
                      {showDestSuggestions && (
                        <div className="absolute top-[85px] left-0 right-0 z-50 bg-white border border-[#FFD6A5]/35 shadow-2xl rounded-2xl max-h-80 overflow-y-auto p-3 flex flex-col gap-4 font-sans">
                          
                          {/* Close panel floating header */}
                          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 select-none">Destination Search Dashboard</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowDestSuggestions(false);
                              }}
                              className="text-[10px] font-black text-[#7BC8A4] hover:text-[#7BC8A4]/80 uppercase cursor-pointer"
                            >
                              Close
                            </button>
                          </div>

                          {/* 1. Search Results Section */}
                          {destLoc.trim().length >= 3 && destSuggestions.length > 0 && (
                            <div className="flex flex-col gap-1.5">
                              <span className="text-[10px] font-black text-[#7BC8A4] uppercase tracking-widest pl-1 select-none font-bold">Search Results</span>
                              <div className="flex flex-col gap-1">
                                {destSuggestions.map((item, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                      handleSelectSuggestion(item, 'dest');
                                      addRecentSearch(item.name, item.city, item.state, item.lat, item.lng);
                                    }}
                                    className="w-full text-left p-2.5 hover:bg-[#7BC8A4]/10 rounded-xl text-xs font-bold text-slate-700 flex flex-col gap-0.5 cursor-pointer"
                                  >
                                    <span className="font-bold text-sm text-[#2D3748] truncate">{item.name}</span>
                                    <span className="text-[10px] text-slate-500 truncate">
                                      {item.city ? `${item.city}, ` : ''}{item.state}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 2. Trusted Places Section */}
                          <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 select-none font-black font-bold">Trusted Places</span>
                            {profile?.trustedPlaces && profile.trustedPlaces.length > 0 ? (
                              <div className="flex flex-col gap-1.5">
                                {profile.trustedPlaces.map((place) => (
                                  <button
                                    key={place.id}
                                    type="button"
                                    onClick={() => {
                                      const coords = place.latitude !== undefined && place.longitude !== undefined 
                                        ? { lat: place.latitude, lng: place.longitude } 
                                        : null;
                                      if (coords) {
                                        handleSelectSuggestion({
                                          name: place.name,
                                          city: '',
                                          state: place.address.split(',').pop()?.trim() || '',
                                          lat: place.latitude,
                                          lng: place.longitude
                                        }, 'dest');
                                        addRecentSearch(place.name, '', place.address.split(',').pop()?.trim() || '', place.latitude!, place.longitude!);
                                      } else {
                                        handleSearchNominatim(place.address, 'dest');
                                      }
                                    }}
                                    className="w-full text-left p-3 hover:bg-[#A8D8EA]/20 rounded-xl text-xs text-slate-700 flex items-center justify-between cursor-pointer border border-[#A8D8EA]/10 bg-[#A8D8EA]/5"
                                  >
                                    <div className="flex flex-col min-w-0 pr-2">
                                      <span className="font-black text-sm text-[#2D3748]">{place.name}</span>
                                      <span className="text-[10px] text-slate-500 truncate">{place.address}</span>
                                    </div>
                                    <span className="text-[9px] font-black uppercase text-[#7BC8A4] bg-white border border-[#7BC8A4]/25 px-2 py-0.5 rounded-md">Saved</span>
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 pl-1 font-bold italic select-none">No trusted places saved.</span>
                            )}
                          </div>

                          {/* 3. Recent Places Section */}
                          <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 select-none font-bold">Recent Places</span>
                            {recentPlacesList.length > 0 ? (
                              <div className="flex flex-col gap-1">
                                {recentPlacesList.map((item: any, idx: number) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handleSelectSuggestion(item, 'dest')}
                                    className="w-full text-left p-2.5 hover:bg-[#FFD6A5]/15 border border-slate-100 rounded-xl text-xs text-slate-700 flex flex-col gap-0.5 cursor-pointer"
                                  >
                                    <span className="font-bold text-sm text-[#2D3748] truncate">{item.name}</span>
                                    <span className="text-[10px] text-slate-500 truncate">
                                      {item.city ? `${item.city}, ` : ''}{item.state}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 pl-1 font-bold italic select-none">No journeys searched yet.</span>
                            )}
                          </div>

                          {/* 4. Nearby Places Section */}
                          <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 select-none font-bold">Nearby Places</span>
                            <div className="grid grid-cols-2 gap-2">
                              {[
                                { label: '🏥 Hospital', query: 'Hospital' },
                                { label: '🚨 Police Station', query: 'Police Station' },
                                { label: '🎓 College', query: 'College' },
                                { label: '🏢 Shopping Mall', query: 'Mall' },
                                { label: '🚉 Railway Station', query: 'Railway Station' },
                                { label: '✈️ Airport', query: 'Airport' }
                              ].map((item, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setDestLoc(item.query);
                                    handleSearchNominatim(item.query, 'dest');
                                  }}
                                  className="p-2.5 text-left hover:bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold text-slate-700 cursor-pointer flex items-center justify-between"
                                >
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          </div>

                        </div>
                      )}
                    </div>
                  </div>

                  {routeStats && (
                    <div className="bg-[#7BC8A4]/10 border border-[#7BC8A4]/25 p-4 rounded-2xl flex justify-between items-center text-[#2D3748] select-none">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-[#7BC8A4] uppercase tracking-widest leading-none">Suggested Route</span>
                        <span className="text-xl font-black mt-1.5 leading-none">{routeStats.distance} • {routeStats.duration}</span>
                        <span className="text-xs text-slate-500 mt-1 font-bold">Estimated Arrival: {routeStats.eta}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedRouteType(prev => prev === 'safest' ? 'fastest' : 'safest')}
                        className="py-2.5 px-4 bg-white hover:bg-slate-50 border border-[#FFD6A5]/35 text-xs font-black uppercase tracking-widest text-slate-700 rounded-xl shadow-sm"
                      >
                        {selectedRouteType} Route
                      </button>
                    </div>
                  )}

                  <div className="flex gap-4">
                    <Button 
                      type="submit" 
                      fullWidth 
                      className="text-lg font-black uppercase tracking-widest py-4 rounded-2xl flex justify-center items-center gap-2"
                      leftIcon={<Play size={20} />}
                    >
                      Engage Surveillance
                    </Button>
                  </div>
                </form>
              </motion.div>
            ) : (
              /* Spacious Active HUD Dashboard Bottom Sheet Panels (H2: 32px) */
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute bottom-6 left-6 right-6 md:right-auto md:w-[480px] z-10 bg-white/95 backdrop-blur-md p-6 rounded-3xl border-2 border-[#7BC8A4]/35 shadow-2xl flex flex-col gap-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-2 select-none">
                  <div className="flex items-center gap-2">
                    <span className="flex h-3.5 w-3.5 rounded-full bg-[#7BC8A4] animate-ping" />
                    <span className="text-xs font-black uppercase tracking-widest text-[#7BC8A4]">
                      Surveillance Tracking Engaged
                    </span>
                  </div>
                  <span className="text-lg font-black text-slate-500 font-mono">
                    ETA: {activeJourney.eta}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-2">
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
                    <Clock size={18} className="mx-auto text-slate-400 mb-1" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Journey Timer</span>
                    <span className="text-lg font-black text-[#2D3748] mt-1 block font-mono">{formatElapsed(elapsedSeconds)}</span>
                  </div>
                  
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
                    <Navigation size={18} className="mx-auto text-slate-400 mb-1" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Distance Remaining</span>
                    <span className="text-lg font-black text-[#2D3748] mt-1 block">{activeJourney.distance}</span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
                    <Timer size={18} className="mx-auto text-slate-400 mb-1" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Time Remaining</span>
                    <span className="text-lg font-black text-[#7BC8A4] mt-1 block">
                      {arrivalCountdown > 0 ? `${Math.ceil(arrivalCountdown / 60)} mins` : 'Arrived'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-center">
                    <Clock size={18} className="mx-auto text-slate-400 mb-1" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Expected Arrival</span>
                    <span className="text-lg font-black text-[#2D3748] mt-1 block font-mono">{activeJourney.eta}</span>
                  </div>
                </div>

                <div className="flex gap-3 mt-2">
                  {activeJourney.status === 'active' ? (
                    <Button 
                      fullWidth 
                      variant="outline" 
                      onClick={pauseJourney}
                      leftIcon={<Pause size={16} />}
                      className="text-lg py-3.5 font-black uppercase"
                    >
                      Pause
                    </Button>
                  ) : (
                    <Button 
                      fullWidth 
                      onClick={resumeJourney}
                      leftIcon={<Play size={16} />}
                      className="text-lg py-3.5 font-black uppercase"
                    >
                      Resume
                    </Button>
                  )}
                  <Button 
                    fullWidth 
                    onClick={endJourney}
                    leftIcon={<CheckCircle size={16} />}
                    className="text-lg py-3.5 font-black uppercase"
                  >
                    Arrived Safe
                  </Button>
                </div>
              </motion.div>
            )}
          </>
        )}

        {/* --- MAP TAB FLOATING OVERLAYS --- */}
        {activeTab === 'map' && (
          <>
            {/* Map overlays controllers */}
            <div className="absolute top-5 left-5 z-10 flex flex-col gap-2 select-none">
              <button
                onClick={() => setShowTrustedPlacesOverlay(!showTrustedPlacesOverlay)}
                className={`py-2 px-4 text-xs font-black uppercase tracking-wider rounded-xl shadow border transition-colors cursor-pointer flex items-center gap-1.5 ${
                  showTrustedPlacesOverlay ? 'bg-[#7BC8A4] text-white border-[#7BC8A4]/15' : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <Bookmark size={14} />
                Trusted Places
              </button>
              <button
                onClick={() => setShowSafeZonesOverlay(!showSafeZonesOverlay)}
                className={`py-2 px-4 text-xs font-black uppercase tracking-wider rounded-xl shadow border transition-colors cursor-pointer flex items-center gap-1.5 ${
                  showSafeZonesOverlay ? 'bg-[#7BC8A4] text-white border-[#7BC8A4]/15' : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <Shield size={14} />
                Safe Zones
              </button>
              <button
                onClick={() => setShowHistoryOverlay(!showHistoryOverlay)}
                className={`py-2 px-4 text-xs font-black uppercase tracking-wider rounded-xl shadow border transition-colors cursor-pointer flex items-center gap-1.5 ${
                  showHistoryOverlay ? 'bg-[#7BC8A4] text-white border-[#7BC8A4]/15' : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <Bookmark size={14} />
                History Routes
              </button>
            </div>

            {/* Replay controller button */}
            {startLocationCoords && destLocationCoords && (
              <button
                onClick={triggerReplay}
                disabled={isReplaying}
                className="absolute bottom-5 right-5 z-10 py-3.5 px-6 bg-[#FFD6A5] hover:bg-[#FFD6A5]/80 border border-[#FFD6A5]/50 text-xs font-black uppercase tracking-widest text-[#2D3748] rounded-xl shadow-md cursor-pointer disabled:opacity-50"
              >
                {isReplaying ? `Replaying... (${Math.round(replayProgress*100)}%)` : 'Animate Journey Replay'}
              </button>
            )}
          </>
        )}
      </div>

      {/* --- UNDER-MAP DETAILS PANEL --- */}
      {activeTab === 'map' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col gap-8"
        >
          {/* safety insights overview data dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-5 border-2 border-[#FFD6A5]/25 bg-white text-center rounded-3xl">
              <ThumbsUp size={24} className="mx-auto text-[#7BC8A4] mb-2" />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Safe Journeys</span>
              <span className="text-2xl font-black text-[#2D3748] mt-2 block">{safeJourneysCount} / {totalCompletedJourneys}</span>
            </Card>
            
            <Card className="p-5 border-2 border-[#FFD6A5]/25 bg-white text-center rounded-3xl">
              <Award size={24} className="mx-auto text-[#FFD6A5] mb-2" />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Average Comfort</span>
              <span className="text-2xl font-black text-[#2D3748] mt-2 block">{averageComfortScore.toFixed(1)} / 5 ★</span>
            </Card>

            <Card className="p-5 border-2 border-[#FFD6A5]/25 bg-white text-center rounded-3xl flex flex-col justify-center items-center">
              <button
                onClick={() => setIsAddTrustedPlaceOpen(true)}
                className="w-full py-4 px-4 bg-[#7BC8A4] hover:bg-[#7BC8A4]/80 text-white rounded-2xl font-black text-lg uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer animate-pulse"
              >
                <Plus size={16} />
                Add Trusted Place
              </button>
            </Card>
          </div>

          {/* Journey History List */}
          <div className="flex flex-col gap-4">
            <h2 className="text-[30px] font-black uppercase tracking-widest text-[#2D3748] pl-1 leading-none select-none">
              Journey History
            </h2>
            {journeys.filter(j => j.status === 'completed').length === 0 ? (
              <div className="text-center p-12 border border-dashed border-[#FFD6A5]/35 rounded-3xl text-slate-400 text-lg bg-white shadow-sm font-bold">
                No journeys yet.
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {journeys.filter(j => j.status === 'completed').map((journey) => (
                  <Card key={journey.id} className="p-5 border border-[#FFD6A5]/20 bg-white shadow-sm flex items-center justify-between rounded-2xl">
                    <div className="flex flex-col gap-1.5 min-w-0 pr-3">
                      <span className="text-[10px] font-black uppercase text-[#7BC8A4] tracking-widest">
                        {new Date(journey.createdAt).toLocaleDateString()} at {new Date(journey.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="text-lg font-black text-[#2D3748] leading-tight truncate">
                        {journey.startLocation.split(',')[0]} → {journey.destination.split(',')[0]}
                      </span>
                      <span className="text-xs text-slate-500 font-semibold">
                        Distance: {journey.distance} • Duration: {journey.duration}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <span className={`text-[10px] font-black uppercase tracking-wider py-1.5 px-3 border rounded-xl shadow-inner ${
                        journey.comfortJournal === 'safe' 
                          ? 'bg-emerald-50 border-emerald-100 text-emerald-600' 
                          : journey.comfortJournal === 'uncomfortable'
                            ? 'bg-amber-50 border-amber-100 text-amber-600'
                            : 'bg-rose-50 border-rose-100 text-rose-600'
                      }`}>
                        {journey.comfortJournal === 'safe' ? '😊 Safe' : journey.comfortJournal === 'uncomfortable' ? '🧭 Alert' : '⚠️ Unsafe'}
                      </span>
                      <span className="text-xs text-slate-400 font-bold">{journey.comfortScore || 5} ★</span>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Overlays / Modals */}

      {/* 1. Add Trusted Place modal setup */}
      <Modal
        isOpen={isAddTrustedPlaceOpen}
        onClose={() => setIsAddTrustedPlaceOpen(false)}
        title="Add Trusted Place Landmark"
      >
        <form onSubmit={handleAddTrustedPlace} className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5 font-sans mb-3">
            <label className="text-xs font-bold uppercase tracking-wider text-[#1F2937]/75 pl-0.5">
              Place Type Name
            </label>
            <select
              value={trustedPlaceName}
              onChange={(e) => setTrustedPlaceName(e.target.value)}
              className="w-full bg-white border-2 border-[#FFD6C9] focus:border-[#FF7A7A] rounded-2xl p-3.5 text-[#1F2937] text-sm transition-all outline-none cursor-pointer focus:ring-4 focus:ring-[#FF7A7A]/10 font-bold"
              required
            >
              <option value="">Select Option...</option>
              <option value="Home">🏠 Home</option>
              <option value="Hostel">🏨 Hostel</option>
              <option value="College">🎓 College</option>
              <option value="Office">🏢 Office</option>
            </select>
          </div>
          <Input
            label="Location Address Coordinates"
            placeholder="Enter full physical address coordinates..."
            value={trustedPlaceAddress}
            onChange={(e) => setTrustedPlaceAddress(e.target.value)}
            required
          />
          <Button type="submit" fullWidth className="text-lg font-black uppercase tracking-widest mt-2 py-4">
            Register Landmark Place
          </Button>
        </form>
      </Modal>

      {/* 2. Check-in surveillance are you safe prompts */}
      <Modal
        isOpen={isCheckinOpen}
        onClose={() => setIsCheckinOpen(false)}
        title="Are you safe?"
      >
        <div className="flex flex-col items-center text-center gap-4 py-3">
          <div className="w-14 h-14 rounded-2xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/35 flex items-center justify-center text-[#7BC8A4] animate-bounce shadow-sm">
            <Shield size={28} />
          </div>
          <h3 className="text-xl font-black text-[#2D3748]">Are you safe?</h3>
          <p className="text-sm text-slate-550 leading-relaxed font-semibold max-w-[90%]">
            Sakhi is monitoring your active travel path. Tap below within <span className="font-black text-rose-500 font-mono">{countdown} seconds</span> to verify your safety state.
          </p>
          <div className="flex gap-4 w-full mt-4 select-none">
            <Button
              fullWidth
              variant="outline"
              onClick={() => {
                setIsCheckinOpen(false);
                setArrivalCountdown(prev => prev + 300); // Extend by 5 minutes (300 seconds)
                notificationService.success('Checkin Confirmed', 'ETA extended by 5 minutes.');
              }}
              className="py-4 text-lg font-black uppercase tracking-wider"
            >
              Yes
            </Button>
            <Button
              fullWidth
              onClick={() => {
                setIsCheckinOpen(false);
                handleEscalationSos();
              }}
              className="py-4 text-lg font-black uppercase tracking-wider"
            >
              Need Help
            </Button>
          </div>
        </div>
      </Modal>

      {/* 3. Post-Journey Comfort Journal Ratings overlay */}
      <Modal
        isOpen={isRatingOpen}
        onClose={() => setIsRatingOpen(false)}
        title="Commute Comfort Journal"
      >
        <div className="flex flex-col items-center text-center gap-6 py-2 select-none">
          <div className="w-14 h-14 rounded-2xl bg-[#FFD6A5]/20 border border-[#FFD6A5]/35 flex items-center justify-center text-[#FFD6A5] shadow-sm">
            <FileText size={28} />
          </div>
          <h3 className="text-xl font-black text-[#2D3748]">How did this commute feel?</h3>
          <p className="text-sm text-slate-500 leading-relaxed font-semibold max-w-[90%]">
            Your anonymous rating journal entries upgrade the Sakhi Safety Map and lit pathway scoring.
          </p>

          <div className="flex gap-3 w-full">
            {(['safe', 'uncomfortable', 'unsafe'] as const).map((feel) => (
              <button
                key={feel}
                type="button"
                onClick={() => setComfortJournal(feel)}
                className={`flex-1 py-4 border-2 rounded-2xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${
                  comfortJournal === feel 
                    ? 'bg-[#7BC8A4]/15 border-[#7BC8A4] text-[#7BC8A4] shadow-inner' 
                    : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
                }`}
              >
                {feel === 'safe' ? '😊 Safe' : feel === 'uncomfortable' ? '🧭 Alert' : '⚠️ Unsafe'}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 items-center">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Comfort Score Rating</span>
            <div className="flex gap-2 mt-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setComfortScore(star)}
                  className="cursor-pointer transition-transform hover:scale-110"
                >
                  <Star 
                    size={28} 
                    className={star <= comfortScore ? 'fill-[#FFD6A5] text-[#FFD6A5]' : 'text-slate-300'} 
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="w-full text-left">
            <Textarea
              label="Audited Route Journal Notes (Optional)"
              placeholder="e.g. very well-lit walk path, active security marshals present..."
              value={journalNotes}
              onChange={(e: any) => setJournalNotes(e.target.value)}
              rows={2}
              className="text-sm py-3 font-semibold"
            />
          </div>

          <Button fullWidth onClick={submitComfortJournal} className="text-lg font-black uppercase tracking-widest py-4 rounded-xl">
            Register Comfort Entry
          </Button>
        </div>
      </Modal>

    </div>
  );
};

export default JourneyModule;
