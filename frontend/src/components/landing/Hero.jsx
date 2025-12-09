'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const stats = [
  { icon: '😊', text: '10,000+ Happy Riders' },
  { icon: '✓', text: 'Verified Drivers' },
  { icon: '🛡️', text: '24/7 Support' },
];

export default function Hero() {
  const router = useRouter();
  const [searchData, setSearchData] = useState({
    from: '',
    to: '',
    date: new Date().toISOString().split('T')[0],
    passengers: 1
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({
      from: searchData.from,
      to: searchData.to,
      date: searchData.date,
      passengers: searchData.passengers
    });
    router.push(`/search?${params.toString()}`);
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 to-white pt-20">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 right-20 w-64 h-64 bg-primary-100 rounded-full opacity-40 blur-3xl" />
        <div className="absolute bottom-20 left-20 w-64 h-64 bg-primary-50 rounded-full opacity-40 blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center">
          {/* New Feature Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 rounded-full mb-6">
            <span className="w-2 h-2 bg-primary-500 rounded-full animate-pulse"></span>
            <span className="text-sm font-medium text-primary-700">New Feature: Live Ride Tracking</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-gray-900 mb-4">
            Travel farther.
          </h1>
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold text-primary-500 mb-6">
            Pay smaller.
          </h2>
          
          <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-8">
            India's most trusted carpooling community. Save up to 70% on intercity travel costs or earn by sharing your ride.
          </p>

          {/* App Store Buttons */}
          <div className="flex justify-center gap-4 mb-12">
            <button className="flex items-center gap-2 px-5 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors">
              <span className="text-xl">📱</span>
              <div className="text-left">
                <p className="text-xs opacity-80">Download on the</p>
                <p className="font-semibold">App Store</p>
              </div>
            </button>
            <button className="flex items-center gap-2 px-5 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors">
              <span className="text-xl">▶</span>
              <div className="text-left">
                <p className="text-xs opacity-80">GET IT ON</p>
                <p className="font-semibold">Google Play</p>
              </div>
            </button>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl shadow-xl p-2 flex flex-col md:flex-row items-stretch gap-2">
              {/* From */}
              <div className="flex-1 flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-xl hover:border-primary-300 transition-colors">
                <span className="text-gray-400">⊙</span>
                <div className="flex-1 text-left">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Leaving From</p>
                  <input
                    type="text"
                    placeholder="City or location"
                    value={searchData.from}
                    onChange={(e) => setSearchData({...searchData, from: e.target.value})}
                    className="w-full text-gray-900 font-medium focus:outline-none"
                  />
                </div>
              </div>

              {/* To */}
              <div className="flex-1 flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-xl hover:border-primary-300 transition-colors">
                <span className="text-gray-400">◎</span>
                <div className="flex-1 text-left">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Going To</p>
                  <input
                    type="text"
                    placeholder="City or location"
                    value={searchData.to}
                    onChange={(e) => setSearchData({...searchData, to: e.target.value})}
                    className="w-full text-gray-900 font-medium focus:outline-none"
                  />
                </div>
              </div>

              {/* Date */}
              <div className="flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-xl hover:border-primary-300 transition-colors">
                <span className="text-gray-400">📅</span>
                <div className="text-left">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Date</p>
                  <input
                    type="date"
                    value={searchData.date}
                    onChange={(e) => setSearchData({...searchData, date: e.target.value})}
                    className="text-gray-900 font-medium focus:outline-none"
                  />
                </div>
              </div>

              {/* Passengers */}
              <div className="flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-xl hover:border-primary-300 transition-colors">
                <span className="text-gray-400">👥</span>
                <div className="text-left">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Pass</p>
                  <select
                    value={searchData.passengers}
                    onChange={(e) => setSearchData({...searchData, passengers: e.target.value})}
                    className="text-gray-900 font-medium focus:outline-none bg-transparent"
                  >
                    {[1,2,3,4,5,6].map(n => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Search Button */}
              <button
                type="submit"
                className="px-8 py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 transition-colors whitespace-nowrap"
              >
                Search Rides
              </button>
            </div>
          </form>

          {/* Stats */}
          <div className="flex flex-wrap justify-center gap-4 mt-12">
            {stats.map((stat, index) => (
              <div
                key={index}
                className="flex items-center gap-2 px-5 py-3 bg-white rounded-full border border-gray-200 shadow-sm"
              >
                <span className="text-lg">{stat.icon}</span>
                <span className="text-sm font-medium text-gray-700">{stat.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
