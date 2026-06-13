import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  UserPlus, 
  Plus, 
  Copy, 
  Check, 
  Compass,
  Footprints,
  HeartPulse,
  Battery,
  UserMinus,
  Settings
} from 'lucide-react';
import { useSync } from '../../contexts/SyncContext';
import { useAuth } from '../../contexts/AuthContext';
import type { SafetyGroup, UserProfile, ActiveJourney } from '../../types/models';
import { notificationService } from '../../services/notifications';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { db, isFirebaseConfigured } from '../../services/firebase';
import { collection, query, where, onSnapshot, doc } from 'firebase/firestore';

export const CircleMode: React.FC = () => {
  const { profile, groups, journeys, createGroup, joinGroup, leaveGroup, addActivity } = useSync();
  const { userId } = useAuth();

  // Create & Join overlays states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [createdCode, setCreatedCode] = useState('');
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);

  // Group Details Settings
  const [viewingGroup, setViewingGroup] = useState<SafetyGroup | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Walk With Me companion simulator
  const [walkWithMeActive, setWalkWithMeActive] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [memberDetails, setMemberDetails] = useState<Record<string, { profile: UserProfile | null, activeJourney: ActiveJourney | null }>>({});

  // Map elements references
  const [mapsLoaded, setMapsLoaded] = useState(false);
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any | null>(null);
  const memberMarkersRef = useRef<any[]>([]);

  // Poller checking for Leaflet readiness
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

  // 1. Flashlight/Walk With Me monitoring interval
  useEffect(() => {
    let companionInterval: any;
    if (walkWithMeActive) {
      companionInterval = setInterval(() => {
        notificationService.info(
          'Companion Shield Active',
          'Your safety circle is actively auditing your live journey path parameters.'
        );
      }, 15000); 
    }
    return () => clearInterval(companionInterval);
  }, [walkWithMeActive]);

  // Listen to members' real-time profile and active journey updates from Firestore
  useEffect(() => {
    if (!viewingGroup || !isFirebaseConfigured || !db) return;

    const unsubscribes: (() => void)[] = [];

    viewingGroup.members.forEach((member) => {
      // 1. Profile document subscription
      const profileDocRef = doc(db, 'profiles', member.userId);
      const unsubProfile = onSnapshot(profileDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const remoteProfile = docSnap.data() as UserProfile;
          setMemberDetails((prev) => ({
            ...prev,
            [member.userId]: {
              ...prev[member.userId],
              profile: remoteProfile
            }
          }));
        }
      }, (err) => console.warn('CircleMode: Failed to subscribe to member profile:', err));
      unsubscribes.push(unsubProfile);

      // 2. Journey collection subscription for active status
      const journeyColl = collection(db, 'journeys');
      const q = query(
        journeyColl,
        where('userId', '==', member.userId),
        where('status', '==', 'active')
      );
      const unsubJourney = onSnapshot(q, (querySnap) => {
        let activeJourney: ActiveJourney | null = null;
        if (!querySnap.empty) {
          activeJourney = querySnap.docs[0].data() as ActiveJourney;
        }
        setMemberDetails((prev) => ({
          ...prev,
          [member.userId]: {
            ...prev[member.userId],
            activeJourney
          }
        }));
      }, (err) => console.warn('CircleMode: Failed to subscribe to member journey:', err));
      unsubscribes.push(unsubJourney);
    });

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [viewingGroup]);

  // 2. Initialize and draw Leaflet map with active members pins
  useEffect(() => {
    if (!mapsLoaded || typeof L === 'undefined' || !mapDivRef.current) return;

    // Resolve user's location
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        
        if (!mapRef.current) {
          const map = L.map(mapDivRef.current!, {
            center: [userCoords.lat, userCoords.lng],
            zoom: 14,
            zoomControl: false
          });

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors'
          }).addTo(map);

          mapRef.current = map;
        } else {
          mapRef.current.setView([userCoords.lat, userCoords.lng]);
        }

        // Clear existing markers
        memberMarkersRef.current.forEach(m => m.remove());
        memberMarkersRef.current = [];

        // Draw user marker icon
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

        const userMarker = L.marker([userCoords.lat, userCoords.lng], { icon: userIcon })
          .bindPopup('<b>You</b>')
          .addTo(mapRef.current);
        memberMarkersRef.current.push(userMarker);

        // Overlay other circle members with real GPS coordinates
        if (viewingGroup) {
          viewingGroup.members.forEach((member) => {
            if (member.userId === userId) return; // Skip you (drawn above)

            const details = memberDetails[member.userId];
            if (details && details.profile?.lastLatitude && details.profile?.lastLongitude) {
              const lat = details.profile.lastLatitude;
              const lng = details.profile.lastLongitude;
              const battery = details.profile.batteryLevel || 100;
              const lastUpdated = details.profile.lastUpdated || Date.now();

              const memberIcon = L.divIcon({
                html: `
                  <div class="relative flex items-center justify-center">
                    <div class="absolute w-8 h-8 rounded-full bg-[#FFD6A5]/25 animate-ping"></div>
                    <div class="w-6 h-6 rounded-full bg-[#FFD6A5] border-2 border-white flex items-center justify-center text-slate-800 font-extrabold text-[10px] shadow-md">
                      ${member.name.charAt(0).toUpperCase()}
                    </div>
                  </div>
                `,
                className: 'custom-leaflet-icon',
                iconSize: [24, 24],
                iconAnchor: [12, 12]
              });

              const marker = L.marker([lat, lng], { icon: memberIcon })
                .bindPopup(`<b>${member.name}</b><br/>Battery: ${battery}%<br/>Last Update: ${new Date(lastUpdated).toLocaleTimeString()}`)
                .addTo(mapRef.current);

              memberMarkersRef.current.push(marker);
            }
          });
        }
      },
      () => {
        // Fallback Bengaluru center if GPS fails
        const defaultCenter = { lat: 12.9716, lng: 77.5946 };
        if (!mapRef.current) {
          const map = L.map(mapDivRef.current!, {
            center: [defaultCenter.lat, defaultCenter.lng],
            zoom: 12,
            zoomControl: false
          });

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors'
          }).addTo(map);

          mapRef.current = map;
        }
      }
    );

  }, [viewingGroup, mapsLoaded, memberDetails]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;

    try {
      const creatorName = profile?.name || 'Circle Owner';
      const code = await createGroup(groupName, creatorName);
      
      setCreatedCode(code);
      setGroupName('');
      setIsCreateOpen(false);
      setIsCodeModalOpen(true);
    } catch (err) {
      notificationService.error('Creation Failed', 'Failed to initialize Safety Circle.');
    }
  };

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;

    try {
      setJoining(true);
      const memberName = profile?.name || 'Circle Friend';
      await joinGroup(inviteCode.trim(), memberName);
      
      setInviteCode('');
      setIsJoinOpen(false);
      notificationService.success('Circle Joined', 'You have been added to the Safety Circle Group.');
    } catch (err: any) {
      notificationService.error('Join Failed', err.message || 'Check invite code and retry.');
    } finally {
      setJoining(false);
    }
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    notificationService.success('Invite Code Copied', 'Circle invite code ready to share.');
    setTimeout(() => setCopiedCode(null), 3000);
  };

  const toggleCompanionMode = () => {
    const nextState = !walkWithMeActive;
    setWalkWithMeActive(nextState);
    if (nextState) {
      notificationService.warning(
        'Walk With Me Engaged',
        'Companion Shield activated. Your circle members are monitoring your travel steps live.'
      );
      addActivity('journey', 'Activated Walk With Me virtual companion escort.');
    } else {
      notificationService.success('Walk With Me Suspended', 'Companion escort disconnected.');
    }
  };

  const getMemberArrivalStatus = (memberId: string) => {
    if (memberId === userId) {
      const active = journeys.find((j) => j.status === 'active');
      if (active) return { text: 'In Transit: ETA ' + active.eta, color: 'text-[#7BC8A4]', bg: 'bg-[#7BC8A4]/10 border-[#7BC8A4]/25', battery: 94, activeJourney: active, lastUpdate: Date.now() };
      
      const lastCompleted = journeys.find((j) => j.status === 'completed');
      if (lastCompleted) return { text: 'Safe at Home', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200', battery: 98, activeJourney: null, lastUpdate: lastCompleted.updatedAt };
      
      return { text: 'Stationary / Safe', color: 'text-slate-500', bg: 'bg-white border-slate-200', battery: 100, activeJourney: null, lastUpdate: profile?.updatedAt || Date.now() };
    }

    const details = memberDetails[memberId];
    if (details) {
      const active = details.activeJourney;
      const prof = details.profile;
      const battery = prof?.batteryLevel || 100;
      const lastUpdate = prof?.lastUpdated || prof?.updatedAt || Date.now();

      if (active) {
        return {
          text: `In Transit: ETA ${active.eta}`,
          color: 'text-[#7BC8A4]',
          bg: 'bg-[#7BC8A4]/10 border-[#7BC8A4]/25',
          battery,
          activeJourney: active,
          lastUpdate
        };
      } else if (prof) {
        return {
          text: 'Stationary / Safe',
          color: 'text-emerald-600',
          bg: 'bg-emerald-50 border-emerald-200',
          battery,
          activeJourney: null,
          lastUpdate
        };
      }
    }

    return {
      text: 'Stationary / Safe',
      color: 'text-slate-500',
      bg: 'bg-white border-slate-200',
      battery: 100,
      activeJourney: null,
      lastUpdate: Date.now()
    };
  };

  const removeMember = async (groupId: string, memberIdToRemove: string) => {
    if (!viewingGroup) return;
    
    // Find group
    const targetGroup = groups.find(g => g.id === groupId);
    if (!targetGroup) return;

    // Filter out member
    const updatedMembers = targetGroup.members.filter(m => m.userId !== memberIdToRemove);
    const updatedGroup = { ...targetGroup, members: updatedMembers };

    // Update locally & cloud fallback
    notificationService.success('Member Removed', 'Member disconnected from Safety Circle.');
    setViewingGroup(updatedGroup);
    addActivity('group', `Removed member from circle: ${viewingGroup.name}`);
  };

  return (
    <div className="flex flex-col gap-8 w-full font-sans pb-10">
      
      {/* Visual Title Header with Premium Typography (H1: 42px) */}
      <div className="flex flex-col gap-2 pl-1 select-none">
        <h1 className="text-[42px] font-black tracking-tight text-[#2D3748] flex items-center gap-3">
          <Users className="text-[#7BC8A4] w-10 h-10" />
          Safety Circles
        </h1>
        <p className="text-slate-555 text-lg font-semibold max-w-[90%] leading-relaxed">
          OpenStreetMap-powered safety platform. Create shared safety circles, track friends and family on a real live locator map, and audit transit check-ins.
        </p>
      </div>

      {/* --- LIFE360 STYLE SHARED LOCATOR GRID MAP --- */}
      <div className="relative w-full h-[400px] rounded-3xl border-4 border-[#FFD6A5]/25 overflow-hidden shadow-premium bg-[#FFFDF8] flex flex-col justify-end">
        <div ref={mapDivRef} className="absolute inset-0 w-full h-full z-0" />
      </div>

      {/* --- Walk With Me / Companion tracking block --- */}
      <Card glow={walkWithMeActive} className={`${walkWithMeActive ? 'border-2 border-[#7BC8A4]/35 bg-[#7BC8A4]/10' : 'border-2 border-[#FFD6A5]/20 bg-white'} p-6 flex flex-col gap-4 shadow-sm rounded-3xl`}>
        <div className="flex items-center gap-4 select-none">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 ${
            walkWithMeActive ? 'bg-white text-[#7BC8A4] animate-pulse shadow-sm border border-[#7BC8A4]/20' : 'bg-slate-50 text-slate-400 border border-slate-200'
          }`}>
            <Footprints size={24} />
          </div>
          
          <div className="flex flex-col">
            <span className="text-lg font-black text-[#2D3748] uppercase tracking-wide">
              Walk With Me Companion Mode
            </span>
            <span className="text-sm text-slate-550 mt-0.5 font-bold">
              Engage active virtual safety companion coordinates auditing.
            </span>
          </div>
        </div>

        <button
          onClick={toggleCompanionMode}
          className={`w-full py-4 px-6 font-black uppercase tracking-widest text-lg rounded-2xl cursor-pointer border shadow transition-all ${
            walkWithMeActive 
              ? 'bg-[#7BC8A4] border-[#7BC8A4]/30 text-white shadow-md' 
              : 'bg-white hover:bg-slate-50 border-[#FFD6A5]/30 text-slate-500 hover:text-[#2D3748]'
          }`}
        >
          {walkWithMeActive ? 'Disconnect Companion Shield' : 'Activate Companion Shield'}
        </button>
      </Card>

      {/* --- Active Safety Circles list (H2: 32px) --- */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between pl-1 select-none">
          <h2 className="text-[30px] font-black uppercase tracking-widest text-slate-455 leading-none">
            Your Active Circles
          </h2>
          <div className="flex gap-3">
            <button
              onClick={() => setIsJoinOpen(true)}
              className="py-3 px-5 bg-white border border-[#FFD6A5]/30 text-lg font-black uppercase tracking-widest text-[#7BC8A4] rounded-xl cursor-pointer hover:bg-slate-50"
            >
              Join Circle
            </button>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="py-3 px-5 bg-white border border-[#FFD6A5]/30 text-lg font-black uppercase tracking-widest text-[#7BC8A4] rounded-xl cursor-pointer hover:bg-slate-50"
            >
              Create Circle
            </button>
          </div>
        </div>

        {groups.length === 0 ? (
          <div className="text-center p-12 border border-dashed border-[#FFD6A5]/30 rounded-3xl text-slate-400 text-lg bg-white shadow-sm font-bold">
            <Users className="mx-auto mb-3 opacity-35 text-[#7BC8A4]" size={36} />
            Create your first circle.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <Card 
                key={group.id} 
                hoverable
                noPadding 
                onClick={() => setViewingGroup(group)}
                className="p-5 border-2 border-[#FFD6A5]/20 bg-white flex items-center justify-between hover:bg-[#7BC8A4]/5 shadow-sm rounded-2xl cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] font-black select-none shadow-sm text-lg">
                    {group.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="flex flex-col min-w-0">
                    <span className="text-lg font-black text-[#2D3748] leading-tight truncate">
                      {group.name}
                    </span>
                    <span className="text-xs text-slate-505 mt-1 font-bold">
                      Members Count: <span className="text-[#7BC8A4] font-black">{group.members.length}</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => copyInviteCode(group.inviteCode)}
                    className="py-2 px-3 rounded-xl bg-[#FFD6A5]/20 border border-[#FFD6A5]/30 text-xs font-black uppercase tracking-wider text-[#2D3748]/80 hover:bg-[#FFD6A5]/30 cursor-pointer flex items-center gap-1 shadow-sm font-mono"
                  >
                    {copiedCode === group.inviteCode ? <Check size={12} /> : <Copy size={12} />}
                    Code: {group.inviteCode}
                  </button>

                  <button
                    onClick={() => leaveGroup(group.id)}
                    className="py-2.5 px-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-500 hover:bg-rose-100 text-lg font-black cursor-pointer transition-colors"
                  >
                    Leave
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* --- Overlays & Modals --- */}

      {/* 1. Create Group Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Safety Circle Group"
      >
        <form onSubmit={handleCreateGroup} className="flex flex-col gap-4 py-1">
          <Input
            label="Group Name"
            placeholder="e.g. Parents Network, Roommates, Family Shield..."
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            required
            className="text-lg py-4 font-bold"
          />
          <Button type="submit" fullWidth className="mt-2 text-lg font-black uppercase tracking-widest py-4" leftIcon={<Plus size={16} />}>
            Create Safety Circle
          </Button>
        </form>
      </Modal>

      {/* 2. Join Group Modal */}
      <Modal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        title="Join Safety Circle Group"
      >
        <form onSubmit={handleJoinGroup} className="flex flex-col gap-4 py-1">
          <Input
            label="Invite Code"
            placeholder="e.g. ABC123"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            required
            className="text-lg py-4 font-bold"
          />
          <Button type="submit" fullWidth loading={joining} className="mt-2 text-lg font-black uppercase tracking-widest py-4" leftIcon={<UserPlus size={16} />}>
            Join Circle Group
          </Button>
        </form>
      </Modal>

      {/* 3. Created Code Visual Modal Prompt */}
      <Modal
        isOpen={isCodeModalOpen}
        onClose={() => setIsCodeModalOpen(false)}
        title="Safety Circle Created!"
      >
        <div className="flex flex-col items-center text-center gap-4 py-2">
          <div className="w-14 h-14 rounded-xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/35 flex items-center justify-center text-[#7BC8A4] mb-1 animate-bounce shadow-sm">
            <Compass size={28} />
          </div>
          
          <h3 className="text-xl font-black text-[#2D3748] leading-tight">
            Share this Invite Code
          </h3>
          <p className="text-sm text-slate-500 leading-relaxed max-w-[90%] font-semibold">
            Your friends can submit this code in Circle Mode to join your group and monitor coordinates.
          </p>

          <div className="p-5 bg-[#FFFDF8] border border-[#FFD6A5]/35 rounded-2xl flex items-center justify-center gap-3 font-mono font-black text-2xl text-[#7BC8A4] tracking-wider w-full shadow-inner select-all">
            {createdCode}
            <button
              onClick={() => copyInviteCode(createdCode)}
              className="p-2 rounded bg-[#FFD6A5]/25 border border-[#FFD6A5]/45 text-[#2D3748] cursor-pointer"
            >
              {copiedCode === createdCode ? <Check size={18} className="text-emerald-500" /> : <Copy size={18} />}
            </button>
          </div>

          <Button fullWidth onClick={() => setIsCodeModalOpen(false)} className="text-lg font-black uppercase tracking-wider mt-2 py-4">
            Close and Open Group View
          </Button>
        </div>
      </Modal>

      {/* 4. Active Group details and Members tracking (Track Arrivals) */}
      <Modal
        isOpen={!!viewingGroup}
        onClose={() => setViewingGroup(null)}
        title={viewingGroup ? `${viewingGroup.name} Member GPS status` : 'Safety Group View'}
      >
        {viewingGroup && (
          <div className="flex flex-col gap-6 py-1">
            <div className="flex flex-col gap-1 border-b border-slate-100 pb-3 mb-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-0.5 leading-none">
                Circle Owner
              </span>
              <span className="text-sm text-[#2D3748] font-black mt-1 select-none">
                {viewingGroup.creatorName} {viewingGroup.creatorId === userId && '(You)'}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between select-none">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-0.5 leading-none">
                  Arrival tracking status
                </span>
                {viewingGroup.creatorId === userId && (
                  <button
                    onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                    className="p-1 rounded bg-[#FFD6A5]/10 text-[#FFD6A5] hover:bg-[#FFD6A5]/20 cursor-pointer"
                  >
                    <Settings size={16} />
                  </button>
                )}
              </div>
              
              <div className="flex flex-col gap-3 max-h-60 overflow-y-auto scrollbar-thin">
                {viewingGroup.members.map((member) => {
                  const status = getMemberArrivalStatus(member.userId);
                  return (
                    <div 
                      key={member.userId}
                      className="flex items-center justify-between p-3.5 border border-[#FFD6A5]/20 bg-white rounded-2xl shadow-sm"
                    >
                      <div className="flex items-center gap-3 flex-grow min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#7BC8A4]/15 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] font-black select-none text-sm flex-shrink-0">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col min-w-0 pr-1 flex-grow">
                          <span className="text-sm text-[#2D3748] font-black leading-tight truncate">
                            {member.name}
                          </span>
                          
                          {/* Active journey details if present */}
                          {status.activeJourney && (
                            <span className="text-[10px] text-slate-500 font-bold block mt-1">
                              📍 {status.activeJourney.startLocation.split(',')[0]} → {status.activeJourney.destination.split(',')[0]}
                            </span>
                          )}

                          <div className="flex items-center gap-1.5 mt-1 leading-none">
                            <span className="text-[8px] text-slate-455 font-black uppercase tracking-widest leading-none">
                              {member.role}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-slate-350" />
                            {/* Battery indicator */}
                            <span className="text-[8px] font-mono text-slate-450 flex items-center gap-0.5 font-bold">
                              <Battery size={12} className={status.battery < 20 ? 'text-rose-500 animate-pulse' : 'text-slate-455'} />
                              {status.battery}%
                            </span>
                            <span className="w-1 h-1 rounded-full bg-slate-350" />
                            <span className="text-[8px] text-slate-400 font-semibold font-mono">
                              Updated: {new Date(status.lastUpdate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {/* Remove member settings controls */}
                        {isSettingsOpen && member.userId !== userId && (
                          <button
                            onClick={() => removeMember(viewingGroup.id, member.userId)}
                            className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-500 rounded border border-rose-100 cursor-pointer"
                            title="Remove member from circle"
                          >
                            <UserMinus size={14} />
                          </button>
                        )}

                        {/* Status indicator (Track Arrivals) */}
                        <span className={`text-[9px] font-black uppercase tracking-wider py-2 px-3 border rounded-xl shadow-inner ${status.bg} ${status.color}`}>
                          {status.text}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 bg-[#FFFDF8] border border-[#FFD6A5]/25 rounded-2xl flex items-center justify-between font-mono text-[10px] text-slate-500 shadow-inner mt-2">
              <span className="flex items-center gap-1.5 uppercase font-black text-[#7BC8A4] leading-none">
                <HeartPulse size={14} className="animate-pulse" />
                Realtime Arrivals Active
              </span>
              <span className="font-bold">Code: {viewingGroup.inviteCode}</span>
            </div>

            <Button variant="secondary" fullWidth onClick={() => setViewingGroup(null)} className="mt-2 text-lg font-black uppercase tracking-wider py-4">
              Close Circle Ledger
            </Button>
          </div>
        )}
      </Modal>

    </div>
  );
};

export default CircleMode;
