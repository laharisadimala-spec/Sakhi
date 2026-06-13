import { useEffect, useRef } from 'react';
import { useSync } from '../contexts/SyncContext';
import { notificationService } from '../services/notifications';

export const useLowBatteryGuardian = () => {
  const { saveBatteryLog } = useSync();
  const hasTriggeredRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('getBattery' in navigator)) {
      console.warn('LowBatteryGuardian: Battery Status API not supported in this browser.');
      return;
    }

    let batteryManager: any = null;

    const checkBatteryAndLog = async (battery: any) => {
      const level = Math.round(battery.level * 100);
      
      // Trigger threshold: battery level drops below 15% and has not triggered in this session
      if (level <= 15 && !hasTriggeredRef.current) {
        hasTriggeredRef.current = true;
        console.warn(`LowBatteryGuardian: Battery Critical at ${level}%. Resolving coordinates...`);

        // Capture GPS location coordinates
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            async (position) => {
              const { latitude, longitude } = position.coords;
              try {
                await saveBatteryLog({
                  batteryPercentage: level,
                  latitude,
                  longitude,
                });
                
                notificationService.warning(
                  'Battery Critical Shield Active',
                  `Your location coordinates (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) have been synced to your circle.`
                );
              } catch (err) {
                console.error('LowBatteryGuardian: Failed to log critical battery location:', err);
              }
            },
            (geoError) => {
              console.error('LowBatteryGuardian: Geolocation acquisition failed:', geoError);
              // Save with fallback coordinates
              saveBatteryLog({
                batteryPercentage: level,
                latitude: 0,
                longitude: 0,
              }).catch(console.error);
            },
            { enableHighAccuracy: true, timeout: 10000 }
          );
        } else {
          // No Geolocation support
          saveBatteryLog({
            batteryPercentage: level,
            latitude: 0,
            longitude: 0,
          }).catch(console.error);
        }
      } else if (level > 15) {
        // Reset trigger if battery is charged above threshold
        hasTriggeredRef.current = false;
      }
    };

    // Monitor levels
    (navigator as any).getBattery().then((battery: any) => {
      batteryManager = battery;
      checkBatteryAndLog(battery);

      // Listen for level changes
      battery.addEventListener('levelchange', () => {
        checkBatteryAndLog(battery);
      });
    }).catch((err: any) => {
      console.error('LowBatteryGuardian: Failed to access Battery Manager:', err);
    });

    return () => {
      if (batteryManager) {
        batteryManager.removeEventListener('levelchange', () => {});
      }
    };
  }, [saveBatteryLog]);
};

export default useLowBatteryGuardian;
