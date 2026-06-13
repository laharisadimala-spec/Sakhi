import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, 
  XCircle, 
  Info, 
  AlertTriangle, 
  Flame, 
  X 
} from 'lucide-react';
import { notificationService } from '../../services/notifications';
import type { ToastMessage, ToastType } from '../../services/notifications';

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    // Subscribe to notification updates.
    // The subscribe() method immediately calls the listener with current toasts.
    // We defer the initial call with queueMicrotask to avoid setState-during-render
    // warnings when the component mounts during a parent render cycle.
    let initialized = false;
    const unsubscribe = notificationService.subscribe((currentToasts) => {
      if (!initialized) {
        // Defer first call to avoid setState during render cycle
        initialized = true;
        queueMicrotask(() => setToasts(currentToasts));
      } else {
        setToasts(currentToasts);
      }
    });
    return unsubscribe;
  }, []);

  const getToastStyles = (type: ToastType) => {
    switch (type) {
      case 'success':
        return {
          border: 'border-[#6BCB77]/35 bg-white text-[#2D3748]',
          icon: <CheckCircle2 size={18} className="text-[#6BCB77]" />,
          glow: 'shadow-md shadow-[#7BC8A4]/5',
        };
      case 'error':
        return {
          border: 'border-rose-200 bg-white text-[#2D3748]',
          icon: <XCircle size={18} className="text-rose-500" />,
          glow: 'shadow-md shadow-rose-900/5',
        };
      case 'warning':
        return {
          border: 'border-[#F9C74F]/40 bg-white text-[#2D3748]',
          icon: <AlertTriangle size={18} className="text-[#F9C74F]" />,
          glow: 'shadow-md shadow-amber-900/5',
        };
      case 'sos':
        return {
          border: 'border-[#FF6B6B]/30 bg-[#FF6B6B] text-white ring-4 ring-[#FF6B6B]/20',
          icon: <Flame size={20} className="text-white animate-pulse" />,
          glow: 'shadow-xl shadow-rose-250/50 animate-pulse',
        };
      case 'info':
      default:
        return {
          border: 'border-[#FFD6A5]/45 bg-white text-[#2D3748]',
          icon: <Info size={18} className="text-[#7BC8A4]" />,
          glow: 'shadow-md shadow-[#7BC8A4]/5',
        };
    }
  };

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-55 flex flex-col gap-3 w-[calc(100%-2.5rem)] max-w-sm pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => {
          const styles = getToastStyles(toast.type);
          const isSos = toast.type === 'sos';
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className={`w-full pointer-events-auto border rounded-2xl p-4 flex gap-3 backdrop-blur-xl ${styles.border} ${styles.glow}`}
            >
              <div className="flex-shrink-0 pt-0.5">{styles.icon}</div>
              
              <div className="flex-grow flex flex-col gap-0.5">
                <span className={`text-xs font-bold uppercase tracking-wider ${isSos ? 'text-white' : 'text-[#2D3748]'}`}>
                  {toast.title}
                </span>
                <span className={`text-xs leading-normal ${isSos ? 'text-white/95' : 'text-slate-500'}`}>
                  {toast.message}
                </span>
              </div>

              <button
                onClick={() => notificationService.dismissToast(toast.id)}
                className={`flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                  isSos 
                    ? 'bg-white/20 hover:bg-white/35 text-white' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700'
                }`}
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default ToastContainer;
