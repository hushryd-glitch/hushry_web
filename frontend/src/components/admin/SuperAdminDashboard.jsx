'use client';

import { useState, useEffect } from 'react';

/**
 * SuperAdminDashboard Component
 * Displays real-time metrics, activity feed, and quick actions for super admins
 * 
 * Requirements: 1.2
 */
export default function SuperAdminDashboard() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardMetrics();
    // Refresh metrics every 30 seconds
    const interval = setInterval(fetchDashboardMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardMetrics = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/super-admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!response.ok) throw new Error('Failed to fetch metrics');
      
      const data = await response.json();
      setMetrics(data.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-600">Error loading dashboard: {error}</p>
        <button onClick={fetchDashboardMetrics} className="mt-2 text-red-700 underline">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Users"
          value={metrics?.totalUsers || 0}
          icon="👥"
          color="bg-blue-500"
        />
        <MetricCard
          title="Active Drivers"
          value={metrics?.activeDrivers || 0}
          icon="🚗"
          color="bg-green-500"
        />
        <MetricCard
          title="Ongoing Trips"
          value={metrics?.ongoingTrips || 0}
          icon="🛣️"
          color="bg-yellow-500"
        />
        <MetricCard
          title="Daily Revenue"
          value={`₹${(metrics?.dailyRevenue || 0).toLocaleString()}`}
          icon="💰"
          color="bg-purple-500"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Pending Documents"
          value={metrics?.pendingDocuments || 0}
          icon="📄"
          color="bg-orange-500"
          small
        />
        <MetricCard
          title="Active SOS Alerts"
          value={metrics?.activeSOSAlerts || 0}
          icon="🚨"
          color="bg-red-500"
          small
          alert={metrics?.activeSOSAlerts > 0}
        />
        <MetricCard
          title="Completed Today"
          value={metrics?.dailyCompletedTrips || 0}
          icon="✅"
          color="bg-teal-500"
          small
        />
      </div>

      {/* User Breakdown */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Users by Role</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Object.entries(metrics?.usersByRole || {}).map(([role, count]) => (
            <div key={role} className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-800">{count}</p>
              <p className="text-sm text-gray-500 capitalize">{role.replace('_', ' ')}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <QuickActionButton href="/admin/super/users" icon="👥" label="Manage Users" />
          <QuickActionButton href="/admin/super/transactions" icon="💳" label="Transactions" />
          <QuickActionButton href="/admin/documents" icon="📄" label="Documents" />
          <QuickActionButton href="/admin/sos" icon="🚨" label="SOS Alerts" />
        </div>
      </div>

      {/* Last Updated */}
      <p className="text-sm text-gray-400 text-right">
        Last updated: {metrics?.lastUpdated ? new Date(metrics.lastUpdated).toLocaleTimeString() : 'N/A'}
      </p>
    </div>
  );
}

function MetricCard({ title, value, icon, color, small = false, alert = false }) {
  return (
    <div className={`bg-white rounded-lg shadow p-${small ? '4' : '6'} ${alert ? 'ring-2 ring-red-500 animate-pulse' : ''}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className={`${small ? 'text-2xl' : 'text-3xl'} font-bold text-gray-800`}>{value}</p>
        </div>
        <div className={`${color} text-white p-3 rounded-full text-${small ? 'xl' : '2xl'}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function QuickActionButton({ href, icon, label }) {
  return (
    <a
      href={href}
      className="flex items-center gap-2 p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
    >
      <span className="text-xl">{icon}</span>
      <span className="text-sm font-medium text-gray-700">{label}</span>
    </a>
  );
}
