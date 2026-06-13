import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  Phone, 
  Trash2, 
  Edit3, 
  ShieldCheck, 
  Plus, 
  ChevronRight, 
  X,
  UserCheck
} from 'lucide-react';
import { useSync } from '../../contexts/SyncContext';
import type { TrustedContact } from '../../types/models';
import { notificationService } from '../../services/notifications';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { ContactListSkeleton } from '../../components/ui/Skeletons';

export const TrustedCircleModule: React.FC = () => {
  const { contacts, saveContact, deleteContact } = useSync();
  const [loading, setLoading] = useState(true);

  // Search and view states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContact, setSelectedContact] = useState<TrustedContact | null>(null);

  // CRUD Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState<TrustedContact['relationship']>('Friend');
  const [notes, setNotes] = useState('');

  // Form validations
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  // Load Simulating
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setRelationship('Friend');
    setNotes('');
    setNameError('');
    setPhoneError('');
    setIsFormOpen(true);
  };

  const openEditModal = (contact: TrustedContact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setPhone(contact.phone);
    setRelationship(contact.relationship);
    setNotes(contact.notes);
    setNameError('');
    setPhoneError('');
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let valid = true;

    if (!name.trim()) {
      setNameError('Contact name is required.');
      valid = false;
    } else {
      setNameError('');
    }

    const phoneRegex = /^[+]?[0-9\s-]{8,15}$/;
    if (!phone.trim()) {
      setPhoneError('Phone number is required.');
      valid = false;
    } else if (!phoneRegex.test(phone.replace(/\s+/g, ''))) {
      setPhoneError('Please enter a valid telephone format.');
      valid = false;
    } else {
      setPhoneError('');
    }

    if (!valid) {
      notificationService.error('Form Invalid', 'Please check and fix input errors.');
      return;
    }

    try {
      const payload: any = {
        name: name.trim(),
        phone: phone.trim(),
        relationship,
        notes: notes.trim(),
      };
      if (editingId) {
        payload.id = editingId;
      }

      await saveContact(payload);
      setIsFormOpen(false);
      notificationService.success(
        `Contact ${editingId ? 'Edited' : 'Created'}`,
        `${name} has been added to your Trusted Circle security registry.`
      );
    } catch (err) {
      notificationService.error('Action Failed', 'Failed to update contact registry.');
    }
  };

  const handleDelete = async (id: string, contactName: string) => {
    if (window.confirm(`Are you sure you want to remove ${contactName} from your Trusted Circle?`)) {
      try {
        await deleteContact(id);
        notificationService.warning('Contact Removed', `${contactName} is no longer in your Trusted Circle.`);
      } catch (err) {
        notificationService.error('Action Failed', 'Failed to remove contact.');
      }
    }
  };

  // Fuzzy search filter
  const filteredContacts = contacts.filter((contact) => {
    const term = searchQuery.toLowerCase();
    return (
      contact.name.toLowerCase().includes(term) ||
      contact.relationship.toLowerCase().includes(term) ||
      contact.phone.includes(term)
    );
  });

  // Relationship Pill Color mapping (bright Headspace style)
  const getRelationshipColor = (rel: TrustedContact['relationship']) => {
    switch (rel) {
      case 'Mother':
        return 'bg-pink-50 text-pink-600 border-pink-200';
      case 'Father':
        return 'bg-blue-50 text-blue-600 border-blue-200';
      case 'Sister':
        return 'bg-[#FFE9E3] text-[#FF7A7A] border-[#FFD6C9]';
      case 'Guardian':
        return 'bg-amber-50 text-amber-600 border-amber-200';
      case 'Roommate':
        return 'bg-indigo-50 text-indigo-600 border-indigo-200';
      case 'Friend':
      default:
        return 'bg-[#FFE9E3] text-[#FF7A7A] border-[#FFD6C9]';
    }
  };

  if (loading) {
    return <ContactListSkeleton />;
  }

  return (
    <div className="flex flex-col gap-6 w-full font-sans selection:bg-[#7BC8A4] selection:text-white pb-6">
      
      {/* 1. Header Title */}
      <div className="flex items-center justify-between pl-1">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#2D3748] flex items-center gap-2">
            <Users className="text-[#7BC8A4]" size={24} />
            Trusted Circle
          </h1>
          <p className="text-slate-550 text-xs leading-relaxed">
            Manage the safety escorts authorized to receive distress alerts.
          </p>
        </div>
        
        {/* Circle Plus CTA */}
        <button
          onClick={openAddModal}
          className="w-10 h-10 rounded-2xl bg-[#7BC8A4] hover:bg-[#7BC8A4]/90 active:scale-95 transition-all text-white flex items-center justify-center cursor-pointer shadow shadow-[#7BC8A4]/25"
        >
          <Plus size={20} />
        </button>
      </div>

      {/* 2. Interactive Search Bar */}
      <div className="relative flex items-center shadow-sm rounded-2xl">
        <Search className="absolute left-4 text-slate-400 pointer-events-none" size={16} />
        <input
          type="text"
          placeholder="Fuzzy search by name or relationship..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white border-2 border-[#7BC8A4]/25 focus:border-[#7BC8A4] rounded-2xl py-3.5 pl-11 pr-4 text-[#2D3748] text-sm placeholder-slate-400 transition-all outline-none focus:ring-4 focus:ring-[#7BC8A4]/10"
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="absolute right-4 text-slate-450 hover:text-[#2D3748]"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* 3. Contacts Listing */}
      {filteredContacts.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 border border-dashed border-[#FFD6A5]/35 rounded-3xl bg-white text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-[#7BC8A4]/10 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] mb-4 shadow-inner">
            <Users size={28} />
          </div>
          <h3 className="font-extrabold text-[#2D3748] mb-1">Safety Circle Empty</h3>
          <p className="text-xs text-slate-500 max-w-[80%] leading-relaxed mb-6 font-medium">
            {searchQuery 
              ? 'No registered contacts match your current search terms.' 
              : 'Add trust escorts (parents, roommates, close friends) to establish your personal safety net.'}
          </p>
          {!searchQuery && (
            <Button size="sm" variant="outline" leftIcon={<UserPlus size={14} />} onClick={openAddModal}>
              Register Trust Contact
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredContacts.map((contact) => (
            <Card 
              key={contact.id} 
              hoverable
              noPadding 
              onClick={() => setSelectedContact(contact)}
              className="flex items-center justify-between p-4 border-[#FFD6A5]/25 bg-white hover:bg-[#7BC8A4]/5 shadow-sm"
            >
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#7BC8A4]/10 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] font-extrabold flex-shrink-0 select-none shadow-sm text-sm">
                  {contact.name.charAt(0).toUpperCase()}
                </div>

                <div className="flex flex-col min-w-0 pr-2">
                  <span className="text-sm font-extrabold text-[#2D3748] leading-tight truncate">
                    {contact.name}
                  </span>
                  
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-[9px] font-bold uppercase tracking-wider py-0.5 px-2 border rounded-full ${getRelationshipColor(contact.relationship)}`}>
                      {contact.relationship}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono font-semibold truncate leading-none pt-0.5">
                      {contact.phone}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => openEditModal(contact)}
                  className="p-2.5 rounded-xl bg-[#7BC8A4]/10 border border-[#7BC8A4]/20 hover:bg-[#7BC8A4]/15 text-[#7BC8A4] hover:text-[#2D3748] cursor-pointer transition-colors"
                  title="Edit Contact"
                >
                  <Edit3 size={14} />
                </button>
                <button
                  onClick={() => handleDelete(contact.id, contact.name)}
                  className="p-2.5 rounded-xl bg-rose-50 border border-rose-100 text-rose-500 hover:bg-rose-100 cursor-pointer transition-colors"
                  title="Remove Contact"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* --- CRUD Dialogs & Overlays --- */}

      {/* Contact Form Dialog */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingId ? 'Edit Trust Contact' : 'Register Safety Contact'}
      >
        <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
          <Input
            label="Full Name"
            placeholder="e.g. Anjali Verma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={nameError}
            required
          />

          <Input
            label="Phone Number"
            placeholder="e.g. +91 9876543210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={phoneError}
            required
            leftIcon={<Phone size={14} />}
          />

          <div className="flex flex-col gap-1.5 font-sans">
            <label className="text-xs font-bold uppercase tracking-wider text-[#2D3748]/75 pl-0.5">
              Relationship Category
            </label>
            <select
              value={relationship}
              onChange={(e) => setRelationship(e.target.value as any)}
              className="w-full bg-white border-2 border-[#FFD6A5]/35 focus:border-[#7BC8A4] rounded-2xl p-3.5 text-[#2D3748] text-sm transition-all outline-none cursor-pointer focus:ring-4 focus:ring-[#7BC8A4]/10 font-bold"
            >
              <option value="Mother">Mother</option>
              <option value="Father">Father</option>
              <option value="Friend">Friend</option>
              <option value="Sister">Sister</option>
              <option value="Guardian">Guardian</option>
              <option value="Roommate">Roommate</option>
            </select>
          </div>

          <Textarea
            label="Safety Instructions / Notes"
            placeholder="e.g. Usually available at night, or lives close by..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
          />

          <Button type="submit" fullWidth className="mt-2" leftIcon={<UserCheck size={16} />}>
            {editingId ? 'Save Registry Changes' : 'Confirm Registry Entry'}
          </Button>
        </form>
      </Modal>

      {/* Contact Details View modal */}
      <Modal
        isOpen={!!selectedContact}
        onClose={() => setSelectedContact(null)}
        title="Contact Safety Ledger"
      >
        {selectedContact && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4 border-b border-[#FFD6A5]/25 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#7BC8A4]/10 border border-[#7BC8A4]/25 flex items-center justify-center text-[#7BC8A4] font-extrabold text-lg select-none shadow-sm">
                {selectedContact.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-col min-w-0">
                <h3 className="text-base font-extrabold text-[#2D3748] leading-tight">
                  {selectedContact.name}
                </h3>
                <span className={`text-[9px] font-bold uppercase tracking-wider py-0.5 px-2 border rounded-full w-max mt-1 ${getRelationshipColor(selectedContact.relationship)}`}>
                  {selectedContact.relationship}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 pl-0.5">
                  Direct Line Connection
                </span>
                <a 
                  href={`tel:${selectedContact.phone}`}
                  className="flex items-center justify-between p-3.5 bg-white border border-[#FFD6A5]/35 rounded-2xl hover:bg-[#A8D8EA]/15 group transition-all text-[#2D3748] font-mono text-sm shadow-sm"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Phone size={14} className="text-[#FF7A7A]" />
                    {selectedContact.phone}
                  </span>
                  <ChevronRight size={14} className="text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </a>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 pl-0.5">
                  Contact Instructions & Notes
                </span>
                <div className="p-4 bg-[#FFFDFB] border border-[#FFD6A5]/25 rounded-2xl text-xs text-slate-650 leading-relaxed min-h-16 font-semibold shadow-inner">
                  {selectedContact.notes ? (
                    <p className="whitespace-pre-wrap">{selectedContact.notes}</p>
                  ) : (
                    <p className="text-slate-400 italic">No custom security notes recorded for this contact.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Offline sync metadata */}
            <div className="p-3 border border-[#FFD6A5]/25 bg-[#FFFDFB] rounded-2xl flex items-center justify-between text-[10px] font-mono text-slate-400 font-bold shadow-inner">
              <span className="flex items-center gap-1">
                <ShieldCheck size={12} className="text-[#7BC8A4]" />
                Active Trust Shield
              </span>
              <span>Updated: {new Date(selectedContact.updatedAt).toLocaleDateString()}</span>
            </div>

            <Button variant="secondary" fullWidth onClick={() => setSelectedContact(null)} className="mt-2">
              Close Passport
            </Button>
          </div>
        )}
      </Modal>

    </div>
  );
};

export default TrustedCircleModule;
