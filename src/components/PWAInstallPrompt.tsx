import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, ShieldCheck, X } from 'lucide-react';
import { notificationService } from '../services/notifications';

export const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent the default mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later
      setDeferredPrompt(e);
      // Update UI to notify user that app is installable
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsVisible(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    // Show the native browser install prompt
    deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWAInstall: User response to install prompt: ${outcome}`);

    if (outcome === 'accepted') {
      notificationService.success('Installation Started', 'Sakhi App installation sequence accepted.');
      setIsVisible(false);
    }

    // Clear the deferred prompt variable
    setDeferredPrompt(null);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.95 }}
          className="fixed bottom-24 left-4 right-4 z-40"
        >
          <div className="max-w-md mx-auto p-4 border border-violet-500/25 bg-slate-900/90 backdrop-blur-xl rounded-3xl shadow-2xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center text-violet-400 flex-shrink-0">
                <ShieldCheck size={20} className="animate-pulse" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-extrabold text-slate-100 uppercase tracking-wide leading-tight">
                  Install Sakhi Shield
                </span>
                <span className="text-[10px] text-slate-400 leading-tight mt-0.5">
                  Launch from home screen with zero-latency offline access.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsVisible(false)}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 cursor-pointer transition-colors"
              >
                <X size={14} />
              </button>
              
              <button
                onClick={handleInstall}
                className="flex items-center gap-1.5 py-2 px-4 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-[11px] font-bold uppercase tracking-wider text-white rounded-xl shadow-md border border-white/10 cursor-pointer active:scale-95 transition-transform"
              >
                <Download size={12} />
                Install
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PWAInstallPrompt;
