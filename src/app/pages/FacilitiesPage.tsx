import React from 'react';
import { FacilityCard } from '../components/FacilityCard';
import { Dumbbell, Target, Utensils, Users, Table, Gamepad2, Baby, CirclePlay, Spade, LayoutGrid } from 'lucide-react';

interface FacilitiesPageProps {
  onNavigate: (page: string, facilityId?: string) => void;
}

export function FacilitiesPage({ onNavigate }: FacilitiesPageProps) {
  const facilities = [
    {
      id: 'badminton',
      icon: <Target className="w-6 h-6" />,
      title: 'Badminton Court',
      description: 'Professional court with LED lighting and premium wooden flooring',
      timing: '6:00 AM - 10:00 PM',
      capacity: '4 players',
      image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&h=500&fit=crop',
    },
    {
      id: 'gym',
      icon: <Dumbbell className="w-6 h-6" />,
      title: 'Gymnasium',
      description: 'Modern equipment with cardio, strength training, and personal trainers',
      timing: '5:00 AM - 11:00 PM',
      capacity: '30 members',
      image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=500&fit=crop',
    },
    {
      id: 'banquet',
      icon: <Utensils className="w-6 h-6" />,
      title: 'Banquet Hall',
      description: 'Elegant hall perfect for events, weddings, and celebrations',
      timing: 'Bookable 24/7',
      capacity: '200 guests',
      image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&h=500&fit=crop',
    },
    {
      id: 'ground',
      icon: <Users className="w-6 h-6" />,
      title: 'Sports Ground',
      description: 'Multi-purpose ground for cricket, football, athletics, and more',
      timing: '6:00 AM - 9:00 PM',
      capacity: '100+ players',
      image: 'https://images.unsplash.com/photo-1459865264687-595d652de67e?w=800&h=500&fit=crop',
    },
    {
      id: 'tabletennis',
      icon: <Table className="w-6 h-6" />,
      title: 'Table Tennis',
      description: 'Professional tables for exciting indoor matches',
      timing: '6:00 AM - 10:00 PM',
      capacity: '4 players per table',
      image: 'https://images.unsplash.com/photo-1738141061812-09b52265981a?w=800&h=500&fit=crop',
    },
    {
      id: 'pickleball',
      icon: <CirclePlay className="w-6 h-6" />,
      title: 'Pickleball Court',
      description: 'Dedicated courts for the fastest-growing sport',
      timing: '6:00 AM - 10:00 PM',
      capacity: '4 players',
      image: 'https://images.unsplash.com/photo-1580763850522-504d40a05c50?w=800&h=500&fit=crop',
    },
    {
      id: 'kidspark',
      icon: <Baby className="w-6 h-6" />,
      title: 'Kids Play Area',
      description: 'Safe and fun play zone for children with supervision',
      timing: '8:00 AM - 7:00 PM',
      capacity: '20 children',
      image: 'https://images.unsplash.com/photo-1634608874538-443b84f7b06b?w=800&h=500&fit=crop',
    },
    {
      id: 'billiards',
      icon: <Gamepad2 className="w-6 h-6" />,
      title: 'Billiards Room',
      description: 'Premium tables in a relaxing lounge atmosphere',
      timing: '12:00 PM - 11:00 PM',
      capacity: '12 players',
      image: 'https://images.unsplash.com/photo-1643818692075-5fc2933aa969?w=800&h=500&fit=crop',
    },
    {
      id: 'cardsroom',
      icon: <Spade className="w-6 h-6" />,
      title: 'Cards Room',
      description: 'Classic card games room with comfortable seating and ambiance',
      timing: '12:00 PM - 11:00 PM',
      capacity: '16 players',
      image: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&h=500&fit=crop',
    },
    {
      id: 'multipurpose',
      icon: <LayoutGrid className="w-6 h-6" />,
      title: 'Multipurpose Court',
      description: 'Floodlit court featuring pickleball, basketball, rink football and cricket',
      timing: '6:00 AM - 10:00 PM',
      capacity: '20 players',
      image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&h=500&fit=crop',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)]">
      <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-white mb-4">Our Facilities</h1>
          <p className="text-xl text-blue-100 max-w-2xl">
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {facilities.map((facility) => (
            <FacilityCard
              key={facility.id}
              {...facility}
              onClick={() => onNavigate('facility', facility.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}