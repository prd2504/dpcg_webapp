import React from 'react';
import { Mail, Phone, MapPin, Facebook, Instagram, Twitter } from 'lucide-react';
import { useWebsiteImages } from '../hooks/useWebsiteImages';

interface FooterProps {
  onNavigate?: (page: string, facilityId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps = { onNavigate: undefined }) {
  const handleNavigation = (page: string, facilityId?: string) => {
    if (onNavigate) {
      onNavigate(page, facilityId);
    }
  };
  const { getImageUrl } = useWebsiteImages();

  return (
    <footer className="bg-gray-900 text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* About */}
          <div>
            <div className="flex items-center space-x-3 mb-4">
              {getImageUrl('logo_footer') ? (
                <img
                  src={getImageUrl('logo_footer')}
                  alt="DPCG Logo"
                  className="w-12 h-12 rounded-full object-contain bg-white p-1 shadow-md flex-shrink-0"
                />
              ) : (
                <div className="w-12 h-12 bg-[var(--color-primary)] rounded-full flex items-center justify-center text-white font-bold transform transition-transform duration-300 hover:scale-110 flex-shrink-0">
                  DPCG
                </div>
              )}
              <div className="min-w-0">
                <h3 className="text-white mb-1 text-sm lg:text-base">DPCG</h3>
                <p className="text-[var(--color-accent)] text-xs whitespace-nowrap">Joy of Effort</p>
              </div>
            </div>
            <p className="text-gray-400 mb-4 text-sm leading-relaxed">
              Premier sports and residential club offering world-class facilities and services to our members.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-gray-400 hover:text-[var(--color-accent)] transition-all duration-300 transform hover:scale-125">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-[var(--color-accent)] transition-all duration-300 transform hover:scale-125">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-[var(--color-accent)] transition-all duration-300 transform hover:scale-125">
                <Twitter className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white mb-4">Quick Links</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <button 
                  onClick={() => handleNavigation('facilities')} 
                  className="hover:text-[var(--color-accent)] transition-colors duration-300 inline-block hover:translate-x-1 cursor-pointer"
                >
                  Facilities
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleNavigation('home')} 
                  className="hover:text-[var(--color-accent)] transition-colors duration-300 inline-block hover:translate-x-1 cursor-pointer"
                >
                  Membership
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleNavigation('home')} 
                  className="hover:text-[var(--color-accent)] transition-colors duration-300 inline-block hover:translate-x-1 cursor-pointer"
                >
                  Events
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleNavigation('home')} 
                  className="hover:text-[var(--color-accent)] transition-colors duration-300 inline-block hover:translate-x-1 cursor-pointer"
                >
                  Gallery
                </button>
              </li>
            </ul>
          </div>

          {/* Facilities */}
          <div>
            <h3 className="text-white mb-4">Facilities</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <button 
                  onClick={() => handleNavigation('facility', 'badminton')} 
                  className="hover:text-[var(--color-accent)] transition-colors duration-300 cursor-pointer inline-block hover:translate-x-1"
                >
                  Badminton Court
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleNavigation('facility', 'gym')} 
                  className="hover:text-[var(--color-accent)] transition-colors duration-300 cursor-pointer inline-block hover:translate-x-1"
                >
                  Gymnasium
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleNavigation('facility', 'banquet')} 
                  className="hover:text-[var(--color-accent)] transition-colors duration-300 cursor-pointer inline-block hover:translate-x-1"
                >
                  Banquet Hall
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleNavigation('facility', 'tabletennis')} 
                  className="hover:text-[var(--color-accent)] transition-colors duration-300 cursor-pointer inline-block hover:translate-x-1"
                >
                  Table Tennis
                </button>
              </li>
              <li>
                <button 
                  onClick={() => handleNavigation('facility', 'billiards')} 
                  className="hover:text-[var(--color-accent)] transition-colors duration-300 cursor-pointer inline-block hover:translate-x-1"
                >
                  Billiards Room
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white mb-4">Contact Us</h3>
            <div className="space-y-3 text-gray-400">
              <div 
                className="flex items-start space-x-3 group cursor-pointer"
                onClick={() => handleNavigation('contact')}
              >
                <MapPin className="w-5 h-5 mt-1 flex-shrink-0 group-hover:text-[var(--color-accent)] transition-colors duration-300" />
                <span className="group-hover:text-white transition-colors duration-300">Dadar Parsee Colony Gymkhana, Dr Babasaheb Ambedkar Road, Dadar East, Mumbai - 400014</span>
              </div>
              <a 
                href="tel:+919820085252"
                className="flex items-center space-x-3 group cursor-pointer"
              >
                <Phone className="w-5 h-5 flex-shrink-0 group-hover:text-[var(--color-accent)] transition-colors duration-300" />
                <span className="group-hover:text-white transition-colors duration-300">+91 98200 85252</span>
              </a>
              <a 
                href="mailto:info@dpcg.club"
                className="flex items-center space-x-3 group cursor-pointer"
              >
                <Mail className="w-5 h-5 flex-shrink-0 group-hover:text-[var(--color-accent)] transition-colors duration-300" />
                <span className="group-hover:text-white transition-colors duration-300">info@dpcg.club</span>
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
          <p>&copy; {new Date().getFullYear()} DPCG - Dadar Parsee Colony Gymkhana. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}