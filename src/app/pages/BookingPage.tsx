import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Calendar, Clock, MapPin, User, ChevronLeft, ChevronRight, Loader, CheckCircle } from 'lucide-react';
import { db } from '../../../utils/firebase/config';
import {
  collection, query, where, getDocs, addDoc,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';

interface BookingPageProps { onNavigate: (page: string) => void; }

const FACILITIES = [
  { id: 'badminton',     name: 'Badminton Court' },
  { id: 'gymnasium',     name: 'Gymnasium' },
  { id: 'multipurpose',  name: 'Banquet Hall' },
  { id: 'squash',        name: 'Squash Court' },
  { id: 'table_tennis',  name: 'Table Tennis' },
  { id: 'pickleball',    name: 'Pickleball Court' },
  { id: 'kids_play',     name: 'Kids Play Area' },
  { id: 'billiards',     name: 'Billiards Room' },
];

const TIME_SLOTS = [
  '6:00 AM - 7:00 AM','7:00 AM - 8:00 AM','8:00 AM - 9:00 AM',
  '9:00 AM - 10:00 AM','10:00 AM - 11:00 AM','11:00 AM - 12:00 PM',
  '12:00 PM - 1:00 PM','1:00 PM - 2:00 PM','2:00 PM - 3:00 PM',
  '3:00 PM - 4:00 PM','4:00 PM - 5:00 PM','5:00 PM - 6:00 PM',
  '6:00 PM - 7:00 PM','7:00 PM - 8:00 PM','8:00 PM - 9:00 PM','9:00 PM - 10:00 PM',
];

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export function BookingPage({ onNavigate }: BookingPageProps) {
  const { member } = useAuth();

  const [selectedFacility, setSelectedFacility] = useState('');
  const [selectedDate,     setSelectedDate]     = useState<Date>(new Date());
  const [selectedSlot,     setSelectedSlot]     = useState('');
  const [currentMonth,     setCurrentMonth]     = useState(new Date());
  const [bookedSlots,      setBookedSlots]      = useState<Set<string>>(new Set());
  const [loadingSlots,     setLoadingSlots]     = useState(false);
  const [submitting,       setSubmitting]       = useState(false);
  const [isGuestBooking,   setIsGuestBooking]   = useState(false);
  const [guestName,        setGuestName]        = useState('');
  const [guestCount,       setGuestCount]       = useState(1);
  const [guestDetails,     setGuestDetails]     = useState('');
  const [success,          setSuccess]          = useState('');
  const [error,            setError]            = useState('');

  // Fetch booked slots for selected facility + date
  useEffect(() => {
    if (!selectedFacility || !selectedDate) return;
    const fetchSlots = async () => {
      setLoadingSlots(true);
      try {
        const dateStr = selectedDate.toISOString().split('T')[0];
        // Single where clause — no composite index needed. Filter status client-side.
        const snap = await getDocs(
          query(
            collection(db, 'bookings'),
            where('facility_type', '==', selectedFacility),
            where('booking_date',  '==', dateStr),
          )
        );
        const taken = new Set<string>();
        snap.docs.forEach(d => {
          const b = d.data();
          // Only count active bookings (exclude cancelled/completed)
          if (['pending','confirmed'].includes((b.status || '').toLowerCase()) && b.start_time) {
            taken.add(`${b.start_time} - ${b.end_time}`);
          }
        });
        setBookedSlots(taken);
      } catch (e) {
        console.warn('Could not fetch booked slots:', e);
        setBookedSlots(new Set());
      } finally {
        setLoadingSlots(false);
      }
    };
    fetchSlots();
    setSelectedSlot('');
  }, [selectedFacility, selectedDate]);

  // Calendar helpers
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear(), month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const total    = new Date(year, month + 1, 0).getDate();
    const days: (Date | null)[] = Array(firstDay).fill(null);
    for (let i = 1; i <= total; i++) days.push(new Date(year, month, i));
    return days;
  };

  const isSameDay = (a: Date | null, b: Date | null) =>
    !!a && !!b && a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = getDaysInMonth(currentMonth);

  // Submit booking
  const handleBooking = async () => {
    if (!selectedFacility || !selectedDate || !selectedSlot) {
      setError('Please select a facility, date, and time slot.');
      return;
    }
    if (isGuestBooking && !guestName.trim()) {
      setError('Please enter the guest name.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    const [startTimeStr, endTimeStr] = selectedSlot.split(' - ');
    const facilityObj = FACILITIES.find(f => f.id === selectedFacility);

    const bookingData: Record<string, any> = {
      mbr_code:         member?.mbr_code || '',
      facility_type:    selectedFacility,
      facility_name:    facilityObj?.name || selectedFacility,
      booking_date:     selectedDate.toISOString().split('T')[0],
      start_time:       startTimeStr,
      end_time:         endTimeStr,
      status:           'pending',
      payment_required: isGuestBooking,
      payment_status:   isGuestBooking ? 'unpaid' : 'not_required',
      created_by:       member?.mbr_code || '',
      created_at:       new Date().toISOString(),
      updated_at:       new Date().toISOString(),
    };

    if (isGuestBooking) {
      bookingData.participants     = guestCount;
      bookingData.special_requests = `Guest Booking — ${guestName}${guestDetails ? `\n${guestDetails}` : ''}`;
      bookingData.notes            = `Guest booking for ${guestCount} guest(s). Primary guest: ${guestName}`;
    }

    try {
      await addDoc(collection(db, 'bookings'), bookingData);
      setSuccess(
        isGuestBooking
          ? `Guest booking confirmed for ${guestName}! A staff member will contact you with payment details.`
          : 'Booking request submitted! You will receive a confirmation shortly.'
      );
      // Reset
      setSelectedSlot('');
      setGuestName('');
      setGuestDetails('');
      setGuestCount(1);
      setIsGuestBooking(false);
    } catch (e: any) {
      console.error('Booking error:', e);
      setError('Booking failed: ' + e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background-alt)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <div className="mb-6">
          <h1 className="mb-1">Book a Facility</h1>
          <p className="text-[var(--color-text-secondary)]">
            Select a facility, choose a date, and pick a time slot.
          </p>
        </div>

        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-green-800">Booking Confirmed!</p>
              <p className="text-sm text-green-700 mt-0.5">{success}</p>
              <button
                onClick={() => onNavigate('my-bookings')}
                className="mt-2 text-sm font-medium text-green-700 hover:underline"
              >
                View My Bookings →
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left: Facility + Calendar */}
          <div className="lg:col-span-2 space-y-6">

            {/* Facility selection */}
            <Card>
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[var(--color-primary)]" /> Select Facility
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FACILITIES.map(f => (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFacility(f.id)}
                    className={`p-3 rounded-xl border-2 text-sm font-medium text-center transition-all ${
                      selectedFacility === f.id
                        ? 'border-[var(--color-primary)] bg-blue-50 text-[var(--color-primary)]'
                        : 'border-gray-200 hover:border-[var(--color-primary)] text-gray-700'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </Card>

            {/* Calendar */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[var(--color-primary)]" /> Select Date
                </h3>
                <div className="flex items-center gap-2">
                  <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                    className="p-1.5 rounded-lg hover:bg-gray-100">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold min-w-[120px] text-center">
                    {MONTH_NAMES[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                  </span>
                  <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                    className="p-1.5 rounded-lg hover:bg-gray-100">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">
                {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
                  <div key={d} className="text-xs font-semibold text-gray-400 py-2">{d}</div>
                ))}
                {days.map((day, idx) => {
                  if (!day) return <div key={idx} />;
                  const isPast    = day < today;
                  const isSelected = isSameDay(day, selectedDate);
                  const isToday   = isSameDay(day, today);
                  return (
                    <button
                      key={idx}
                      disabled={isPast}
                      onClick={() => setSelectedDate(day)}
                      className={`aspect-square rounded-xl text-sm font-medium transition-all ${
                        isSelected
                          ? 'bg-[var(--color-primary)] text-white shadow-sm'
                          : isToday
                          ? 'border-2 border-[var(--color-primary)] text-[var(--color-primary)]'
                          : isPast
                          ? 'text-gray-300 cursor-not-allowed'
                          : 'hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Time slots */}
            {selectedFacility && (
              <Card>
                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[var(--color-primary)]" />
                  Select Time Slot
                  {loadingSlots && <Loader className="w-4 h-4 animate-spin text-gray-400" />}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TIME_SLOTS.map(slot => {
                    const isBooked   = bookedSlots.has(slot);
                    const isSelected = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        disabled={isBooked}
                        onClick={() => setSelectedSlot(slot)}
                        className={`p-2 rounded-lg border text-xs font-medium transition-all ${
                          isBooked
                            ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed line-through'
                            : isSelected
                            ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                            : 'border-gray-200 hover:border-[var(--color-primary)] text-gray-700'
                        }`}
                      >
                        {slot}
                        {isBooked && <span className="block text-[10px] font-normal mt-0.5">Booked</span>}
                      </button>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>

          {/* Right: Summary + Guest + Submit */}
          <div className="space-y-4">
            <Card>
              <h3 className="font-bold text-gray-800 mb-4">Booking Summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Member</span>
                  <span className="font-medium">{member?.mbr_code || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Facility</span>
                  <span className="font-medium">{FACILITIES.find(f=>f.id===selectedFacility)?.name || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Date</span>
                  <span className="font-medium">{selectedDate.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Slot</span>
                  <span className="font-medium">{selectedSlot || '—'}</span>
                </div>
              </div>
            </Card>

            {/* Guest booking toggle */}
            <Card>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isGuestBooking}
                  onChange={e => setIsGuestBooking(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                />
                <div>
                  <p className="font-medium text-sm text-gray-800">Guest Booking</p>
                  <p className="text-xs text-gray-500">Booking for a guest (additional fee may apply)</p>
                </div>
              </label>

              {isGuestBooking && (
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="text-xs font-medium text-gray-600 mb-1 block">Guest Name *</label>
                    <input
                      type="text"
                      value={guestName}
                      onChange={e => setGuestName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 mb-1 block">No. of Guests</label>
                    <input
                      type="number"
                      min={1} max={10}
                      value={guestCount}
                      onChange={e => setGuestCount(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 mb-1 block">Additional Notes</label>
                    <textarea
                      value={guestDetails}
                      onChange={e => setGuestDetails(e.target.value)}
                      placeholder="Any special requirements…"
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] resize-none"
                    />
                  </div>
                </div>
              )}
            </Card>

            <Button
              onClick={handleBooking}
              disabled={submitting || !selectedFacility || !selectedSlot}
              className="w-full"
            >
              {submitting
                ? <><Loader className="w-4 h-4 mr-2 animate-spin" /> Submitting…</>
                : <><Calendar className="w-4 h-4 mr-2" /> Confirm Booking</>
              }
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}