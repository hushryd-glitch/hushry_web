'use client';

import { useState } from 'react';

/**
 * MissingDocumentsForm Component
 * Form to mark documents as missing and notify driver
 * 
 * Requirements: 2.4
 */

const DOCUMENT_TYPES = [
  { id: 'license', label: 'Driver License', description: 'Valid driving license' },
  { id: 'registration', label: 'Vehicle Registration', description: 'RC book or registration certificate' },
  { id: 'insurance', label: 'Insurance Certificate', description: 'Valid vehicle insurance' },
  { id: 'kyc', label: 'KYC Document', description: 'Aadhaar, PAN, or other ID proof' },
  { id: 'selfie_with_car', label: 'Selfie with Vehicle', description: 'Photo of driver with their vehicle' },
  { id: 'vehicle_photo', label: 'Vehicle Photo', description: 'Clear photo of the vehicle' }
];

export default function MissingDocumentsForm({ driverId, driverName, onClose, onSuccess }) {
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [customMessage, setCustomMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const toggleDocument = (docId) => {
    setSelectedDocs(prev => 
      prev.includes(docId) 
        ? prev.filter(id => id !== docId)
        : [...prev, docId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (selectedDocs.length === 0) {
      setError('Please select at least one document type');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/drivers/${driverId}/missing-documents`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            documentTypes: selectedDocs,
            message: customMessage
          })
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to send notification');
      }

      const data = await response.json();
      onSuccess?.(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-900">Request Missing Documents</h3>
          <p className="text-sm text-gray-500 mt-1">
            Notify {driverName || 'driver'} about required documents
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[60vh]">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* Document Checklist */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Missing Documents *
            </label>
            <div className="space-y-2">
              {DOCUMENT_TYPES.map((doc) => (
                <label
                  key={doc.id}
                  className={`flex items-start p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedDocs.includes(doc.id)
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedDocs.includes(doc.id)}
                    onChange={() => toggleDocument(doc.id)}
                    className="mt-1 h-4 w-4 text-indigo-600 rounded border-gray-300"
                  />
                  <div className="ml-3">
                    <span className="block text-sm font-medium text-gray-900">{doc.label}</span>
                    <span className="block text-xs text-gray-500">{doc.description}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Custom Message */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional Message (Optional)
            </label>
            <textarea
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Add any specific instructions or notes for the driver..."
              className="w-full border rounded-lg px-3 py-2 h-24 resize-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              maxLength={500}
            />
            <p className="text-xs text-gray-400 mt-1">{customMessage.length}/500 characters</p>
          </div>

          {/* Selected Summary */}
          {selectedDocs.length > 0 && (
            <div className="mb-6 p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">
                <span className="font-medium">{selectedDocs.length}</span> document(s) selected
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Driver will be notified via SMS, Email, and WhatsApp
              </p>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || selectedDocs.length === 0}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Sending...' : 'Send Notification'}
          </button>
        </div>
      </div>
    </div>
  );
}
