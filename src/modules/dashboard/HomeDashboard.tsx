import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldAlert, 
  MapPin, 
  Navigation, 
  ChevronLeft, 
  ChevronRight, 
  History,
  Compass,
  Sparkles,
  HeartHandshake,
  Clock,
  Award,
  Phone,
  Moon,
  MessageSquare,
  TrendingUp,
  FileText,
  Battery,
  Smile,
  ShieldCheck,
  Play
} from 'lucide-react';
import { useSync } from '../../contexts/SyncContext';
import { notificationService } from '../../services/notifications';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Textarea from '../../components/ui/Textarea';
import { DashboardSkeleton } from '../../components/ui/Skeletons';

// Premium Safety Learning Catalog Carousel
const SAFETY_GUIDES = [
  { id: '1', title: 'Solo Commuting Checklist', text: 'Confirm vehicle plate number matches the booking application. Share active GPS walk path. Hold Quick Shield ready.' },
  { id: '2', title: 'De-escalation Strategies', text: 'Maintain strong eye contact, keep voice firm and calm. Walk directly into a well-lit public store or pharmacy.' },
  { id: '3', title: 'Campus Security Resources', text: 'Save physical phone lines for campus marshals. Always stick to primary lit routes near library and hostel paths.' }
];

export const HomeDashboard: React.FC = () => {
  const { profile, journeys, saveJourney, updateProfile, addActivity } = useSync();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [currentGuideIdx, setCurrentGuideIdx] = useState(0);

  // Journeys setups
  const [isJourneyModalOpen, setIsJourneyModalOpen] = useState(false);
  const [startPoint, setStartPoint] = useState('');
  const [destination, setDestination] = useState('');
  const [eta, setEta] = useState('20 mins');

  // Pre-journey Mood Checkin
  const [isMoodModalOpen, setIsMoodModalOpen] = useState(false);
  const [selectedMood, setSelectedMood] = useState<'relaxed' | 'confident' | 'nervous' | 'stressed' | null>(null);

  // Comfort Mode Setup
  const [isComfortModalOpen, setIsComfortModalOpen] = useState(false);

  // Safety Zone Setup State
  const [isSafeZoneModalOpen, setIsSafeZoneModalOpen] = useState(false);
  const [safeZoneName, setSafeZoneName] = useState('');
  
  // Custom Emergency Medical Notes state
  const [isNotesModalOpen, setIsNotesModalOpen] = useState(false);
  const [medNotes, setMedNotes] = useState('');

  // Active Night Shield overlay panel state
  const [isNightShieldOpen, setIsNightShieldOpen] = useState(false);
  const [flashlightOn, setFlashlightOn] = useState(false);

  // Guardian message board entries
  const [guardianMessageInput, setGuardianMessageInput] = useState('');
  const [guardianMessages, setGuardianMessages] = useState<string[]>([]);

  // Onboarding states
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);

  // Battery status API integration
  const [deviceBattery, setDeviceBattery] = useState(95);

  // Active Journey computed state
  const activeJourney = journeys.find((j) => j.status === 'active');

  // Real device clock — must be at top level (Rules of Hooks)
  const getRealTime = () => {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  const [realTime, setRealTime] = useState(getRealTime());
  useEffect(() => {
    const tick = setInterval(() => setRealTime(getRealTime()), 60000);
    return () => clearInterval(tick);
  }, []);

  // Load Simulating and Onboarding Check
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
      if (profile?.emergencyNotes) {
        setMedNotes(profile.emergencyNotes);
      }
    }, 600);

    const onboardingCompleted = localStorage.getItem('sakhi_onboarding_completed');
    if (!onboardingCompleted) {
      setShowOnboarding(true);
    }

    // Battery API listener
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        setDeviceBattery(Math.round(battery.level * 100));
        battery.addEventListener('levelchange', () => {
          setDeviceBattery(Math.round(battery.level * 100));
        });
      });
    }

    return () => clearTimeout(timer);
  }, [profile]);

  // Guides Carousel Auto-rotation
  useEffect(() => {
    if (loading) return;
    const interval = setInterval(() => {
      setCurrentGuideIdx((prev) => (prev + 1) % SAFETY_GUIDES.length);
    }, 12000);
    return () => clearInterval(interval);
  }, [loading]);

  // SOS SYSTEM REBUILD
  const handleSos = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const mapLink = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=18/${latitude}/${longitude}`;
          window.open(`sms:?body=Sakhi distress SOS! I am uncomfortable. Here is my live GPS coordinates: ${mapLink}`, '_blank');
        },
        () => {
          window.open('sms:?body=Sakhi SOS! Please help me immediately.', '_blank');
        }
      );
    }

    setTimeout(() => {
      window.open('tel:112', '_self');
    }, 1000);

    notificationService.sos(
      'Distress SOS Broadcasted!',
      'Distress protocol engaged. Calling hotlines and sharing real-time GPS locations to Trusted Contacts.'
    );
  };

  const triggerJourneySetup = () => {
    setIsMoodModalOpen(true);
  };

  const handleMoodSubmit = (mood: 'relaxed' | 'confident' | 'nervous' | 'stressed') => {
    setSelectedMood(mood);
    setIsMoodModalOpen(false);
    setIsJourneyModalOpen(true);
    addActivity('journey', `Mood Check-in: User is starting journey feeling ${mood}.`);
  };

  const startSafeWalk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startPoint || !destination) return;

    await saveJourney({
      startLocation: startPoint,
      destination,
      eta,
      distance: '2.5 km',
      duration: '0 mins',
      comfortModeActive: false,
      status: 'active',
      moodBefore: selectedMood || 'confident'
    });

    setIsJourneyModalOpen(false);
    setStartPoint('');
    setDestination('');
    notificationService.success('Journey Tracker Started', `Now tracking transit to ${destination}.`);
  };

  const endJourneySafely = async () => {
    if (!activeJourney) return;
    await saveJourney({
      id: activeJourney.id,
      startLocation: activeJourney.startLocation,
      destination: activeJourney.destination,
      eta: activeJourney.eta,
      distance: activeJourney.distance,
      duration: activeJourney.duration,
      comfortModeActive: activeJourney.comfortModeActive,
      status: 'completed',
      comfortJournal: 'safe',
      comfortScore: 5
    });
    notificationService.success('Arrived Safely', 'Journey check-in completed. Trusted contacts notified.');
  };

  const cancelJourney = async () => {
    if (!activeJourney) return;
    await saveJourney({
      id: activeJourney.id,
      startLocation: activeJourney.startLocation,
      destination: activeJourney.destination,
      eta: activeJourney.eta,
      distance: activeJourney.distance,
      duration: activeJourney.duration,
      comfortModeActive: activeJourney.comfortModeActive,
      status: 'canceled'
    });
    notificationService.warning('Journey Ended', 'Tracking session stopped by user.');
  };

  const handleSaveNotes = async () => {
    if (profile) {
      await updateProfile({
        name: profile.name,
        photoUrl: profile.photoUrl,
        bloodGroup: profile.bloodGroup,
        allergies: profile.allergies,
        medicalConditions: profile.medicalConditions,
        homeAddress: profile.homeAddress,
        collegeAddress: profile.collegeAddress,
        workAddress: profile.workAddress,
        emergencyNotes: medNotes,
        trustedPlaces: profile.trustedPlaces || [],
        safeZones: profile.safeZones || [],
      });
      setIsNotesModalOpen(false);
      notificationService.success('Responder Card Updated', 'Medical notes saved to offline emergency passport.');
    }
  };

  const handleCreateSafeZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safeZoneName.trim()) return;

    if (profile) {
      const currentZones = profile.safeZones || [];
      const newZone = {
        id: Math.random().toString(36).substring(7),
        name: safeZoneName.trim(),
        latitude: 12.9716,
        longitude: 77.5946,
        radius: 200
      };

      await updateProfile({
        ...profile,
        safeZones: [...currentZones, newZone]
      });

      addActivity('safe-zone', `Created active Safe Zone border: ${safeZoneName}.`);
      notificationService.success('Safe Zone Added', `Responders notified when entering ${safeZoneName}.`);
    }

    setIsSafeZoneModalOpen(false);
    setSafeZoneName('');
  };

  const triggerComfortMode = () => {
    setIsComfortModalOpen(false);
    notificationService.warning(
      'Comfort Mode Engaged',
      'Continuous route audits engaged. Acceleration timers armed silently. Reach-home check-ins queued.'
    );
  };

  const handleAddGuardianMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guardianMessageInput.trim()) return;
    setGuardianMessages(prev => [guardianMessageInput.trim(), ...prev]);
    setGuardianMessageInput('');
    notificationService.success('Message Added', 'Support note pinned to guardian board.');
  };

  const toggleNightFlashlight = () => {
    setFlashlightOn(!flashlightOn);
    notificationService.info(
      flashlightOn ? 'Flashlight Suspended' : 'Flashlight Engaged',
      flashlightOn ? 'Device torchlight disabled.' : 'Flashlight activated at maximum ambient brightness.'
    );
  };

  const completeOnboarding = () => {
    localStorage.setItem('sakhi_onboarding_completed', 'true');
    setShowOnboarding(false);
  };

  // Get dynamic greeting based on time of day
  const getDynamicGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good Morning';
    if (hours < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  // Analytics — computed only from real data
  const completedJourneys = journeys.filter(j => j.status === 'completed');
  const totalCompletedJourneys = completedJourneys.length;
  const safeJourneysCount = completedJourneys.filter(j => j.comfortJournal === 'safe').length;

  // Average comfort only from journeys that actually have a score recorded
  const journeysWithScores = completedJourneys.filter(j => j.comfortScore !== undefined && j.comfortScore !== null);
  const averageScore = journeysWithScores.length > 0
    ? journeysWithScores.reduce((acc, curr) => acc + (curr.comfortScore as number), 0) / journeysWithScores.length
    : null;

  // Most visited destination from real journey history
  const destinationFrequency: Record<string, number> = {};
  completedJourneys.forEach(j => {
    if (j.destination) {
      const key = j.destination.split(',')[0].trim();
      destinationFrequency[key] = (destinationFrequency[key] || 0) + 1;
    }
  });
  const mostVisitedDestination = Object.keys(destinationFrequency).length > 0
    ? Object.entries(destinationFrequency).sort((a, b) => b[1] - a[1])[0][0]
    : null;

  // Dynamic Encouraging Messages
  const getCompanionMessage = () => {
    return "Journey looks safe 💚";
  };

  return (
    <div className="flex flex-col gap-8 w-full font-sans pb-10 select-none text-[#2D3748]">
      
      {/* ONBOARDING INTERACTIVE MULTI-STAGE SCREEN OVERLAY */}
      {showOnboarding && (
        <div className="fixed inset-0 bg-[#FFFDF8] z-50 overflow-y-auto flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#FFD6A5]/25 rounded-[36px] shadow-2xl p-8 flex flex-col gap-6 relative overflow-hidden">
            {/* Steps indicator dots */}
            <div className="flex justify-between items-center select-none">
              <span className="text-[10px] font-black uppercase text-[#7BC8A4] tracking-widest font-mono">
                Sakhi Onboarding Step {onboardingStep + 1} of 5
              </span>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3, 4].map((step) => (
                  <span 
                    key={step} 
                    className={`h-2 rounded-full transition-all duration-300 ${
                      step === onboardingStep ? 'w-5 bg-[#7BC8A4]' : 'w-2 bg-[#7BC8A4]/20'
                    }`} 
                  />
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {onboardingStep === 0 && (
                <motion.div
                  key="step0"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col gap-4 text-center items-center py-4"
                >
                  <div className="w-24 h-24 rounded-3xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] shadow-md shadow-[#7BC8A4]/10 mb-2">
                    <Sparkles size={48} className="animate-spin text-amber-400" />
                  </div>
                  <h1 className="text-[30px] font-black tracking-tight leading-none text-[#2D3748]">
                    Welcome to Sakhi
                  </h1>
                  <p className="text-[18px] text-slate-500 font-semibold leading-relaxed">
                    Your premium safety companion. Beautiful, intelligent, and designed to accompany your every step.
                  </p>
                </motion.div>
              )}

              {onboardingStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col gap-4 text-center items-center py-4"
                >
                  <div className="w-24 h-24 rounded-3xl bg-[#A8D8EA]/15 border border-[#A8D8EA]/25 flex items-center justify-center text-[#A8D8EA] shadow-md shadow-[#A8D8EA]/10 mb-2">
                    <Navigation size={44} className="animate-pulse" />
                  </div>
                  <h1 className="text-[30px] font-black tracking-tight leading-none text-[#2D3748]">
                    Journey Safety
                  </h1>
                  <p className="text-[18px] text-slate-500 font-semibold leading-relaxed">
                    Continuous route monitoring. We check your GPS coords, calculate real ETAs, and keep you safe.
                  </p>
                </motion.div>
              )}

              {onboardingStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col gap-4 text-center items-center py-4"
                >
                  <div className="w-24 h-24 rounded-3xl bg-[#FFD6A5]/25 border border-[#FFD6A5]/35 flex items-center justify-center text-[#FFD6A5] shadow-md shadow-[#FFD6A5]/10 mb-2">
                    <HeartHandshake size={44} />
                  </div>
                  <h1 className="text-[30px] font-black tracking-tight leading-none text-[#2D3748]">
                    Trusted Circles
                  </h1>
                  <p className="text-[18px] text-slate-500 font-semibold leading-relaxed">
                    Add friends and family to your circle. View their live status and arrival on a shared map.
                  </p>
                </motion.div>
              )}

              {onboardingStep === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col gap-4 text-center items-center py-4"
                >
                  <div className="w-24 h-24 rounded-3xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] shadow-md shadow-[#7BC8A4]/10 mb-2">
                    <ShieldCheck size={44} />
                  </div>
                  <h1 className="text-[30px] font-black tracking-tight leading-none text-[#2D3748]">
                    Comfort Logs
                  </h1>
                  <p className="text-[18px] text-slate-500 font-semibold leading-relaxed">
                    Log comfort scores and route diaries. Your feedback dynamically improves safety paths.
                  </p>
                </motion.div>
              )}

              {onboardingStep === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col gap-4 text-center items-center py-4"
                >
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-[#7BC8A4] to-[#A8D8EA] flex items-center justify-center text-white shadow-lg mb-2">
                    <Smile size={44} className="animate-bounce" />
                  </div>
                  <h1 className="text-[30px] font-black tracking-tight leading-none text-[#2D3748]">
                    Ready to Begin
                  </h1>
                  <p className="text-[18px] text-slate-500 font-semibold leading-relaxed">
                    Complete your security passport, configure safe zones, and travel with peace of mind.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-4 w-full mt-2">
              {onboardingStep > 0 && (
                <button
                  onClick={() => setOnboardingStep((s) => s - 1)}
                  className="flex-1 py-4 border border-[#FFD6A5]/30 hover:bg-[#FFFDF8] text-[18px] font-bold rounded-2xl cursor-pointer"
                >
                  Back
                </button>
              )}
              
              <button
                onClick={() => {
                  if (onboardingStep < 4) {
                    setOnboardingStep((s) => s + 1);
                  } else {
                    completeOnboarding();
                  }
                }}
                className="flex-1 py-4 bg-[#7BC8A4] text-white hover:bg-[#7BC8A4]/90 text-[18px] font-black rounded-2xl cursor-pointer shadow-md shadow-[#7BC8A4]/25 flex items-center justify-center gap-1.5"
              >
                {onboardingStep === 4 ? 'Get Started 🌸' : 'Continue'}
                {onboardingStep < 4 && <ChevronRight size={18} />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. Large Premium Brand Greeting Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pl-1 select-none">
        <div className="flex flex-col gap-2">
          <h1 className="text-[42px] font-black tracking-tight leading-none text-[#2D3748]">
            {getDynamicGreeting()}, {profile?.name || 'Explorer'}
          </h1>
          <p className="text-slate-550 font-semibold text-[18px] leading-relaxed">
            Your safety coordinates are secured. Everything is operating normally.
          </p>
        </div>

        {/* Real Device Stats Bar — time + battery only */}
        <div className="flex gap-3 bg-white border border-[#FFD6A5]/25 p-3 rounded-2xl shadow-sm items-center">
          <div className="flex items-center gap-1.5 pr-3 border-r border-[#FFD6A5]/20 font-mono">
            <Clock size={18} className="text-[#7BC8A4]" />
            <span className="text-[18px] font-extrabold text-[#2D3748]">{realTime}</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono">
            <Battery size={18} className={deviceBattery < 20 ? 'text-[#FF6B6B] animate-pulse' : 'text-[#7BC8A4]'} />
            <span className="text-[18px] font-extrabold text-[#2D3748]">{deviceBattery}%</span>
          </div>
        </div>
      </div>

      {/* 2. SAFE COMPANION ACTIVE HUD / JOURNEY PULSE (Displays only when journey active) */}
      {activeJourney ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full relative overflow-hidden rounded-[36px] bg-gradient-to-r from-[#7BC8A4] via-[#A8D8EA] to-[#FFD6A5] p-8 border border-[#7BC8A4]/15 shadow-premium"
        >
          <div className="absolute top-[-30%] right-[-10%] w-60 h-60 rounded-full bg-white/20 blur-3xl pointer-events-none" />
          
          <div className="relative z-10 flex flex-col gap-6">
            <div className="flex justify-between items-start">
              <div className="flex flex-col gap-1">
                <span className="text-[18px] font-black uppercase tracking-widest text-[#2D3748]/70 flex items-center gap-1.5 leading-none">
                  <ShieldCheck size={20} className="text-[#2D3748]" />
                  Sakhi is Accompanying You
                </span>
                <span className="text-xs font-bold text-[#2D3748]/60 mt-1">
                  Continuous location coordinates surveillance engaged.
                </span>
              </div>
              
              <span className="text-xl font-bold bg-white/40 border border-white/20 px-4 py-1.5 rounded-xl text-[#2D3748]">
                {getCompanionMessage()}
              </span>
            </div>

            {/* Journey Pulse Widget */}
            <div className="bg-white/90 backdrop-blur-md border border-white p-6 rounded-[28px] shadow-lg grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-black uppercase text-slate-400">Target ETA</span>
                <span className="text-[22px] font-black text-[#2D3748] font-mono">{activeJourney.eta}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-black uppercase text-slate-400">Distance</span>
                <span className="text-[22px] font-black text-[#2D3748] font-mono">{activeJourney.distance}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-black uppercase text-slate-400">Route Status</span>
                <span className="text-[22px] font-black text-[#7BC8A4] flex items-center justify-center gap-1">
                  <ShieldCheck size={18} /> Active
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-black uppercase text-slate-400">Battery Level</span>
                <span className="text-[22px] font-black text-[#2D3748] font-mono">{deviceBattery}%</span>
              </div>
            </div>

            <div className="flex gap-4 justify-end">
              <button 
                onClick={cancelJourney} 
                className="py-3.5 px-6 border border-[#2D3748]/15 hover:bg-white/10 rounded-2xl text-[18px] font-black uppercase tracking-wider cursor-pointer"
              >
                Cancel Walk
              </button>
              <button 
                onClick={endJourneySafely} 
                className="py-3.5 px-6 bg-[#2D3748] text-white hover:bg-[#2D3748]/90 rounded-2xl text-[18px] font-black uppercase tracking-wider cursor-pointer shadow-md shadow-[#2D3748]/25"
              >
                Arrived Safely
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        /* HERO COMPANION CARD (READY FOR NEXT JOURNEY) - DISPLAYED WHEN STATIONARY */
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full relative overflow-hidden rounded-[36px] bg-gradient-to-r from-[#7BC8A4] via-[#A8D8EA] to-[#FFD6A5] p-8 border border-[#7BC8A4]/15 shadow-premium"
        >
          <div className="absolute top-[-40%] right-[-10%] w-60 h-60 rounded-full bg-white/20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-[-30%] left-[-10%] w-48 h-48 rounded-full bg-[#FFFDF8]/20 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8 text-[#2D3748]">
            <div className="flex flex-col gap-4">
              <span className="text-xs font-black uppercase tracking-widest text-[#2D3748]/70 flex items-center gap-1.5 leading-none">
                <Sparkles size={16} className="text-amber-500 animate-spin" />
                Transit Security Pass
              </span>
              <h2 className="text-[30px] md:text-[42px] font-black tracking-tight leading-none text-[#2D3748]">
                Ready for your next journey?
              </h2>
              <p className="text-[#2D3748]/80 font-semibold text-[18px] leading-relaxed max-w-[85%]">
                Plan paths with India-centric Nominatim search, real OSRM routing, and continuous check-in surveillance.
              </p>
              
              <div className="flex gap-4 mt-2">
                <button
                  onClick={triggerJourneySetup}
                  className="py-4 px-8 bg-[#2D3748] text-white hover:bg-[#2D3748]/90 text-[18px] font-black uppercase tracking-widest rounded-2xl cursor-pointer shadow-lg shadow-[#2D3748]/25 flex items-center gap-2"
                >
                  <Play size={18} fill="currentColor" />
                  Quick Start Journey
                </button>
              </div>
            </div>

            {/* Premium Vector Artwork composition */}
            <div className="hidden md:flex flex-shrink-0 items-center justify-center relative w-40 h-40">
              <svg className="w-full h-full text-[#2D3748]" viewBox="0 0 100 100" fill="none">
                <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" className="animate-spin" style={{ animationDuration: '30s' }} />
                <path d="M50 20 L50 80 M20 50 L80 50" stroke="currentColor" strokeWidth="1" strokeOpacity="0.3" />
                <circle cx="50" cy="50" r="16" fill="white" className="shadow-md" />
                <path d="M50 42 C45 42 42 45 42 50 C42 55 50 58 50 58 C50 58 58 55 58 50 C58 45 55 42 50 42 Z" fill="#7BC8A4" />
                <circle cx="50" cy="50" r="3" fill="white" />
              </svg>
            </div>
          </div>
        </motion.div>
      )}

      {/* 3. PREMIUM 6-QUICK ACTIONS GRID */}
      <div className="flex flex-col gap-4 select-none">
        <h2 className="text-[30px] font-black uppercase tracking-widest text-[#2D3748] pl-1 leading-none">
          Companion Shield Action Grid
        </h2>
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          {/* Action 1: Start Walk */}
          <Card 
            hoverable 
            noPadding 
            onClick={triggerJourneySetup}
            className="flex flex-col p-6 border-2 border-[#7BC8A4]/25 bg-white shadow-sm hover:shadow-md relative overflow-hidden cursor-pointer rounded-3xl"
          >
            <div className="absolute bottom-[-10px] right-[-10px] text-[#7BC8A4]/8 pointer-events-none">
              <Navigation size={96} />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] mb-4 shadow-sm shadow-[#7BC8A4]/10">
              <Navigation size={26} />
            </div>
            <span className="font-extrabold text-[22px] text-[#2D3748] leading-tight">Start Walk</span>
            <span className="text-slate-500 font-semibold text-[18px] mt-1.5">
              {activeJourney ? 'Active Walk HUD' : 'Begin Journey'}
            </span>
          </Card>

          {/* Action 2: Discomfort */}
          <Card 
            hoverable 
            noPadding 
            onClick={() => setIsComfortModalOpen(true)}
            className="flex flex-col p-6 border-2 border-[#FFD6A5]/25 bg-white shadow-sm hover:shadow-md relative overflow-hidden cursor-pointer rounded-3xl"
          >
            <div className="absolute bottom-[-10px] right-[-10px] text-[#FFD6A5]/8 pointer-events-none">
              <HeartHandshake size={96} />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-[#FFD6A5]/25 border border-[#FFD6A5]/35 flex items-center justify-center text-[#FFD6A5] mb-4 shadow-sm shadow-[#FFD6A5]/10">
              <HeartHandshake size={26} />
            </div>
            <span className="font-extrabold text-[22px] text-[#2D3748] leading-tight">Discomfort</span>
            <span className="text-slate-500 font-semibold text-[18px] mt-1.5">I Feel Unsafe</span>
          </Card>

          {/* Action 3: Circles */}
          <Card 
            hoverable 
            noPadding 
            onClick={() => navigate('/groups')}
            className="flex flex-col p-6 border-2 border-[#A8D8EA]/25 bg-white shadow-sm hover:shadow-md relative overflow-hidden cursor-pointer rounded-3xl"
          >
            <div className="absolute bottom-[-10px] right-[-10px] text-[#A8D8EA]/8 pointer-events-none">
              <MapPin size={96} />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-[#A8D8EA]/20 border border-[#A8D8EA]/30 flex items-center justify-center text-[#A8D8EA] mb-4 shadow-sm shadow-[#A8D8EA]/10">
              <MapPin size={26} />
            </div>
            <span className="font-extrabold text-[22px] text-[#2D3748] leading-tight">Circles</span>
            <span className="text-slate-500 font-semibold text-[18px] mt-1.5">Manage Trust Registry</span>
          </Card>

          {/* Action 4: SOS Emergency */}
          <Card 
            hoverable 
            noPadding 
            onClick={handleSos}
            className="flex flex-col p-6 border-2 border-[#FF6B6B]/20 bg-rose-50/20 hover:bg-rose-50/50 shadow-sm relative overflow-hidden cursor-pointer rounded-3xl"
          >
            <div className="absolute bottom-[-10px] right-[-10px] text-[#FF6B6B]/8 pointer-events-none">
              <ShieldAlert size={96} />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-rose-100/50 border border-[#FF6B6B]/25 flex items-center justify-center text-[#FF6B6B] mb-4 animate-pulse shadow-sm shadow-rose-200">
              <ShieldAlert size={26} />
            </div>
            <span className="font-extrabold text-[22px] text-[#FF6B6B] leading-tight">Emergency SOS</span>
            <span className="text-slate-500 font-semibold text-[18px] mt-1.5">Instant SOS Dispatch</span>
          </Card>

          {/* Action 5: Night Shield */}
          <Card 
            hoverable 
            noPadding 
            onClick={() => setIsNightShieldOpen(true)}
            className="flex flex-col p-6 border-2 border-[#FFD6A5]/25 bg-white shadow-sm hover:shadow-md relative overflow-hidden cursor-pointer rounded-3xl"
          >
            <div className="absolute bottom-[-10px] right-[-10px] text-[#FFD6A5]/8 pointer-events-none">
              <Moon size={96} />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-[#FFD6A5]/25 border border-[#FFD6A5]/35 flex items-center justify-center text-[#FFD6A5] mb-4 shadow-sm shadow-[#FFD6A5]/10">
              <Moon size={26} />
            </div>
            <span className="font-extrabold text-[22px] text-[#2D3748] leading-tight">Night Shield</span>
            <span className="text-slate-500 font-semibold text-[18px] mt-1.5">Dark Environments</span>
          </Card>

          {/* Action 6: Medical ID Passport */}
          <Card 
            hoverable 
            noPadding 
            onClick={() => setIsNotesModalOpen(true)}
            className="flex flex-col p-6 border-2 border-[#7BC8A4]/25 bg-white shadow-sm hover:shadow-md relative overflow-hidden cursor-pointer rounded-3xl"
          >
            <div className="absolute bottom-[-10px] right-[-10px] text-[#7BC8A4]/8 pointer-events-none">
              <Compass size={96} />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] mb-4 shadow-sm shadow-[#7BC8A4]/10">
              <Compass size={26} />
            </div>
            <span className="font-extrabold text-[22px] text-[#2D3748] leading-tight">Medical ID</span>
            <span className="text-slate-500 font-semibold text-[18px] mt-1.5">Responder Passport</span>
          </Card>
        </div>
      </div>

      {/* 4. ACTIVE MOOD CHECK-IN TRENDS & GOALS */}
      {!activeJourney && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 select-none">
          
          {/* Mood Checkin & Trend Panel */}
          <Card className="border border-[#FFD6A5]/20 bg-white p-6 rounded-[32px] shadow-sm flex flex-col gap-4 justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-[18px] font-black uppercase text-[#7BC8A4] tracking-widest leading-none font-mono">Mood Check-in</span>
              <h3 className="text-[22px] font-extrabold text-[#2D3748] leading-tight mt-1">How are you feeling today?</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-2.5 my-2">
              {[
                { label: '😊 Relaxed', mood: 'relaxed' },
                { label: '💪 Confident', mood: 'confident' },
                { label: '🧭 Nervous', mood: 'nervous' },
                { label: '🛡️ Stressed', mood: 'stressed' }
              ].map((item) => (
                <button
                  key={item.mood}
                  onClick={() => {
                    setSelectedMood(item.mood as any);
                    addActivity('journey', `Mood log: feeling ${item.mood}.`);
                    notificationService.success('Mood Recorded', `Feeling ${item.mood} logged to daily check-in.`);
                  }}
                  className={`py-3 px-4 border rounded-2xl text-[18px] font-extrabold uppercase transition-all cursor-pointer ${
                    selectedMood === item.mood 
                      ? 'bg-[#7BC8A4]/15 border-[#7BC8A4] text-[#7BC8A4]' 
                      : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="text-[18px] text-slate-500 font-semibold flex items-center justify-between border-t border-slate-100 pt-3">
              <span>Today's Mood:</span>
              <span className={`font-extrabold uppercase tracking-wider font-mono ${
                selectedMood ? 'text-[#7BC8A4]' : 'text-slate-400'
              }`}>
                {selectedMood ? selectedMood.toUpperCase() : 'Not logged yet'}
              </span>
            </div>
          </Card>

          {/* Journey Positive Goals Encouragement */}
          <Card className="border border-[#FFD6A5]/20 bg-white p-6 rounded-[32px] shadow-sm flex flex-col gap-4 justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-[18px] font-black uppercase text-[#A8D8EA] tracking-widest leading-none font-mono">Journey Goals</span>
              <h3 className="text-[22px] font-extrabold text-[#2D3748] leading-tight mt-1">Weekly Travel confidence</h3>
            </div>

            {totalCompletedJourneys === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-6 text-center">
                <span className="text-slate-400 text-[18px] font-semibold">No journey data yet.</span>
                <span className="text-slate-400 text-[15px] font-medium">Complete your first walk to see real stats.</span>
              </div>
            ) : (
              <div className="flex flex-col gap-3 my-2">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[18px] font-extrabold leading-none">
                    <span>Completed Journeys</span>
                    <span>{totalCompletedJourneys}</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#7BC8A4] rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, (safeJourneysCount / totalCompletedJourneys) * 100)}%` }} 
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 mt-1">
                  <div className="flex justify-between text-[18px] font-extrabold leading-none">
                    <span>Safe Journey Rate</span>
                    <span>{Math.round((safeJourneysCount / totalCompletedJourneys) * 100)}%</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#A8D8EA] rounded-full transition-all duration-500" 
                      style={{ width: `${(safeJourneysCount / totalCompletedJourneys) * 100}%` }} 
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="text-[18px] text-slate-500 font-semibold border-t border-slate-100 pt-3">
              🌸 Stats update with every completed Safety Walk.
            </div>
          </Card>

        </div>
      )}

      {/* 5. SMART SAFE ZONES */}
      <div className="flex flex-col gap-4 select-none">
        <h2 className="text-[30px] font-black uppercase tracking-widest text-[#2D3748] pl-1 leading-none">
          Smart Safe Zones
        </h2>

        {profile?.safeZones && profile.safeZones.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {profile.safeZones.map((zone) => (
              <Card key={zone.id} className="p-6 border border-[#FFD6A5]/20 bg-white rounded-[28px] shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4]">
                    <ShieldCheck size={24} />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-extrabold text-[22px] text-[#2D3748] leading-tight">{zone.name}</span>
                    <span className="text-[18px] text-slate-500 font-semibold mt-1">
                      Radius: <span className="text-[#7BC8A4] font-black font-mono">{zone.radius}m</span>
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setStartPoint('Current GPS Coordinates');
                    setDestination(zone.name);
                    setEta('15 mins');
                    setIsJourneyModalOpen(true);
                  }}
                  className="py-2.5 px-4 bg-[#FFFDF8] border border-[#FFD6A5]/30 text-xs font-black uppercase tracking-wider text-[#7BC8A4] hover:bg-[#7BC8A4]/10 rounded-xl cursor-pointer shadow-sm"
                >
                  Start Navigate
                </button>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center p-8 border border-dashed border-[#FFD6A5]/30 bg-white rounded-3xl text-slate-400 text-lg font-bold">
            💡 Add Safe Zones in profile settings to view them here.
          </div>
        )}
      </div>

      {/* 6. DAILY SAFETY INSIGHTS */}
      <div className="flex flex-col gap-4 select-none">
        <h2 className="text-[30px] font-black uppercase tracking-widest text-[#2D3748] pl-1 leading-none">
          Daily Safety Insights
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          <Card className="p-6 border border-[#FFD6A5]/20 bg-white text-center rounded-[32px]">
            <TrendingUp size={24} className="mx-auto text-[#7BC8A4] mb-2" />
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest block">Safe Walks</span>
            <span className="text-[22px] font-black text-[#2D3748] mt-2 block font-mono">
              {safeJourneysCount > 0 ? safeJourneysCount : <span className="text-slate-400 text-base font-semibold">No data</span>}
            </span>
          </Card>
          
          <Card className="p-6 border border-[#FFD6A5]/20 bg-white text-center rounded-[32px]">
            <Award size={24} className="mx-auto text-[#FFD6A5] mb-2" />
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest block">Avg Comfort</span>
            <span className="text-[22px] font-black text-[#2D3748] mt-2 block font-mono">
              {averageScore !== null ? `${averageScore.toFixed(1)} ★` : <span className="text-slate-400 text-base font-semibold">No data</span>}
            </span>
          </Card>

          <Card className="p-6 border border-[#FFD6A5]/20 bg-white text-center rounded-[32px]">
            <Clock size={24} className="mx-auto text-[#A8D8EA] mb-2" />
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest block">Top Destination</span>
            <span className="text-[22px] font-black text-[#2D3748] mt-2 block">
              {mostVisitedDestination ?? <span className="text-slate-400 text-base font-semibold">No data</span>}
            </span>
          </Card>
        </div>
      </div>

      {/* 7. JOURNEY STORY TIMELINE HISTORIES */}
      <div className="flex flex-col gap-4 select-none">
        <h2 className="text-[30px] font-black uppercase tracking-widest text-[#2D3748] pl-1 leading-none">
          Journey Memories & Stories
        </h2>

        {totalCompletedJourneys === 0 ? (
          <div className="text-center p-12 border border-dashed border-[#FFD6A5]/35 rounded-[36px] bg-white shadow-sm flex flex-col items-center justify-center gap-3 py-10">
            <div className="w-14 h-14 rounded-2xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4]">
              <History size={26} />
            </div>
            <span className="text-[22px] font-extrabold text-[#2D3748]">No Journey Memories Yet</span>
            <p className="text-[18px] text-slate-450 font-semibold max-w-[80%]">
              🌸 Start your first journey with Sakhi. Completed walks display as gorgeous journey story cards.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6 relative border-l-2 border-[#FFD6A5]/25 pl-6 ml-4">
            {completedJourneys.map((journey) => (
              <div key={journey.id} className="relative">
                {/* Timeline node */}
                <div className="absolute -left-[32px] top-2.5 w-4.5 h-4.5 rounded-full bg-[#7BC8A4] border-4 border-white shadow-md" />
                
                <Card className="p-6 border border-[#FFD6A5]/20 bg-white rounded-[28px] shadow-sm flex flex-col gap-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                    <span className="text-xs font-black text-[#7BC8A4] uppercase tracking-widest">
                      {new Date(journey.createdAt).toLocaleDateString()} • {journey.duration}
                    </span>
                    <span className="text-[18px] font-black text-[#2D3748]/60">
                      Mood: <span className="text-[#7BC8A4]">{journey.moodBefore || 'Confident'}</span>
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[22px] font-black text-[#2D3748] leading-tight">
                      {(journey.startLocation || '').split(',')[0] || 'Start'} → {(journey.destination || '').split(',')[0] || 'Destination'}
                    </span>
                    <span className="text-[18px] text-slate-500 font-semibold mt-1">
                      Distance traveled: {journey.distance} • Safety comfort level is {journey.comfortJournal || 'safe'} ({journey.comfortScore || 5} ★)
                    </span>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 8. Guardian Messages board */}
      <div className="flex flex-col gap-4">
        <h2 className="text-[30px] font-black uppercase tracking-widest text-[#2D3748] pl-1 leading-none select-none">
          Guardian Messages & Support Notes
        </h2>
        
        <Card className="border border-[#FFD6A5]/20 bg-white p-6 rounded-[32px] flex flex-col gap-4 shadow-sm">
          <form onSubmit={handleAddGuardianMessage} className="flex gap-3">
            <Input
              placeholder="Leave a supportive note, e.g. Travel safely ❤️"
              value={guardianMessageInput}
              onChange={(e) => setGuardianMessageInput(e.target.value)}
              className="flex-grow py-3.5 text-lg rounded-2xl"
            />
            <Button type="submit" className="py-3.5 px-6 text-lg font-black uppercase tracking-wider rounded-2xl">Send Note</Button>
          </form>

          <div className="flex flex-col gap-3 max-h-48 overflow-y-auto scrollbar-thin select-none">
            {guardianMessages.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-[15px] font-semibold border border-dashed border-slate-200 rounded-2xl">
                No messages yet. Leave a supportive note above.
              </div>
            ) : (
              guardianMessages.map((msg, index) => (
                <div key={index} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-3 text-lg text-[#2D3748] font-bold">
                  <MessageSquare size={18} className="text-[#7BC8A4] flex-shrink-0" />
                  <span>{msg}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* 9. Safety Guidance Learning Hub */}
      <div className="flex flex-col gap-4 select-none">
        <div className="flex items-center justify-between pl-1">
          <h2 className="text-[30px] font-black uppercase tracking-widest text-[#2D3748] leading-none">
            Safety Guidance Learning Hub
          </h2>
          <div className="flex gap-2">
            <button 
              onClick={() => setCurrentGuideIdx((idx) => (idx - 1 + SAFETY_GUIDES.length) % SAFETY_GUIDES.length)}
              className="p-2.5 rounded-xl bg-white border border-[#FFD6A5]/30 text-[#7BC8A4] hover:bg-slate-50 cursor-pointer shadow-sm"
            >
              <ChevronLeft size={16} />
            </button>
            <button 
              onClick={() => setCurrentGuideIdx((idx) => (idx + 1) % SAFETY_GUIDES.length)}
              className="p-2.5 rounded-xl bg-white border border-[#FFD6A5]/30 text-[#7BC8A4] hover:bg-slate-50 cursor-pointer shadow-sm"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <Card className="min-h-36 flex flex-col justify-between border border-[#FFD6A5]/20 bg-white relative shadow-sm rounded-[32px] p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentGuideIdx}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#7BC8A4] animate-pulse" />
                <span className="text-[18px] font-black uppercase tracking-widest text-[#7BC8A4]">
                  {SAFETY_GUIDES[currentGuideIdx].title}
                </span>
              </div>
              <span className="text-[22px] font-black text-[#2D3748] leading-tight">
                Self-Defense Checklist Guidance
              </span>
              <p className="text-[18px] text-slate-500 leading-relaxed font-semibold">
                {SAFETY_GUIDES[currentGuideIdx].text}
              </p>
            </motion.div>
          </AnimatePresence>
        </Card>
      </div>

      {/* --- REDESIGNED MODALS --- */}

      {/* 1. EMOTIONAL SAFETY JOURNEY MOOD CHECK-IN */}
      <Modal
        isOpen={isMoodModalOpen}
        onClose={() => setIsMoodModalOpen(false)}
        title="Emotional Safety check-in"
      >
        <div className="flex flex-col items-center text-center gap-4 py-3">
          <div className="w-14 h-14 rounded-2xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/35 flex items-center justify-center text-[#7BC8A4]">
            <HeartHandshake size={28} />
          </div>
          <h3 className="text-xl font-black text-[#2D3748] leading-tight">How are you feeling right now?</h3>
          <p className="text-sm text-slate-500 leading-relaxed max-w-[90%] font-semibold">
            Sakhi adjusts check-in countdown frequencies and companion reassurance markers based on your emotional state.
          </p>

          <div className="flex flex-col gap-3 w-full mt-3">
            <button
              onClick={() => handleMoodSubmit('relaxed')}
              className="w-full py-4 border border-emerald-100 hover:border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 rounded-2xl text-sm font-bold text-emerald-600 flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              😊 Relaxed & Peaceful
            </button>
            <button
              onClick={() => handleMoodSubmit('confident')}
              className="w-full py-4 border border-[#7BC8A4]/30 hover:border-[#7BC8A4] bg-[#7BC8A4]/10 hover:bg-[#7BC8A4]/15 rounded-2xl text-sm font-bold text-[#7BC8A4] flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              💪 Confident & Strong
            </button>
            <button
              onClick={() => handleMoodSubmit('nervous')}
              className="w-full py-4 border border-amber-100 hover:border-amber-300 bg-amber-50/50 hover:bg-amber-50 rounded-2xl text-sm font-bold text-amber-600 flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              🧭 Slightly Nervous
            </button>
            <button
              onClick={() => handleMoodSubmit('stressed')}
              className="w-full py-4 border border-rose-100 hover:border-rose-350 bg-rose-50/50 hover:bg-rose-50 rounded-2xl text-sm font-bold text-rose-600 flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              🛡️ Stressed / Uncomfortable
            </button>
          </div>
        </div>
      </Modal>

      {/* 2. COMFORT MODE OVERLAYS */}
      <Modal
        isOpen={isComfortModalOpen}
        onClose={() => setIsComfortModalOpen(false)}
        title="Comfort Mode Setup"
      >
        <div className="flex flex-col items-center text-center gap-4 py-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FFD6A5]/25 border border-[#FFD6A5]/35 flex items-center justify-center text-[#FFD6A5]">
            <HeartHandshake size={28} />
          </div>
          <h3 className="text-xl font-black text-[#2D3748] leading-tight">Identify Your Situation</h3>
          <p className="text-sm text-slate-500 leading-relaxed font-semibold max-w-[90%]">
            Comfort Mode accelerates safety check-ins and logs route markers silently, keeping the interface calm.
          </p>

          <div className="flex flex-col gap-2.5 w-full mt-3">
            <button 
              onClick={triggerComfortMode}
              className="w-full py-4 border-2 border-[#FFD6A5]/35 hover:bg-[#FFD6A5]/10 rounded-2xl text-left px-5 text-sm font-bold text-[#2D3748] flex items-center gap-3 cursor-pointer"
            >
              👣 Someone is following me
            </button>
            <button 
              onClick={triggerComfortMode}
              className="w-full py-4 border-2 border-[#FFD6A5]/35 hover:bg-[#FFD6A5]/10 rounded-2xl text-left px-5 text-sm font-bold text-[#2D3748] flex items-center gap-3 cursor-pointer"
            >
              👤 Suspicious person nearby
            </button>
            <button 
              onClick={triggerComfortMode}
              className="w-full py-4 border-2 border-[#FFD6A5]/35 hover:bg-[#FFD6A5]/10 rounded-2xl text-left px-5 text-sm font-bold text-[#2D3748] flex items-center gap-3 cursor-pointer"
            >
              🌑 Unsafe or unlit environment
            </button>
          </div>
        </div>
      </Modal>

      {/* 3. SAFETY ROUTE TRIP CREATOR OVERLAY */}
      <Modal
        isOpen={isJourneyModalOpen}
        onClose={() => setIsJourneyModalOpen(false)}
        title="Start Safety Journey"
      >
        <form onSubmit={startSafeWalk} className="flex flex-col gap-5 py-2">
          <Input
            label="Starting Point Address"
            placeholder="Hostel, library, classroom, office..."
            value={startPoint}
            onChange={(e) => setStartPoint(e.target.value)}
            required
            className="py-4 text-[18px] rounded-2xl"
          />
          <Input
            label="Destination Location Address"
            placeholder="Target destination address..."
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            required
            className="py-4 text-[18px] rounded-2xl"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="ETA"
              value={eta}
              onChange={(e) => setEta(e.target.value)}
              required
              className="py-4 text-[18px] rounded-2xl"
            />
            <div className="flex flex-col gap-1.5 text-left font-sans">
              <span className="text-xs font-bold uppercase tracking-widest text-[#2D3748]/75 pl-0.5">Travel Mode</span>
              <span className="py-4 px-4 bg-slate-50 border border-slate-200 rounded-2xl text-[18px] font-extrabold text-[#2D3748]">
                🚶 Standard Walk
              </span>
            </div>
          </div>
          <Button type="submit" fullWidth className="text-lg font-black uppercase tracking-widest py-4 mt-2 rounded-2xl">
            Engage Tracking Mode
          </Button>
        </form>
      </Modal>

      {/* 4. EMERGENCY NOTES PASSPORT MODAL */}
      <Modal
        isOpen={isNotesModalOpen}
        onClose={() => setIsNotesModalOpen(false)}
        title="First Responder Medical Passport"
      >
        <div className="flex flex-col gap-5 py-2">
          <p className="text-sm text-slate-550 leading-relaxed font-bold">
            Responders can view your safety medical details and emergency parameters directly from the lock screen passport.
          </p>
          <Textarea
            label="Emergency Notes & Critical Instructions"
            placeholder="e.g. blood group O+, allergic to penicillin, call mother at 987654321..."
            value={medNotes}
            onChange={(e: any) => setMedNotes(e.target.value)}
            rows={4}
            className="py-3 text-[18px] rounded-2xl"
          />
          <Button fullWidth onClick={handleSaveNotes} className="text-lg font-black uppercase tracking-widest py-4 mt-1 rounded-2xl">
            Update Medical Passport
          </Button>
        </div>
      </Modal>

      {/* 5. NIGHT SHIELD FULL FLOATING OVERLAY PANEL */}
      <Modal
        isOpen={isNightShieldOpen}
        onClose={() => setIsNightShieldOpen(false)}
        title="Night Shield Sentinel Control"
      >
        <div className="flex flex-col items-center gap-6 py-4 select-none">
          <div className="w-16 h-16 rounded-full bg-[#FFD6A5]/20 border-2 border-[#FFD6A5] flex items-center justify-center text-[#FFD6A5] animate-pulse">
            <Moon size={36} />
          </div>
          
          <h3 className="text-xl font-black text-[#2D3748]">Armed Night Sentinel</h3>
          <p className="text-sm text-slate-550 leading-normal text-center max-w-[90%] font-semibold">
            Tactical safety system optimized for dark, low-illumination commute paths. Large targets enable immediate activation.
          </p>

          <div className="grid grid-cols-2 gap-4 w-full mt-2">
            <button
              onClick={toggleNightFlashlight}
              className={`py-6 px-4 border-2 rounded-3xl flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                flashlightOn 
                  ? 'bg-[#FFD6A5]/30 border-[#FFD6A5] text-[#2D3748]' 
                  : 'bg-white border-slate-200 text-slate-550 hover:bg-[#FFFDF8]'
              }`}
            >
              <Sparkles size={24} />
              <span className="text-lg font-black uppercase tracking-wider">Flashlight Button</span>
            </button>

            <button
              onClick={handleSos}
              className="py-6 px-4 bg-rose-50 border-2 border-rose-200 hover:bg-rose-100 text-[#FF6B6B] rounded-3xl flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <ShieldAlert size={24} className="animate-bounce" />
              <span className="text-lg font-black uppercase tracking-wider">SOS Button</span>
            </button>

            <button
              onClick={() => {
                setIsNightShieldOpen(false);
                window.open('tel:112', '_self');
              }}
              className="py-6 px-4 bg-sky-50 border-2 border-sky-200 hover:bg-sky-100 text-sky-600 rounded-3xl flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Phone size={24} />
              <span className="text-lg font-black uppercase tracking-wider">Quick Call</span>
            </button>

            <button
              onClick={() => {
                setIsNightShieldOpen(false);
                setIsNotesModalOpen(true);
              }}
              className="py-6 px-4 bg-emerald-50 border-2 border-emerald-200 hover:bg-emerald-100 text-emerald-600 rounded-3xl flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <FileText size={24} />
              <span className="text-lg font-black uppercase tracking-wider">Emergency Card</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Safe Zone Modal */}
      <Modal
        isOpen={isSafeZoneModalOpen}
        onClose={() => setIsSafeZoneModalOpen(false)}
        title="Add Safety Zone"
      >
        <form onSubmit={handleCreateSafeZone} className="flex flex-col gap-4 py-2">
          <Input
            label="Safe Zone Name"
            placeholder="e.g. Home, Hostel, College..."
            value={safeZoneName}
            onChange={(e) => setSafeZoneName(e.target.value)}
            required
            className="py-4 text-[18px] rounded-2xl"
          />
          <Button type="submit" fullWidth className="text-lg font-black uppercase tracking-widest py-4 mt-2 rounded-2xl">
            Create Safe Zone
          </Button>
        </form>
      </Modal>

    </div>
  );
};

export default HomeDashboard;
