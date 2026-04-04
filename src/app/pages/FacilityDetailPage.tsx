import React from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import {
  ArrowLeft,
  Clock,
  Users,
  MapPin,
  Phone,
  Calendar,
  CheckCircle,
  Trophy,
} from 'lucide-react';

interface FacilityDetailPageProps {
  facilityId: string;
  onNavigate: (page: string) => void;
  isLoggedIn: boolean;
}

export function FacilityDetailPage({ facilityId, onNavigate, isLoggedIn }: FacilityDetailPageProps) {
  const facilities: Record<string, any> = {
    badminton: {
      title: 'Badminton Court',
      description: 'Our badminton facility features a professional-grade court with premium wooden flooring and LED lighting system. Perfect for both casual games and competitive matches.',
      image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&h=600&fit=crop',
      timings: '6:00 AM - 10:00 PM',
      capacity: '4 players',
      location: 'Ground Floor, Sports Complex',
      contact: '+91 98765 43210',
      pricing: '₹900/hour',
      features: [
        'Professional wooden flooring',
        'LED lighting system',
        'International-standard court',
        'Equipment rental available',
        'Coaching sessions',
        'Tournament hosting',
      ],
      rules: [
        'Advance booking required',
        'Sports shoes mandatory',
        'Maximum 4 players per court',
        'No food or beverages on court',
      ],
      achievements: [
        'State Championship Winner 2023',
        'Inter-Club Tournament Winners',
        '50+ trained players',
      ],
    },
    swimming: {
      title: 'Swimming Pool',
      description: 'Olympic-size swimming pool with separate sections for adults and children. Clean, hygienic, and maintained to international standards.',
      image: 'https://images.unsplash.com/photo-1576610616656-d3aa5d1f4534?w=1200&h=600&fit=crop',
      timings: '6:00 AM - 8:00 PM',
      capacity: '50 swimmers',
      location: 'First Floor, Aquatic Center',
      contact: '+91 98765 43211',
      pricing: '₹200/session',
      features: [
        'Olympic-size pool (50m)',
        'Kids pool with safety features',
        'Professional lifeguards',
        'Swimming lessons available',
        'Temperature controlled water',
        'Modern changing rooms',
      ],
      rules: [
        'Swimming costume mandatory',
        'Shower before entering pool',
        'Children under 12 must be supervised',
        'No diving in shallow end',
      ],
      achievements: [
        'Certified swim school',
        '200+ certified swimmers',
        'Regional swimming meets hosted',
      ],
    },
    gym: {
      title: 'Gymnasium',
      description: 'State-of-the-art gymnasium equipped with latest cardio and strength training equipment. Personal trainers available for customized fitness programs.',
      image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&h=600&fit=crop',
      timings: '5:00 AM - 11:00 PM',
      capacity: '30 members',
      location: 'Second Floor, Fitness Center',
      contact: '+91 98765 43212',
      pricing: 'Included in membership',
      features: [
        'Latest cardio equipment',
        'Free weights and machines',
        'Personal training available',
        'Group fitness classes',
        'Air-conditioned space',
        'Separate sections for cardio and weights',
      ],
      rules: [
        'Proper gym attire required',
        'Wipe equipment after use',
        'Re-rack weights after use',
        'No loud music without headphones',
      ],
      achievements: [
        'Certified fitness trainers',
        '100+ active gym members',
        'Regular fitness challenges',
      ],
    },
    banquet: {
      title: 'Banquet Hall',
      description: 'Elegant banquet hall perfect for weddings, parties, corporate events, and celebrations. Full catering and decoration services available.',
      image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1200&h=600&fit=crop',
      timings: 'Bookable 24/7',
      capacity: '200 guests',
      location: 'Third Floor, Event Wing',
      contact: '+91 98765 43213',
      pricing: '₹15,000/day',
      features: [
        'Spacious 5000 sq ft hall',
        'Central air conditioning',
        'Professional sound system',
        'Stage and lighting',
        'Catering services available',
        'Valet parking',
      ],
      rules: [
        'Minimum 7 days advance booking',
        'Security deposit required',
        'Outside catering allowed with approval',
        'Music curfew at 11 PM',
      ],
      achievements: [
        '500+ events hosted',
        '5-star rated venue',
        'Premium event services',
      ],
    },
    ground: {
      title: 'Sports Ground',
      description: 'Multi-purpose sports ground suitable for cricket, football, athletics, and other outdoor sports. Well-maintained turf and facilities.',
      image: 'https://images.unsplash.com/photo-1459865264687-595d652de67e?w=1200&h=600&fit=crop',
      timings: '6:00 AM - 9:00 PM',
      capacity: '100+ players',
      location: 'Outdoor Complex',
      contact: '+91 98765 43214',
      pricing: '₹1,000/hour',
      features: [
        'Well-maintained turf',
        'Floodlights for evening games',
        'Seating for spectators',
        'Equipment storage room',
        'Drinking water facility',
        'First aid station',
      ],
      rules: [
        'Sports shoes mandatory',
        'Advance booking required',
        'Respect ground conditions',
        'No unauthorized entry',
      ],
      achievements: [
        'Inter-club tournaments',
        'Community sports events',
        'Youth training programs',
      ],
    },
  };

  const facility = facilities[facilityId] || facilities.badminton;

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)]">
      {/* Back Button */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => onNavigate('facilities')}
            className="flex items-center space-x-2 text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Facilities</span>
          </button>
        </div>
      </div>

      {/* Hero Image */}
      <div className="relative h-64 md:h-96">
        <ImageWithFallback
          src={facility.image}
          alt={facility.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 text-white p-8">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-white mb-2">{facility.title}</h1>
            <p className="text-xl text-gray-200">{facility.description}</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Quick Info */}
            <Card>
              <h3 className="mb-4">Facility Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-start space-x-3">
                  <Clock className="w-6 h-6 text-[var(--color-primary)] flex-shrink-0 mt-1" />
                  <div>
                    <div className="text-sm text-[var(--color-text-secondary)] mb-1">Timings</div>
                    <div>{facility.timings}</div>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Users className="w-6 h-6 text-[var(--color-primary)] flex-shrink-0 mt-1" />
                  <div>
                    <div className="text-sm text-[var(--color-text-secondary)] mb-1">Capacity</div>
                    <div>{facility.capacity}</div>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <MapPin className="w-6 h-6 text-[var(--color-primary)] flex-shrink-0 mt-1" />
                  <div>
                    <div className="text-sm text-[var(--color-text-secondary)] mb-1">Location</div>
                    <div>{facility.location}</div>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Phone className="w-6 h-6 text-[var(--color-primary)] flex-shrink-0 mt-1" />
                  <div>
                    <div className="text-sm text-[var(--color-text-secondary)] mb-1">Contact</div>
                    <div>{facility.contact}</div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Features */}
            <Card>
              <h3 className="mb-4">Features & Amenities</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {facility.features.map((feature: string, index: number) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Rules & Regulations */}
            <Card>
              <h3 className="mb-4">Rules & Regulations</h3>
              <ul className="space-y-2">
                {facility.rules.map((rule: string, index: number) => (
                  <li key={index} className="flex items-start space-x-3">
                    <span className="text-[var(--color-primary)] mt-1">•</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Achievements */}
            <Card>
              <h3 className="mb-4">Achievements & Highlights</h3>
              <div className="space-y-3">
                {facility.achievements.map((achievement: string, index: number) => (
                  <div key={index} className="flex items-center space-x-3 p-3 bg-[var(--color-secondary)] rounded-lg">
                    <Trophy className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                    <span>{achievement}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Booking Card */}
            <Card className="sticky top-24">
              <h3 className="mb-4">Book This Facility</h3>
              <p className="text-[var(--color-text-secondary)] mb-6">
                Available for all members. Login to check availability and book instantly.
              </p>
              
              {isLoggedIn ? (
                <>
                  <Button
                    className="w-full mb-3"
                    size="lg"
                    onClick={() => onNavigate('booking')}
                  >
                    <Calendar className="w-5 h-5 mr-2" />
                    Book Now
                  </Button>
                  <p className="text-sm text-center text-[var(--color-text-secondary)]">
                    Check availability and book instantly
                  </p>
                </>
              ) : (
                <>
                  <Button
                    className="w-full mb-3"
                    size="lg"
                    onClick={() => onNavigate('login')}
                  >
                    Login to Book
                  </Button>
                  <p className="text-sm text-center text-[var(--color-text-secondary)]">
                    Members only. Please login to continue.
                  </p>
                </>
              )}
            </Card>

            {/* Contact Card */}
            <Card>
              <h3 className="mb-4">Need Help?</h3>
              <p className="text-[var(--color-text-secondary)] mb-4">
                Have questions about this facility? Our team is here to help.
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => onNavigate('contact')}
              >
                <Phone className="w-5 h-5 mr-2" />
                Contact Us
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}