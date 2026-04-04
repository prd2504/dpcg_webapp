import React from 'react';
import { Trophy, Award, Star, Medal } from 'lucide-react';
import { Card } from './Card';
import { ScrollReveal } from './ScrollReveal';

export function AchievementsSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <ScrollReveal>
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center space-x-2 mb-4">
            <Trophy className="w-8 h-8 text-[var(--color-accent)]" />
            <h2 className="text-[var(--color-primary)]">Club Achievements</h2>
          </div>
          <p className="text-[var(--color-text-secondary)] text-lg mx-auto">
            Celebrating our members' excellence and sporting achievements
          </p>
        </div>
      </ScrollReveal>

      <div className="space-y-8">
        {/* Featured Achievement - Pickleball Tournament */}
        <ScrollReveal delay={100}>
          <Card className="overflow-hidden hover:shadow-2xl transition-all duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
              {/* Image Section */}
              <div className="relative h-64 sm:h-80 lg:h-auto overflow-hidden bg-gray-100">
                <img
                  src="https://images.unsplash.com/photo-1761644695629-7227bba59fc4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080"
                  alt="First All Parsi Pickleball Tournament Winners"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-black/30 to-transparent"></div>
                <div className="absolute top-4 left-4">
                  <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold bg-[var(--color-accent)] text-[var(--color-primary)] shadow-lg">
                    <Star className="w-4 h-4 mr-2 fill-current" />
                    Featured Achievement
                  </span>
                </div>
              </div>

              {/* Content Section */}
              <div className="p-6 sm:p-8 flex flex-col justify-center bg-white">
                <div className="flex items-start space-x-3 mb-4">
                  <div className="w-12 h-12 bg-[var(--color-accent)] bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
                    <Trophy className="w-6 h-6 text-[var(--color-accent)]" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl sm:text-2xl mb-1">First All Parsi Pickleball Tournament</h3>
                    <p className="text-sm text-[var(--color-text-secondary)]">Rustom Baug • January 2026</p>
                  </div>
                </div>

                <p className="text-[rgb(137,137,137)] mb-6 leading-relaxed font-[Montserrat]">
                  A brilliant win at the All Parsi Pickleball Tournament at Rustom Baug. The event saw tremendous participation and showcased exceptional talent.
                </p>

                {/* Winners */}
                <div className="space-y-4">
                  {/* Winner */}
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-[var(--color-accent)]/10 to-transparent rounded-lg border-l-4 border-[var(--color-accent)] hover:shadow-md transition-all duration-300">
                    <div className="flex items-center space-x-3 sm:space-x-4">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-[var(--color-accent)] to-yellow-600 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                        <Trophy className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                      </div>
                      <div>
                        <div className="text-xs text-[var(--color-text-secondary)] mb-1 font-medium uppercase tracking-wide">Champion</div>
                        <div className="text-lg sm:text-xl font-bold text-[var(--color-primary)]">Aarish Panday</div>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <div className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full bg-[var(--color-accent)] text-white text-xs sm:text-sm font-semibold shadow-md">
                        <Star className="w-3 h-3 sm:w-4 sm:h-4 mr-1 fill-current" />
                        <span className="hidden sm:inline">Winner</span>
                        <span className="sm:hidden">1st</span>
                      </div>
                    </div>
                  </div>

                  {/* Runner Up */}
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-100 to-transparent rounded-lg border-l-4 border-gray-400 hover:shadow-md transition-all duration-300">
                    <div className="flex items-center space-x-3 sm:space-x-4">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                        <Medal className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                      </div>
                      <div>
                        <div className="text-xs text-[var(--color-text-secondary)] mb-1 font-medium uppercase tracking-wide">Runner Up</div>
                        <div className="text-lg sm:text-xl font-bold text-[var(--color-primary)]">Jehan Daruwala</div>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <div className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full bg-gray-500 text-white text-xs sm:text-sm font-semibold shadow-md">
                        <Award className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                        <span className="hidden sm:inline">2nd Place</span>
                        <span className="sm:hidden">2nd</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Info */}
                <div className="mt-6 pt-6 border-t border-[var(--color-border)]">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[var(--color-text-secondary)]">Organized by Sir Ness Wadia Club </span>
                   
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </ScrollReveal>
      </div>
    </section>
  );
}