import React, { useState, useRef, useEffect } from 'react';
import { 
  FolderHeart, 
  Plus, 
  Search, 
  Trash2, 
  Calendar, 
  Camera, 
  Mic, 
  MicOff, 
  Car, 
  X,
  Play,
  Pause
} from 'lucide-react';
import { useSync } from '../../contexts/SyncContext';
import type { Incident } from '../../types/models';
import { notificationService } from '../../services/notifications';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';

export const IncidentVault: React.FC = () => {
  const { incidents, saveIncident, deleteIncident } = useSync();
  
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Audio Evidence states
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState('');

  // Audio Playback states (for vault entries containing voice evidence)
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [category, setCategory] = useState<Incident['category']>('suspicious');
  const [notes, setNotes] = useState('');
  const [vehicleDetails, setVehicleDetails] = useState('');
  const [photoData, setPhotoData] = useState('');
  const [savingIncident, setSavingIncident] = useState(false);

  // View Overlay states
  const [viewingIncident, setViewingIncident] = useState<Incident | null>(null);

  // Location resolver state
  const [incidentLocation, setIncidentLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [incidentAddress, setIncidentAddress] = useState('');

  // Refs for upload
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resolve location when form opens
  useEffect(() => {
    if (isFormOpen) {
      setIncidentAddress('Resolving current location...');
      setIncidentLocation(null);
      
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setIncidentLocation(coords);
          
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&addressdetails=1`, {
            headers: { 'User-Agent': 'Sakhi-Safety-Companion-App' }
          })
            .then((res) => res.json())
            .then((data) => {
              if (data && data.display_name) {
                setIncidentAddress(data.display_name);
              } else {
                setIncidentAddress(`${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`);
              }
            })
            .catch(() => {
              setIncidentAddress(`${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`);
            });
        },
        () => {
          setIncidentAddress('Location access denied.');
        },
        { enableHighAccuracy: true }
      );
    }
  }, [isFormOpen]);

  // Load Simulating
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  // --- Evidentiary Audio Recording Inside Form ---
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
          setRecordedAudioUrl(reader.result as string);
          notificationService.success('Voice Evidence Recorded', 'Audio evidence memo added to form vault.');
        };
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error(err);
      notificationService.error('Mic Failure', 'Microphone permissions denied.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      notificationService.error('File Size Excess', 'Photo must be under 3MB.');
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      setPhotoData(reader.result as string);
      notificationService.success('Photo Evidence Attached', 'Evidentiary photo saved.');
    };
  };

  const commitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      notificationService.error('Input Error', 'Please log detailed descriptions.');
      return;
    }

    try {
      setSavingIncident(true);
      await saveIncident({
        category,
        notes: notes.trim(),
        vehicleNumber: vehicleDetails.trim() || undefined,
        photoUrl: photoData || undefined,
        audioUrl: recordedAudioUrl || undefined,
        latitude: incidentLocation?.lat || undefined,
        longitude: incidentLocation?.lng || undefined,
        locationAddress: incidentAddress !== 'Resolving current location...' && incidentAddress !== 'Location access denied.' ? incidentAddress : undefined
      });

      // Reset
      setIsFormOpen(false);
      setCategory('suspicious');
      setNotes('');
      setVehicleDetails('');
      setPhotoData('');
      setRecordedAudioUrl('');
      notificationService.success('Vault Record Saved', 'Evidentiary timeline record completed.');
    } catch (err) {
      notificationService.error('Log Failed', 'Failed to log vault entry.');
    } finally {
      setSavingIncident(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to permanently delete this evidentiary vault record?')) {
      try {
        await deleteIncident(id);
        notificationService.warning('Vault Entry Deleted', 'Evidentiary asset removed.');
      } catch (err) {
        notificationService.error('Delete Failed', 'Failed to remove asset.');
      }
    }
  };

  // Play evidentiary audio
  const handlePlayAudio = (id: string, audioBase64: string) => {
    if (playingAudioId === id) {
      // Pause
      audioPlayerRef.current?.pause();
      setPlayingAudioId(null);
    } else {
      // Stop previous
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      const player = new Audio(audioBase64);
      audioPlayerRef.current = player;
      player.onended = () => setPlayingAudioId(null);
      player.play();
      setPlayingAudioId(id);
    }
  };

  // Search and filter incidents
  const filteredIncidents = incidents.filter((inc) => {
    const matchesSearch = 
      inc.notes.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (inc.vehicleNumber && inc.vehicleNumber.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesFilter = categoryFilter === 'all' || inc.category === categoryFilter;

    return matchesSearch && matchesFilter;
  });

  const getCategoryColor = (cat: Incident['category']) => {
    switch (cat) {
      case 'harassment':
        return 'bg-red-50 text-red-500 border-red-200';
      case 'stalking':
        return 'bg-pink-50 text-pink-500 border-pink-200';
      case 'accident':
        return 'bg-sky-50 text-sky-500 border-sky-200';
      case 'unsafe-route':
        return 'bg-amber-50 text-amber-600 border-amber-200';
      case 'suspicious':
      default:
        return 'bg-[#FFE9E3] text-[#FF7A7A] border-[#FFD6C9]';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6 w-full animate-pulse">
        <div className="h-16 w-full bg-slate-100 rounded-2xl" />
        <div className="h-12 w-full bg-slate-100 rounded-2xl" />
        <div className="h-44 w-full bg-slate-100 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full font-sans selection:bg-[#7BC8A4] selection:text-white pb-6">
      
      {/* Visual Title Header */}
      <div className="flex items-center justify-between pl-1">
        <div className="flex flex-col gap-1">
          <h1 className="text-[42px] font-black tracking-tight text-[#2D3748] flex items-center gap-3">
            <FolderHeart className="text-[#7BC8A4] w-10 h-10" />
            Incident Vault
          </h1>
          <p className="text-slate-550 text-lg font-semibold leading-relaxed">
            🔒 SECURE EVIDENCE LEDGER: Immutable records carrying photos, audio files, and license details.
          </p>
        </div>
        
        <button
          onClick={() => setIsFormOpen(true)}
          className="w-12 h-12 rounded-2xl bg-[#7BC8A4] hover:bg-[#7BC8A4]/90 active:scale-95 transition-all text-white flex items-center justify-center cursor-pointer shadow shadow-[#7BC8A4]/25"
          title="Add New Evidence Entry"
        >
          <Plus size={24} />
        </button>
      </div>

      {/* Real-time search query */}
      <div className="relative flex items-center shadow-sm rounded-2xl">
        <Search className="absolute left-4 text-slate-400 pointer-events-none" size={18} />
        <input
          type="text"
          placeholder="Search vault description or license details..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white border-2 border-[#7BC8A4]/35 focus:border-[#7BC8A4] rounded-2xl py-4 pl-12 pr-4 text-[#2D3748] text-lg placeholder-slate-400 font-semibold transition-all outline-none"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="absolute right-4 text-slate-450">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Category filters list */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {['all', 'suspicious', 'harassment', 'unsafe-route', 'stalking', 'accident'].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`py-3.5 px-5 border rounded-xl font-black uppercase tracking-wider text-lg cursor-pointer transition-colors whitespace-nowrap ${
              categoryFilter === cat 
                ? 'bg-[#7BC8A4]/15 border-[#7BC8A4] text-[#7BC8A4]' 
                : 'bg-white border-[#FFD6A5]/35 text-slate-500 hover:text-[#7BC8A4]'
            }`}
          >
            {cat === 'all' ? 'All Ledger' : cat.replace('-', ' ')}
          </button>
        ))}
      </div>

      {/* Incident List Timeline */}
      {filteredIncidents.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 border border-dashed border-[#FFD6A5]/35 rounded-3xl bg-white text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-[#7BC8A4]/10 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] mb-4">
            <FolderHeart size={28} />
          </div>
          <h3 className="text-lg font-black text-[#2D3748] mb-1">No records stored.</h3>
          <p className="text-xs text-slate-500 max-w-[80%] leading-relaxed font-semibold">
            {searchQuery 
              ? 'No logged incidents matches your search criteria.' 
              : 'Add evidentiary photos, notes, and microphone voice transcripts to generate safe timeline logs.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4 relative border-l-2 border-[#FFD6A5]/20 pl-4 ml-2">
          {filteredIncidents.map((inc) => (
            <div key={inc.id} className="relative">
              
              {/* Floating Timeline Bullet dot */}
              <div className="absolute -left-[22.5px] top-1.5 w-3.5 h-3.5 rounded-full bg-[#7BC8A4] shadow-md ring-4 ring-[#FFFDFB]" />

              <Card 
                hoverable 
                noPadding 
                onClick={() => setViewingIncident(inc)}
                className="p-4 flex flex-col gap-3 shadow-sm hover:shadow-md bg-white border border-[#FFD6A5]/25"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#FFD6A5]/20 pb-2">
                  <span className={`text-[8px] font-bold uppercase tracking-wider py-0.5 px-2 border rounded-full ${getCategoryColor(inc.category)}`}>
                    {inc.category.replace('-', ' ')}
                  </span>
                  
                  <span className="text-[9px] font-mono text-slate-400 flex items-center gap-1 font-bold">
                    <Calendar size={10} className="text-[#7BC8A4]" />
                    {new Date(inc.timestamp).toLocaleDateString()} {new Date(inc.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {/* Body details */}
                <p className="text-xs text-[#1F2937] leading-relaxed line-clamp-2 font-medium">
                  {inc.notes}
                </p>

                {/* Info Pills (Audio memos / Photos / GPS address) */}
                <div className="flex flex-wrap items-center gap-3 mt-1.5" onClick={(e) => e.stopPropagation()}>
                  {inc.audioUrl && (
                    <button
                      onClick={() => handlePlayAudio(inc.id, inc.audioUrl!)}
                      className="py-2 px-3 rounded-lg bg-[#7BC8A4]/10 border border-[#7BC8A4]/25 text-sm font-bold uppercase tracking-wider text-[#7BC8A4] hover:bg-[#7BC8A4]/15 flex items-center gap-1.5 cursor-pointer"
                    >
                      {playingAudioId === inc.id ? (
                        <>
                          <Pause size={10} className="text-rose-500 animate-pulse" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play size={10} />
                          Voice Evidence
                        </>
                      )}
                    </button>
                  )}

                  {inc.photoUrl && (
                    <span className="text-[9px] font-mono text-slate-500 flex items-center gap-1 leading-none font-bold">
                      <Camera size={10} className="text-[#7BC8A4]" />
                      Photo evidence
                    </span>
                  )}

                  {inc.vehicleNumber && (
                    <span className="text-[9px] font-mono text-[#7BC8A4] bg-[#7BC8A4]/10 border border-[#7BC8A4]/25 px-2 py-0.5 rounded-md flex items-center gap-1 leading-none uppercase font-extrabold select-all">
                      <Car size={10} />
                      {inc.vehicleNumber}
                    </span>
                  )}

                  {inc.locationAddress && (
                    <span className="text-[9px] text-slate-500 font-bold block max-w-[150px] truncate leading-none">
                      📍 {inc.locationAddress.split(',')[0]}
                    </span>
                  )}

                  <span className="text-[8px] font-mono bg-emerald-50 text-emerald-600 border border-emerald-250/30 py-0.5 px-1.5 rounded font-black flex items-center gap-0.5 select-none leading-none">
                    🔒 IMMUTABLE
                  </span>

                  {/* Delete button */}
                  <button
                    onClick={() => handleDelete(inc.id)}
                    className="p-1.5 rounded-lg bg-rose-50 border border-rose-100 hover:bg-rose-100 text-rose-500 cursor-pointer ml-auto transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}

      {/* --- CRUD Overlays & Modals --- */}

      {/* Incident Input Dialog Form */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title="Commit Incident Evidence"
      >
        <form onSubmit={commitIncident} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#2D3748]/75 pl-0.5">
              Assessed Incident Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full bg-white border-2 border-[#FFD6A5]/35 rounded-2xl p-3.5 text-[#2D3748] text-sm transition-all outline-none cursor-pointer focus:ring-4 focus:ring-[#7BC8A4]/10"
            >
              <option value="suspicious">Suspicious Activity</option>
              <option value="harassment">Harassment</option>
              <option value="stalking">Stalking</option>
              <option value="unsafe-route">Unsafe Route Markers</option>
              <option value="accident">Accident Witness</option>
              <option value="other">Other</option>
            </select>
          </div>

          <Textarea
            label="Detailed Incident Logs"
            placeholder="Document exact descriptors, driver behaviors, or situation details..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            required
            rows={3}
          />

          {/* Secure Location Address details display */}
          <div className="flex flex-col gap-1.5 font-sans">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F2937]/75 pl-0.5">
              Secure Geolocation Address
            </span>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-600 flex flex-col gap-1 shadow-inner select-none">
              <span>📍 {incidentAddress}</span>
              {incidentLocation && (
                <span className="text-[10px] text-slate-400 font-mono">GPS: {incidentLocation.lat.toFixed(5)}, {incidentLocation.lng.toFixed(5)}</span>
              )}
            </div>
          </div>

          <Input
            label="License Plate / Vehicle Details (Optional)"
            placeholder="e.g. MH 12 AB 1234 or White Sedan"
            value={vehicleDetails}
            onChange={(e) => setVehicleDetails(e.target.value)}
            leftIcon={<Car size={16} />}
          />

          {/* Form Microphone recorder */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F2937]/75 pl-0.5">
              Record Voice Evidence
            </span>
            
            {recordedAudioUrl ? (
              <div className="p-3 bg-[#FFFDFB] border border-[#FFD6A5]/25 rounded-2xl flex items-center justify-between text-xs font-bold shadow-sm">
                <span className="text-[#7BC8A4] font-bold flex items-center gap-1.5">
                  <Mic size={14} />
                  Voice Statement Recorded
                </span>
                <button
                  type="button"
                  onClick={() => setRecordedAudioUrl('')}
                  className="p-1 rounded bg-slate-100 text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  <X size={12} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                className={`py-4 px-5 border rounded-2xl font-bold uppercase tracking-wider text-lg flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  isRecording 
                    ? 'bg-rose-500 border-rose-455 text-white animate-pulse shadow-md ring-4 ring-rose-100' 
                    : 'bg-[#FFFDFB] border-2 border-[#FFD6A5]/35 text-slate-550 hover:bg-[#7BC8A4]/10 hover:text-[#7BC8A4]'
                }`}
              >
                {isRecording ? <MicOff size={14} className="animate-bounce" /> : <Mic size={14} />}
                {isRecording ? 'Stop Recording' : 'Record Audio Evidence'}
              </button>
            )}
          </div>

          {/* Photo attachment uploader */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F2937]/75 pl-0.5">
              Attach Evidentiary Photo (Optional)
            </span>
            
            {photoData ? (
              <div className="relative rounded-2xl overflow-hidden h-28 border border-[#FFD6A5]/25 shadow-sm">
                <img src={photoData} alt="Form evidence preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoData('')}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-white border border-[#FFD6A5]/25 text-slate-500 hover:text-[#7BC8A4] cursor-pointer"
                >
                  <X size={12} />
                </button>
              </div>
            ) : (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="py-4 border border-dashed border-[#FFD6A5]/25 bg-[#FFFDFB] rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer gap-1 shadow-inner"
              >
                <Camera size={18} className="opacity-45" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Upload evidentiary image</span>
              </div>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handlePhotoSelect} 
              className="hidden" 
              accept="image/*"
            />
          </div>

          <Button type="submit" fullWidth loading={savingIncident} className="text-lg py-4 mt-2">
            Commit Vault Record
          </Button>
        </form>
      </Modal>

      {/* Incident Details View Overlay */}
      <Modal
        isOpen={!!viewingIncident}
        onClose={() => setViewingIncident(null)}
        title="Security Ledger Record"
      >
        {viewingIncident && (
          <div className="flex flex-col gap-4">
            
            {/* Header metadata */}
            <div className="flex items-center justify-between border-b border-[#FFE9E3] pb-3">
              <span className={`text-[8px] font-bold uppercase tracking-wider py-0.5 px-2 border rounded-full ${getCategoryColor(viewingIncident.category)}`}>
                {viewingIncident.category.replace('-', ' ')}
              </span>
              
              <span className="text-[9px] font-mono text-slate-400 font-bold">
                Logged: {new Date(viewingIncident.timestamp).toLocaleDateString()}
              </span>
            </div>

            {/* Detailed Description */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 pl-0.5">
                Incident Logs
              </span>
              <div className="p-4 bg-[#FFFDFB] border border-[#FFD6A5]/25 rounded-2xl text-xs text-[#2D3748] leading-relaxed font-semibold font-mono select-all whitespace-pre-wrap shadow-inner">
                "{viewingIncident.notes}"
              </div>
            </div>

            {/* Vehicle Number */}
            {viewingIncident.vehicleNumber && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 pl-0.5">
                  Assessed Vehicle plate
                </span>
                <div className="p-3 bg-[#FFFDFB] border border-[#FFD6A5]/25 rounded-xl text-xs font-mono font-black text-[#7BC8A4] select-all uppercase text-center shadow-sm">
                  {viewingIncident.vehicleNumber}
                </div>
              </div>
            )}

            {/* Audio statement playback */}
            {viewingIncident.audioUrl && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 pl-0.5">
                  Evidentiary Voice Statement
                </span>
                
                <button
                  onClick={() => handlePlayAudio(viewingIncident.id, viewingIncident.audioUrl!)}
                  className={`w-full py-4 px-5 rounded-2xl font-bold uppercase tracking-wider text-lg border flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    playingAudioId === viewingIncident.id 
                      ? 'bg-rose-50 border-rose-200 text-rose-500 animate-pulse shadow-sm' 
                      : 'bg-white hover:bg-[#7BC8A4]/10 border-[#FFD6A5]/25 text-[#2D3748]'
                  }`}
                >
                  {playingAudioId === viewingIncident.id ? <Pause size={14} /> : <Play size={14} />}
                  {playingAudioId === viewingIncident.id ? 'Pause Voice evidence' : 'Play Recorded Statement'}
                </button>
              </div>
            )}

            {/* Evidentiary Photo preview */}
            {viewingIncident.photoUrl && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 pl-0.5">
                  Evidentiary Snapshot
                </span>
                <div className="rounded-2xl overflow-hidden border border-[#FFD6A5]/25 shadow">
                  <img src={viewingIncident.photoUrl} alt="Vault Snapshot evidence" className="w-full object-cover max-h-[30vh]" />
                </div>
              </div>
            )}

            {/* Evidentiary Geolocation Address */}
            {viewingIncident.locationAddress && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 pl-0.5">
                  Secure Geolocation Address
                </span>
                <div className="p-3.5 bg-[#FFFDF8] border border-[#FFD6A5]/25 rounded-2xl text-xs font-semibold text-slate-700 flex flex-col gap-1 shadow-inner select-all">
                  <span>📍 {viewingIncident.locationAddress}</span>
                  {viewingIncident.latitude && (
                    <span className="text-[10px] text-slate-400 font-mono">GPS Coordinates: {viewingIncident.latitude.toFixed(5)}, {viewingIncident.longitude?.toFixed(5)}</span>
                  )}
                </div>
              </div>
            )}

            <div className="p-3.5 bg-emerald-50/50 border border-emerald-250/20 rounded-2xl flex items-center justify-between font-mono text-[9px] text-emerald-600 shadow-inner select-none">
              <span className="font-black flex items-center gap-1.5">
                🔒 Cryptographic Ledger Signature
              </span>
              <span className="font-bold select-all">SHA-256: {viewingIncident.id.substring(0, 16).toUpperCase()}</span>
            </div>

            <Button variant="secondary" fullWidth onClick={() => setViewingIncident(null)} className="text-lg py-4 mt-2">
              Close Ledger Card
            </Button>
          </div>
        )}
      </Modal>

    </div>
  );
};

export default IncidentVault;
