'use client';

import Link from 'next/link';

const pricingTiers = [
  {
    name: 'Economy',
    price: '₹8',
    unit: '/km',
    description: 'Affordable rides for budget-conscious travelers',
    features: [
      'Shared rides available',
      'Basic vehicle comfort',
      'Standard pickup points',
      'SMS notifications',
      'Basic support',
    ],
    highlighted: false,
    ctaText: 'Book Economy',
  },
  {
    name: 'Comfort',
    price: '₹12',
    unit: '/km',
    description: 'The perfect balance of comfort and value',
    features: [
      'Private or shared rides',
      'AC vehicles guaranteed',
      'Door-to-door pickup',
      'Multi-channel notifications',
      'Priority support',
      'Live tracking',
    ],
    highlighted: true,
    ctaText: 'Book Comfort',
  },
  {
    name: 'Premium',
    price: '₹18',
    unit: '/km',
    description: 'Luxury travel for the discerning passenger',
    features: [
      'Private rides only',
      'Premium vehicles (SUV/Sedan)',
      'Flexible pickup locations',
      'All notification channels',
      '24/7 dedicated support',
      'Live tracking + ETA',
      'Complimentary refreshments',
    ],
    highlighted: false,
    ctaText: 'Book Premium',
  },
];

export default function Pricing() {
  return (
    <section id="pricing" className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Choose the ride that fits your needs. No hidden fees, no surprises.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {pricingTiers.map((tier, index) => (
            <div
              key={index}
              className={`relative rounded-2xl p-8 ${
                tier.highlighted
                  ? 'bg-primary-600 text-white shadow-xl scale-105'
                  : 'bg-white text-gray-900 shadow-lg'
              }`}
            >
              {tier.highlighted && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-accent-500 text-white text-sm font-semibold px-4 py-1 rounded-full">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center mb-8">
                <h3 className={`text-xl font-semibold mb-2 ${tier.highlighted ? 'text-white' : 'text-gray-900'}`}>
                  {tier.name}
                </h3>
                <div className="flex items-baseline justify-center gap-1">
                  <span className={`text-4xl font-bold ${tier.highlighted ? 'text-white' : 'text-gray-900'}`}>
                    {tier.price}
                  </span>
                  <span className={tier.highlighted ? 'text-primary-200' : 'text-gray-500'}>
                    {tier.unit}
                  </span>
                </div>
                <p className={`mt-2 text-sm ${tier.highlighted ? 'text-primary-100' : 'text-gray-600'}`}>
                  {tier.description}
                </p>
              </div>

              <ul className="space-y-4 mb-8">
                {tier.features.map((feature, featureIndex) => (
                  <li key={featureIndex} className="flex items-center gap-3">
                    <svg
                      className={`w-5 h-5 flex-shrink-0 ${tier.highlighted ? 'text-accent-300' : 'text-accent-500'}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className={tier.highlighted ? 'text-primary-100' : 'text-gray-600'}>
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              <Link
                href="/auth"
                className={`block w-full py-3 px-6 text-center font-semibold rounded-full transition-colors ${
                  tier.highlighted
                    ? 'bg-white text-primary-600 hover:bg-primary-50'
                    : 'bg-primary-600 text-white hover:bg-primary-700'
                }`}
              >
                {tier.ctaText}
              </Link>
            </div>
          ))}
        </div>

        <p className="text-center text-gray-500 mt-8 text-sm">
          * Prices are indicative and may vary based on route, demand, and availability.
          Platform fee of 10-15% applies.
        </p>
      </div>
    </section>
  );
}
