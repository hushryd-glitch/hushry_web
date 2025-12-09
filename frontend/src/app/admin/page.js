'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Admin Dashboard Overview Page
 * Requirements: 4.1, 5.1, 6.2, 7.4 - Admin dashboard overview
 */
export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalRides: 0,
    activeRides: 0,
    totalRevenue: 0,
    pendingDocuments: 0,
    activeAlerts: 0,
  });
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('authToken');
      // In a real app, this would be a single dashboard endpoint
      // For now, we'll simulate with placeholder data
      setStats({
        totalRides: 1234,
        activeRides: 45,
        totalRevenue: 2500000,
        pendingDocuments: 12,
        activeAlerts: 2,
      });
      setRecentAlerts([]);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Link href="/admin/rides" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Rides</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalRides.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">🚗</span>
            </div>
          </div>
        </Link>

        <Link href="/admin/rides?status=in_progress" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active Rides</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.activeRides}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">🔄</span>
            </div>
          </div>
        </Link>

        <Link href="/admin/payments" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Revenue</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalRevenue)}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">💰</span>
            </div>
          </div>
        </Link>

        <Link href="/admin/documents?status=pending" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Pending Documents</p>
              <p className="text-2xl font-bold text-orange-600">{stats.pendingDocuments}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">📄</span>
            </div>
          </div>
        </Link>

        <Link href="/admin/sos" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active SOS</p>
              <p className="text-2xl font-bold text-red-600">{stats.activeAlerts}</p>
            </div>
            <div className={`w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center ${stats.activeAlerts > 0 ? 'animate-pulse' : ''}`}>
              <span className="text-2xl">🚨</span>
            </div>
          </div>
        </Link>
      </div>


      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-4">
            <Link
              href="/admin/rides"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <span className="text-2xl mb-2 block">🔍</span>
              <p className="font-medium text-gray-900">Search Rides</p>
              <p className="text-sm text-gray-500">Find and manage trips</p>
            </Link>
            <Link
              href="/admin/documents?status=pending"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <span className="text-2xl mb-2 block">✅</span>
              <p className="font-medium text-gray-900">Verify Documents</p>
              <p className="text-sm text-gray-500">Review pending docs</p>
            </Link>
            <Link
              href="/admin/payments"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <span className="text-2xl mb-2 block">📊</span>
              <p className="font-medium text-gray-900">View Reports</p>
              <p className="text-sm text-gray-500">Financial analytics</p>
            </Link>
            <Link
              href="/admin/sos"
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <span className="text-2xl mb-2 block">🆘</span>
              <p className="font-medium text-gray-900">SOS Center</p>
              <p className="text-sm text-gray-500">Emergency support</p>
            </Link>
          </div>
        </div>

        {/* Active SOS Alerts */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Active SOS Alerts</h2>
            <Link href="/admin/sos" className="text-sm text-purple-600 hover:text-purple-800">
              View All →
            </Link>
          </div>
          {stats.activeAlerts > 0 ? (
            <div className="space-y-3">
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                    <span className="text-red-600">🚨</span>
                  </div>
                  <div>
                    <p className="font-medium text-red-800">Active Emergency</p>
                    <p className="text-sm text-red-600">Requires immediate attention</p>
                  </div>
                </div>
                <Link
                  href="/admin/sos"
                  className="mt-3 block w-full text-center py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Respond Now
                </Link>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <span className="text-4xl mb-2 block">✅</span>
              <p>No active SOS alerts</p>
              <p className="text-sm">All clear!</p>
            </div>
          )}
        </div>
      </div>

      {/* System Status */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">System Status</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-600">API Services</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-600">Database</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-600">Notifications</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-600">Payment Gateway</span>
          </div>
        </div>
      </div>
    </div>
  );
}
