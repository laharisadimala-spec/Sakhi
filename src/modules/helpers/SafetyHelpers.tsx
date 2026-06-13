import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  PhoneCall, 
  Camera, 
  Trash2, 
  PhoneOff, 
  Plus, 
  Copy, 
  Check, 
  Clock, 
  History,
  Car,
  X
} from 'lucide-react';
import { useSync } from '../../contexts/SyncContext';
import { notificationService } from '../../services/notifications';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';

// Mock deterrent safety texts
const EXIT_TEMPLATES = [
  { id: '1', title: 'Parent Escort', sender: 'Dad 🛡️', text: 'Hey, I am standing right outside the metro station exit gate waiting for you. Get off now.' },
  { id: '2', title: 'Active GPS Lock', sender: 'Safety Shield', text: 'GPS Lock Active: Your coordinates are actively broadcasted to National Guard and 3 primary contacts.' },
  { id: '3', title: 'Officer Deterrent', sender: 'Officer Verma', text: 'Active tracking ping received. Squad car dispatched to coordinate markers near terminal.' },
  { id: '4', title: 'Roommate Check', sender: 'Sister', text: 'I have the door unlocked and looking out from the balcony. You should be here in 2 mins.' }
];

export const SafetyHelpers: React.FC = () => {
  const { rides, saveRideSnapshot, deleteRideSnapshot } = useSync();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active Helper Sub-Tab
  const [activeTab, setActiveTab] = useState<'call' | 'exit' | 'snapshot'>('call');

  // --- Fake Call State ---
  const [callerName, setCallerName] = useState('Dad 🛡️');
  const [callerTemplate, setCallerTemplate] = useState<'Mom' | 'Dad' | 'Friend' | 'Sister' | 'Guardian' | 'Roommate'>('Dad');
  const [callDelay, setCallDelay] = useState(5); // seconds
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [callCountdown, setCallCountdown] = useState(5);
  const [incomingActive, setIncomingActive] = useState(false);
  const [callEstablished, setCallEstablished] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  // --- Safe Exit State ---
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [flashMessage, setFlashMessage] = useState<string | null>(null);

  // --- Ride Snapshot State ---
  const [driverName, setDriverName] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehiclePhoto, setVehiclePhoto] = useState('');
  const [savingRide, setSavingRide] = useState(false);
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState('');

  // Handle template switch for Caller Name
  const handleCallerTemplateChange = (val: 'Mom' | 'Dad' | 'Friend' | 'Sister' | 'Guardian' | 'Roommate') => {
    setCallerTemplate(val);
    if (val === 'Mom') setCallerName('Mom 💜');
    else if (val === 'Dad') setCallerName('Dad 🛡️');
    else if (val === 'Friend') setCallerName('Neha (Friend) 🌸');
    else if (val === 'Sister') setCallerName('Sister ❤️');
    else if (val === 'Guardian') setCallerName('Guardian Sentinel');
    else setCallerName('Roommate 🏡');
  };

  // Timer countdown hook for Fake Call
  useEffect(() => {
    let timer: any;
    if (isTimerRunning && callCountdown > 0) {
      timer = setTimeout(() => {
        setCallCountdown((c) => c - 1);
      }, 1000);
    } else if (isTimerRunning && callCountdown === 0) {
      setIsTimerRunning(false);
      setIncomingActive(true);
      if (navigator.vibrate) navigator.vibrate([500, 300, 500, 300, 500]);
    }
    return () => clearTimeout(timer);
  }, [isTimerRunning, callCountdown]);

  // Call duration elapsed timer
  useEffect(() => {
    let callTimer: any;
    if (callEstablished) {
      callTimer = setInterval(() => {
        setCallSeconds((s) => s + 1);
      }, 1000);
    } else {
      setCallSeconds(0);
    }
    return () => clearInterval(callTimer);
  }, [callEstablished]);

  const scheduleCall = () => {
    if (!callerName.trim()) {
      notificationService.error('Validation Error', 'Please enter a caller name.');
      return;
    }
    setCallCountdown(callDelay);
    setIsTimerRunning(true);
    notificationService.info('Escort Call Scheduled', `Incoming fake call scheduled in ${callDelay} seconds.`);
  };

  const copyExitMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    notificationService.success('Copy Successful', 'Deterrent text copied to clipboard.');
    setTimeout(() => setCopiedId(null), 3000);
  };

  const triggerPhotoSelect = () => {
    fileInputRef.current?.click();
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      notificationService.error('File Size Excess', 'Vehicles photo must be under 3MB.');
      return;
    }

    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        setVehiclePhoto(reader.result as string);
        notificationService.success('Photo Attached', 'Ride Snapshot photo loaded successfully.');
      };
    } catch (err) {
      notificationService.error('Acquisition Failed', 'Failed to load vehicle image.');
    }
  };

  const commitRideSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleNumber.trim()) {
      notificationService.error('Input Error', 'Please enter vehicle number plate.');
      return;
    }

    try {
      setSavingRide(true);
      await saveRideSnapshot({
        driverName: driverName.trim() || 'Not Specified',
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        photoUrl: vehiclePhoto || 'https://cdn-icons-png.flaticon.com/512/1161/1161388.png', 
      });

      // Reset
      setDriverName('');
      setVehicleNumber('');
      setVehiclePhoto('');
      notificationService.success('Ride Snapshot Saved', 'Vehicle and driver catalog recorded.');
    } catch (err) {
      notificationService.error('Save Failed', 'Failed to save Ride Snapshot.');
    } finally {
      setSavingRide(false);
    }
  };

  const formatCallDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col gap-6 w-full font-sans pb-10">
      
      {/* Visual Title Header */}
      <div className="flex flex-col gap-1 pl-1">
        <h1 className="text-2xl font-black tracking-tight text-[#2D3748] flex items-center gap-2">
          <PhoneCall className="text-[#7BC8A4]" size={24} />
          Safety Escort Toolkit
        </h1>
        <p className="text-slate-500 text-xs leading-relaxed font-semibold">
          Distraction triggers, mock deterrent logs, and Ride Evidence Snapshots.
        </p>
      </div>

      {/* Tabs Selector Navigation */}
      <div className="flex p-1.5 bg-slate-100 border border-slate-200 rounded-2xl gap-1 shadow-sm select-none">
        <button
          onClick={() => setActiveTab('call')}
          className={`flex-1 py-2.5 px-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
            activeTab === 'call' 
              ? 'bg-white text-[#7BC8A4] shadow-sm' 
              : 'text-slate-500 hover:text-[#7BC8A4]'
          }`}
        >
          Fake Call
        </button>

        <button
          onClick={() => setActiveTab('exit')}
          className={`flex-1 py-2.5 px-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
            activeTab === 'exit' 
              ? 'bg-white text-[#7BC8A4] shadow-sm' 
              : 'text-slate-500 hover:text-[#7BC8A4]'
          }`}
        >
          Safe Exit
        </button>

        <button
          onClick={() => setActiveTab('snapshot')}
          className={`flex-1 py-2.5 px-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
            activeTab === 'snapshot' 
              ? 'bg-white text-[#7BC8A4] shadow-sm' 
              : 'text-slate-500 hover:text-[#7BC8A4]'
          }`}
        >
          Ride Snap
        </button>
      </div>

      {/* TAB CONTENT 1: FAKE CALL SCHEDULER */}
      {activeTab === 'call' && (
        <Card className="border-[#FFD6A5]/20 bg-white flex flex-col gap-5 shadow-sm rounded-3xl">
          <Card.Header className="pb-2 mb-2 border-slate-100">
            <div className="flex items-center gap-2 text-[#7BC8A4] font-black text-xs uppercase tracking-wider leading-none select-none">
              <PhoneCall size={16} />
              Incoming Escort Dial Scheduler
            </div>
          </Card.Header>

          {isTimerRunning ? (
            <div className="text-center p-8 flex flex-col items-center gap-4 select-none">
              <Clock size={40} className="text-[#FFD6A5] animate-spin" />
              <h3 className="font-black text-[#2D3748]">Fake Call Pending...</h3>
              <p className="text-xs text-slate-500 leading-normal max-w-[80%] font-semibold">
                Incoming call from "{callerName}" will trigger in:
              </p>
              <div className="w-16 h-16 rounded-full bg-[#FFFDF8] border-2 border-[#7BC8A4]/30 flex items-center justify-center font-mono font-black text-xl text-[#7BC8A4] shadow-sm animate-pulse">
                {callCountdown}s
              </div>
              <Button size="sm" variant="outline" onClick={() => setIsTimerRunning(false)}>
                Cancel Scheduler
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Template selector pills */}
              <div className="flex flex-col gap-1.5 select-none">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-0.5">
                  Caller Template
                </span>
                <div className="grid grid-cols-3 gap-2 mt-1">
                  {(['Dad', 'Mom', 'Friend', 'Sister', 'Guardian', 'Roommate'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleCallerTemplateChange(t)}
                      className={`py-2.5 border rounded-xl font-black uppercase tracking-wider text-[9px] cursor-pointer transition-colors ${
                        callerTemplate === t 
                          ? 'bg-[#7BC8A4]/15 border-[#7BC8A4]/35 text-[#7BC8A4] shadow-sm' 
                          : 'bg-white border-slate-200 text-slate-500 hover:text-[#2D3748]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label="Caller Name"
                placeholder="e.g. Dad, Sister..."
                value={callerName}
                onChange={(e) => setCallerName(e.target.value)}
                disabled={callerTemplate !== 'Roommate' && callerTemplate !== 'Guardian'}
              />

              <div className="flex flex-col gap-1.5 select-none">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-0.5">
                  Delay Trigger Interval
                </label>
                <select
                  value={callDelay}
                  onChange={(e) => setCallDelay(Number(e.target.value))}
                  className="w-full bg-white border-2 border-[#FFD6A5]/25 focus:border-[#7BC8A4] rounded-2xl p-3.5 text-[#2D3748] text-sm transition-all outline-none cursor-pointer focus:ring-4 focus:ring-[#7BC8A4]/10 mt-1 font-semibold"
                >
                  <option value={0}>Immediate Dial</option>
                  <option value={5}>5 Seconds delay</option>
                  <option value={15}>15 Seconds delay</option>
                  <option value={30}>30 Seconds delay</option>
                  <option value={60}>1 Minute delay</option>
                </select>
              </div>

              <Button 
                fullWidth 
                leftIcon={<PhoneCall size={16} />}
                onClick={scheduleCall}
                className="mt-2 text-xs font-black uppercase tracking-widest"
              >
                Schedule Fake Call
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* TAB CONTENT 2: SAFE EXIT DETERRRENT TEXTS */}
      {activeTab === 'exit' && (
        <Card className="border-[#FFD6A5]/20 bg-white flex flex-col gap-4 shadow-sm rounded-3xl">
          <Card.Header className="pb-2 mb-2 border-slate-100">
            <div className="flex items-center gap-2 text-[#7BC8A4] font-black text-xs uppercase tracking-wider leading-none select-none">
              <Check size={16} />
              Deterrent Flash Message Copies
            </div>
          </Card.Header>

          <p className="text-xs text-slate-500 leading-normal font-semibold pl-0.5 select-none">
            Copy these simulated messages to clipboard to deter uncomfortable interactions, or flash them fullscreen to show bystanders.
          </p>

          <div className="flex flex-col gap-3 mt-1">
            {EXIT_TEMPLATES.map((item) => (
              <div 
                key={item.id} 
                className="p-4 border border-[#FFD6A5]/25 bg-[#FFFDF8] hover:bg-[#FFD6A5]/10 rounded-2xl flex flex-col gap-3.5 shadow-sm transition-all"
              >
                <div className="flex items-center justify-between select-none">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#7BC8A4]">
                    Sender: {item.sender}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => copyExitMessage(item.id, item.text)}
                      className="p-2 rounded-xl bg-white border border-[#FFD6A5]/30 text-slate-500 hover:text-[#7BC8A4] cursor-pointer shadow-sm"
                      title="Copy Message Text"
                    >
                      {copiedId === item.id ? <Check size={12} className="text-[#6BCB77]" /> : <Copy size={12} />}
                    </button>
                    <button
                      onClick={() => setFlashMessage(item.text)}
                      className="p-2 rounded-xl bg-white border border-[#FFD6A5]/30 text-slate-500 hover:text-[#7BC8A4] cursor-pointer shadow-sm text-[8px] font-black uppercase tracking-wider px-2.5"
                    >
                      Fullscreen Flash
                    </button>
                  </div>
                </div>
                
                <p className="text-xs text-slate-600 font-bold leading-relaxed pr-1 select-all font-mono">
                  "{item.text}"
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* TAB CONTENT 3: RIDE SNAPSHOT FILE RECORDS */}
      {activeTab === 'snapshot' && (
        <div className="flex flex-col gap-5">
          <Card className="border-[#FFD6A5]/20 bg-white flex flex-col gap-4 shadow-sm rounded-3xl">
            <Card.Header className="pb-2 border-slate-100">
              <div className="flex items-center gap-2 text-[#7BC8A4] font-black text-xs uppercase tracking-wider leading-none select-none">
                <Camera size={16} />
                Vehicle Snapshot Evidence
              </div>
            </Card.Header>

            <form onSubmit={commitRideSnapshot} className="flex flex-col gap-4">
              <Input
                label="Vehicle Registration Plate"
                placeholder="e.g. KA-03-HA-4567, DL-4C-1234"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                required
              />

              <Input
                label="Driver Full Name (Optional)"
                placeholder="e.g. Rajesh Kumar..."
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
              />

              <div className="flex flex-col gap-1.5 select-none">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-0.5">
                  Ride Image Attachment
                </label>
                
                {vehiclePhoto ? (
                  <div className="relative rounded-2xl overflow-hidden h-40 border border-[#FFD6A5] shadow">
                    <img src={vehiclePhoto} alt="Ride Snapshot Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setVehiclePhoto('')}
                      className="absolute top-2 right-2 p-2 rounded-xl bg-white border border-[#FFD6A5] text-slate-500 hover:text-rose-500 cursor-pointer shadow"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div 
                    onClick={triggerPhotoSelect}
                    className="h-40 border-2 border-dashed border-[#FFD6A5]/30 bg-[#FFFDF8] rounded-2xl flex flex-col items-center justify-center text-slate-450 hover:text-slate-655 cursor-pointer gap-2 transition-colors shadow-inner"
                  >
                    <Camera size={28} className="opacity-45 text-[#7BC8A4]" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-[9px]">Capture / Upload Vehicle Photo</span>
                  </div>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handlePhotoUpload} 
                  className="hidden" 
                  accept="image/*"
                />
              </div>

              <Button type="submit" fullWidth disabled={savingRide} leftIcon={<Plus size={16} />} className="text-xs font-black uppercase tracking-widest">
                {savingRide ? 'Saving...' : 'Commit Ride Snapshot'}
              </Button>
            </form>
          </Card>

          {/* Ride History Catalog */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1 flex items-center gap-1.5 leading-none select-none">
              <History size={14} />
              Ride Snapshot Catalog Timeline
            </h2>

            {rides.length === 0 ? (
              <div className="text-center p-8 border border-dashed border-[#FFD6A5]/30 rounded-3xl text-slate-400 text-xs bg-white shadow-sm">
                <Car className="mx-auto mb-2 opacity-35 text-[#7BC8A4]" size={28} />
                No vehicle snapshots logged. Track driver plate details above.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {rides.map((ride) => (
                  <Card 
                    key={ride.id}
                    noPadding 
                    className="flex items-center justify-between p-3.5 border-[#FFD6A5]/20 bg-white hover:bg-[#FFD6A5]/5 shadow-sm rounded-2xl"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      {ride.photoUrl ? (
                        <img 
                          src={ride.photoUrl} 
                          alt="Ride thumbnail" 
                          className="w-12 h-12 rounded-xl object-cover border border-[#FFD6A5]/30 cursor-pointer hover:opacity-85 flex-shrink-0"
                          onClick={() => {
                            setSelectedPhoto(ride.photoUrl);
                            setIsPhotoPreviewOpen(true);
                          }}
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-405 flex-shrink-0">
                          <Car size={18} />
                        </div>
                      )}

                      <div className="flex flex-col min-w-0 pr-2">
                        <span className="text-xs font-mono font-black text-[#2D3748] tracking-wider leading-tight uppercase select-all">
                          {ride.vehicleNumber}
                        </span>
                        
                        <div className="flex items-center gap-2 mt-1 leading-none">
                          <span className="text-[10px] text-slate-550 truncate font-semibold">
                            Driver: <span className="font-extrabold">{ride.driverName}</span>
                          </span>
                          <span className="w-1 h-1 rounded-full bg-slate-350" />
                          <span className="text-[8px] font-mono text-slate-400 leading-none pt-0.5 font-bold">
                            {new Date(ride.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => deleteRideSnapshot(ride.id)}
                      className="p-2.5 rounded-xl bg-rose-50 border border-rose-100 hover:bg-rose-100 text-rose-500 cursor-pointer transition-colors flex-shrink-0 shadow-sm"
                      title="Delete Ride Entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- Overlays & Dialogs --- */}

      {/* 1. Fake Call Ringing Screen Immersive Panel Overlay */}
      <AnimatePresence>
        {incomingActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-55 bg-gradient-to-tr from-[#FFFDF8] via-[#A8D8EA]/20 to-[#FFD6A5]/25 flex flex-col justify-between py-16 px-8 text-center text-[#2D3748] backdrop-blur-xl"
          >
            {/* Call State ring */}
            <div className="flex flex-col gap-2 items-center">
              <span className="text-[10px] uppercase tracking-widest text-[#7BC8A4] font-black animate-pulse flex items-center gap-1.5">
                <span className="flex h-2 w-2 rounded-full bg-[#7BC8A4] animate-ping" />
                Incoming Escort Dial
              </span>
              
              {/* Pulsing Concentric Ring Calling Photo */}
              <div className="relative flex items-center justify-center mt-12 mb-8">
                <span className="absolute animate-ping inline-flex h-24 w-24 rounded-full bg-[#7BC8A4]/15" />
                <span className="absolute animate-pulse inline-flex h-28 w-28 rounded-full bg-[#A8D8EA]/15" />
                <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center font-black text-4xl shadow-xl border-4 border-[#FFD6A5] text-[#7BC8A4] select-none z-10">
                  {callerName.charAt(0).toUpperCase()}
                </div>
              </div>

              <h2 className="text-3xl font-black tracking-tight text-[#2D3748] select-all">
                {callerName}
              </h2>
              
              {callEstablished ? (
                <span className="text-[#7BC8A4] text-xs font-black font-mono tracking-widest mt-1.5 animate-pulse uppercase leading-none py-1 px-3 bg-[#7BC8A4]/15 rounded-full border border-[#7BC8A4]/20">
                  Connected: {formatCallDuration(callSeconds)}
                </span>
              ) : (
                <span className="text-slate-500 text-xs font-extrabold animate-pulse mt-2 bg-slate-100 border border-slate-200 py-1 px-3 rounded-full uppercase tracking-wider">
                  Ringing...
                </span>
              )}
            </div>

            {/* Immersive buttons */}
            <div className="flex justify-around items-center w-full max-w-sm mx-auto select-none mt-10">
              <button
                onClick={() => {
                  setIncomingActive(false);
                  setCallEstablished(false);
                  notificationService.success('Fake Call Blocked', 'Simulated call declined.');
                }}
                className="w-16 h-16 rounded-full bg-[#FF6B6B] hover:bg-rose-600 active:scale-90 transition-all flex items-center justify-center text-white cursor-pointer shadow-lg border border-white/20"
                title="Decline Call"
              >
                <PhoneOff size={24} />
              </button>

              {!callEstablished && (
                <button
                  onClick={() => setCallEstablished(true)}
                  className="w-16 h-16 rounded-full bg-[#6BCB77] hover:bg-emerald-600 active:scale-90 transition-all flex items-center justify-center text-white cursor-pointer shadow-lg border border-white/20"
                  title="Accept Call"
                >
                  <PhoneCall size={24} />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Onscreen Deterrent Flash message Overlay */}
      <AnimatePresence>
        {flashMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFlashMessage(null)}
            className="fixed inset-0 z-55 bg-[#2D3748]/35 backdrop-blur-xl flex items-center justify-center p-6 cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="max-w-md w-full border-2 border-[#FFD6A5] bg-white p-8 rounded-3xl shadow-2xl relative overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#7BC8A4] to-[#A8D8EA]" />
              
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#7BC8A4]">
                  Flashing Active Deterrent
                </span>
                <button 
                  onClick={() => setFlashMessage(null)}
                  className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#2D3748] cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="p-5 bg-[#FFFDF8] border border-[#FFD6A5]/35 rounded-2xl text-lg font-black text-center text-[#2D3748] leading-relaxed font-mono select-all">
                "{flashMessage}"
              </div>
              <p className="text-[9px] text-slate-500 text-center leading-normal mt-4 uppercase font-bold tracking-widest">
                Flash this deterrent message on screen. Tap close to dismiss.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Evidentiary Ride Snapshot Photo Preview Dialog */}
      <Modal
        isOpen={isPhotoPreviewOpen}
        onClose={() => setIsPhotoPreviewOpen(false)}
        title="Vehicle Snapshot Evidence"
      >
        {selectedPhoto && (
          <div className="flex flex-col gap-4 items-center py-1">
            <div className="rounded-2xl overflow-hidden border border-[#FFD6A5] shadow max-w-full">
              <img src={selectedPhoto} alt="Snapshot evidence preview" className="max-w-full max-h-[50vh] object-contain" />
            </div>
            <p className="text-[9px] text-slate-500 leading-normal text-center uppercase tracking-widest font-mono font-bold">
              Secure Image File Asset (PWA cached offline)
            </p>
            <Button variant="secondary" fullWidth onClick={() => setIsPhotoPreviewOpen(false)}>
              Dismiss View
            </Button>
          </div>
        )}
      </Modal>

    </div>
  );
};

export default SafetyHelpers;
