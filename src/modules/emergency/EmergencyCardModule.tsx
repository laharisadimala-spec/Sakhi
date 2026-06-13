import React, { useState, useEffect } from 'react';
import { 
  HeartPulse, 
  ShieldAlert, 
  PhoneCall, 
  User,
  AlertTriangle,
  CheckCircle2,
  FolderHeart
} from 'lucide-react';
import { useSync } from '../../contexts/SyncContext';
import Card from '../../components/ui/Card';

export const EmergencyCardModule: React.FC = () => {
  const { profile, contacts } = useSync();
  const [loading, setLoading] = useState(true);

  // Load Simulating
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-6 w-full animate-pulse">
        <div className="h-44 w-full bg-slate-100 rounded-3xl" />
        <div className="h-60 w-full bg-slate-100 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full font-sans selection:bg-[#FF7A7A] selection:text-white pb-6">
      
      {/* Visual Title Header */}
      <div className="flex flex-col gap-1 pl-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F2937] flex items-center gap-2">
          <HeartPulse className="text-[#FF7A7A] animate-pulse" size={24} />
          Emergency Passport
        </h1>
        <p className="text-slate-500 text-xs leading-relaxed">
          First-responder view containing primary medical data and primary contacts.
        </p>
      </div>

      {/* --- High Impact Medical Digital Card --- */}
      <Card glow className="border-red-200 bg-white relative p-6 shadow-md">
        
        {/* Distress Siren light indicator overlay */}
        <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-rose-500/5 blur-xl pointer-events-none" />

        <div className="flex flex-col gap-6 relative z-10">
          
          {/* Identity Header */}
          <div className="flex items-center gap-4 border-b border-[#FFE9E3] pb-4">
            {profile?.photoUrl ? (
              <img 
                src={profile.photoUrl} 
                alt="Card Avatar" 
                className="w-16 h-16 rounded-full object-cover border-2 border-[#FF7A7A] shadow-md"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[#FFFDFB] border border-[#FFD6C9] flex items-center justify-center text-slate-400">
                <User size={24} />
              </div>
            )}

            <div className="flex flex-col">
              <span className="text-lg font-extrabold tracking-tight text-[#1F2937] leading-tight">
                {profile?.name || 'Anonymous User'}
              </span>
              <span className="text-[10px] font-bold text-[#FF7A7A] uppercase tracking-widest mt-0.5 flex items-center gap-1.5 leading-none">
                <ShieldAlert size={10} className="animate-pulse" />
                Active Medical Shield
              </span>
            </div>
          </div>

          {/* Blood Group Display */}
          <div className="flex items-center justify-between bg-[#FFE9E3]/55 border border-[#FFD6C9]/40 rounded-2xl p-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#FF7A7A] leading-none">
                Blood Group (Rh)
              </span>
              <span className="text-[11px] font-bold text-slate-500 mt-1">Crucial for transfusion operations.</span>
            </div>
            
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#FF7A7A] to-[#FF8E8E] flex items-center justify-center text-2xl font-black text-white shadow-lg border border-[#FF7A7A]/30 select-none">
              {profile?.bloodGroup || 'N/A'}
            </div>
          </div>

          {/* Allergies and Warnings */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 pl-1 leading-none">
              Allergic Sensitivities
            </span>
            <div className="p-4 rounded-2xl bg-[#FFFDFB] border border-[#FFD6C9] text-xs flex items-start gap-2.5">
              <div className="w-5 h-5 rounded-lg bg-red-100 border border-red-200 text-rose-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                <ShieldAlert size={12} />
              </div>
              <p className="text-slate-600 leading-relaxed font-semibold">
                {profile?.allergies ? (
                  <span className="font-bold text-rose-600 select-all">{profile.allergies}</span>
                ) : (
                  <span className="text-slate-400 italic">No specific allergies recorded in profile.</span>
                )}
              </p>
            </div>
          </div>

          {/* Medical Notes */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 pl-1 leading-none">
              Medical Notes & Special Instructions
            </span>
            <div className="p-4 rounded-2xl bg-[#FFFDFB] border border-[#FFD6C9] text-xs flex items-start gap-2.5">
              <div className="w-5 h-5 rounded-lg bg-amber-100 border border-amber-200 text-amber-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                <AlertTriangle size={12} />
              </div>
              <p className="text-slate-600 leading-relaxed font-semibold">
                {profile?.medicalConditions ? (
                  <span className="font-bold text-slate-700 select-all">{profile.medicalConditions}</span>
                ) : (
                  <span className="text-slate-400 italic">No custom medical diagnoses recorded.</span>
                )}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* --- Emergency Contacts Segment --- */}
      <div className="flex flex-col gap-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 pl-1">
          Distress Primary Contacts
        </h2>

        {contacts.length === 0 ? (
          <div className="text-center p-8 border border-dashed border-[#FFD6C9] rounded-3xl text-slate-400 text-xs bg-white shadow-sm">
            <FolderHeart className="mx-auto mb-2 opacity-35" size={28} />
            No Emergency Contacts in Trusted Circle. Add contacts to authorize them for distress pings.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {contacts.map((contact) => (
              <div 
                key={contact.id}
                className="flex items-center justify-between p-4 border border-[#FFD6C9]/45 bg-white rounded-2xl shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFE9E3] border border-[#FFD6C9] flex items-center justify-center text-[#FF7A7A] flex-shrink-0 shadow-sm">
                    <User size={16} />
                  </div>
                  
                  <div className="flex flex-col">
                    <span className="text-sm font-extrabold text-[#1F2937] leading-tight">
                      {contact.name}
                    </span>
                    <span className="text-[10px] text-[#FF7A7A] font-bold uppercase tracking-wider mt-0.5">
                      {contact.relationship}
                    </span>
                  </div>
                </div>

                <a 
                  href={`tel:${contact.phone}`}
                  className="w-10 h-10 rounded-xl bg-[#6BCB77] hover:bg-[#5bba67] active:scale-95 transition-transform flex items-center justify-center text-white cursor-pointer shadow shadow-[#6BCB77]/35"
                >
                  <PhoneCall size={16} />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Offline Assurance indicator */}
      <div className="p-4 border border-[#6BCB77]/30 bg-emerald-50/50 rounded-3xl flex items-center gap-3 text-emerald-600 text-xs font-semibold shadow-sm">
        <CheckCircle2 size={18} className="flex-shrink-0 text-[#6BCB77]" />
        <span>
          <strong>Fully Functional Offline:</strong> Responders can view this passport instantly even without an internet connection.
        </span>
      </div>
    </div>
  );
};

export default EmergencyCardModule;
