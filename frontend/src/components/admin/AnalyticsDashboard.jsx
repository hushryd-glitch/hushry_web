'use client';

import { useState, useEffect } from 'react';

/**
 * AnalyticsDashboard Component
 * Charts for revenue, users, trips analytics
 * 
 * Requirements: 1.6
 */
export default function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      });

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/super-admin/analytics?${params}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!response.ok) throw new Error('Failed to fetch analytics');

      const data = await response.json();
      setAnalytics(data.data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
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

  // Calculate totals
  const totalRevenue = analytics?.revenueTrends?.reduce((sum, d) => sum + d.revenue, 0) || 0;
  const totalTrips = analytics?.revenueTrends?.reduce((sum, d) => sum + d.trips, 0) || 0;
  const totalNewUsers = analytics?.userGrowth?.reduce((sum, d) => sum + d.newUsers, 0) || 0;

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700">Date Range:</label>
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
            className="border rounded-lg px-3 py-2"
          />
          <span className="text-gray-500">to</span>
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
            className="border rounded-lg px-3 py-2"
          />
          <button
            onClick={fetchAnalytics}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
          >
            Apply
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Revenue</h3>
          <p className="text-3xl font-bold text-green-600">₹{totalRevenue.toLocaleString()}</p>
          <p className="text-sm text-gray-400 mt-1">For selected period</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Completed Trips</h3>
          <p className="text-3xl font-bold text-blue-600">{totalTrips.toLocaleString()}</p>
          <p className="text-sm text-gray-400 mt-1">For selected period</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">New Users</h3>
          <p className="text-3xl font-bold text-purple-600">{totalNewUsers.toLocaleString()}</p>
          <p className="text-sm text-gray-400 mt-1">For selected period</p>
        </div>
      </div>

      {/* Revenue Trends */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Revenue Trends</h3>
        <div className="h-64 flex items-end gap-1">
          {analytics?.revenueTrends?.map((day, idx) => {
            const maxRevenue = Math.max(...analytics.revenueTrends.map(d => d.revenue));
            const height = maxRevenue > 0 ? (day.revenue / maxRevenue) * 100 : 0;
            return (
              <div key={idx} className="flex-1 flex flex-col items-center group">
                <div className="relative w-full">
                  <div
                    className="bg-indigo-500 hover:bg-indigo-600 rounded-t transition-all"
                    style={{ height: `${Math.max(height, 2)}%`, minHeight: '4px' }}
                  ></div>
                  <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap">
                    ₹{day.revenue.toLocaleString()} ({day.trips} trips)
                  </div>
                </div>
                {idx % 5 === 0 && (
                  <span className="text-xs text-gray-400 mt-1 transform -rotate-45">
                    {day._id.slice(5)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* User Growth */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">User Growth</h3>
        <div className="h-48 flex items-end gap-1">
          {analytics?.userGrowth?.map((day, idx) => {
            const maxUsers = Math.max(...analytics.userGrowth.map(d => d.newUsers));
            const height = maxUsers > 0 ? (day.newUsers / maxUsers) * 100 : 0;
            return (
              <div key={idx} className="flex-1 flex flex-col items-center group">
                <div className="relative w-full">
                  <div
                    className="bg-green-500 hover:bg-green-600 rounded-t transition-all"
                    style={{ height: `${Math.max(height, 2)}%`, minHeight: '4px' }}
                  ></div>
                  <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100">
                    {day.newUsers} users
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trip Status Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Trips by Status</h3>
          <div className="space-y-3">
            {analytics?.tripsByStatus?.map((status) => (
              <div key={status._id} className="flex items-center justify-between">
                <span className="capitalize text-gray-700">{status._id}</span>
                <span className="font-semibold">{status.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Routes */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Top Routes</h3>
          <div className="space-y-3">
            {analytics?.topRoutes?.slice(0, 5).map((route, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <div className="flex-1 truncate">
                  <span className="text-gray-600">{route._id.source}</span>
                  <span className="mx-2">→</span>
                  <span className="text-gray-600">{route._id.destination}</span>
                </div>
                <span className="ml-2 font-medium">{route.tripCount} trips</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
