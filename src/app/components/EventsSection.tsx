import React from 'react';
import { Calendar, Clock, MapPin, Users, ArrowRight, Bell, Trophy } from 'lucide-react';
import { Card } from './Card';
import { Button } from './Button';
import { ScrollReveal } from './ScrollReveal';

interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  capacity?: string;
  image?: string;
  type: 'upcoming' | 'ongoing' | 'registration';
  status?: 'open' | 'limited' | 'full';
}

interface EventsSectionProps {
  onViewAll?: () => void;
}

export function EventsSection({ onViewAll }: EventsSectionProps) {
  const events: Event[] = [
    {
      id: '1',
      title: 'New Year Celebration 2025',
      description: 'Join us for a grand celebration with live music, dinner, and entertainment for the whole family.',
      date: '31 Dec 2024',
      time: '8:00 PM - 12:00 AM',
      location: 'Banquet Hall',
      capacity: '150 guests',
      image: 'https://images.unsplash.com/photo-1467810563316-b5476525c0f9?w=800&h=400&fit=crop',
      type: 'registration',
      status: 'limited',
    },
    {
      id: '2',
      title: 'Annual Snooker Tournament',
      description: 'Inter-club snooker championship. Register your team now! Prizes worth ₹50,000.',
      date: '15 Jan 2025',
      time: '9:00 AM - 6:00 PM',
      location: 'Snooker Room',
      capacity: '32 players',
      image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&h=400&fit=crop',
      type: 'registration',
      status: 'open',
    },
    {
      id: '3',
      title: 'Yoga & Wellness Workshop',
      description: 'Free yoga sessions every Sunday morning with certified instructors. All levels welcome.',
      date: 'Every Sunday',
      time: '7:00 AM - 8:30 AM',
      location: 'Sports Ground',
      capacity: '30 members',
      image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&h=400&fit=crop',
      type: 'ongoing',
      status: 'open',
    },
    {
      id: '4',
      title: 'Kids Summer Camp Registration',
      description: 'Summer sports camp for children (5-15 years). Swimming, cricket, badminton, and more!',
      date: 'Starts 1 April 2025',
      time: '9:00 AM - 5:00 PM',
      location: 'All Facilities',
      capacity: '100 kids',
      image: 'https://images.unsplash.com/photo-1634608874538-443b84f7b06b?w=800&h=400&fit=crop',
      type: 'upcoming',
      status: 'open',
    },
    {
      id: '5',
      title: 'Pickleball Tournament',
      description: 'Join our annual pickleball tournament for a day of fun and competition!',
      date: '20 May 2025',
      time: '10:00 AM - 4:00 PM',
      location: 'Pickleball Court',
      capacity: '40 players',
      image: 'https://images.unsplash.com/photo-1555066931-434a07890c37?w=800&h=400&fit=crop',
      type: 'registration',
      status: 'open',
    },
  ];

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'open':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">
            <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
            Registration Open
          </span>
        );
      case 'limited':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 border border-orange-200">
            <span className="w-2 h-2 bg-orange-500 rounded-full mr-2 animate-pulse"></span>
            Limited Seats
          </span>
        );
      case 'full':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
            Fully Booked
          </span>
        );
      default:
        return null;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'ongoing':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
            Ongoing
          </span>
        );
      case 'upcoming':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800">
            Upcoming
          </span>
        );
      case 'registration':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
            <Bell className="w-3 h-3 mr-1" />
            Register Now
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="flex items-center justify-between mb-12">
        <ScrollReveal>
          <div>
            <h2 className="mb-2">Upcoming Events & Activities</h2>
            <p className="text-[var(--color-text-secondary)] text-lg">
              Join us for exciting tournaments, workshops, and community gatherings
            </p>
          </div>
        </ScrollReveal>
        
        {onViewAll && (
          <ScrollReveal delay={100}>
            <Button
              variant="outline"
              onClick={onViewAll}
              className="hidden sm:flex items-center gap-2 hover:gap-3 transition-all duration-300"
            >
              View All Events
              <ArrowRight className="w-4 h-4" />
            </Button>
          </ScrollReveal>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {events.map((event, index) => (
          <ScrollReveal key={event.id} delay={index * 100}>
            <Card className="overflow-hidden hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 group cursor-pointer">
              {/* Event Image */}
              {event.image && (
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={event.image}
                    alt={event.title}
                    className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
                  <div className="absolute top-4 left-4 right-4 flex items-start justify-between">
                    {getTypeBadge(event.type)}
                    {getStatusBadge(event.status)}
                  </div>
                </div>
              )}

              <div className="p-6">
                <h3 className="mb-3 group-hover:text-[var(--color-accent)] transition-colors duration-300">
                  {event.title}
                </h3>
                <p className="text-[var(--color-text-secondary)] mb-4 leading-relaxed">
                  {event.description}
                </p>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-[var(--color-text-secondary)]">
                    <Calendar className="w-4 h-4 mr-2 text-[var(--color-primary)]" />
                    <span>{event.date}</span>
                  </div>
                  <div className="flex items-center text-sm text-[var(--color-text-secondary)]">
                    <Clock className="w-4 h-4 mr-2 text-[var(--color-primary)]" />
                    <span>{event.time}</span>
                  </div>
                  <div className="flex items-center text-sm text-[var(--color-text-secondary)]">
                    <MapPin className="w-4 h-4 mr-2 text-[var(--color-primary)]" />
                    <span>{event.location}</span>
                  </div>
                  {event.capacity && (
                    <div className="flex items-center text-sm text-[var(--color-text-secondary)]">
                      <Users className="w-4 h-4 mr-2 text-[var(--color-primary)]" />
                      <span>{event.capacity}</span>
                    </div>
                  )}
                </div>

                {event.type === 'registration' && (
                  <Button
                    className="w-full group-hover:bg-[var(--color-accent)] group-hover:text-white transition-all duration-300"
                    variant="outline"
                  >
                    Register Now
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                  </Button>
                )}

                {event.type === 'ongoing' && (
                  <Button
                    className="w-full"
                    variant="outline"
                  >
                    Learn More
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                )}

                {event.type === 'upcoming' && (
                  <Button
                    className="w-full"
                    variant="outline"
                  >
                    Get Notified
                    <Bell className="w-4 h-4 ml-2" />
                  </Button>
                )}
              </div>
            </Card>
          </ScrollReveal>
        ))}
      </div>

      {/* Mobile View All Button */}
      {onViewAll && (
        <div className="sm:hidden mt-8 text-center">
          <Button
            variant="outline"
            onClick={onViewAll}
            className="inline-flex items-center gap-2"
          >
            View All Events
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </section>
  );
}