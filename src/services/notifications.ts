export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'sos';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  duration?: number;
}

type ToastListener = (toasts: ToastMessage[]) => void;

class NotificationService {
  private toasts: ToastMessage[] = [];
  private listeners: Set<ToastListener> = new Set();

  constructor() {
    // Request permission on init if supported
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission();
      }
    }
  }

  // System level notifications
  async triggerSystemNotification(title: string, options?: NotificationOptions) {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;

    if (Notification.permission === 'granted') {
      new Notification(title, {
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-192x192.png',
        ...options,
      });
      return true;
    } else if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        new Notification(title, {
          icon: '/icons/icon-192x192.png',
          badge: '/icons/icon-192x192.png',
          ...options,
        });
        return true;
      }
    }
    return false;
  }

  // Toast notifications (In-app UI)
  subscribe(listener: ToastListener) {
    this.listeners.add(listener);
    listener([...this.toasts]);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener([...this.toasts]));
  }

  showToast(type: ToastType, title: string, message: string, duration = 4000) {
    const id = crypto.randomUUID();
    const newToast: ToastMessage = { id, type, title, message, duration };
    this.toasts = [...this.toasts, newToast];
    this.notify();

    // Trigger system notification if it's an SOS or warning
    if (type === 'sos' || type === 'warning') {
      this.triggerSystemNotification(title, { body: message });
    }

    if (duration > 0) {
      setTimeout(() => {
        this.dismissToast(id);
      }, duration);
    }
    return id;
  }

  dismissToast(id: string) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  }

  // Helper shortcuts
  success(title: string, message: string, duration?: number) {
    return this.showToast('success', title, message, duration);
  }

  error(title: string, message: string, duration?: number) {
    return this.showToast('error', title, message, duration);
  }

  info(title: string, message: string, duration?: number) {
    return this.showToast('info', title, message, duration);
  }

  warning(title: string, message: string, duration?: number) {
    return this.showToast('warning', title, message, duration);
  }

  sos(title: string, message: string, duration = 0) {
    return this.showToast('sos', title, message, duration);
  }
}

export const notificationService = new NotificationService();
