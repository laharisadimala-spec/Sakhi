import React, { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { 
  Home, 
  Users, 
  User, 
  Cloud, 
  CloudOff, 
  CloudLightning,
  AlertOctagon,
  Navigation,
  FolderHeart,
  Moon,
  Sun,
  Lightbulb,
  LightbulbOff
} from 'lucide-react';
import { useSync } from '../contexts/SyncContext';
import { useTheme } from '../contexts/ThemeContext';
import ToastContainer from '../components/ui/ToastContainer';
import QuickShield from '../components/QuickShield';
import { notificationService } from '../services/notifications';

export const MobileLayout: React.FC = () => {
  const location = useLocation();
  const { syncStatus, forceSync } = useSync();
  const { theme, toggleTheme } = useTheme();
  
  // Flashlight simulator state
  const [flashlightOn, setFlashlightOn] = useState(false);

  const handleSosTrigger = () => {
    notificationService.sos(
      'Distress SOS Broadcasted!',
      'Active distress call fired. Sharing location maps and emergency passport to Trusted Contacts.'
    );
  };

  const toggleFlashlight = () => {
    setFlashlightOn(!flashlightOn);
    notificationService.info(
      flashlightOn ? 'Flashlight Suspended' : 'Flashlight Engaged',
      flashlightOn ? 'Simulated device flashlight deactivated.' : 'Simulated device flashlight activated at maximum intensity.'
    );
  };

  const navItems = [
    { path: '/', label: 'Home', icon: <Home size={18} /> },
    { path: '/journey', label: 'Safety Walk', icon: <Navigation size={18} /> },
    { path: '/vault', label: 'Vault', icon: <FolderHeart size={18} /> },
    { path: '/groups', label: 'Circles', icon: <Users size={18} /> },
    { path: '/profile', label: 'Profile', icon: <User size={18} /> },
  ];

  const getSyncTitle = () => {
    switch (syncStatus) {
      case 'synced':
        return 'Synchronized with Cloud';
      case 'syncing':
        return 'Synchronizing...';
      case 'offline':
        return 'Device Offline - Cached';
      case 'local-only':
      default:
        return 'Sandbox Mode';
    }
  };

  const getSyncIcon = () => {
    switch (syncStatus) {
      case 'synced':
        return <Cloud size={16} className="text-[#6BCB77]" />;
      case 'syncing':
        return <CloudLightning size={16} className="text-[#7BC8A4] animate-bounce" />;
      case 'offline':
        return <CloudOff size={16} className="text-[#F9C74F]" />;
      case 'local-only':
      default:
        return <CloudOff size={16} className="text-slate-400" />;
    }
  };

  const isNightShield = theme === 'dark';

  return (
    <div className="min-h-screen w-full flex flex-col font-sans transition-all duration-300 bg-[#FFFDF8] text-[#2D3748] selection:bg-[#7BC8A4] selection:text-white">
      
      {/* Spacious full-screen background blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#A8D8EA]/15 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#FFD6A5]/15 blur-[120px]" />
        <div className="absolute top-[40%] left-[30%] w-[30%] h-[30%] rounded-full bg-[#7BC8A4]/10 blur-[100px]" />
      </div>

      {/* Main Spacious Container */}
      <div className="relative w-full max-w-5xl mx-auto flex flex-col min-h-screen shadow-premium bg-white/70 border-x border-[#FFD6A5]/20 z-10">
        
        {/* Simulated flashlight glow banner */}
        {flashlightOn && (
          <div className="w-full h-1.5 bg-[#FFD6A5] animate-pulse shadow-lg shadow-[#FFD6A5]/50 z-50" />
        )}

        {/* Global Floating Toast Container */}
        <ToastContainer />

        {/* Global Responsive Header */}
        <header className="sticky top-0 bg-white/80 backdrop-blur-xl border-b border-[#FFD6A5]/20 p-4 md:px-8 flex items-center justify-between z-40 transition-all duration-300">
          
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#7BC8A4] to-[#A8D8EA] flex items-center justify-center font-black text-white text-xl select-none shadow-md shadow-[#7BC8A4]/25">
              S
            </span>
            <div className="flex flex-col">
              <span className="font-extrabold text-lg tracking-wide text-[#2D3748] leading-none">
                Sakhi
              </span>
              <span className="text-[9px] font-bold text-[#7BC8A4] uppercase tracking-widest mt-0.5 select-none leading-none">
                Your Safety Companion
              </span>
            </div>
            {isNightShield && (
              <span className="text-[8px] font-extrabold uppercase tracking-wider py-0.5 px-2 bg-[#FFD6A5]/25 border border-[#FFD6A5]/40 text-[#2d3748] rounded-full select-none ml-2">
                Night Active 🌙
              </span>
            )}
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest transition-all py-2 px-4 rounded-xl border ${
                    isActive 
                      ? 'bg-[#7BC8A4]/15 border-[#7BC8A4]/30 text-[#7BC8A4] shadow-sm' 
                      : 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-[#7BC8A4]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {/* Flashlight simulator (Highly useful for night scenarios) */}
            {isNightShield && (
              <button 
                onClick={toggleFlashlight}
                title={flashlightOn ? 'Deactivate Flashlight' : 'Activate Flashlight'}
                className={`p-2.5 rounded-xl border flex items-center justify-center cursor-pointer transition-colors duration-300 ${
                  flashlightOn 
                    ? 'bg-[#FFD6A5] border-[#FFD6A5] text-[#2D3748] shadow-sm shadow-[#FFD6A5]/40' 
                    : 'bg-white border-[#FFD6A5]/30 text-slate-500 hover:bg-[#FFFDF8]'
                }`}
              >
                {flashlightOn ? <Lightbulb size={16} className="text-[#2D3748]" /> : <LightbulbOff size={16} />}
              </button>
            )}

            {/* Sync Badge */}
            <button 
              onClick={forceSync} 
              title={getSyncTitle()}
              className="p-2.5 rounded-xl bg-white border border-[#FFD6A5]/30 hover:bg-[#FFFDF8] flex items-center justify-center cursor-pointer transition-all shadow-sm"
            >
              {getSyncIcon()}
            </button>

            {/* Premium Theme Switcher / Night Shield Toggle */}
            <button 
              onClick={toggleTheme}
              title={isNightShield ? 'Switch to Beautiful Day Mode' : 'Switch to High-Visibility Night Shield'}
              className="p-2.5 rounded-xl bg-white border border-[#FFD6A5]/30 hover:bg-[#FFFDF8] text-[#7BC8A4] flex items-center justify-center cursor-pointer transition-all shadow-sm"
            >
              {isNightShield ? <Sun size={16} className="text-amber-500" /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        {/* Spacious Main Scrollable Viewport */}
        <main className={`flex-1 overflow-y-auto px-6 md:px-12 py-8 pb-32 scrollbar-none ${
          flashlightOn ? 'ring-8 ring-[#FFD6A5]/15' : ''
        }`}>
          <div className="max-w-4xl mx-auto w-full">
            <Outlet />
          </div>
        </main>

        {/* Mobile Bottom Nav Bar */}
        <nav className="fixed bottom-0 left-0 w-full md:hidden bg-white/95 backdrop-blur-xl border-t border-[#FFD6A5]/25 py-3 px-6 flex items-center justify-between z-40 shadow-lg">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className="flex flex-col items-center gap-1 group py-1 relative"
              >
                <div 
                  className={`p-2.5 rounded-2xl transition-all duration-300 ${
                    isActive 
                      ? 'bg-[#7BC8A4]/15 text-[#7BC8A4] border border-[#7BC8A4]/20 scale-105 shadow-sm' 
                      : 'text-slate-400 hover:text-[#7BC8A4] hover:scale-105'
                  }`}
                >
                  {item.icon}
                </div>
                <span 
                  className={`text-[8px] font-black tracking-widest uppercase transition-colors ${
                    isActive 
                      ? 'text-[#7BC8A4]' 
                      : 'text-slate-400 group-hover:text-[#7BC8A4]/80'
                  }`}
                >
                  {item.label}
                </span>

                {/* Active indicator dot */}
                {isActive && (
                  <span className="absolute bottom-0 w-1 h-1 rounded-full bg-[#7BC8A4]" />
                )}
              </Link>
            );
          })}
        </nav>
        
        {/* Small, Floating, Accessible, Non-Intrusive SOS button (Visible Everywhere) */}
        <button 
          onClick={handleSosTrigger}
          className="fixed bottom-28 left-4 md:left-8 z-40 w-11 h-11 rounded-full bg-[#FF6B6B] hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer shadow-lg animate-pulse hover:scale-110 transition-all border border-white/25"
          title="Immediate Emergency SOS Broadcast"
        >
          <AlertOctagon size={18} />
        </button>

        {/* Global Floating Quick Shield Sentinel */}
        <QuickShield />
      </div>
    </div>
  );
};

export default MobileLayout;
