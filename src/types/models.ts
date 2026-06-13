export interface UserProfile {
  id: string; // Anonymous UUID
  name: string;
  photoUrl: string; // Base64 or Storage URL
  bloodGroup: string;
  allergies: string;
  medicalConditions: string;
  homeAddress: string;
  collegeAddress: string;
  workAddress: string;
  emergencyNotes?: string; // Medical instructions
  trustedPlaces?: TrustedPlace[]; // One-tap journey places
  safeZones?: SafeZone[]; // Automated alerts
  createdAt: number;
  updatedAt: number;

  // Real-time tracking properties for circles
  lastLatitude?: number;
  lastLongitude?: number;
  lastUpdated?: number;
  batteryLevel?: number;
  activeJourneyId?: string;
}

export interface TrustedPlace {
  id: string;
  name: 'Home' | 'Hostel' | 'College' | 'Office' | 'Friend\'s House' | string;
  address: string;
  latitude?: number;
  longitude?: number;
}

export interface SafeZone {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number; // in meters
}

export interface TrustedContact {
  id: string; // Contact UUID
  userId: string; // Link to anonymous UUID
  name: string;
  phone: string;
  relationship: 'Mother' | 'Father' | 'Friend' | 'Sister' | 'Guardian' | 'Roommate';
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface ActiveJourney {
  id: string;
  userId: string;
  status: 'active' | 'paused' | 'completed' | 'canceled';
  startLocation: string;
  destination: string;
  distance: string; // e.g., "4.8 km"
  eta: string; // e.g., "18 mins"
  duration: string; // e.g., "12 mins" (elapsed time)
  comfortModeActive: boolean;
  comfortScore?: number; // 1-5 rating
  comfortJournal?: 'safe' | 'uncomfortable' | 'unsafe'; // Comfort Journal selection
  
  // Public Transport Mode extensions
  transportType?: 'bus' | 'train' | 'cab' | 'auto' | 'other';
  transportNumber?: string; // Bus / Train Number
  coachNumber?: string;
  seatNumber?: string;

  // Safety countdown
  expectedArrivalTime?: number; // timestamp
  routeDeviated?: boolean;

  createdAt: number;
  updatedAt: number;

  // Path history & coordinates mapping
  startLat?: number;
  startLng?: number;
  destLat?: number;
  destLng?: number;
  pathCoords?: [number, number][]; // coordinates as [lat, lng] arrays
  moodBefore?: 'relaxed' | 'confident' | 'nervous' | 'stressed' | string;
}

export interface SafetyTip {
  id: string;
  title: string;
  description: string;
  category: 'transit' | 'night' | 'digital' | 'general';
}

export interface RecentActivity {
  id: string;
  userId: string;
  type: 'journey' | 'contact' | 'profile' | 'sos' | 'theme' | 'incident' | 'group' | 'battery' | 'safe-zone';
  description: string;
  timestamp: number;
}

// --- 1. Ride Snapshot ---
export interface RideSnapshot {
  id: string;
  userId: string;
  driverName: string;
  vehicleNumber: string;
  photoUrl: string; // Firebase Storage or base64 local
  createdAt: number;
}

// --- 2. Incident Vault ---
export interface Incident {
  id: string;
  userId: string;
  category: 'harassment' | 'suspicious' | 'unsafe-route' | 'stalking' | 'accident' | 'other';
  notes: string;
  photoUrl?: string; // Evidentiary Photo
  audioUrl?: string; // Evidentiary Audio
  vehicleNumber?: string;
  timestamp: number;

  // Real GPS parameters
  latitude?: number;
  longitude?: number;
  locationAddress?: string;
}

// --- 3. Circle Mode (Groups) ---
export interface SafetyGroup {
  id: string;
  name: string;
  inviteCode: string;
  creatorId: string;
  creatorName: string;
  members: {
    userId: string;
    name: string;
    role: 'creator' | 'member';
    joinedAt: number;
  }[];
}

// --- 4. Low Battery Log ---
export interface BatteryLog {
  id: string;
  userId: string;
  batteryPercentage: number;
  latitude: number;
  longitude: number;
  timestamp: number;
  synced: boolean;
}

