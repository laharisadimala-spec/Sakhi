import type { 
  UserProfile, 
  TrustedContact, 
  ActiveJourney, 
  RecentActivity,
  RideSnapshot,
  Incident,
  SafetyGroup,
  BatteryLog
} from '../types/models';

export interface PendingSyncItem {
  id: string; // Sync item UUID
  collection: 'profile' | 'contacts' | 'journeys' | 'rides' | 'incidents' | 'groups' | 'battery_logs';
  action: 'set' | 'delete';
  data: any;
  timestamp: number;
}

class IndexedDBService {
  private dbName = 'sakhi_db';
  private dbVersion = 2; // Incremented database version to trigger upgrades
  private db: IDBDatabase | null = null;

  init(): Promise<IDBDatabase> {
    if (this.db) return Promise.resolve(this.db);

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => {
        console.error('IndexedDB open error:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(request.result);
      };

      request.onupgradeneeded = () => {
        const db = request.result;
        
        // Base collections
        if (!db.objectStoreNames.contains('profile')) {
          db.createObjectStore('profile', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('contacts')) {
          db.createObjectStore('contacts', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('journeys')) {
          db.createObjectStore('journeys', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('recent_activities')) {
          db.createObjectStore('recent_activities', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sync_queue')) {
          db.createObjectStore('sync_queue', { keyPath: 'id' });
        }

        // New Advanced Stores
        if (!db.objectStoreNames.contains('rides')) {
          db.createObjectStore('rides', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('incidents')) {
          db.createObjectStore('incidents', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('groups')) {
          db.createObjectStore('groups', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('battery_logs')) {
          db.createObjectStore('battery_logs', { keyPath: 'id' });
        }
      };
    });
  }

  private async getStore(storeName: string, mode: IDBTransactionMode = 'readonly'): Promise<IDBObjectStore> {
    const db = await this.init();
    const transaction = db.transaction(storeName, mode);
    return transaction.objectStore(storeName);
  }

  // --- Profile Store ---
  async getProfile(userId: string): Promise<UserProfile | null> {
    const store = await this.getStore('profile');
    return new Promise((resolve) => {
      const request = store.get(userId);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => resolve(null);
    });
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    const store = await this.getStore('profile', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(profile);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- Contacts Store ---
  async getContacts(): Promise<TrustedContact[]> {
    const store = await this.getStore('contacts');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  }

  async saveContact(contact: TrustedContact): Promise<void> {
    const store = await this.getStore('contacts', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(contact);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async deleteContact(contactId: string): Promise<void> {
    const store = await this.getStore('contacts', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(contactId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- Journeys Store ---
  async getJourneys(): Promise<ActiveJourney[]> {
    const store = await this.getStore('journeys');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  }

  async saveJourney(journey: ActiveJourney): Promise<void> {
    const store = await this.getStore('journeys', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(journey);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- Recent Activities Store ---
  async getRecentActivities(): Promise<RecentActivity[]> {
    const store = await this.getStore('recent_activities');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const list = request.result || [];
        resolve(list.sort((a, b) => b.timestamp - a.timestamp));
      };
      request.onerror = () => resolve([]);
    });
  }

  async saveRecentActivity(activity: RecentActivity): Promise<void> {
    const store = await this.getStore('recent_activities', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(activity);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- Rides Store ---
  async getRides(): Promise<RideSnapshot[]> {
    const store = await this.getStore('rides');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  }

  async saveRide(ride: RideSnapshot): Promise<void> {
    const store = await this.getStore('rides', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(ride);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async deleteRide(rideId: string): Promise<void> {
    const store = await this.getStore('rides', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(rideId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- Incidents Store ---
  async getIncidents(): Promise<Incident[]> {
    const store = await this.getStore('incidents');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  }

  async saveIncident(incident: Incident): Promise<void> {
    const store = await this.getStore('incidents', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(incident);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async deleteIncident(incidentId: string): Promise<void> {
    const store = await this.getStore('incidents', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(incidentId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- Groups Store ---
  async getGroups(): Promise<SafetyGroup[]> {
    const store = await this.getStore('groups');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  }

  async saveGroup(group: SafetyGroup): Promise<void> {
    const store = await this.getStore('groups', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(group);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- Battery Logs Store ---
  async getBatteryLogs(): Promise<BatteryLog[]> {
    const store = await this.getStore('battery_logs');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  }

  async saveBatteryLog(log: BatteryLog): Promise<void> {
    const store = await this.getStore('battery_logs', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(log);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- Sync Queue Store ---
  async getSyncQueue(): Promise<PendingSyncItem[]> {
    const store = await this.getStore('sync_queue');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const queue = request.result || [];
        resolve(queue.sort((a, b) => a.timestamp - b.timestamp));
      };
      request.onerror = () => resolve([]);
    });
  }

  async addToSyncQueue(item: Omit<PendingSyncItem, 'id' | 'timestamp'> & { id?: string }): Promise<string> {
    const store = await this.getStore('sync_queue', 'readwrite');
    const id = item.id || crypto.randomUUID();
    const timestamp = Date.now();
    const syncItem: PendingSyncItem = { ...item, id, timestamp };

    return new Promise((resolve, reject) => {
      const request = store.put(syncItem);
      request.onsuccess = () => resolve(id);
      request.onerror = () => reject(request.error);
    });
  }

  async removeFromSyncQueue(id: string): Promise<void> {
    const store = await this.getStore('sync_queue', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clearSyncQueue(): Promise<void> {
    const store = await this.getStore('sync_queue', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

export const dbService = new IndexedDBService();
export default dbService;
