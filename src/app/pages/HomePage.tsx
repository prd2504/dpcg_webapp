import React from 'react';
import { Button } from '../components/Button';
import { FacilityCard } from '../components/FacilityCard';
import { AnnouncementBanner } from '../components/AnnouncementBanner';
import { AchievementsSection } from '../components/AchievementsSection';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { OptimizedImage } from '../components/OptimizedImage';
import { ScrollReveal } from '../components/ScrollReveal';
import { useWebsiteImages } from '../hooks/useWebsiteImages';
import { usePreloadImages } from '../hooks/usePreloadImages';
import { 
  Dumbbell, 
  Target, 
  Utensils, 
  Users, 
  Trophy,
  Calendar,
  Shield,
  Award
} from 'lucide-react';

interface HomePageProps {
  onNavigate: (page: string, facilityId?: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [announcements, setAnnouncements] = React.useState<{id: string; message: string; type: 'info' | 'warning' | 'success'}[]>([]);
  const { getImageUrl, loading } = useWebsiteImages();

  // Preload critical images immediately
  const heroImageUrl = getImageUrl('home_hero', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1920&h=800&fit=crop&q=80');

  usePreloadImages([
    { src: heroImageUrl, priority: 'high' },
  ]);

  const facilities = [
    {
      id: 'badminton',
      icon: <Target className="w-6 h-6" />,
      title: 'Badminton Court',
      description: 'Professional court with LED lighting',
      timing: '6:00 AM - 10:00 PM',
      capacity: '4 players',
    },
    {
      id: 'gym',
      icon: <Dumbbell className="w-6 h-6" />,
      title: 'Gymnasium',
      description: 'Modern equipment with personal trainers',
      timing: '5:00 AM - 11:00 PM',
      capacity: '30 members',
    },
    {
      id: 'banquet',
      icon: <Utensils className="w-6 h-6" />,
      title: 'Banquet Hall',
      description: 'Perfect for events and celebrations',
      timing: 'Bookable 24/7',
      capacity: '200 guests',
    },
    {
      id: 'ground',
      icon: <Users className="w-6 h-6" />,
      title: 'Sports Ground',
      description: 'Multi-purpose ground for all sports',
      timing: '6:00 AM - 9:00 PM',
      capacity: '100+ players',
    },
  ];

  const stats = [
    { icon: <Users className="w-8 h-8" />, value: '1200+', label: 'Active Members' },
    { icon: <Trophy className="w-8 h-8" />, value: '10+', label: 'Facilities' },
    { icon: <Award className="w-8 h-8" />, value: '25+', label: 'Years Legacy' },
    { icon: <Calendar className="w-8 h-8" />, value: '100+', label: 'Events/Year' },
  ];

  return (
    <div>
      {/* Hero Section - Full Width Image with Overlay */}
      <section className="relative min-h-[600px] md:min-h-[700px] flex items-center overflow-hidden">
        {/* Hero Background Image */}
        <div className="absolute inset-0">
          {!loading && (
            <OptimizedImage
              src={heroImageUrl}
              alt="DPCG Sports Facilities"
              className="w-full h-full object-cover"
              priority={true}
              responsive={true}
            />
          )}
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-primary)]/75 via-[var(--color-primary)]/50 to-transparent"></div>
        </div>

        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
            backgroundSize: '40px 40px'
          }} />
        </div>
        
        {/* Hero Content */}
        <div className="container mx-auto px-6 lg:px-12 relative z-10">
          <div className="max-w-4xl">
            {/* Badge */}
            <div className="inline-flex items-center space-x-2 bg-[var(--color-accent)] text-[var(--color-primary)] rounded-full px-6 py-3 shadow-lg mb-8">
              <Shield className="w-5 h-5" />
              <span className="font-semibold text-sm md:text-base">SINCE 1931</span>
            </div>
            
            {/* Logo and Title */}
            <div className="flex items-center space-x-4 mb-8">
              {getImageUrl('logo_main') ? (
                <img
                  src={getImageUrl('logo_main')}
                  alt="DPCG Logo"
                  className="w-20 h-20 md:w-24 md:h-24 rounded-full shadow-xl bg-white object-contain p-2 flex-shrink-0"
                />
              ) : (
                <div className="w-20 h-20 md:w-24 md:h-24 bg-[var(--color-accent)] rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-xl flex-shrink-0">
                  DPCG
                </div>
              )}
              <div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight">
                  DPCG
                </h1>
                <p className="text-lg md:text-xl text-[var(--color-accent)] font-semibold">Joy of Effort</p>
              </div>
            </div>
            
            {/* Main Heading */}
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
              Dadar Parsee Colony Gymkhana
            </h2>
            
            {/* Description */}
            <p className="text-lg md:text-xl text-white/95 leading-relaxed mb-10" style={{ maxWidth: '700px' }}>
              Experience world-class facilities, exceptional service, and a vibrant community. Join us for fitness, sports, and memorable celebrations.
            </p>
            
            {/* Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg"
                className="bg-[var(--color-accent)] hover:bg-[var(--color-accent)]/90 hover:scale-105 transition-all shadow-lg hover:shadow-xl font-semibold"
                style={{ color: 'white' }}
                onClick={() => onNavigate('facilities')}
              >
                Explore Facilities
              </Button>
              <Button 
                size="lg"
                className="bg-white !text-[#1e3a8a] hover:bg-white/90 border-2 border-white hover:scale-105 transition-all shadow-lg hover:shadow-xl font-semibold"
                onClick={() => onNavigate('login')}
              >
                Member Login
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Announcements */}
      {announcements.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
          <ScrollReveal>
            <AnnouncementBanner 
              announcements={announcements} 
              onDismiss={(id) => setAnnouncements(announcements.filter(a => a.id !== id))}
            />
          </ScrollReveal>
        </section>
      )}

      {/* Stats */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <ScrollReveal key={index} delay={index * 100}>
              <div className="bg-white rounded-xl shadow-sm p-6 text-center transform transition-all duration-300 hover:shadow-xl hover:-translate-y-2 hover:scale-105 cursor-pointer group">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-light)] rounded-full text-white mb-4 transform transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110">
                  {stat.icon}
                </div>
                <div className="text-3xl mb-2 text-[var(--color-primary)] group-hover:text-[var(--color-accent)] transition-colors duration-300">{stat.value}</div>
                <div className="text-[var(--color-text-secondary)]">{stat.label}</div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section className="bg-[var(--color-background-alt)] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <ScrollReveal>
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] rounded-2xl blur-2xl opacity-10"></div>
                <OptimizedImage
                  src={getImageUrl('home_about', 'https://images.unsplash.com/photo-1519311965067-36d3e5f33d39?w=800&h=600&fit=crop&q=80')}
                  alt="Club facilities"
                  className="rounded-2xl shadow-lg relative z-10 transform hover:scale-105 transition-transform duration-500"
                  priority={false}
                />
              </div>
            </ScrollReveal>
            <div>
              <ScrollReveal delay={100}>
                <h2 className="mb-6">About Our Club</h2>
              </ScrollReveal>
              <ScrollReveal delay={200}>
                <p className="text-[var(--color-text-secondary)] mb-6 leading-relaxed">
                  Established in 1931, our club has been a cornerstone of community sports and recreation. We provide state-of-the-art facilities, professional coaching, and a welcoming environment for members of all ages.
                </p>
              </ScrollReveal>
              <ScrollReveal delay={300}>
                <p className="text-[var(--color-text-secondary)] mb-6 leading-relaxed">
                  From fitness enthusiasts to competitive athletes, from casual sports lovers to event hosts - we cater to diverse needs with excellence and care.
                </p>
              </ScrollReveal>
              <div className="space-y-4">
                <ScrollReveal delay={400}>
                  <div className="flex items-start space-x-3 group">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1 transform transition-transform duration-300 group-hover:scale-110">
                      <span className="text-white text-sm">✓</span>
                    </div>
                    <div>
                      <div className="group-hover:text-[var(--color-primary)] transition-colors duration-300">World-Class Facilities</div>
                      <p className="text-sm text-[var(--color-text-secondary)]">Olympic-standard equipment and amenities</p>
                    </div>
                  </div>
                </ScrollReveal>
                <ScrollReveal delay={500}>
                  <div className="flex items-start space-x-3 group">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1 transform transition-transform duration-300 group-hover:scale-110">
                      <span className="text-white text-sm">✓</span>
                    </div>
                    <div>
                      <div className="group-hover:text-[var(--color-primary)] transition-colors duration-300">Expert Coaching</div>
                      <p className="text-sm text-[var(--color-text-secondary)]">Certified trainers and sports professionals</p>
                    </div>
                  </div>
                </ScrollReveal>
                <ScrollReveal delay={600}>
                  <div className="flex items-start space-x-3 group">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1 transform transition-transform duration-300 group-hover:scale-110">
                      <span className="text-white text-sm">✓</span>
                    </div>
                    <div>
                      <div className="group-hover:text-[var(--color-primary)] transition-colors duration-300">Community Events</div>
                      <p className="text-sm text-[var(--color-text-secondary)]">Regular tournaments and social gatherings</p>
                    </div>
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Facilities Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ScrollReveal>
          <div className="text-center mb-12">
            <h2 className="mb-4">Our Facilities</h2>
          </div>
        </ScrollReveal>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {facilities.map((facility, index) => (
            <ScrollReveal key={facility.id} delay={index * 100}>
              <FacilityCard
                {...facility}
                onClick={() => onNavigate('facility', facility.id)}
              />
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Achievements Section */}
      <AchievementsSection />

      {/* CTA Section */}
      <ScrollReveal>
        <section className="bg-gradient-to-r from-[var(--color-primary)] via-[var(--color-primary-light)] to-[var(--color-primary-dark)] text-white py-16 relative overflow-hidden">
          {/* Animated background pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
              backgroundSize: '40px 40px'
            }} />
          </div>
          
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
            <h2 className="text-white mb-4">Ready to Join?</h2>
            <p className="text-xl text-blue-100 mb-8 leading-relaxed">
              Become a member today and enjoy access to all our premium facilities and services.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg"
                className="bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent)]/90 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 font-semibold"
                onClick={() => onNavigate('contact')}
              >
                Contact Us
              </Button>
              <Button 
                size="lg"
                variant="outline"
                style={{ color: 'white' }}
                className="border-2 border-[var(--color-accent)] text-[var(--color-accent)] bg-white/10 backdrop-blur-sm hover:bg-[var(--color-accent)] hover:text-[var(--color-primary)] transform hover:scale-105 transition-all duration-300 font-semibold"
                onClick={() => onNavigate('login')}
              >
                Member Portal
              </Button>
            </div>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}