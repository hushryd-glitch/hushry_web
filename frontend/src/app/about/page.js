import Header from '@/components/landing/Header';
import Footer from '@/components/landing/Footer';
import Breadcrumb from '@/components/common/Breadcrumb';

/**
 * About Page
 * Requirements: 4.1, 4.2 - Breadcrumb navigation
 */
export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />

      {/* Hero - with padding-top to account for fixed header */}
      <section className="bg-gradient-to-b from-primary-50 to-white py-20 pt-32">
        <div className="max-w-4xl mx-auto px-4">
          {/* Breadcrumb - Requirements: 4.1, 4.2 */}
          <Breadcrumb className="mb-6" />
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">About HushRyd</h1>
            <p className="text-xl text-gray-600">Making intercity travel safe, affordable, and sustainable for everyone.</p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4">
          <div className="space-y-12">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Mission</h2>
              <p className="text-gray-600 leading-relaxed">
                HushRyd is India's most trusted carpooling community. We connect drivers with empty seats to passengers traveling the same route, making intercity travel up to 70% more affordable while reducing carbon emissions.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Story</h2>
              <p className="text-gray-600 leading-relaxed">
                Founded with a vision to transform how India travels, HushRyd started as a simple idea: what if we could make long-distance travel more accessible, affordable, and environmentally friendly? Today, we've grown into a community of thousands of verified drivers and happy passengers.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Safety First</h2>
              <p className="text-gray-600 leading-relaxed">
                Every driver on our platform goes through a rigorous verification process. We verify their identity, driving license, vehicle registration, and insurance. Our 24/7 support team and SOS features ensure you're never alone on your journey.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 pt-8">
              <div className="text-center">
                <div className="text-4xl font-bold text-primary-500 mb-2">10,000+</div>
                <p className="text-gray-600">Happy Riders</p>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-primary-500 mb-2">5,000+</div>
                <p className="text-gray-600">Verified Drivers</p>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-primary-500 mb-2">100+</div>
                <p className="text-gray-600">Cities Covered</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
