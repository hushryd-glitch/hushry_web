'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAndClearRedirectUrl, isValidRedirectUrl, hasRedirectUrl } from '@/lib/redirectService';

/**
 * @typedef {Object} EmergencyContact
 * @property {string} _id - Contact ID
 * @property {string} name - Contact name
 * @property {string} phone - Contact phone number
 * @property {string} relationship - Relationship to user
 */

/**
 * @typedef {Object} EmergencyContactsProps
 * @property {EmergencyContact[]} contacts - Initial contacts array
 * @property {Function} onUpdate - Called when contacts are updated
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

const RELATIONSHIP_OPTIONS = [
  'Parent',
  'Spouse',
  'Sibling',
  'Child',
  'Friend',
  'Other',
];

/**
 * EmergencyContacts component for managing emergency contacts
 * Requirements: 3.2, 3.3, 8.3 - Display and manage emergency contacts with add/edit/delete and redirect support
 */
export default function EmergencyContacts({ contacts: propContacts, onUpdate }) {
  const router = useRouter();
  const [contacts, setContacts] = useState(propContacts || []);
  const [loading, setLoading] = useState(!propContacts);
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    relationship: '',
  });

  useEffect(() => {
    if (!propContacts) {
      fetchContacts();
    } else {
      setContacts(propContacts);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync propContacts when they change from parent
  useEffect(() => {
    if (propContacts) {
      setContacts(propContacts);
    }
  }, [propContacts]);


  const fetchContacts = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      
      // Check if token exists before making request
      if (!token) {
        setError('Please log in to view emergency contacts.');
        setLoading(false);
        return;
      }
      
      const response = await fetch(`${API_BASE_URL}/profile/emergency-contacts`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError('Session expired. Please log in again.');
          return;
        }
        throw new Error('Failed to fetch contacts');
      }

      const data = await response.json();
      setContacts(data.contacts || []);
    } catch (err) {
      setError('Failed to load emergency contacts.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', phone: '', relationship: '' });
    setEditingContact(null);
    setError('');
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (contact) => {
    setFormData({
      name: contact.name,
      phone: contact.phone,
      relationship: contact.relationship,
    });
    setEditingContact(contact);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    resetForm();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Prevent unnecessary updates if value hasn't changed
    setFormData((prev) => {
      if (prev[name] === value) return prev;
      return { ...prev, [name]: value };
    });
    setError('');
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      setError('Name is required');
      return false;
    }
    if (!formData.phone.trim()) {
      setError('Phone number is required');
      return false;
    }
    // Basic phone validation
    const phoneRegex = /^\+?[1-9]\d{6,14}$/;
    if (!phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
      setError('Please enter a valid phone number');
      return false;
    }
    if (!formData.relationship.trim()) {
      setError('Relationship is required');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setProcessing(true);
    setError('');

    try {
      const token = localStorage.getItem('authToken');
      
      // Check if token exists before making request
      if (!token) {
        setError('Session expired. Please log in again.');
        setProcessing(false);
        return;
      }
      
      const url = editingContact
        ? `${API_BASE_URL}/profile/emergency-contacts/${editingContact._id}`
        : `${API_BASE_URL}/profile/emergency-contacts`;
      
      // Create a clean payload to avoid any circular reference issues
      const payload = {
        name: String(formData.name || '').trim(),
        phone: String(formData.phone || '').trim(),
        relationship: String(formData.relationship || '').trim()
      };
      
      const response = await fetch(url, {
        method: editingContact ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        throw new Error('Invalid response from server');
      }

      if (!response.ok) {
        // Ensure error message is a string to avoid circular reference issues
        const errorMsg = typeof data.error === 'string' 
          ? data.error 
          : (typeof data.message === 'string' ? data.message : 'Failed to save contact');
        throw new Error(errorMsg);
      }

      let updatedContacts;
      if (editingContact) {
        updatedContacts = contacts.map((c) => (c._id === editingContact._id ? data.contact : c));
        setContacts(updatedContacts);
      } else {
        updatedContacts = [...contacts, data.contact];
        setContacts(updatedContacts);
      }

      if (typeof onUpdate === 'function') {
        try {
          onUpdate(editingContact ? 'update' : 'add', data.contact);
        } catch (callbackErr) {
          console.error('onUpdate callback error:', callbackErr);
        }
      }

      closeModal();
      setSuccess('Emergency contact saved successfully!');

      // Check for redirect after adding first emergency contact (Requirement 3.3)
      // This completes the profile if name is already set
      if (!editingContact && hasRedirectUrl()) {
        // Use setTimeout to avoid potential state update conflicts
        setTimeout(async () => {
          try {
            const profileResponse = await fetch(`${API_BASE_URL}/profile`, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            });
            const profileData = await profileResponse.json();
            
            if (profileResponse.ok && profileData.user) {
              // Simple check: profile is complete if user has name and at least one contact
              const hasName = profileData.user.name && profileData.user.name.trim().length > 0;
              const hasContacts = updatedContacts.length > 0;
              
              if (hasName && hasContacts) {
                const redirectUrl = getAndClearRedirectUrl();
                if (redirectUrl && isValidRedirectUrl(redirectUrl)) {
                  router.push(redirectUrl);
                }
              }
            }
          } catch (profileErr) {
            console.error('Failed to check profile completion:', profileErr);
          }
        }, 500);
      }
    } catch (err) {
      // Safely extract error message to avoid circular reference issues
      const errorMessage = err instanceof Error 
        ? err.message 
        : (typeof err === 'string' ? err : 'Failed to save contact. Please try again.');
      setError(errorMessage);
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async (contactId) => {
    if (!confirm('Are you sure you want to delete this emergency contact?')) {
      return;
    }

    setProcessing(true);
    try {
      const token = localStorage.getItem('authToken');
      
      // Check if token exists before making request
      if (!token) {
        setError('Session expired. Please log in again.');
        setProcessing(false);
        return;
      }
      
      const response = await fetch(
        `${API_BASE_URL}/profile/emergency-contacts/${contactId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          setError('Session expired. Please log in again.');
          return;
        }
        throw new Error('Failed to delete contact');
      }

      setContacts((prev) => prev.filter((c) => c._id !== contactId));

      if (onUpdate) {
        onUpdate('delete', { _id: contactId });
      }
    } catch (err) {
      setError('Failed to delete contact. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-16 bg-gray-200 rounded"></div>
          <div className="h-16 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Emergency Contacts</h2>
          <p className="text-sm text-gray-500">
            These contacts will be notified in case of an SOS alert
          </p>
        </div>
        {contacts.length < 5 && (
          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors"
          >
            Add Contact
          </button>
        )}
      </div>

      <div className="p-6">
        {/* Success Message */}
        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-600">{success}</p>
          </div>
        )}
        
        {contacts.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <p className="text-gray-500 mb-4">No emergency contacts added yet</p>
            <button
              onClick={openAddModal}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors"
            >
              Add Your First Contact
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {contacts.map((contact) => (
              <div
                key={contact._id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-purple-600 font-medium">
                      {contact.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{contact.name}</p>
                    <p className="text-sm text-gray-500">
                      {contact.phone} • {contact.relationship}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(contact)}
                    className="p-2 text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                    title="Edit contact"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(contact._id)}
                    disabled={processing}
                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                    title="Delete contact"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
            {contacts.length >= 5 && (
              <p className="text-sm text-gray-500 text-center pt-2">
                Maximum 5 emergency contacts allowed
              </p>
            )}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingContact ? 'Edit Contact' : 'Add Emergency Contact'}
              </h3>
              <button
                onClick={closeModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Contact name"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 9876543210"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Relationship */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Relationship <span className="text-red-500">*</span>
                </label>
                <select
                  name="relationship"
                  value={formData.relationship}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
                >
                  <option value="">Select relationship</option>
                  {RELATIONSHIP_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className={`
                    flex-1 px-4 py-3 rounded-lg font-medium text-white
                    transition-all duration-200
                    ${processing
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-purple-600 hover:bg-purple-700 cursor-pointer'
                    }
                  `}
                >
                  {processing ? 'Saving...' : editingContact ? 'Update' : 'Add Contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
