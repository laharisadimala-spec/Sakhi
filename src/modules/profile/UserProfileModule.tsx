import React, { useState, useRef, useEffect } from 'react';
import { 
  User, 
  Upload, 
  MapPin, 
  Heart, 
  Save 
} from 'lucide-react';
import { useSync } from '../../contexts/SyncContext';
import { storageService } from '../../services/storage';
import { notificationService } from '../../services/notifications';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Button from '../../components/ui/Button';
import { ProfileSkeleton } from '../../components/ui/Skeletons';

export const UserProfileModule: React.FC = () => {
  const { profile, updateProfile } = useSync();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [allergies, setAllergies] = useState('');
  const [medicalConditions, setMedicalConditions] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [collegeAddress, setCollegeAddress] = useState('');
  const [workAddress, setWorkAddress] = useState('');

  // Local validation state
  const [nameError, setNameError] = useState('');

  // Load Simulating
  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhotoUrl(profile.photoUrl || '');
      setBloodGroup(profile.bloodGroup || '');
      setAllergies(profile.allergies || '');
      setMedicalConditions(profile.medicalConditions || '');
      setHomeAddress(profile.homeAddress || '');
      setCollegeAddress(profile.collegeAddress || '');
      setWorkAddress(profile.workAddress || '');
      
      const timer = setTimeout(() => setLoading(false), 600);
      return () => clearTimeout(timer);
    }
  }, [profile]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type and size
    if (!file.type.startsWith('image/')) {
      notificationService.error('Invalid File Type', 'Please upload a valid image file.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      notificationService.error('File Too Large', 'Image size should not exceed 2MB.');
      return;
    }

    try {
      setSaving(true);
      // Convert to base64 for instant local cache
      const base64 = await storageService.fileToBase64(file);
      setPhotoUrl(base64);

      notificationService.success('Photo Cached', 'Profile photo updated locally and ready.');
    } catch (err) {
      notificationService.error('Upload Failed', 'Failed to load selected photo.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError('Name is a required field.');
      notificationService.error('Validation Failure', 'Please correct the validation errors first.');
      return;
    }
    setNameError('');

    try {
      setSaving(true);

      // 1. Upload photoUrl if it is in base64 format (if online & Firebase exists, this uploads it, otherwise returns base64 itself)
      let finalPhotoUrl = photoUrl;
      if (photoUrl && photoUrl.startsWith('data:image')) {
        finalPhotoUrl = await storageService.uploadProfilePhoto(profile?.id || 'anonymous', photoUrl);
      }

      // 2. Commit update
      await updateProfile({
        name: name.trim(),
        photoUrl: finalPhotoUrl,
        bloodGroup,
        allergies: allergies.trim(),
        medicalConditions: medicalConditions.trim(),
        homeAddress: homeAddress.trim(),
        collegeAddress: collegeAddress.trim(),
        workAddress: workAddress.trim(),
        emergencyNotes: profile?.emergencyNotes || '',
        trustedPlaces: profile?.trustedPlaces || [],
        safeZones: profile?.safeZones || [],
      });

      notificationService.success('Profile Saved', 'Your security profile and health details are synchronized.');
    } catch (error) {
      console.error(error);
      notificationService.error('Save Failure', 'Failed to save profile. Written to offline backup.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  return (
    <div className="flex flex-col gap-6 w-full font-sans selection:bg-[#7BC8A4] selection:text-white pb-6">
      
      {/* Visual title header */}
      <div className="flex flex-col gap-2 pl-1 select-none">
        <h1 className="text-[42px] font-black tracking-tight text-[#2D3748] leading-tight">
          User Security Profile
        </h1>
        <p className="text-slate-500 text-lg font-semibold leading-relaxed">
          Manage your personal identifiers, addresses, and emergency parameters.
        </p>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        
        {/* Photo Upload Section */}
        <Card className="flex flex-col items-center gap-4 p-6 border-[#FFD6A5]/25 bg-white shadow-sm">
          <div className="relative group">
            {photoUrl ? (
              <img 
                src={photoUrl} 
                alt="Profile Avatar" 
                className="w-24 h-24 rounded-full object-cover border-2 border-[#7BC8A4] shadow-xl"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-[#FFFDFB] border border-[#FFD6A5]/25 flex items-center justify-center text-slate-400 shadow-inner">
                <User size={36} />
              </div>
            )}
            
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 p-2 rounded-xl bg-[#7BC8A4] hover:bg-[#7BC8A4]/90 active:scale-95 transition-transform flex items-center justify-center text-white cursor-pointer shadow shadow-[#7BC8A4]/25 border border-[#7BC8A4]/10"
            >
              <Upload size={14} />
            </button>
          </div>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handlePhotoSelect} 
            className="hidden" 
            accept="image/*"
          />
          
          <div className="text-center flex flex-col gap-0.5">
            <span className="text-xs font-bold text-[#2D3748] uppercase tracking-wide">
              Security Avatar Photo
            </span>
            <span className="text-[10px] text-slate-500 leading-normal font-medium">
              Saved locally to IndexedDB for offline resilience.
            </span>
          </div>
        </Card>

        {/* 1. Core Profile Details */}
        <Card className="border-[#FFD6A5]/25 bg-white flex flex-col gap-4 shadow-sm">
          <Card.Header className="pb-2 border-[#FFD6A5]/20 mb-2">
            <div className="flex items-center gap-2 text-[#7BC8A4] font-bold text-xs uppercase tracking-wider">
              <User size={16} />
              Identity Profile Details
            </div>
          </Card.Header>
          
          <Input
            label="Full Name"
            placeholder="e.g. Priyanshi Sharma"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (e.target.value.trim()) setNameError('');
            }}
            error={nameError}
            required
          />

          <div className="flex flex-col gap-1.5 font-sans">
            <label className="text-xs font-bold uppercase tracking-wider text-[#2D3748]/75 pl-0.5">
              Blood Group
            </label>
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="w-full bg-white border-2 border-[#FFD6A5]/35 focus:border-[#7BC8A4] rounded-2xl p-3.5 text-[#2D3748] text-sm transition-all outline-none cursor-pointer focus:ring-4 focus:ring-[#7BC8A4]/10 font-bold"
            >
              <option value="">Select Blood Group</option>
              <option value="A+">A+ Positive</option>
              <option value="A-">A- Negative</option>
              <option value="B+">B+ Positive</option>
              <option value="B-">B- Negative</option>
              <option value="O+">O+ Positive</option>
              <option value="O-">O- Negative</option>
              <option value="AB+">AB+ Positive</option>
              <option value="AB-">AB- Negative</option>
            </select>
          </div>
        </Card>

        {/* 2. Medical Conditions (For Emergency Card) */}
        <Card className="border-[#FFD6A5]/25 bg-white flex flex-col gap-4 shadow-sm">
          <Card.Header className="pb-2 border-[#FFD6A5]/20 mb-2">
            <div className="flex items-center gap-2 text-[#7BC8A4] font-bold text-xs uppercase tracking-wider">
              <Heart size={16} />
              Emergency Health Details
            </div>
          </Card.Header>
          
          <Textarea
            label="Allergies (e.g. food, drug, dust)"
            placeholder="e.g. Penicillin, Peanuts (NIL if none)"
            value={allergies}
            onChange={(e) => setAllergies(e.target.value)}
          />

          <Textarea
            label="Chronic Medical Conditions & Notes"
            placeholder="e.g. Asthma (carries inhaler), Type 1 Diabetes (NIL if none)"
            value={medicalConditions}
            onChange={(e) => setMedicalConditions(e.target.value)}
          />
        </Card>

        {/* 3. Address Coordinates */}
        <Card className="border-[#FFD6A5]/25 bg-white flex flex-col gap-4 shadow-sm">
          <Card.Header className="pb-2 border-[#FFD6A5]/20 mb-2">
            <div className="flex items-center gap-2 text-[#7BC8A4] font-bold text-xs uppercase tracking-wider">
              <MapPin size={16} />
              Address Destinations
            </div>
          </Card.Header>
          
          <Textarea
            label="Home Address"
            placeholder="Complete home location..."
            value={homeAddress}
            onChange={(e) => setHomeAddress(e.target.value)}
            rows={2}
          />

          <Textarea
            label="College/University Address"
            placeholder="Complete college details..."
            value={collegeAddress}
            onChange={(e) => setCollegeAddress(e.target.value)}
            rows={2}
          />

          <Textarea
            label="Office/Work Address"
            placeholder="Complete office coordinates..."
            value={workAddress}
            onChange={(e) => setWorkAddress(e.target.value)}
            rows={2}
          />
        </Card>

        {/* Save CTA */}
        <Button 
          type="submit" 
          fullWidth 
          loading={saving} 
          leftIcon={<Save size={18} />}
          className="text-lg py-4 shadow-md shadow-[#7BC8A4]/25"
        >
          Commit Profile Updates
        </Button>
      </form>
    </div>
  );
};

export default UserProfileModule;
