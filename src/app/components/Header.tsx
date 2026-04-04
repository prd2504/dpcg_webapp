import React, { useState } from 'react';
import { Menu, X, User, LogOut } from 'lucide-react';
import { Button } from './Button';
import { useWebsiteImages } from '../hooks/useWebsiteImages';

interface HeaderProps {
  user?: any;
  member?: any;
  isAdmin?: boolean;
  currentPage?: string;
  onNavigate?: (page: string) => void;
  onLogout?: () => void;
}

export function Header({ user, member, isAdmin, onNavigate, onLogout }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { getImageUrl } = useWebsiteImages();

  const isLoggedIn = !!user;
  const userName = member ? `${member.mbr_firstname} ${member.mbr_lastname}` : 'Member';

  const publicMenuItems = [
    { label: 'Home', href: 'home' },
    { label: 'Facilities', href: 'facilities' },
    { label: 'Booking', href: 'booking' },
    { label: 'Contact', href: 'contact' },
  ];

  const memberMenuItems = [
    { label: 'Dashboard', href: 'dashboard' },
    { label: 'Bookings', href: 'bookings' },
    { label: 'Payments', href: 'payments' },
    { label: 'Facilities', href: 'facilities' },
  ];

  // Admin gets special menu that keeps them on admin page
  const adminMenuItems = [
    { label: 'Admin Panel', href: 'admin' },
    { label: 'Facilities', href: 'facilities' },
  ];

  const menuItems = isAdmin ? adminMenuItems : (isLoggedIn ? memberMenuItems : publicMenuItems);

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50 backdrop-blur-sm bg-white/95">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 md:h-20">
          {/* Logo */}
          <div 
            className="flex items-center cursor-pointer group min-w-0" 
            onClick={() => onNavigate?.('home')}
          >
            {getImageUrl('logo_main') ? (
              <img
                src={getImageUrl('logo_main')}
                alt="DPCG Logo"
                className="w-12 h-12 md:w-14 md:h-14 rounded-full object-contain bg-white shadow-md transition-transform duration-300 group-hover:scale-105 flex-shrink-0"
              />
            ) : (
              <div className="w-12 h-12 md:w-14 md:h-14 bg-[var(--color-primary)] rounded-full flex items-center justify-center text-white font-bold text-xl transition-transform duration-300 group-hover:scale-105 flex-shrink-0">
                DPCG
              </div>
            )}
            <div className="ml-3 hidden lg:block min-w-0">
              <div className="text-base lg:text-lg transition-colors duration-300 group-hover:text-[var(--color-primary)] whitespace-nowrap overflow-hidden text-ellipsis">DPCG - Dadar Parsee Colony Gymkhana</div>
              <div className="text-xs text-[var(--color-accent)] whitespace-nowrap">Joy of Effort</div>
            </div>
            <div className="ml-3 lg:hidden min-w-0">
              <div className="text-base transition-colors duration-300 group-hover:text-[var(--color-primary)] whitespace-nowrap">DPCG</div>
              <div className="text-xs text-[var(--color-accent)] whitespace-nowrap">Joy of Effort</div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {menuItems.map((item) => (
              <button
                key={item.href}
                onClick={() => onNavigate?.(item.href)}
                className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-all duration-300 hover:scale-105 relative after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 hover:after:w-full after:bg-[var(--color-accent)] after:transition-all after:duration-300"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Desktop Auth */}
          <div className="hidden md:flex items-center space-x-4">
            {isLoggedIn ? (
              <>
                <div className="flex items-center space-x-2 px-4 py-2 bg-[var(--color-secondary)] rounded-lg transition-all duration-300 hover:shadow-md">
                  <User className="w-5 h-5 text-[var(--color-primary)]" />
                  <span>{userName || 'Member'}</span>
                </div>
                <button
                  onClick={onLogout}
                  className="flex items-center space-x-2 text-[var(--color-text-secondary)] hover:text-[var(--color-error)] transition-all duration-300 hover:scale-105"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <Button onClick={() => onNavigate?.('login')} className="shadow-md hover:shadow-lg transition-shadow duration-300">Member Login</Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-[var(--color-border)]">
            <div className="flex flex-col space-y-4">
              {menuItems.map((item) => (
                <button
                  key={item.href}
                  onClick={() => {
                    onNavigate?.(item.href);
                    setMobileMenuOpen(false);
                  }}
                  className="text-left px-4 py-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-secondary)] rounded-lg"
                >
                  {item.label}
                </button>
              ))}
              <div className="border-t border-[var(--color-border)] pt-4">
                {isLoggedIn ? (
                  <>
                    <div className="flex items-center space-x-2 px-4 py-2 bg-[var(--color-secondary)] rounded-lg mb-2">
                      <User className="w-5 h-5 text-[var(--color-primary)]" />
                      <span>{userName || 'Member'}</span>
                    </div>
                    <button
                      onClick={() => {
                        onLogout?.();
                        setMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-[var(--color-error)] hover:bg-red-50 rounded-lg"
                    >
                      <LogOut className="w-5 h-5" />
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <Button className="w-full" onClick={() => {
                    onNavigate?.('login');
                    setMobileMenuOpen(false);
                  }}>
                    Member Login
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}