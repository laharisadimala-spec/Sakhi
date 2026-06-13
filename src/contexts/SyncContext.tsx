import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { dbService } from '../services/indexedDB';
import { db, isFirebaseConfigured } from '../services/firebase';
import { notificationService } from '../services/notifications';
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

import { 
  doc, 
  setDoc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  onSnapshot,
  getDocs
} from 'firebase/firestore';

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'local-only';

interface SyncContextType {
  profile: UserProfile | null;
  contacts: TrustedContact[];
  journeys: ActiveJourney[];
  activities: RecentActivity[];
  rides: RideSnapshot[];
  incidents: Incident[];
  groups: SafetyGroup[];
  syncStatus: SyncStatus;
  
  // Base CRUD APIs
  updateProfile: (profile: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  saveContact: (contact: Omit<TrustedContact, 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteContact: (id: string) => Promise<void>;
  saveJourney: (journey: Omit<ActiveJourney, 'userId' | 'createdAt' | 'updatedAt' | 'id'> & { id?: string, status: ActiveJourney['status'] }) => Promise<void>;
  addActivity: (type: RecentActivity['type'], description: string) => Promise<void>;
  forceSync: () => Promise<void>;

  // Ride Snapshot CRUD
  saveRideSnapshot: (ride: Omit<RideSnapshot, 'userId' | 'createdAt' | 'id'> & { id?: string }) => Promise<void>;
  deleteRideSnapshot: (id: string) => Promise<void>;

  // Incident Vault CRUD
  saveIncident: (incident: Omit<Incident, 'userId' | 'timestamp' | 'id'> & { id?: string }) => Promise<void>;
  deleteIncident: (id: string) => Promise<void>;

  // Circle Mode (Groups) CRUD
  createGroup: (name: string, creatorName: string) => Promise<string>;
  joinGroup: (inviteCode: string, memberName: string) => Promise<void>;
  leaveGroup: (groupId: string) => Promise<void>;

  // Battery Logs CRUD
  saveBatteryLog: (log: Omit<BatteryLog, 'userId' | 'timestamp' | 'synced' | 'id'> & { id?: string }) => Promise<void>;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

export const SyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userId } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [journeys, setJourneys] = useState<ActiveJourney[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [rides, setRides] = useState<RideSnapshot[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [groups, setGroups] = useState<SafetyGroup[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('synced');

  // Handle Online / Offline Connectivity
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setSyncStatus('local-only');
      return;
    }

    const updateOnlineStatus = () => {
      if (navigator.onLine) {
        setSyncStatus('syncing');
        processSyncQueue().then(() => setSyncStatus('synced'));
      } else {
        setSyncStatus('offline');
      }
    };

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    updateOnlineStatus();

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, [userId]);

  // Load cache from IndexedDB
  const loadLocalData = useCallback(async () => {
    if (!userId) return;
    try {
      await dbService.init();

      // Profile
      const cachedProfile = await dbService.getProfile(userId);
      if (cachedProfile) {
        setProfile(cachedProfile);
      } else {
        const emptyProfile: UserProfile = {
          id: userId,
          name: '',
          photoUrl: '',
          bloodGroup: '',
          allergies: '',
          medicalConditions: '',
          homeAddress: '',
          collegeAddress: '',
          workAddress: '',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        await dbService.saveProfile(emptyProfile);
        setProfile(emptyProfile);
      }

      // Contacts
      const cachedContacts = await dbService.getContacts();
      setContacts(cachedContacts.filter((c) => c.userId === userId));

      // Journeys
      const cachedJourneys = await dbService.getJourneys();
      setJourneys(cachedJourneys.filter((j) => j.userId === userId).sort((a, b) => b.createdAt - a.createdAt));

      // Recent Activities
      const cachedActivities = await dbService.getRecentActivities();
      setActivities(cachedActivities.filter((a) => a.userId === userId));

      // Ride Snapshots
      const cachedRides = await dbService.getRides();
      setRides(cachedRides.filter((r) => r.userId === userId));

      // Incidents
      const cachedIncidents = await dbService.getIncidents();
      setIncidents(cachedIncidents.filter((i) => i.userId === userId).sort((a, b) => b.timestamp - a.timestamp));

      // Groups
      const cachedGroups = await dbService.getGroups();
      setGroups(cachedGroups.filter((g) => g.members.some((m) => m.userId === userId)));
    } catch (error) {
      console.error('SyncContext: Failed to load cached data:', error);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) {
      loadLocalData();
    }
  }, [userId, loadLocalData]);

  // Firestore Real-time Collections subscriptions
  useEffect(() => {
    if (!userId || !isFirebaseConfigured || !db) return;

    // 1. Profile Subscription
    const profileDocRef = doc(db, 'profiles', userId);
    const unsubscribeProfile = onSnapshot(profileDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const remoteProfile = docSnap.data() as UserProfile;
        dbService.saveProfile(remoteProfile);
        setProfile(remoteProfile);
      }
    }, (err) => console.warn('SyncContext: Firestore Profile subscription disabled:', err));

    // 2. Contacts Subscription
    const contactsQuery = query(collection(db, 'contacts'), where('userId', '==', userId));
    const unsubscribeContacts = onSnapshot(contactsQuery, (querySnap) => {
      const remoteContacts: TrustedContact[] = [];
      querySnap.forEach((docSnap) => {
        remoteContacts.push(docSnap.data() as TrustedContact);
      });
      remoteContacts.forEach((contact) => dbService.saveContact(contact));
      setContacts(remoteContacts);
    }, (err) => console.warn('SyncContext: Firestore Contacts subscription disabled:', err));

    // 3. Journeys Subscription
    const journeysQuery = query(collection(db, 'journeys'), where('userId', '==', userId));
    const unsubscribeJourneys = onSnapshot(journeysQuery, (querySnap) => {
      const remoteJourneys: ActiveJourney[] = [];
      querySnap.forEach((docSnap) => {
        remoteJourneys.push(docSnap.data() as ActiveJourney);
      });
      remoteJourneys.forEach((journey) => dbService.saveJourney(journey));
      setJourneys(remoteJourneys.sort((a, b) => b.createdAt - a.createdAt));
    }, (err) => console.warn('SyncContext: Firestore Journeys subscription disabled:', err));

    // 4. Rides Subscription
    const ridesQuery = query(collection(db, 'rides'), where('userId', '==', userId));
    const unsubscribeRides = onSnapshot(ridesQuery, (querySnap) => {
      const remoteRides: RideSnapshot[] = [];
      querySnap.forEach((docSnap) => {
        remoteRides.push(docSnap.data() as RideSnapshot);
      });
      remoteRides.forEach((ride) => dbService.saveRide(ride));
      setRides(remoteRides);
    }, (err) => console.warn('SyncContext: Firestore Rides subscription disabled:', err));

    // 5. Incidents Subscription
    const incidentsQuery = query(collection(db, 'incidents'), where('userId', '==', userId));
    const unsubscribeIncidents = onSnapshot(incidentsQuery, (querySnap) => {
      const remoteIncidents: Incident[] = [];
      querySnap.forEach((docSnap) => {
        remoteIncidents.push(docSnap.data() as Incident);
      });
      remoteIncidents.forEach((incident) => dbService.saveIncident(incident));
      setIncidents(remoteIncidents.sort((a, b) => b.timestamp - a.timestamp));
    }, (err) => console.warn('SyncContext: Firestore Incidents subscription disabled:', err));

    // 6. Safety Groups Subscription
    // Standard query for members tracking (fallback query fetches all user linked groups)
    const fallbackGroupsQuery = query(collection(db, 'groups'));
    const unsubscribeGroups = onSnapshot(fallbackGroupsQuery, (querySnap) => {
      const remoteGroups: SafetyGroup[] = [];
      querySnap.forEach((docSnap) => {
        const group = docSnap.data() as SafetyGroup;
        if (group.members.some((m) => m.userId === userId)) {
          remoteGroups.push(group);
        }
      });
      remoteGroups.forEach((g) => dbService.saveGroup(g));
      setGroups(remoteGroups);
    }, (err) => console.warn('SyncContext: Firestore Groups subscription disabled:', err));

    return () => {
      unsubscribeProfile();
      unsubscribeContacts();
      unsubscribeJourneys();
      unsubscribeRides();
      unsubscribeIncidents();
      unsubscribeGroups();
    };
  }, [userId, profile?.name]);

  // Sync Queue Background Processor
  async function processSyncQueue(): Promise<void> {
    if (!isFirebaseConfigured || !db || !navigator.onLine) return;

    try {
      const queue = await dbService.getSyncQueue();
      if (queue.length === 0) return;

      console.log(`SyncContext: Processing queue of size ${queue.length}...`);

      for (const item of queue) {
        try {
          const docRef = doc(db, item.collection, item.id);
          if (item.action === 'set') {
            await setDoc(docRef, item.data, { merge: true });
          } else if (item.action === 'delete') {
            await deleteDoc(docRef);
          }
          await dbService.removeFromSyncQueue(item.id);
        } catch (itemErr) {
          console.error(`SyncContext: Failed to sync item ${item.id}:`, itemErr);
          return;
        }
      }

      notificationService.success('Cloud Sync Complete', 'All offline safety assets synced successfully.');
    } catch (queueErr) {
      console.error('SyncContext: Error processing sync queue:', queueErr);
    }
  }

  // Push updates to cloud
  const pushToCloud = async (
    collectionName: 'profiles' | 'contacts' | 'journeys' | 'rides' | 'incidents' | 'groups' | 'battery_logs',
    docId: string,
    action: 'set' | 'delete',
    data: any
  ) => {
    if (!isFirebaseConfigured || !db) return;

    if (navigator.onLine) {
      try {
        const docRef = doc(db, collectionName, docId);
        if (action === 'set') {
          await setDoc(docRef, data, { merge: true });
        } else if (action === 'delete') {
          await deleteDoc(docRef);
        }
      } catch (err) {
        console.warn('SyncContext: Online push failed, saving to offline cache sync-queue:', err);
        await dbService.addToSyncQueue({
          id: docId,
          collection: collectionName === 'profiles' ? 'profile' : collectionName as any,
          action,
          data,
        });
      }
    } else {
      await dbService.addToSyncQueue({
        id: docId,
        collection: collectionName === 'profiles' ? 'profile' : collectionName as any,
        action,
        data,
      });
    }
  };

  // --- CRUD Operations ---

  // 1. Profile CRUD
  const updateProfile = async (profileData: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!userId) return;

    const time = Date.now();
    const updated: UserProfile = {
      ...profileData,
      id: userId,
      createdAt: profile?.createdAt || time,
      updatedAt: time,
    };

    setProfile(updated);
    await dbService.saveProfile(updated);
    await addActivity('profile', 'Updated emergency health card and profile addresses.');
    await pushToCloud('profiles', userId, 'set', updated);
  };

  // 2. Contacts CRUD
  const saveContact = async (contactData: Omit<TrustedContact, 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
    if (!userId) return;

    const id = contactData.id || crypto.randomUUID();
    const time = Date.now();
    const existing = contacts.find((c) => c.id === id);

    const updated: TrustedContact = {
      ...contactData,
      id,
      userId,
      createdAt: existing?.createdAt || time,
      updatedAt: time,
    };

    setContacts((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [...prev, updated];
    });

    await dbService.saveContact(updated);
    await addActivity('contact', `${existing ? 'Edited' : 'Added'} trusted circle contact: ${updated.name}.`);
    await pushToCloud('contacts', id, 'set', updated);
  };

  const deleteContact = async (id: string) => {
    if (!userId) return;

    const contactToDelete = contacts.find((c) => c.id === id);
    if (!contactToDelete) return;

    setContacts((prev) => prev.filter((c) => c.id !== id));
    await dbService.deleteContact(id);
    await addActivity('contact', `Removed trusted contact: ${contactToDelete.name}.`);
    await pushToCloud('contacts', id, 'delete', null);
  };

  // 3. Journeys CRUD
  const saveJourney = async (journeyData: Omit<ActiveJourney, 'userId' | 'createdAt' | 'updatedAt' | 'id'> & { id?: string, status: ActiveJourney['status'] }) => {
    if (!userId) return;

    const id = journeyData.id || crypto.randomUUID();
    const time = Date.now();
    const existing = journeys.find((j) => j.id === id);
    const updated: ActiveJourney = {
      id,
      userId,
      startLocation: journeyData.startLocation,
      destination: journeyData.destination,
      distance: journeyData.distance || '0.0 km',
      eta: journeyData.eta || 'N/A',
      duration: journeyData.duration || '0m',
      comfortModeActive: journeyData.comfortModeActive || false,
      comfortScore: journeyData.comfortScore || undefined,
      comfortJournal: journeyData.comfortJournal || undefined,
      status: journeyData.status,
      createdAt: existing?.createdAt || time,
      updatedAt: time,
      startLat: journeyData.startLat || undefined,
      startLng: journeyData.startLng || undefined,
      destLat: journeyData.destLat || undefined,
      destLng: journeyData.destLng || undefined,
      pathCoords: journeyData.pathCoords || undefined,
    };

    setJourneys((prev) => {
      const idx = prev.findIndex((j) => j.id === id);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [updated, ...prev];
    });

    await dbService.saveJourney(updated);
    
    if (journeyData.status === 'active' && !existing) {
      await addActivity('journey', `Started safety journey to ${updated.destination}.`);
    } else if (journeyData.status === 'completed') {
      await addActivity('journey', `Arrived safely at ${updated.destination}. Rating comfort scores.`);
    }

    await pushToCloud('journeys', id, 'set', updated);
  };

  // 4. Ride Snapshot CRUD
  const saveRideSnapshot = async (rideData: Omit<RideSnapshot, 'userId' | 'createdAt' | 'id'> & { id?: string }) => {
    if (!userId) return;

    const id = rideData.id || crypto.randomUUID();
    const time = Date.now();

    const updated: RideSnapshot = {
      ...rideData,
      id,
      userId,
      createdAt: time,
    };

    setRides((prev) => [updated, ...prev]);
    await dbService.saveRide(updated);
    await addActivity('journey', `Saved Ride Snapshot for vehicle: ${updated.vehicleNumber}.`);
    await pushToCloud('rides', id, 'set', updated);
  };

  const deleteRideSnapshot = async (id: string) => {
    if (!userId) return;

    setRides((prev) => prev.filter((r) => r.id !== id));
    await dbService.deleteRide(id);
    await addActivity('journey', 'Deleted a vehicle ride snapshot.');
    await pushToCloud('rides', id, 'delete', null);
  };

  // 5. Incident Vault CRUD
  const saveIncident = async (incidentData: Omit<Incident, 'userId' | 'timestamp' | 'id'> & { id?: string }) => {
    if (!userId) return;

    const id = incidentData.id || crypto.randomUUID();
    const time = Date.now();

    const updated: Incident = {
      ...incidentData,
      id,
      userId,
      timestamp: time,
    };

    setIncidents((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [updated, ...prev];
    });

    await dbService.saveIncident(updated);
    await addActivity('incident', `Logged incident in Vault under category: ${updated.category}.`);
    await pushToCloud('incidents', id, 'set', updated);
  };

  const deleteIncident = async (id: string) => {
    if (!userId) return;

    setIncidents((prev) => prev.filter((i) => i.id !== id));
    await dbService.deleteIncident(id);
    await addActivity('incident', 'Deleted evidentiary incident record from Vault.');
    await pushToCloud('incidents', id, 'delete', null);
  };

  // 6. Circle Mode Groups CRUD
  const createGroup = async (name: string, creatorName: string): Promise<string> => {
    if (!userId) return '';

    const id = crypto.randomUUID();
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newGroup: SafetyGroup = {
      id,
      name: name.trim(),
      inviteCode,
      creatorId: userId,
      creatorName: creatorName.trim(),
      members: [
        {
          userId,
          name: creatorName.trim(),
          role: 'creator',
          joinedAt: Date.now()
        }
      ]
    };

    setGroups((prev) => [...prev, newGroup]);
    await dbService.saveGroup(newGroup);
    await addActivity('group', `Created Safety Circle Group: "${newGroup.name}" (Code: ${inviteCode}).`);
    await pushToCloud('groups', id, 'set', newGroup);

    return inviteCode;
  };

  const joinGroup = async (inviteCode: string, memberName: string): Promise<void> => {
    if (!userId) return;

    // Local sandbox group join fallback (if offline or Firebase unconfigured)
    if (!isFirebaseConfigured || !db || !navigator.onLine) {
      const cached = await dbService.getGroups();
      const match = cached.find((g) => g.inviteCode === inviteCode.toUpperCase());
      
      if (match) {
        if (match.members.some((m) => m.userId === userId)) {
          notificationService.info('Already Member', `You are already a member of ${match.name}.`);
          return;
        }

        const updatedMembers = [
          ...match.members, 
          { userId, name: memberName.trim(), role: 'member' as const, joinedAt: Date.now() }
        ];
        const updatedGroup = { ...match, members: updatedMembers };

        setGroups((prev) => prev.map((g) => g.id === match.id ? updatedGroup : g));
        await dbService.saveGroup(updatedGroup);
        await addActivity('group', `Joined Safety Circle Group: "${match.name}".`);
        return;
      }
      throw new Error('Group invite code not found in local cache.');
    }

    try {
      // Query Firestore
      const groupColl = collection(db, 'groups');
      const q = query(groupColl, where('inviteCode', '==', inviteCode.toUpperCase()));
      const snap = await getDocs(q);

      if (snap.empty) {
        throw new Error('Invalid invite code. Group not found.');
      }

      const docSnap = snap.docs[0];
      const match = docSnap.data() as SafetyGroup;

      if (match.members.some((m) => m.userId === userId)) {
        notificationService.info('Already Member', `You are already a member of ${match.name}.`);
        return;
      }

      const updatedMembers = [
        ...match.members, 
        { userId, name: memberName.trim(), role: 'member' as const, joinedAt: Date.now() }
      ];
      const updatedGroup = { ...match, members: updatedMembers };

      setGroups((prev) => {
        const idx = prev.findIndex((g) => g.id === updatedGroup.id);
        if (idx > -1) {
          const next = [...prev];
          next[idx] = updatedGroup;
          return next;
        }
        return [...prev, updatedGroup];
      });

      await dbService.saveGroup(updatedGroup);
      await addActivity('group', `Joined Safety Circle Group: "${match.name}".`);
      await pushToCloud('groups', updatedGroup.id, 'set', updatedGroup);
    } catch (err: any) {
      console.error(err);
      throw new Error(err.message || 'Failed to join group.', { cause: err });
    }
  };

  const leaveGroup = async (groupId: string) => {
    if (!userId) return;

    const group = groups.find((g) => g.id === groupId);
    if (!group) return;

    const updatedMembers = group.members.filter((m) => m.userId !== userId);
    
    if (updatedMembers.length === 0 || group.creatorId === userId) {
      // Creator leaves or empty members -> Delete group
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      // Cloud delete
      await pushToCloud('groups', groupId, 'delete', null);
      await addActivity('group', `Disbanded Safety Group Circle: "${group.name}".`);
    } else {
      const updatedGroup = { ...group, members: updatedMembers };
      setGroups((prev) => prev.map((g) => g.id === groupId ? updatedGroup : g));
      await dbService.saveGroup(updatedGroup);
      await pushToCloud('groups', groupId, 'set', updatedGroup);
      await addActivity('group', `Left Safety Group Circle: "${group.name}".`);
    }
  };

  // 7. Battery Logs CRUD
  const saveBatteryLog = async (logData: Omit<BatteryLog, 'userId' | 'timestamp' | 'synced' | 'id'> & { id?: string }) => {
    if (!userId) return;

    const id = crypto.randomUUID();
    const time = Date.now();
    const updated: BatteryLog = {
      ...logData,
      id,
      userId,
      timestamp: time,
      synced: navigator.onLine && isFirebaseConfigured,
    };

    await dbService.saveBatteryLog(updated);
    await addActivity('battery', `Battery low guardian triggered: location saved at ${logData.batteryPercentage}% battery.`);
    await pushToCloud('battery_logs', id, 'set', updated);
  };

  // 8. General Activity Logs
  const addActivity = async (type: RecentActivity['type'], description: string) => {
    if (!userId) return;

    const activity: RecentActivity = {
      id: crypto.randomUUID(),
      userId,
      type,
      description,
      timestamp: Date.now(),
    };

    setActivities((prev) => [activity, ...prev].slice(0, 50));
    await dbService.saveRecentActivity(activity);
  };

  const forceSync = async () => {
    if (!isFirebaseConfigured) return;
    setSyncStatus('syncing');
    await processSyncQueue();
    await loadLocalData();
    setSyncStatus('synced');
  };

  return (
    <SyncContext.Provider
      value={{
        profile,
        contacts,
        journeys,
        activities,
        rides,
        incidents,
        groups,
        syncStatus,
        updateProfile,
        saveContact,
        deleteContact,
        saveJourney,
        addActivity,
        forceSync,
        saveRideSnapshot,
        deleteRideSnapshot,
        saveIncident,
        deleteIncident,
        createGroup,
        joinGroup,
        leaveGroup,
        saveBatteryLog,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => {
  const context = useContext(SyncContext);
  if (context === undefined) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
};
