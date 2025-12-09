'use client';

import { SOSAlerts } from '@/components/admin';

/**
 * Admin SOS Alerts Page
 * Requirements: 7.4, 7.5 - Display active alerts with priority, trip details, location, and resolution
 */
export default function AdminSOSPage() {
  const handleResolve = async (alertId, resolution) => {
    // The SOSAlerts component handles resolution internally
    console.log(`Alert ${alertId} resolved:`, resolution);
  };

  const handleContactUser = (alertId, target) => {
    // In a real app, this would initiate a call or open a contact modal
    console.log(`Contacting ${target} for alert ${alertId}`);
    
    // Example: Open phone dialer for emergency services
    if (target === 'emergency_services') {
      // In production, this would be the actual emergency number
      alert('Connecting to emergency services...');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">SOS Emergency Center</h1>
          <p className="text-sm text-gray-500">Monitor and respond to emergency alerts</p>
        </div>
      </div>

      <SOSAlerts
        onResolve={handleResolve}
        onContactUser={handleContactUser}
      />
    </div>
  );
}
