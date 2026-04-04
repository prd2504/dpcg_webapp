import React, { useState } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Mail, Phone, MapPin, Clock, Send, MessageCircle, CheckCircle } from 'lucide-react';

interface ContactPageProps {
  onNavigate: (page: string) => void;
}

export function ContactPage({ onNavigate }: ContactPageProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)]">
      {/* Hero Section - Redesigned */}
      <div className="relative bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950 text-white py-24 overflow-hidden">
        {/* Decorative Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[var(--color-accent)] rounded-full opacity-10 blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500 rounded-full opacity-10 blur-3xl transform -translate-x-1/2 translate-y-1/2"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-gradient-to-r from-blue-600 to-purple-600 rounded-full opacity-5 blur-3xl"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl">
            {/* Icon Badge */}
            <div className="inline-flex items-center justify-center w-16 h-16 bg-[var(--color-accent)]/20 backdrop-blur-sm rounded-2xl mb-6">
              <MessageCircle className="w-8 h-8 text-[var(--color-accent)]" />
            </div>

            <h1 className="text-white mb-6">Get in Touch</h1>
            <p className="text-xl text-blue-200 mb-8 leading-relaxed max-w-2xl">
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card className="shadow-xl border-0 overflow-hidden">
              {submitted ? (
                <div className="text-center py-16 px-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                    <CheckCircle className="w-10 h-10 text-white" strokeWidth={3} />
                  </div>
                  <h3 className="mb-3">Message Sent Successfully!</h3>
                  <p className="text-[var(--color-text-secondary)] max-w-md mx-auto">
                    Thank you for reaching out. Our team will get back to you within 24 hours.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-8">
                    <h3 className="mb-2">Send us a Message</h3>
                    <p className="text-[var(--color-text-secondary)]">
                      Fill out the form below and we'll get back to you shortly
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="name" className="block text-sm mb-2 font-medium">
                          Full Name *
                        </label>
                        <input
                          id="name"
                          type="text"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full px-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base transition-all duration-300"
                          placeholder="Your name"
                          required
                        />
                      </div>

                      <div>
                        <label htmlFor="email" className="block text-sm mb-2 font-medium">
                          Email Address *
                        </label>
                        <input
                          id="email"
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full px-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base transition-all duration-300"
                          placeholder="your.email@example.com"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="phone" className="block text-sm mb-2 font-medium">
                          Phone Number
                        </label>
                        <input
                          id="phone"
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full px-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base transition-all duration-300"
                          placeholder="+91 98200 85252"
                        />
                      </div>

                      <div>
                        <label htmlFor="subject" className="block text-sm mb-2 font-medium">
                          Subject *
                        </label>
                        <input
                          id="subject"
                          type="text"
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          className="w-full px-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base transition-all duration-300"
                          placeholder="How can we help?"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="message" className="block text-sm mb-2 font-medium">
                        Message *
                      </label>
                      <textarea
                        id="message"
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        rows={6}
                        className="w-full px-4 py-3.5 border-2 border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent text-base resize-none transition-all duration-300"
                        placeholder="Tell us more about your inquiry..."
                        required
                      />
                    </div>

                    <Button type="submit" size="lg" className="w-full shadow-lg hover:shadow-xl">
                      <Send className="w-5 h-5 mr-2" />
                      Send Message
                    </Button>
                  </form>
                </>
              )}
            </Card>
          </div>

          {/* Contact Information */}
          <div className="space-y-6">
            {/* Contact Details Card */}
            <Card className="shadow-xl border-0">
              <h4 className="mb-6">Contact Information</h4>
              
              <div className="space-y-6">
                {/* Address */}
                <div className="flex items-start space-x-4 group">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:from-blue-200 group-hover:to-blue-100 transition-all duration-300">
                    <MapPin className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h5 className="text-sm font-semibold text-[var(--color-primary)] mb-1">Visit Us</h5>
                    <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
                      Dr Babasaheb Ambedkar Rd, <br />
                      Dadar East, Dadar,<br />
                      Mumbai, Maharashtra 400014
                    </p>
                  </div>
                </div>

                {/* Divider */}
                <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent"></div>

                {/* Phone */}
                <div className="flex items-start space-x-4 group">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-green-50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:from-green-200 group-hover:to-green-100 transition-all duration-300">
                    <Phone className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h5 className="text-sm font-semibold text-[var(--color-primary)] mb-1">Call Us</h5>
                    <a 
                      href="tel:+919022102921" 
                      className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors text-sm block"
                    >
                      +91 90221 02921
                    </a>
                  </div>
                </div>

                {/* Divider */}
                <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent"></div>

                {/* Email */}
                <div className="flex items-start space-x-4 group">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-purple-50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:from-purple-200 group-hover:to-purple-100 transition-all duration-300">
                    <Mail className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <h5 className="text-sm font-semibold text-[var(--color-primary)] mb-1">Email Us</h5>
                    <a 
                      href="mailto:info@dpcg.club" 
                      className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors text-sm block mb-1"
                    >
                      info@dpcg.club
                    </a>
                    <a 
                      href="mailto:support@dpcg.club" 
                      className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors text-sm block"
                    >
                      support@dpcg.club
                    </a>
                  </div>
                </div>
              </div>
            </Card>

            {/* Office Hours */}
            <Card className="shadow-xl border-0 bg-gradient-to-br from-orange-50 to-yellow-50">
              <div className="flex items-start space-x-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-200 to-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Clock className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <h4 className="text-base mb-1">Office Hours</h4>
                  <p className="text-sm text-[var(--color-text-secondary)]">We're here to help</p>
                </div>
              </div>
              
              <div className="space-y-3 text-sm mt-6">
                <div className="flex justify-between items-center p-3 bg-white/70 rounded-lg">
                  <span className="text-[var(--color-text-secondary)] font-medium">Monday - Friday</span>
                  <span className="font-semibold text-[var(--color-primary)]">10:00 AM - 6:00 PM</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/70 rounded-lg">
                  <span className="text-[var(--color-text-secondary)] font-medium">Saturday</span>
                  <span className="font-semibold text-[var(--color-primary)]">10:00 AM - 6:00 PM</span>
                </div>
              </div>
            </Card>

            {/* Map */}
            <Card className="p-0 overflow-hidden shadow-xl border-0">
              <div className="h-80 bg-gray-200 relative">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3772.0!2d72.8502258!3d19.0207698!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be7ced8970cd131%3A0x22944eaa04c560e5!2s606%2C%20Dr%20Babasaheb%20Ambedkar%20Rd%2C%20Dadar%20East%2C%20Dadar%2C%20Mumbai%2C%20Maharashtra%20400014!5e0!3m2!1sen!2sin!4v1608638949158!5m2!1sen!2sin"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  title="Club Location"
                />
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}