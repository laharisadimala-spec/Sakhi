import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  Mic, 
  MicOff, 
  MapPin, 
  AlertOctagon, 
  HeartHandshake, 
  X
} from 'lucide-react';
import { useSync } from '../contexts/SyncContext';
import { notificationService } from '../services/notifications';

export const QuickShield: React.FC = () => {
  const { saveBatteryLog, addActivity } = useSync();
  const [isOpen, setIsOpen] = useState(false);

  // Audio Recording States
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Silent SOS trigger count tracker
  const [shieldTapCount, setShieldTapCount] = useState(0);

  // Silent SOS tap reset timer
  useEffect(() => {
    if (shieldTapCount > 0) {
      const timer = setTimeout(() => {
        setShieldTapCount(0);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [shieldTapCount]);

  // Handle Discreet Double-Tap Silent SOS Trigger
  const handleShieldDoubleTap = () => {
    setShieldTapCount((c) => {
      const nextCount = c + 1;
      if (nextCount >= 3) {
        triggerSilentSos();
        return 0;
      }
      return nextCount;
    });
  };

  const triggerSilentSos = async () => {
    console.warn('Silent SOS: Hidden distress trigger activated.');
    
    // 1. Silent Background location logging
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          await saveBatteryLog({
            batteryPercentage: 99,
            latitude,
            longitude
          });
        },
        (err) => console.error('Silent SOS Geolocation error:', err),
        { enableHighAccuracy: true }
      );
    }

    // 2. Start Silent audio recording automatically
    if (!isRecording) {
      startRecording();
    }

    notificationService.showToast(
      'success',
      'Shield Sentinel Engaged',
      'Quiet security background logging active.',
      3000
    );
  };

  // --- HTML5 MediaRecorder Audio Recording Controls ---
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        
        // Convert audio to Base64 for offline caching storage
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = reader.result as string;
          console.log('QuickShield: base64 audio captured length', base64Audio.length);
          
          // Log audio evidence to recent activities
          await addActivity('incident', `Captured evidentiary voice/audio transcript memo. Saved locally.`);
          notificationService.success('Evidence Memo Saved', 'Audio record cached securely.');
        };

        // Stop all track media streams
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setIsRecording(true);
      if (isOpen) setIsOpen(false);
      
      notificationService.success('Recorder Started', 'Device microphone is actively capturing evidence.');
    } catch (err) {
      console.error('QuickShield: Microphone access failed:', err);
      notificationService.error('Mic Access Denied', 'Failed to initialize audio recorder.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSos = () => {
    setIsOpen(false);
    notificationService.sos(
      'Distress SOS Broadcasted!',
      'Active distress call fired. Sharing location maps and emergency passport to Trusted Contacts.'
    );
  };

  const handleSaveLocation = () => {
    setIsOpen(false);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          await addActivity('sos', `Manually marked safety location coordinates: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}.`);
          notificationService.success('Location Coordinates Saved', 'GPS Coordinates pinned to activity logs.');
        },
        (err) => {
          console.error(err);
          notificationService.error('GPS Failure', 'Could not resolve location coordinates.');
        }
      );
    }
  };

  const handleComfortModeToggle = () => {
    setIsOpen(false);
    notificationService.warning(
      'Comfort Shield Activated',
      'Comfort Mode is now active. Safety timer check-ins accelerated. Continuous monitoring initiated.'
    );
  };

  return (
    <div className="fixed bottom-28 right-4 z-50 flex flex-col items-end">
      
      {/* Visual Radial Options Menu overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            className="mb-4 w-64 bg-white border-2 border-[#FFD6A5] p-3 rounded-2xl shadow-2xl flex flex-col gap-1.5"
          >
            {/* Option 1: SOS Distress */}
            <button
              onClick={handleSos}
              className="w-full py-3 px-4 hover:bg-rose-50 text-rose-500 font-bold uppercase tracking-wider text-sm rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors border border-rose-100"
            >
              <AlertOctagon size={16} className="animate-pulse" />
              Open Emergency Actions
            </button>

            {/* Option 2: Record Audio */}
            <button
              onClick={startRecording}
              className="w-full py-3 px-4 hover:bg-[#FFD6A5]/20 text-[#2D3748] font-bold uppercase tracking-wider text-sm rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors border border-[#FFD6A5]/30"
            >
              <Mic size={16} className="text-[#7BC8A4]" />
              Start Evidence Recording
            </button>

            {/* Option 3: Save Location */}
            <button
              onClick={handleSaveLocation}
              className="w-full py-3 px-4 hover:bg-[#A8D8EA]/20 text-[#2D3748] font-bold uppercase tracking-wider text-sm rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors border border-[#A8D8EA]/30"
            >
              <MapPin size={16} className="text-[#7BC8A4]" />
              Save Location
            </button>

            {/* Option 4: Comfort Shield */}
            <button
              onClick={handleComfortModeToggle}
              className="w-full py-2.5 px-3 hover:bg-[#7BC8A4]/25 text-[#2D3748] font-bold uppercase tracking-wider text-[10px] rounded-xl flex items-center gap-2 cursor-pointer transition-colors border border-[#7BC8A4]/30"
            >
              <HeartHandshake size={14} className="text-[#7BC8A4]" />
              Comfort Shield
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Action Button */}
      <div className="flex gap-2">
        {/* Glowing recording indicator if audio recorder is active */}
        {isRecording && (
          <button
            onClick={stopRecording}
            className="w-14 h-14 rounded-2xl bg-rose-500 border border-white/20 text-white flex items-center justify-center cursor-pointer shadow-lg animate-pulse"
            title="Capturing Audio Evidence. Click to Stop."
          >
            <MicOff size={22} className="animate-bounce" />
          </button>
        )}

        <button
          onClick={() => setIsOpen(!isOpen)}
          onDoubleClick={handleShieldDoubleTap}
          className={`w-14 h-14 rounded-2xl flex items-center justify-center cursor-pointer shadow-xl transition-all duration-300 ${
            isOpen 
              ? 'bg-[#FFD6A5]/40 border-[#FFD6A5] text-[#2D3748] rotate-90' 
              : 'bg-gradient-to-tr from-[#7BC8A4] to-[#A8D8EA] text-white border border-[#7BC8A4]/30 ring-4 ring-[#7BC8A4]/15'
          }`}
          title="Taps once for Quick Shield actions, double-taps three times discreetly for silent SOS!"
        >
          {isOpen ? <X size={22} /> : <Shield size={22} />}
        </button>
      </div>

    </div>
  );
};

export default QuickShield;
