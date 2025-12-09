import Header from '@/components/landing/Header';
import Footer from '@/components/landing/Footer';
import Breadcrumb from '@/components/common/Breadcrumb';

const openings = [
  { title: 'Senior Backend Engineer', location: 'Bangalore', type: 'Full-time' },
  { title: 'Product Designer', location: 'Remote', type: 'Full-time' },
  { title: 'Customer Support Lead', location: 'Mumbai', type: 'Full-time' },
  { title: 'Marketing Manager', location: 'Delhi', type: 'Full-time' },
];

/**
 * Careers Page
 * Requirements: 4.1, 4.2 - Breadcrumb navigation
 */
export default function CareersPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />

      {/* Hero - with padding-top to account for fixed header */}
      <section className="bg-gradient-to-b from-primary-50 to-white py-20 pt-32">
        <div className="max-w-4xl mx-auto px-4">
          {/* Breadcrumb - Requirements: 4.1, 4.2 */}
          <Breadcrumb className="mb-6" />
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Join Our Team</h1>
            <p className="text-xl text-gray-600">Help us revolutionize how India travels. We're looking for passionate people to join our mission.</p>
          </div>
        </div>
      </section>

      {/* Why Join */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Why Join HushRyd?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="text-4xl mb-4">🚀</div>
              <h3 className="font-semibold text-gray-900 mb-2">Growth</h3>
              <p className="text-gray-600 text-sm">Fast-paced environment with endless learning opportunities</p>
            </div>
            <div className="text-center p-6">
              <div className="text-4xl mb-4">💡</div>
              <h3 className="font-semibold text-gray-900 mb-2">Impact</h3>
              <p className="text-gray-600 text-sm">Your work directly impacts millions of travelers</p>
            </div>
            <div className="text-center p-6">
              <div className="text-4xl mb-4">🤝</div>
              <h3 className="font-semibold text-gray-900 mb-2">Culture</h3>
              <p className="text-gray-600 text-sm">Collaborative, inclusive, and fun workplace</p>
            </div>
          </div>
        </div>
      </section>

      {/* Open Positions */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Open Positions</h2>
          <div className="space-y-4">
            {openings.map((job, idx) => (
              <div key={idx} className="bg-white rounded-lg shadow p-6 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{job.title}</h3>
                  <p className="text-sm text-gray-500">{job.location} • {job.type}</p>
                </div>
                <button className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 text-sm font-medium">
                  Apply Now
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
