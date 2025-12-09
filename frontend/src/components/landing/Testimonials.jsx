const testimonials = [
  {
    id: '1',
    name: 'Priya Sharma',
    role: 'Regular Traveler',
    content: 'HushRyd has completely changed how I travel between cities. The drivers are professional, vehicles are clean, and I always feel safe with the live tracking feature.',
    rating: 5,
    avatar: 'PS',
  },
  {
    id: '2',
    name: 'Rahul Verma',
    role: 'Business Professional',
    content: 'As someone who travels frequently for work, HushRyd offers the perfect balance of comfort and affordability. The booking process is seamless and support is excellent.',
    rating: 5,
    avatar: 'RV',
  },
  {
    id: '3',
    name: 'Anita Patel',
    role: 'Student',
    content: 'Being a student, budget is always a concern. HushRyd\'s economy option is perfect for my trips home. Plus, my parents love the live location sharing feature!',
    rating: 5,
    avatar: 'AP',
  },
  {
    id: '4',
    name: 'Vikram Singh',
    role: 'HushRyd Driver',
    content: 'Driving with HushRyd has been a great experience. The payment system is transparent, I get my advance on time, and the support team is always helpful.',
    rating: 5,
    avatar: 'VS',
  },
  {
    id: '5',
    name: 'Meera Krishnan',
    role: 'Family Traveler',
    content: 'Traveling with kids can be stressful, but HushRyd makes it easy. The premium option gives us the space we need, and the SOS feature gives me peace of mind.',
    rating: 5,
    avatar: 'MK',
  },
  {
    id: '6',
    name: 'Arjun Reddy',
    role: 'Weekend Explorer',
    content: 'I use HushRyd for all my weekend getaways. The app is intuitive, prices are fair, and I\'ve never had a bad experience. Highly recommend!',
    rating: 4,
    avatar: 'AR',
  },
];

function StarRating({ rating }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`w-5 h-5 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

export default function Testimonials() {
  return (
    <section id="testimonials" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            What Our Users Say
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Join thousands of happy travelers who trust HushRyd for their long-distance journeys.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial) => (
            <div
              key={testimonial.id}
              className="bg-gray-50 rounded-2xl p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-semibold">
                  {testimonial.avatar}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">{testimonial.name}</h4>
                  <p className="text-sm text-gray-500">{testimonial.role}</p>
                </div>
              </div>
              
              <StarRating rating={testimonial.rating} />
              
              <p className="mt-4 text-gray-600 leading-relaxed">
                &ldquo;{testimonial.content}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
