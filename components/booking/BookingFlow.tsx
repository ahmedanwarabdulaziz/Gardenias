'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import type {
  BookingService,
  BookingServiceVariation as ServiceVariation,
  ServiceCategory,
  SquareStaffMember,
} from '@/lib/bookingPublicData';
import {
  Box,
  Container,
  Typography,
  Card,
  Button,
  TextField,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  Alert,
  Chip,
  Avatar,
  Fade,
  Skeleton,
  Collapse,
  Link,
} from '@mui/material';
import {
  Spa,
  Person,
  CalendarMonth,
  PersonOutline,
  CheckCircle,
  AccessTime,
  ArrowForward,
  ArrowBack,
  ExpandMore,
  ExpandLess,
  AutoAwesome,
  CreditCard as CreditCardIcon,
  Lock as LockIcon,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';
import { DEFAULT_SQUARE_BOOKING_URL } from '@/lib/bookingSettings';
import { reportFailure } from '@/lib/reportFailure';

const SquareCardForm = dynamic(() => import('./SquareCardForm'), {
  ssr: false,
  loading: () => (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
      <CircularProgress size={20} sx={{ color: '#008d80' }} />
    </Box>
  ),
});

interface Availability {
  startAt: string;
  locationId: string;
  appointmentSegments: Array<{
    durationMinutes: number;
    teamMemberId: string;
    serviceVariationId: string;
    serviceVariationVersion: string;
  }>;
}

interface CustomerDetails {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  note: string;
}

interface BookingFlowProps {
  initialCategories?: ServiceCategory[];
  initialLocationId?: string | null;
  fallbackUrl?: string;
  autoFallback?: boolean;
}

type BookingPath = 'service' | 'practitioner' | null;

// Every selectable "card" in this flow is a styled Box, not a native button
// (custom hover/selected states are easier to express that way). That means
// none of them are keyboard-operable by default — this makes Enter/Space
// trigger the same action a click would, so the whole flow works without a
// mouse. Pass `disabled` for cards that are only conditionally clickable
// (e.g. "previous week" at the start of the calendar).
function onActivateKey(action: () => void, disabled?: boolean) {
  return (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };
}

function formatPrice(cents: number | null, currency: string): string {
  if (cents === null) return 'Contact for pricing';
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: currency || 'CAD',
  }).format(cents / 100);
}

function formatDuration(minutes: number | null): string {
  if (minutes === null) return '';
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}min` : `${hrs}h`;
}

function formatSlotTime(isoString: string) {
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-CA', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatDateKey(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : new Date(dateInput);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getWeekStart(dateInput: Date | string): Date {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : new Date(dateInput);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function getWeekCacheKey(
  dateInput: Date | string,
  variationId: string,
  staffId?: string | null,
): string {
  return `${variationId}:${staffId || 'any'}:${formatDateKey(getWeekStart(dateInput))}`;
}

function groupAvailabilitiesByDate(availabilities: Availability[]): Record<string, Availability[]> {
  return availabilities.reduce<Record<string, Availability[]>>((grouped, availability) => {
    const key = formatDateKey(availability.startAt);
    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(availability);
    return grouped;
  }, {});
}

// â”€â”€â”€ Step labels per path â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const pathASteps = [
  { label: 'How to Book', icon: <AutoAwesome /> },
  { label: 'Select Service', icon: <Spa /> },
  { label: 'Choose Practitioner', icon: <Person /> },
  { label: 'Pick Date & Time', icon: <CalendarMonth /> },
  { label: 'Your Details', icon: <PersonOutline /> },
  { label: 'Payment', icon: <CreditCardIcon /> },
  { label: 'Confirmation', icon: <CheckCircle /> },
];

const pathBSteps = [
  { label: 'How to Book', icon: <AutoAwesome /> },
  { label: 'Choose Practitioner', icon: <Person /> },
  { label: 'Select Service', icon: <Spa /> },
  { label: 'Pick Date & Time', icon: <CalendarMonth /> },
  { label: 'Your Details', icon: <PersonOutline /> },
  { label: 'Payment', icon: <CreditCardIcon /> },
  { label: 'Confirmation', icon: <CheckCircle /> },
];

// â”€â”€â”€ Shared Styles â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const cardStyle = {
  p: { xs: 3, md: 5 },
  borderRadius: '20px',
  boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
  border: '1px solid rgba(0,141,128,0.08)',
  minHeight: 300,
};

const stepTitle = {
  fontFamily: '"Playfair Display", serif',
  fontWeight: 700,
  fontSize: { xs: '1.5rem', md: '1.8rem' },
  color: '#333',
  mb: 1,
};

const stepSubtitle = {
  fontFamily: '"Source Sans Pro", sans-serif',
  fontSize: '1rem',
  color: '#666',
  mb: 4,
};

const textFieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '12px',
    fontFamily: '"Source Sans Pro", sans-serif',
    '&.Mui-focused fieldset': { borderColor: '#008d80' },
  },
  '& .MuiInputLabel-root.Mui-focused': { color: '#008d80' },
};

// â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
// Main Component
// â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ

export default function BookingFlow({
  initialCategories = [],
  initialLocationId = null,
  fallbackUrl = DEFAULT_SQUARE_BOOKING_URL,
  autoFallback = true,
}: BookingFlowProps) {
  const searchParams = useSearchParams();

  // â”€â”€â”€ Core State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [bookingPath, setBookingPath] = useState<BookingPath>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // When the booking API can't load what the customer needs, send them to
  // Square. Not used for card or confirm errors, where a redirect could hide
  // a decline or lead to a double booking.
  const failToSquare = useCallback((message: string) => {
    reportFailure('Booking could not load, customer offered Square', message);
    setError(message);
    if (autoFallback) window.location.assign(fallbackUrl);
  }, [autoFallback, fallbackUrl]);

  // â”€â”€â”€ Data â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [categories, setCategories] = useState<ServiceCategory[]>(initialCategories);
  const [locationId, setLocationId] = useState<string | null>(initialLocationId);
  const [squareStaff, setSquareStaff] = useState<SquareStaffMember[]>([]);
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [weeklyAvailabilityCache, setWeeklyAvailabilityCache] = useState<
    Record<string, Record<string, Availability[]>>
  >({});

  // â”€â”€â”€ Selections â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [selectedService, setSelectedService] = useState<BookingService | null>(null);
  const [selectedVariation, setSelectedVariation] = useState<ServiceVariation | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<SquareStaffMember | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<Availability | null>(null);
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    note: '',
  });
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // â”€â”€â”€ UI State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<Record<string, unknown> | null>(null);
  const [dateAvailability, setDateAvailability] = useState<Record<string, 'available' | 'unavailable' | 'loading'>>({});
  const [loadingDates, setLoadingDates] = useState(false);
  // Tracks days where selected staff is full BUT another practitioner is free
  const [dateAnyStaffAvail, setDateAnyStaffAvail] = useState<Record<string, boolean>>({});

  // â”€â”€â”€ Card / Payment State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [savedCardId, setSavedCardId] = useState<string | null>(null);
  const [savedCustomerId, setSavedCustomerId] = useState<string | null>(null);
  const [cardSaving, setCardSaving] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardSaved, setCardSaved] = useState(false);

  // Calendar state: the Monday that starts the currently-displayed week
  const [calendarWeekStart, setCalendarWeekStart] = useState<Date>(() => {
    const d = new Date();
    // Go back to Monday (or stay on Monday)
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    d.setHours(0, 0, 0, 0);
    return d;
  });

  // â”€â”€â”€ Pre-fill from a signed-in customer's profile (silent enhancement;
  //     guests are completely unaffected) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setIsLoggedIn(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, phone')
        .eq('id', user.id)
        .single();
      setCustomerDetails((prev) => ({
        ...prev,
        firstName: prev.firstName || profile?.first_name || '',
        lastName: prev.lastName || profile?.last_name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || profile?.phone || '',
      }));
    });
  }, []);

  // â”€â”€â”€ Pre-selection from URL param â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    const serviceSlug = searchParams.get('service');
    if (serviceSlug) {
      // Pre-selection: fetch services immediately and skip to Step 1
      fetchBookingServices(serviceSlug);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trigger week availability pre-check when entering Step 3 or when week changes
  useEffect(() => {
    if (activeStep === 3 && selectedVariation) {
      fetchWeekAvailability(calendarWeekStart);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStep, calendarWeekStart, selectedVariation, selectedStaff]);

  // Fetch services â€” called only when user selects a path or via pre-selection
  const fetchBookingServices = async (preSelectSlug?: string) => {
    if (categories.length > 0) {
      // Already loaded, just handle pre-selection
      if (preSelectSlug) applyPreSelection(preSelectSlug);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/booking/services');
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      const cats = data.categories || [];
      setCategories(cats);
      setLocationId(data.locationId || null);

      if (preSelectSlug) {
        // Find and pre-select the service
        for (const cat of cats) {
          const svc = cat.services.find((s: BookingService) => s.slug === preSelectSlug);
          if (svc) {
            setBookingPath('service');
            setSelectedService(svc);
            if (svc.variations.length === 1) setSelectedVariation(svc.variations[0]);
            setExpandedCategory(cat.categoryId);
            setActiveStep(1);
            break;
          }
        }
      }
    } catch (err) {
      failToSquare(err instanceof Error ? err.message : 'Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  const applyPreSelection = (slug: string) => {
    for (const cat of categories) {
      const svc = cat.services.find(s => s.slug === slug);
      if (svc) {
        setBookingPath('service');
        setSelectedService(svc);
        if (svc.variations.length === 1) setSelectedVariation(svc.variations[0]);
        setExpandedCategory(cat.categoryId);
        setActiveStep(1);
        break;
      }
    }
  };

  // Fetch locationId â€” deferred until actually needed (date/time step)
  const fetchLocationId = async (): Promise<string | null> => {
    if (locationId) return locationId;
    try {
      const res = await fetch('/api/booking/services');
      const data = await res.json();
      const loc = data.locationId || null;
      setLocationId(loc);
      if (Array.isArray(data.categories) && data.categories.length > 0 && categories.length === 0) {
        setCategories(data.categories as ServiceCategory[]);
      }
      return loc;
    } catch {
      return null;
    }
  };

  // Prefer locally-configured practitioners and only fall back to Square when needed.
  const fetchServiceStaff = useCallback(async (service: BookingService) => {
    const localStaff = service.practitioners || [];
    if (localStaff.length > 0) {
      setSquareStaff(localStaff);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/square/service-staff?itemId=${service.squareItemId}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setSquareStaff((data.staff || []) as SquareStaffMember[]);
    } catch (err) {
      failToSquare(err instanceof Error ? err.message : 'Failed to load staff');
    } finally {
      setLoading(false);
    }
  }, [categories.length]);

  // Fetch availability for a given date
  const fetchAvailability = useCallback(async (date: string) => {
    if (!selectedVariation) return;

    const cacheKey = getWeekCacheKey(date, selectedVariation.variationId, selectedStaff?.id || null);
    const cachedWeek = weeklyAvailabilityCache[cacheKey];
    if (cachedWeek) {
      setAvailabilities(cachedWeek[date] || []);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const loc = locationId || await fetchLocationId();
      if (!loc) throw new Error('Could not determine location');

      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      endDate.setHours(0, 0, 0, 0);

      const res = await fetch('/api/square/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceVariationId: selectedVariation.variationId,
          teamMemberId: selectedStaff?.id || undefined,
          locationId: loc,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAvailabilities(data.availabilities || []);
    } catch (err) {
      failToSquare(err instanceof Error ? err.message : 'Failed to load availability');
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVariation, selectedStaff, locationId, weeklyAvailabilityCache]);

  // Pre-check the entire week with one Square request instead of one per day.
  const fetchWeekAvailability = useCallback(async (weekStart: Date) => {
    if (!selectedVariation) return;

    setLoadingDates(true);
    setError(null);

    try {
      const loc = locationId || await fetchLocationId();
      if (!loc) throw new Error('Could not determine location');

      const normalizedWeekStart = new Date(weekStart);
      normalizedWeekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(normalizedWeekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      weekEnd.setHours(0, 0, 0, 0);

      const res = await fetch('/api/square/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceVariationId: selectedVariation.variationId,
          teamMemberId: selectedStaff?.id || undefined,
          locationId: loc,
          startDate: normalizedWeekStart.toISOString(),
          endDate: weekEnd.toISOString(),
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const weekAvailabilities = (data.availabilities || []) as Availability[];
      const grouped = groupAvailabilitiesByDate(weekAvailabilities);
      const cacheKey = getWeekCacheKey(
        normalizedWeekStart,
        selectedVariation.variationId,
        selectedStaff?.id || null,
      );
      setWeeklyAvailabilityCache((prev) => ({ ...prev, [cacheKey]: grouped }));

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const checks: Record<string, 'available' | 'unavailable'> = {};

      for (let i = 0; i < 7; i++) {
        const day = new Date(normalizedWeekStart);
        day.setDate(day.getDate() + i);
        const key = formatDateKey(day);
        checks[key] = day < today ? 'unavailable' : grouped[key]?.length ? 'available' : 'unavailable';
      }

      setDateAvailability((prev) => ({ ...prev, ...checks }));

      if (selectedDate && getWeekCacheKey(selectedDate, selectedVariation.variationId, selectedStaff?.id || null) === cacheKey) {
        setAvailabilities(grouped[selectedDate] || []);
      }

      if (selectedStaff) {
        const unavailableKeys = Object.entries(checks)
          .filter(([, value]) => value === 'unavailable')
          .map(([key]) => key);

        if (unavailableKeys.length > 0) {
          const anyStaffRes = await fetch('/api/square/availability', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              serviceVariationId: selectedVariation.variationId,
              locationId: loc,
              startDate: normalizedWeekStart.toISOString(),
              endDate: weekEnd.toISOString(),
            }),
          });
          const anyStaffData = await anyStaffRes.json();
          const anyStaffGrouped = groupAvailabilitiesByDate(
            (anyStaffData.availabilities || []) as Availability[],
          );
          const anyStaffChecks: Record<string, boolean> = {};

          for (const key of unavailableKeys) {
            anyStaffChecks[key] = Boolean(anyStaffGrouped[key]?.length);
          }

          setDateAnyStaffAvail((prev) => ({ ...prev, ...anyStaffChecks }));
        }
      }
    } catch (err) {
      failToSquare(err instanceof Error ? err.message : 'Failed to load weekly availability');
    } finally {
      setLoadingDates(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVariation, selectedStaff, locationId, selectedDate]);

  // Save card on file for no-show protection
  const saveCardOnFile = async (token: string, verificationToken: string) => {
    setCardSaving(true);
    setCardError(null);
    try {
      const res = await fetch('/api/square/save-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: token,
          verificationToken,
          customerFirstName: customerDetails.firstName,
          customerLastName: customerDetails.lastName,
          customerEmail: customerDetails.email,
          customerPhone: customerDetails.phone,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setSavedCardId(data.cardId);
      setSavedCustomerId(data.customerId);
      setCardSaved(true);
    } catch (err) {
      setCardError(err instanceof Error ? err.message : 'Failed to save card');
    } finally {
      setCardSaving(false);
    }
  };

  // Create booking
  const createBooking = async () => {
    if (!selectedSlot || !selectedVariation) return;

    setLoading(true);
    setError(null);
    try {
      const segment = selectedSlot.appointmentSegments[0];
      const res = await fetch('/api/square/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: selectedSlot.locationId,
          startAt: selectedSlot.startAt,
          teamMemberId: segment.teamMemberId,
          serviceVariationId: segment.serviceVariationId,
          serviceVariationVersion: segment.serviceVariationVersion,
          customerFirstName: customerDetails.firstName,
          customerLastName: customerDetails.lastName,
          customerEmail: customerDetails.email,
          customerPhone: customerDetails.phone,
          customerNote: customerDetails.note,
          customerId: savedCustomerId,
          cardId: savedCardId,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setBookingResult(data.booking);
      setActiveStep(6); // Confirmation step (shifted to 6)
    } catch (err) {
      reportFailure('Booking could not be created', err);
      setError(err instanceof Error ? err.message : 'Failed to create booking');
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch availability when date changes on date step
  useEffect(() => {
    if (selectedDate && activeStep === 3) {
      fetchAvailability(selectedDate);
    }
  }, [selectedDate, activeStep, fetchAvailability]);

  // â”€â”€â”€ Navigation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const steps = bookingPath === 'practitioner' ? pathBSteps : pathASteps;

  const handleSelectPath = (path: BookingPath) => {
    setBookingPath(path);
    setActiveStep(1);
    // Fetch services only when user picks a path
    fetchBookingServices();
  };

  const handleNext = () => {
    if (activeStep === 1 && bookingPath === 'service') {
      // After selecting service â€” fetch staff
      if (selectedService) {
        fetchServiceStaff(selectedService);
      }
      setActiveStep(2);
    } else if (activeStep === 2 && bookingPath === 'service') {
      // After selecting practitioner â€” go to date
      setActiveStep(3);
    } else if (activeStep === 3) {
      // After date/time â€” go to details
      setActiveStep(4);
    } else if (activeStep === 4) {
      // After customer details â€” go to payment
      setActiveStep(5);
    } else if (activeStep === 5) {
      // After payment â€” submit booking
      createBooking();
    } else {
      setActiveStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setError(null);
    setCardError(null);
    if (activeStep === 1 && !searchParams.get('service')) {
      // Go back to path selection
      setBookingPath(null);
      setActiveStep(0);
    } else if (activeStep > 0) {
      setActiveStep(prev => prev - 1);
    }
  };

  const canProceed = (): boolean => {
    if (activeStep === 0) return false; // Path selection uses cards directly
    if (activeStep === 1 && bookingPath === 'service') return !!selectedVariation;
    if (activeStep === 2 && bookingPath === 'service') return true; // staff optional
    if (activeStep === 3) return !!selectedSlot;
    if (activeStep === 4) return !!(customerDetails.firstName && customerDetails.email);
    if (activeStep === 5) return cardSaved; // card must be saved
    return false;
  };


  // â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
  // Render
  // â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ

  return (
    <Box sx={{ minHeight: '80vh', py: { xs: 4, md: 8 } }}>
      <Container maxWidth="md">
        {/* â”€â”€â”€ Header â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <Box sx={{ textAlign: 'center', mb: { xs: 4, md: 6 } }}>
          <Typography
            component="h1"
            sx={{
              fontFamily: '"Playfair Display", serif',
              fontWeight: 700,
              fontSize: { xs: '2rem', md: '3rem' },
              color: '#008d80',
              mb: 1,
            }}
          >
            Book Your Appointment
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Source Sans Pro", sans-serif',
              fontSize: { xs: '1rem', md: '1.15rem' },
              color: '#666',
            }}
          >
            Schedule your wellness session in just a few simple steps
          </Typography>
        </Box>

        {/* â”€â”€â”€ Stepper (shown after path selection) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {bookingPath && (
          <Stepper
            activeStep={activeStep}
            alternativeLabel
            sx={{
              mb: { xs: 4, md: 6 },
              '& .MuiStepLabel-label': {
                fontFamily: '"Source Sans Pro", sans-serif',
                fontSize: { xs: '0.7rem', md: '0.85rem' },
                fontWeight: 600,
                mt: 1,
              },
              '& .MuiStepIcon-root': {
                color: '#e0e0e0',
                fontSize: { xs: '1.3rem', md: '1.8rem' },
                '&.Mui-active': { color: '#008d80' },
                '&.Mui-completed': { color: '#008d80' },
              },
              '& .MuiStepConnector-line': { borderColor: '#e0e0e0' },
            }}
          >
            {steps.map((step) => (
              <Step key={step.label}>
                <StepLabel>{step.label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        )}

        {/* â”€â”€â”€ Error â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: '12px' }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {activeStep < 6 && (
          <Typography sx={{ mb: 3, textAlign: 'center', color: 'text.secondary' }}>
            Having trouble booking?{' '}
            <Link href={fallbackUrl} sx={{ color: '#008d80', fontWeight: 600 }}>
              Book on Square instead
            </Link>
          </Typography>
        )}

        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {/* STEP 0: Choose Your Path                                   */}
        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {activeStep === 0 && !bookingPath && (
          <Fade in>
            <Box>
              <Card sx={{ ...cardStyle, textAlign: 'center', p: { xs: 4, md: 6 } }}>
                <Typography sx={{ ...stepTitle, fontSize: { xs: '1.6rem', md: '2rem' }, mb: 2, color: '#008d80' }}>
                  How Would You Like to Book?
                </Typography>
                <Typography sx={{ ...stepSubtitle, mb: { xs: 4, md: 5 }, maxWidth: 500, mx: 'auto' }}>
                  Choose the option that works best for you
                </Typography>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                    gap: { xs: 2.5, md: 3 },
                    maxWidth: 700,
                    mx: 'auto',
                  }}
                >
                  {/* Card: Book by Service */}
                  <Box
                    onClick={() => handleSelectPath('service')}
                    onKeyDown={onActivateKey(() => handleSelectPath('service'))}
                    role="button"
                    tabIndex={0}
                    sx={{
                      p: { xs: 3.5, md: 4.5 },
                      borderRadius: '20px',
                      border: '2px solid #f0f0f0',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      background: 'linear-gradient(145deg, #ffffff 0%, #f8fffe 100%)',
                      '&:hover': {
                        borderColor: '#008d80',
                        transform: 'translateY(-4px)',
                        boxShadow: '0 12px 40px rgba(0,141,128,0.15)',
                        '& .path-icon': {
                          transform: 'scale(1.1)',
                          bgcolor: '#008d80',
                          color: 'white',
                        },
                      },
                    }}
                  >
                    <Box
                      className="path-icon"
                      sx={{
                        width: 80,
                        height: 80,
                        borderRadius: '24px',
                        bgcolor: 'rgba(0,141,128,0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mb: 2.5,
                        transition: 'all 0.3s ease',
                      }}
                    >
                      <Spa sx={{ fontSize: 40, color: '#008d80', transition: 'color 0.3s' }} />
                    </Box>
                    <Typography
                      sx={{
                        fontFamily: '"Playfair Display", serif',
                        fontWeight: 700,
                        fontSize: { xs: '1.2rem', md: '1.4rem' },
                        color: '#333',
                        mb: 1,
                      }}
                    >
                      I Know What I Need
                    </Typography>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.95rem',
                        color: '#888',
                        lineHeight: 1.5,
                      }}
                    >
                      Browse our services and choose the treatment that&apos;s right for you
                    </Typography>
                  </Box>

                  {/* Card: Book by Practitioner */}
                  <Box
                    onClick={() => handleSelectPath('practitioner')}
                    onKeyDown={onActivateKey(() => handleSelectPath('practitioner'))}
                    role="button"
                    tabIndex={0}
                    sx={{
                      p: { xs: 3.5, md: 4.5 },
                      borderRadius: '20px',
                      border: '2px solid #f0f0f0',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      background: 'linear-gradient(145deg, #ffffff 0%, #f8fffe 100%)',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        borderColor: '#008d80',
                        transform: 'translateY(-4px)',
                        boxShadow: '0 12px 40px rgba(0,141,128,0.15)',
                        '& .path-icon': {
                          transform: 'scale(1.1)',
                          bgcolor: '#008d80',
                          color: 'white',
                        },
                      },
                    }}
                  >
                    {/* Coming Soon ribbon */}
                    <Chip
                      label="Coming Soon"
                      size="small"
                      sx={{
                        position: 'absolute',
                        top: 16,
                        right: 16,
                        bgcolor: 'rgba(255,152,0,0.1)',
                        color: '#e68a00',
                        fontWeight: 700,
                        fontSize: '0.7rem',
                        height: 24,
                      }}
                    />
                    <Box
                      className="path-icon"
                      sx={{
                        width: 80,
                        height: 80,
                        borderRadius: '24px',
                        bgcolor: 'rgba(0,141,128,0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mb: 2.5,
                        transition: 'all 0.3s ease',
                        opacity: 0.5,
                      }}
                    >
                      <Person sx={{ fontSize: 40, color: '#008d80', transition: 'color 0.3s' }} />
                    </Box>
                    <Typography
                      sx={{
                        fontFamily: '"Playfair Display", serif',
                        fontWeight: 700,
                        fontSize: { xs: '1.2rem', md: '1.4rem' },
                        color: '#767676',
                        mb: 1,
                      }}
                    >
                      I Have a Preferred Therapist
                    </Typography>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.95rem',
                        color: '#bbb',
                        lineHeight: 1.5,
                      }}
                    >
                      Choose your practitioner first and book with them directly
                    </Typography>
                  </Box>
                </Box>

                <Box
                  sx={{
                    mt: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                    color: '#888',
                  }}
                >
                  <CreditCardIcon sx={{ fontSize: '1.1rem' }} />
                  <Typography
                    sx={{
                      fontFamily: '"Source Sans Pro", sans-serif',
                      fontSize: '0.85rem',
                    }}
                  >
                    A card is required to hold your spot — you won&apos;t be charged unless you no-show.
                  </Typography>
                </Box>
              </Card>
            </Box>
          </Fade>
        )}

        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {/* PATH A â€” STEP 1: Select Service (Categorized)             */}
        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {activeStep === 1 && bookingPath === 'service' && (
          <Fade in>
            <Card sx={cardStyle}>
              <Typography sx={stepTitle}>Choose Your Service</Typography>
              <Typography sx={stepSubtitle}>
                Browse our treatments by category
              </Typography>

              {loading && categories.length === 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {[1, 2, 3].map(i => (
                    <Skeleton key={i} variant="rounded" height={70} sx={{ borderRadius: '16px' }} />
                  ))}
                </Box>
              ) : categories.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <Spa sx={{ fontSize: 48, color: '#ccc', mb: 2 }} />
                  <Typography color="text.secondary">
                    No services available at the moment. Please check back later.
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {categories.map((category) => (
                    <Box key={category.categoryId}>
                      {/* Category Header */}
                      <Box
                        onClick={() =>
                          setExpandedCategory(
                            expandedCategory === category.categoryId ? null : category.categoryId
                          )
                        }
                        onKeyDown={onActivateKey(() =>
                          setExpandedCategory(
                            expandedCategory === category.categoryId ? null : category.categoryId
                          )
                        )}
                        role="button"
                        tabIndex={0}
                        aria-expanded={expandedCategory === category.categoryId}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          p: { xs: 2, md: 2.5 },
                          borderRadius: '14px',
                          bgcolor: expandedCategory === category.categoryId
                            ? 'rgba(0,141,128,0.06)'
                            : '#fafbfc',
                          border: expandedCategory === category.categoryId
                            ? '1.5px solid rgba(0,141,128,0.2)'
                            : '1.5px solid #eee',
                          cursor: 'pointer',
                          transition: 'all 0.25s ease',
                          '&:hover': {
                            bgcolor: 'rgba(0,141,128,0.04)',
                            borderColor: 'rgba(0,141,128,0.2)',
                          },
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Box
                            sx={{
                              width: 40,
                              height: 40,
                              borderRadius: '10px',
                              bgcolor: 'rgba(0,141,128,0.1)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Spa sx={{ fontSize: 20, color: '#008d80' }} />
                          </Box>
                          <Box>
                            <Typography
                              sx={{
                                fontFamily: '"Source Sans Pro", sans-serif',
                                fontWeight: 700,
                                fontSize: { xs: '1rem', md: '1.1rem' },
                                color: '#333',
                              }}
                            >
                              {category.categoryName}
                            </Typography>
                            <Typography
                              sx={{
                                fontFamily: '"Source Sans Pro", sans-serif',
                                fontSize: '0.8rem',
                                color: '#767676',
                              }}
                            >
                              {category.services.length} service{category.services.length !== 1 ? 's' : ''}
                            </Typography>
                          </Box>
                        </Box>
                        {expandedCategory === category.categoryId ? (
                          <ExpandLess sx={{ color: '#008d80' }} />
                        ) : (
                          <ExpandMore sx={{ color: '#767676' }} />
                        )}
                      </Box>

                      {/* Services within Category */}
                      <Collapse in={expandedCategory === category.categoryId}>
                        <Box sx={{ pl: { xs: 1, md: 2 }, mt: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                          {category.services.map((service) => (
                            <Box key={service.id}>
                              {/* Service name + description */}
                              <Box
                                onClick={() => {
                                  if (service.variations.length > 1) {
                                    // Multi-variation: toggle open to show durations
                                    setSelectedService(
                                      selectedService?.id === service.id ? null : service
                                    );
                                    setSelectedVariation(null);
                                  } else {
                                    // Single variation: select to highlight, but wait for explicit 'Select' button click
                                    setSelectedService(service);
                                    setSelectedVariation(service.variations[0]);
                                  }
                                }}
                                onKeyDown={onActivateKey(() => {
                                  if (service.variations.length > 1) {
                                    setSelectedService(
                                      selectedService?.id === service.id ? null : service
                                    );
                                    setSelectedVariation(null);
                                  } else {
                                    setSelectedService(service);
                                    setSelectedVariation(service.variations[0]);
                                  }
                                })}
                                role="button"
                                tabIndex={0}
                                sx={{
                                  p: { xs: 2, md: 2.5 },
                                  borderRadius: '14px',
                                  border: selectedService?.id === service.id
                                    ? '2px solid #008d80'
                                    : '2px solid #f0f0f0',
                                  bgcolor: selectedService?.id === service.id
                                    ? 'rgba(0,141,128,0.03)'
                                    : 'white',
                                  cursor: 'pointer',
                                  transition: 'all 0.25s ease',
                                  '&:hover': {
                                    borderColor: '#008d80',
                                    transform: 'translateY(-1px)',
                                    boxShadow: '0 4px 16px rgba(0,141,128,0.08)',
                                  },
                                }}
                              >
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                  <Box sx={{ flex: 1 }}>
                                    <Typography
                                      sx={{
                                        fontFamily: '"Source Sans Pro", sans-serif',
                                        fontWeight: 700,
                                        fontSize: { xs: '1rem', md: '1.1rem' },
                                        color: '#333',
                                      }}
                                    >
                                      {service.name}
                                    </Typography>
                                    {service.shortDescription && (
                                      <Typography
                                        sx={{
                                          fontFamily: '"Source Sans Pro", sans-serif',
                                          fontSize: '0.85rem',
                                          color: '#888',
                                          mt: 0.5,
                                          lineHeight: 1.4,
                                          display: '-webkit-box',
                                          WebkitLineClamp: 2,
                                          WebkitBoxOrient: 'vertical',
                                          overflow: 'hidden',
                                        }}
                                      >
                                        {service.shortDescription}
                                      </Typography>
                                    )}
                                  </Box>
                                  {/* Right side: Prices and Select button */}
                                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center', ml: 2, flexShrink: 0, gap: 1 }}>
                                    {service.variations.length > 0 && (
                                      <>
                                        <Typography
                                          sx={{
                                            fontFamily: '"Source Sans Pro", sans-serif',
                                            fontWeight: 700,
                                            fontSize: '0.95rem',
                                            color: '#008d80',
                                          }}
                                        >
                                          {service.variations.length > 1
                                            ? `From ${formatPrice(
                                                Math.min(
                                                  ...service.variations
                                                    .filter(v => v.priceCents !== null)
                                                    .map(v => v.priceCents!)
                                                ),
                                                service.variations[0].currency
                                              )}`
                                            : formatPrice(service.variations[0].priceCents, service.variations[0].currency)}
                                        </Typography>
                                        <Typography
                                          sx={{
                                            fontFamily: '"Source Sans Pro", sans-serif',
                                            fontSize: '0.75rem',
                                            color: '#aaa',
                                          }}
                                        >
                                          {service.variations.length} option{service.variations.length !== 1 ? 's' : ''}
                                        </Typography>
                                      </>
                                    )}

                                    {/* Action Button for Single Variation Service */}
                                    {service.variations.length === 1 && (
                                      <Chip
                                        label="Select"
                                        onClick={(e) => {
                                          e.stopPropagation(); // Prevent triggering row click again
                                          setSelectedService(service);
                                          setSelectedVariation(service.variations[0]);
                                          // Auto-advance
                                          fetchServiceStaff(service);
                                          setActiveStep(2);
                                        }}
                                        icon={<ArrowForward sx={{ fontSize: '0.85rem' }} />}
                                        size="small"
                                        sx={{
                                          bgcolor: '#008d80',
                                          color: 'white',
                                          fontFamily: '"Source Sans Pro", sans-serif',
                                          fontWeight: 700,
                                          fontSize: '0.8rem',
                                          height: 30,
                                          '& .MuiChip-icon': { color: 'white' },
                                          '&:hover': { bgcolor: '#007067' },
                                          mt: 1,
                                        }}
                                      />
                                    )}
                                  </Box>
                                </Box>
                              </Box>

                              {/* Duration/Variation Selection (shown when multi-variation service is selected) */}
                              {selectedService?.id === service.id && service.variations.length > 1 && (
                                <Fade in>
                                  <Box sx={{ pl: { xs: 1, md: 2 }, mt: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                                    <Typography
                                      sx={{
                                        fontFamily: '"Source Sans Pro", sans-serif',
                                        fontWeight: 600,
                                        fontSize: '0.85rem',
                                        color: '#008d80',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em',
                                        pl: 1,
                                      }}
                                    >
                                      Choose Duration
                                    </Typography>
                                    {service.variations.map((variation) => (
                                      <Box
                                        key={variation.variationId}
                                        onClick={() => {
                                          setSelectedVariation(variation);
                                          // Auto-advance to practitioner step
                                          fetchServiceStaff(service);
                                          setActiveStep(2);
                                        }}
                                        onKeyDown={onActivateKey(() => {
                                          setSelectedVariation(variation);
                                          fetchServiceStaff(service);
                                          setActiveStep(2);
                                        })}
                                        role="button"
                                        tabIndex={0}
                                        sx={{
                                          p: 2,
                                          borderRadius: '12px',
                                          border: '2px solid #f0f0f0',
                                          bgcolor: 'white',
                                          cursor: 'pointer',
                                          transition: 'all 0.2s ease',
                                          display: 'flex',
                                          justifyContent: 'space-between',
                                          alignItems: 'center',
                                          '&:hover': {
                                            borderColor: '#008d80',
                                            bgcolor: 'rgba(0,141,128,0.02)',
                                            transform: 'translateY(-1px)',
                                            boxShadow: '0 4px 12px rgba(0,141,128,0.08)',
                                          },
                                        }}
                                      >
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                          <Typography
                                            sx={{
                                              fontFamily: '"Source Sans Pro", sans-serif',
                                              fontWeight: 600,
                                              fontSize: '0.95rem',
                                              color: '#333',
                                            }}
                                          >
                                            {variation.variationName}
                                          </Typography>
                                          {variation.durationMinutes && (
                                            <Chip
                                              icon={<AccessTime sx={{ fontSize: '0.8rem' }} />}
                                              label={formatDuration(variation.durationMinutes)}
                                              size="small"
                                              sx={{
                                                bgcolor: 'rgba(0,141,128,0.08)',
                                                color: '#008d80',
                                                fontFamily: '"Source Sans Pro", sans-serif',
                                                fontWeight: 500,
                                                height: 26,
                                                fontSize: '0.8rem',
                                              }}
                                            />
                                          )}
                                        </Box>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                          <Typography
                                            sx={{
                                              fontFamily: '"Source Sans Pro", sans-serif',
                                              fontWeight: 700,
                                              fontSize: '1rem',
                                              color: '#008d80',
                                            }}
                                          >
                                            {formatPrice(variation.priceCents, variation.currency)}
                                          </Typography>
                                          <Chip
                                            label="Select"
                                            icon={<ArrowForward sx={{ fontSize: '0.85rem' }} />}
                                            size="small"
                                            sx={{
                                              bgcolor: '#008d80',
                                              color: 'white',
                                              fontFamily: '"Source Sans Pro", sans-serif',
                                              fontWeight: 700,
                                              fontSize: '0.8rem',
                                              height: 30,
                                              '& .MuiChip-icon': { color: 'white' },
                                              '&:hover': { bgcolor: '#007067' },
                                            }}
                                          />
                                        </Box>
                                      </Box>
                                    ))}
                                  </Box>
                                </Fade>
                              )}
                            </Box>
                          ))}
                        </Box>
                      </Collapse>
                    </Box>
                  ))}
                </Box>
              )}
            </Card>
          </Fade>
        )}

        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {/* PATH A â€” STEP 2: Choose Practitioner                      */}
        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {activeStep === 2 && bookingPath === 'service' && (
          <Fade in>
            <Card sx={cardStyle}>
              <Typography sx={stepTitle}>Choose Your Practitioner</Typography>
              <Typography sx={stepSubtitle}>
                Select a practitioner for {selectedService?.name || 'your service'}
                {selectedVariation?.variationName ? ` â€” ${selectedVariation.variationName}` : ''}
              </Typography>

              {loading ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {[1, 2].map(i => (
                    <Skeleton key={i} variant="rounded" height={80} sx={{ borderRadius: '16px' }} />
                  ))}
                </Box>
              ) : (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' }, gap: 3 }}>
                  {/* Any Available option */}
                  <Box
                    onClick={() => {
                      setSelectedStaff(null);
                      setActiveStep(3);
                    }}
                    onKeyDown={onActivateKey(() => {
                      setSelectedStaff(null);
                      setActiveStep(3);
                    })}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedStaff === null}
                    sx={{
                      p: 3,
                      borderRadius: '20px',
                      border: selectedStaff === null
                        ? '2px solid #008d80'
                        : '2px solid #f0f0f0',
                      bgcolor: selectedStaff === null
                        ? 'rgba(0,141,128,0.04)'
                        : 'white',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        borderColor: '#008d80',
                        transform: 'translateY(-4px)',
                        boxShadow: '0 12px 30px rgba(0,141,128,0.12)',
                        '& .staff-btn': { bgcolor: '#008d80', color: 'white' },
                      },
                    }}
                  >
                    <Avatar
                      sx={{
                        width: 80,
                        height: 80,
                        bgcolor: 'rgba(0,141,128,0.1)',
                        color: '#008d80',
                        mb: 2,
                      }}
                    >
                      <AutoAwesome sx={{ fontSize: 40 }} />
                    </Avatar>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontWeight: 700,
                        fontSize: '1.1rem',
                        color: '#333',
                        mb: 0.5,
                      }}
                    >
                      Any Available
                    </Typography>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.85rem',
                        color: '#888',
                        mb: 3,
                        lineHeight: 1.4,
                      }}
                    >
                      Book the earliest available time with any practitioner
                    </Typography>
                    
                    <Box sx={{ mt: 'auto', width: '100%' }}>
                      <Chip
                        className="staff-btn"
                        label={selectedStaff === null ? "Selected" : "Select"}
                        icon={selectedStaff === null ? <CheckCircle sx={{ fontSize: '1rem' }} /> : undefined}
                        sx={{
                          width: '100%',
                          height: 36,
                          borderRadius: '10px',
                          bgcolor: selectedStaff === null ? '#008d80' : '#f5f5f5',
                          color: selectedStaff === null ? 'white' : '#555',
                          fontFamily: '"Source Sans Pro", sans-serif',
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          transition: 'all 0.2s',
                          '& .MuiChip-icon': { color: 'white' },
                        }}
                      />
                    </Box>
                  </Box>

                  {/* Individual staff */}
                  {squareStaff.map((member) => (
                    <Box
                      key={member.id}
                      onClick={() => {
                        setSelectedStaff(member);
                        setActiveStep(3);
                      }}
                      onKeyDown={onActivateKey(() => {
                        setSelectedStaff(member);
                        setActiveStep(3);
                      })}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selectedStaff?.id === member.id}
                      sx={{
                        p: 3,
                        borderRadius: '20px',
                        border: selectedStaff?.id === member.id
                          ? '2px solid #008d80'
                          : '2px solid #f0f0f0',
                        bgcolor: selectedStaff?.id === member.id
                          ? 'rgba(0,141,128,0.04)'
                          : 'white',
                        cursor: 'pointer',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center',
                        '&:hover': {
                          borderColor: '#008d80',
                          transform: 'translateY(-4px)',
                          boxShadow: '0 12px 30px rgba(0,141,128,0.12)',
                          '& .staff-img': { transform: 'scale(1.05)' },
                          '& .staff-btn': { bgcolor: '#008d80', color: 'white' },
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: 80,
                          height: 80,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          mb: 2,
                          border: '3px solid',
                          borderColor: selectedStaff?.id === member.id ? '#008d80' : 'transparent',
                          padding: '2px',
                          transition: 'all 0.3s ease',
                        }}
                      >
                        <Avatar
                          className="staff-img"
                          src={member.profileImageUrl || undefined}
                          sx={{
                            width: '100%',
                            height: '100%',
                            bgcolor: '#f0f0f0',
                            color: '#008d80',
                            fontSize: '1.5rem',
                            transition: 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                          }}
                        >
                          {member.displayName.charAt(0).toUpperCase()}
                        </Avatar>
                      </Box>
                      <Typography
                        sx={{
                          fontFamily: '"Source Sans Pro", sans-serif',
                          fontWeight: 700,
                          fontSize: '1.1rem',
                          color: '#333',
                          mb: 0.5,
                        }}
                      >
                        {member.displayName}
                      </Typography>
                      {member.jobTitle && (
                        <Typography
                          sx={{
                            fontFamily: '"Source Sans Pro", sans-serif',
                            fontSize: '0.85rem',
                            color: '#008d80',
                            fontWeight: 600,
                            mb: 2,
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                          }}
                        >
                          {member.jobTitle}
                        </Typography>
                      )}
                      
                      <Box sx={{ mt: 'auto', width: '100%' }}>
                        <Chip
                          className="staff-btn"
                          label={selectedStaff?.id === member.id ? "Selected" : "Select"}
                          icon={selectedStaff?.id === member.id ? <CheckCircle sx={{ fontSize: '1rem' }} /> : undefined}
                          sx={{
                            width: '100%',
                            height: 36,
                            borderRadius: '10px',
                            bgcolor: selectedStaff?.id === member.id ? '#008d80' : '#f5f5f5',
                            color: selectedStaff?.id === member.id ? 'white' : '#555',
                            fontFamily: '"Source Sans Pro", sans-serif',
                            fontWeight: 700,
                            fontSize: '0.9rem',
                            transition: 'all 0.2s',
                            '& .MuiChip-icon': { color: 'white' },
                          }}
                        />
                      </Box>
                    </Box>
                  ))}

                  {squareStaff.length === 0 && !loading && (
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.9rem',
                        color: '#767676',
                        textAlign: 'center',
                        py: 2,
                      }}
                    >
                      Staff information is loading. You can choose &quot;Any Available&quot; above.
                    </Typography>
                  )}
                </Box>
              )}
            </Card>
          </Fade>
        )}

        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {/* STEP 3: Pick Date & Time                                   */}
        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {activeStep === 3 && (
          <Fade in>
            <Card sx={cardStyle}>
              <Typography sx={stepTitle}>Pick a Date & Time</Typography>
              <Typography sx={stepSubtitle}>
                Choose when you&apos;d like your appointment
              </Typography>

              {/* â”€â”€ Week Navigator Header â”€â”€ */}
              {(() => {
                const weekEnd = new Date(calendarWeekStart);
                weekEnd.setDate(weekEnd.getDate() + 6);
                const today = new Date(); today.setHours(0,0,0,0);
                const isFirstWeek = calendarWeekStart <= today;
                return (
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
                    <Box
                      onClick={() => {
                        if (isFirstWeek) return;
                        const prev = new Date(calendarWeekStart);
                        prev.setDate(prev.getDate() - 7);
                        setCalendarWeekStart(prev);
                        setSelectedDate('');
                        setSelectedSlot(null);
                      }}
                      onKeyDown={onActivateKey(() => {
                        const prev = new Date(calendarWeekStart);
                        prev.setDate(prev.getDate() - 7);
                        setCalendarWeekStart(prev);
                        setSelectedDate('');
                        setSelectedSlot(null);
                      }, isFirstWeek)}
                      role="button"
                      tabIndex={isFirstWeek ? -1 : 0}
                      aria-disabled={isFirstWeek}
                      aria-label="Previous week"
                      sx={{ cursor: isFirstWeek ? 'not-allowed' : 'pointer', p: 1, borderRadius: '8px', opacity: isFirstWeek ? 0.3 : 1, '&:hover': !isFirstWeek ? { bgcolor: 'rgba(0,141,128,0.08)' } : {} }}
                    >
                      <ArrowBack sx={{ color: '#008d80' }} />
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: '1.15rem', color: '#333' }}>
                        {calendarWeekStart.toLocaleDateString('en-CA', { month: 'long', day: 'numeric' })}
                        {' â€“ '}
                        {weekEnd.toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' })}
                      </Typography>
                    </Box>
                    <Box
                      onClick={() => {
                        const next = new Date(calendarWeekStart);
                        next.setDate(next.getDate() + 7);
                        setCalendarWeekStart(next);
                        setSelectedDate('');
                        setSelectedSlot(null);
                      }}
                      onKeyDown={onActivateKey(() => {
                        const next = new Date(calendarWeekStart);
                        next.setDate(next.getDate() + 7);
                        setCalendarWeekStart(next);
                        setSelectedDate('');
                        setSelectedSlot(null);
                      })}
                      role="button"
                      tabIndex={0}
                      aria-label="Next week"
                      sx={{ cursor: 'pointer', p: 1, borderRadius: '8px', '&:hover': { bgcolor: 'rgba(0,141,128,0.08)' } }}
                    >
                      <ArrowForward sx={{ color: '#008d80' }} />
                    </Box>
                  </Box>
                );
              })()}

              {/* â”€â”€ 7-Day Week Cards â”€â”€ */}
              {(() => {
                const today = new Date(); today.setHours(0, 0, 0, 0);
                const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                const monthLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

                return (
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(4, 1fr)', sm: 'repeat(7, 1fr)' }, gap: { xs: 1, sm: 1.5 }, mb: 3 }}>
                    {Array.from({ length: 7 }, (_, i) => {
                      const dayDate = new Date(calendarWeekStart);
                      dayDate.setDate(dayDate.getDate() + i);
                      const y = dayDate.getFullYear();
                      const m = String(dayDate.getMonth() + 1).padStart(2, '0');
                      const d = String(dayDate.getDate()).padStart(2, '0');
                      const dateKey = `${y}-${m}-${d}`;
                      const isPast = dayDate < today;
                      const avail = dateAvailability[dateKey];
                      const isSelected = selectedDate === dateKey;
                      const hasOtherStaff = !isPast && avail === 'unavailable' && dateAnyStaffAvail[dateKey] === true;
                      const isUnavailable = (isPast || avail === 'unavailable') && !hasOtherStaff;
                      const isChecking = loadingDates && !avail && !isPast;

                      return (
                        <Box
                          key={i}
                          onClick={() => {
                            if (hasOtherStaff) {
                              setSelectedStaff(null);
                              setSelectedDate(dateKey);
                              setSelectedSlot(null);
                              fetchAvailability(dateKey);
                              return;
                            }
                            if (isUnavailable || isChecking) return;
                            setSelectedDate(dateKey);
                            setSelectedSlot(null);
                            fetchAvailability(dateKey);
                          }}
                          onKeyDown={onActivateKey(() => {
                            if (hasOtherStaff) {
                              setSelectedStaff(null);
                              setSelectedDate(dateKey);
                              setSelectedSlot(null);
                              fetchAvailability(dateKey);
                              return;
                            }
                            setSelectedDate(dateKey);
                            setSelectedSlot(null);
                            fetchAvailability(dateKey);
                          }, isUnavailable && !hasOtherStaff)}
                          role="button"
                          tabIndex={isUnavailable && !hasOtherStaff ? -1 : 0}
                          aria-disabled={isUnavailable && !hasOtherStaff}
                          aria-pressed={isSelected}
                          sx={{
                            borderRadius: '16px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center', // use center to avoid pushing to bottom
                            py: 1.5,
                            px: 0.5,
                            minHeight: 125, // give a bit more room for the dual badge
                            cursor: isUnavailable && !hasOtherStaff ? 'default' : 'pointer',
                            transition: 'all 0.2s ease',
                            border: isSelected
                              ? '2px solid #008d80'
                              : hasOtherStaff
                              ? '2px solid #f59e0b'
                              : isPast
                              ? '2px solid #f0f0f0'
                              : '2px solid #eee',
                            bgcolor: isSelected
                              ? 'rgba(0,141,128,0.08)'
                              : hasOtherStaff
                              ? 'rgba(245,158,11,0.07)'
                              : isPast
                              ? '#fbfbfb'
                              : avail === 'unavailable'
                              ? '#fff8f8'
                              : avail === 'available'
                              ? 'rgba(0,141,128,0.03)'
                              : 'white',
                            opacity: isPast ? 0.4 : 1,
                            boxShadow: isSelected ? '0 4px 16px rgba(0,141,128,0.15)' : hasOtherStaff ? '0 4px 16px rgba(245,158,11,0.12)' : 'none',
                            '&:hover': (!isUnavailable || hasOtherStaff) ? {
                              borderColor: hasOtherStaff ? '#f59e0b' : '#008d80',
                              transform: 'translateY(-3px)',
                              boxShadow: hasOtherStaff ? '0 8px 24px rgba(245,158,11,0.2)' : '0 8px 24px rgba(0,141,128,0.15)',
                            } : {},
                          }}
                        >
                          {/* Day label */}
                          <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontWeight: 700, fontSize: '0.7rem', color: isSelected ? '#008d80' : hasOtherStaff ? '#d97706' : isPast ? '#ccc' : '#767676', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 0.5 }}>
                            {dayLabels[i]}
                          </Typography>

                          {/* Date number */}
                          <Typography sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: '1.6rem', lineHeight: 1, color: isSelected ? '#008d80' : hasOtherStaff ? '#b45309' : isPast ? '#ccc' : '#222', mb: 0.1 }}>
                            {dayDate.getDate()}
                          </Typography>

                          {/* Month abbrev */}
                          <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: '0.7rem', color: isSelected ? '#008d80' : '#bbb', fontWeight: 600, mb: 1.5 }}>
                            {monthLabels[dayDate.getMonth()]}
                          </Typography>

                          {/* Status badge wrapper (no auto margins) */}
                          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: 0.4 }}>
                            {isChecking && (
                              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#ddd' }} />
                            )}
                            {!isPast && avail === 'available' && !isSelected && (
                              <Box sx={{ px: 1, py: 0.3, borderRadius: '5px', bgcolor: 'rgba(0,141,128,0.1)' }}>
                                <Typography sx={{ fontSize: '0.55rem', fontWeight: 700, color: '#008d80', textTransform: 'uppercase', letterSpacing: '0.05em', lineHeight: 1 }}>Open</Typography>
                              </Box>
                            )}
                            {isSelected && (
                              <Box sx={{ px: 1, py: 0.3, borderRadius: '5px', bgcolor: '#008d80' }}>
                                <Typography sx={{ fontSize: '0.55rem', fontWeight: 700, color: 'white', textTransform: 'uppercase', letterSpacing: '0.05em', lineHeight: 1 }}>Selected</Typography>
                              </Box>
                            )}
                            {!isPast && avail === 'unavailable' && !hasOtherStaff && (
                              <Box sx={{ px: 1, py: 0.3, borderRadius: '5px', bgcolor: '#fef2f2' }}>
                                <Typography sx={{ fontSize: '0.55rem', fontWeight: 700, color: '#ef4444', textTransform: 'uppercase', letterSpacing: '0.05em', lineHeight: 1 }}>Full</Typography>
                              </Box>
                            )}
                            {hasOtherStaff && (
                              <>
                                <Box sx={{ px: 1, py: 0.25, borderRadius: '4px', bgcolor: '#fef2f2', width: '90%', textAlign: 'center' }}>
                                  <Typography sx={{ fontSize: '0.5rem', fontWeight: 700, color: '#ef4444', textTransform: 'uppercase', letterSpacing: '0.04em', lineHeight: 1 }}>Full</Typography>
                                </Box>
                                <Box sx={{ px: 1, py: 0.35, borderRadius: '5px', bgcolor: '#f59e0b', width: '98%', textAlign: 'center', boxShadow: '0 2px 4px rgba(245,158,11,0.2)' }}>
                                  <Typography sx={{ fontSize: '0.55rem', fontWeight: 800, color: 'white', textTransform: 'uppercase', letterSpacing: '0.02em', lineHeight: 1 }}>Others Free â†—</Typography>
                                </Box>
                              </>
                            )}
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                );
              })()}

              {/* â”€â”€ Legend â”€â”€ */}
              <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap', alignItems: 'center' }}>
                {[
                  { color: '#008d80', label: 'Available', bg: 'rgba(0,141,128,0.1)', text: 'Open' },
                  { color: '#ef4444', label: 'Fully Booked', bg: '#fef2f2', text: 'Full' },
                  { color: 'white', label: 'Others free â€” tap to switch practitioner', bg: '#f59e0b', text: 'Others Free â†—' },
                ].map(({ color, label, bg, text }) => (
                  <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                    <Box sx={{ px: 0.8, py: 0.3, borderRadius: '5px', bgcolor: bg }}>
                      <Typography sx={{ fontSize: '0.55rem', fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{text}</Typography>
                    </Box>
                    <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: '0.78rem', color: '#888' }}>{label}</Typography>
                  </Box>
                ))}
              </Box>

              {/* â”€â”€ Time Slots â”€â”€ */}
              {selectedDate && (
                <Box>
                  <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontWeight: 700, fontSize: '1rem', color: '#333', mb: 2 }}>
                    Available Times â€” {new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </Typography>
                  {loading ? (
                    <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                      {[1, 2, 3, 4, 5, 6].map(i => (
                        <Skeleton key={i} variant="rounded" width={110} height={52} sx={{ borderRadius: '14px' }} />
                      ))}
                    </Box>
                  ) : availabilities.length === 0 ? (
                    <Box sx={{ textAlign: 'center', py: 5, borderRadius: '16px', bgcolor: '#fafafa', border: '1.5px dashed #e0e0e0' }}>
                      <CalendarMonth sx={{ fontSize: 44, color: '#ddd', mb: 1 }} />
                      <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#aaa', fontWeight: 600 }}>
                        No available times for this date
                      </Typography>
                      <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: '0.85rem', color: '#bbb', mt: 0.5 }}>
                        Try selecting another day
                      </Typography>
                    </Box>
                  ) : (() => {
                    const am = availabilities.filter(s => new Date(s.startAt).getHours() < 12);
                    const pm = availabilities.filter(s => new Date(s.startAt).getHours() >= 12);
                    const renderSlots = (slots: typeof availabilities) => (
                      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                        {slots.map((slot, i) => {
                          const isSelected = selectedSlot === slot;
                          return (
                            <Box
                              key={i}
                              onClick={() => setSelectedSlot(isSelected ? null : slot)}
                              onKeyDown={onActivateKey(() => setSelectedSlot(isSelected ? null : slot))}
                              role="button"
                              tabIndex={0}
                              aria-pressed={isSelected}
                              sx={{
                                px: 2.5,
                                py: 1.5,
                                borderRadius: '14px',
                                border: isSelected ? '2px solid #008d80' : '2px solid #eee',
                                bgcolor: isSelected ? 'rgba(0,141,128,0.08)' : 'white',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                minWidth: 90,
                                '&:hover': { borderColor: '#008d80', transform: 'translateY(-2px)', boxShadow: '0 4px 12px rgba(0,141,128,0.1)' },
                              }}
                            >
                              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontWeight: 700, fontSize: '1rem', color: isSelected ? '#008d80' : '#333' }}>
                                {formatSlotTime(slot.startAt).split(' ')[0]}
                              </Typography>
                              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: '0.75rem', color: isSelected ? '#008d80' : '#aaa', fontWeight: 600 }}>
                                {formatSlotTime(slot.startAt).split(' ')[1]}
                              </Typography>
                            </Box>
                          );
                        })}
                      </Box>
                    );
                    return (
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        {am.length > 0 && (
                          <Box>
                            <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: '0.8rem', fontWeight: 700, color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.08em', mb: 1.5 }}>Morning</Typography>
                            {renderSlots(am)}
                          </Box>
                        )}
                        {pm.length > 0 && (
                          <Box>
                            <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: '0.8rem', fontWeight: 700, color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.08em', mb: 1.5 }}>Afternoon & Evening</Typography>
                            {renderSlots(pm)}
                          </Box>
                        )}
                      </Box>
                    );
                  })()}
                </Box>
              )}
            </Card>
          </Fade>
        )}

        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {/* STEP 4: Customer Details                                   */}
        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {activeStep === 4 && (
          <Fade in>
            <Card sx={cardStyle}>
              <Typography sx={stepTitle}>Your Details</Typography>
              <Typography sx={stepSubtitle}>
                Please provide your contact information
              </Typography>

              {/* Booking Summary */}
              <Box
                sx={{
                  p: 2.5,
                  borderRadius: '14px',
                  bgcolor: 'rgba(0,141,128,0.04)',
                  border: '1px solid rgba(0,141,128,0.1)',
                  mb: 4,
                }}
              >
                <Typography
                  sx={{
                    fontFamily: '"Source Sans Pro", sans-serif',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    color: '#008d80',
                    mb: 1,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  Booking Summary
                </Typography>
                <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontWeight: 600, color: '#333' }}>
                  {selectedService?.name}{' '}
                  {selectedVariation?.variationName && selectedVariation.variationName !== 'Regular'
                    ? `â€” ${selectedVariation.variationName}`
                    : ''}
                </Typography>
                <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#666', fontSize: '0.95rem' }}>
                  {selectedStaff ? `with ${selectedStaff.displayName}` : 'Any available practitioner'}
                  {' â€¢ '}
                  {selectedSlot
                    ? new Date(selectedSlot.startAt).toLocaleDateString('en-CA', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                      })
                    : ''}
                  {' at '}
                  {selectedSlot ? formatSlotTime(selectedSlot.startAt) : ''}
                </Typography>
                {selectedVariation && (
                  <Typography
                    sx={{
                      fontFamily: '"Source Sans Pro", sans-serif',
                      fontWeight: 700,
                      color: '#008d80',
                      mt: 0.5,
                    }}
                  >
                    {formatPrice(selectedVariation.priceCents, selectedVariation.currency)}
                    {selectedVariation.durationMinutes
                      ? ` â€¢ ${formatDuration(selectedVariation.durationMinutes)}`
                      : ''}
                  </Typography>
                )}
              </Box>

              {/* Form Fields */}
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <TextField
                    label="First Name"
                    required
                    fullWidth
                    value={customerDetails.firstName}
                    onChange={(e) => setCustomerDetails(prev => ({ ...prev, firstName: e.target.value }))}
                    sx={textFieldSx}
                  />
                  <TextField
                    label="Last Name"
                    fullWidth
                    value={customerDetails.lastName}
                    onChange={(e) => setCustomerDetails(prev => ({ ...prev, lastName: e.target.value }))}
                    sx={textFieldSx}
                  />
                </Box>
                <TextField
                  label="Email Address"
                  type="email"
                  required
                  fullWidth
                  value={customerDetails.email}
                  onChange={(e) => setCustomerDetails(prev => ({ ...prev, email: e.target.value }))}
                  sx={textFieldSx}
                />
                <TextField
                  label="Phone Number"
                  type="tel"
                  fullWidth
                  value={customerDetails.phone}
                  onChange={(e) => setCustomerDetails(prev => ({ ...prev, phone: e.target.value }))}
                  sx={textFieldSx}
                />
                <TextField
                  label="Notes (optional)"
                  multiline
                  rows={3}
                  fullWidth
                  placeholder="Any special requests or health concerns..."
                  value={customerDetails.note}
                  onChange={(e) => setCustomerDetails(prev => ({ ...prev, note: e.target.value }))}
                  sx={textFieldSx}
                />
              </Box>
            </Card>
          </Fade>
        )}

        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {/* STEP 5: Payment Details (No-Show Protection)               */}
        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {activeStep === 5 && (
          <Fade in>
            <Card sx={cardStyle}>
              <Typography sx={stepTitle}>Payment Details</Typography>
              <Typography sx={stepSubtitle}>
                A credit card is required to secure your booking
              </Typography>

              {/* Info Alert */}
              <Alert
                severity="info"
                icon={<LockIcon fontSize="small" />}
                sx={{
                  mb: 4,
                  borderRadius: '12px',
                  bgcolor: 'rgba(0,141,128,0.05)',
                  border: '1px solid rgba(0,141,128,0.15)',
                  '& .MuiAlert-icon': { color: '#008d80' },
                  '& .MuiAlert-message': {
                    fontFamily: '"Source Sans Pro", sans-serif',
                    fontSize: '0.9rem',
                    color: '#555',
                  },
                }}
              >
                Your card will <strong>not be charged</strong> at this time. It is securely stored
                for no-show protection only. A fee may apply if you miss your appointment
                without cancelling in advance.
              </Alert>

              {/* Booking Summary */}
              <Box
                sx={{
                  p: 2.5,
                  borderRadius: '14px',
                  bgcolor: 'rgba(0,141,128,0.04)',
                  border: '1px solid rgba(0,141,128,0.1)',
                  mb: 4,
                }}
              >
                <Typography
                  sx={{
                    fontFamily: '"Source Sans Pro", sans-serif',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    color: '#008d80',
                    mb: 1,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  Booking Summary
                </Typography>
                <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontWeight: 600, color: '#333' }}>
                  {selectedService?.name}{' '}
                  {selectedVariation?.variationName && selectedVariation.variationName !== 'Regular'
                    ? `â€” ${selectedVariation.variationName}`
                    : ''}
                </Typography>
                <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#666', fontSize: '0.95rem' }}>
                  {selectedStaff ? `with ${selectedStaff.displayName}` : 'Any available practitioner'}
                  {' â€¢ '}
                  {selectedSlot
                    ? new Date(selectedSlot.startAt).toLocaleDateString('en-CA', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                      })
                    : ''}
                  {' at '}
                  {selectedSlot ? formatSlotTime(selectedSlot.startAt) : ''}
                </Typography>
                {selectedVariation && (
                  <Typography
                    sx={{
                      fontFamily: '"Source Sans Pro", sans-serif',
                      fontWeight: 700,
                      color: '#008d80',
                      mt: 0.5,
                    }}
                  >
                    {formatPrice(selectedVariation.priceCents, selectedVariation.currency)}
                    {selectedVariation.durationMinutes
                      ? ` â€¢ ${formatDuration(selectedVariation.durationMinutes)}`
                      : ''}
                  </Typography>
                )}
              </Box>

              {/* Card Error */}
              {cardError && (
                <Alert
                  severity="error"
                  sx={{ mb: 3, borderRadius: '12px' }}
                  onClose={() => setCardError(null)}
                >
                  {cardError}
                </Alert>
              )}

              {/* Card Saved Success */}
              {cardSaved ? (
                <Box
                  sx={{
                    textAlign: 'center',
                    py: 4,
                    px: 3,
                    borderRadius: '16px',
                    bgcolor: 'rgba(0,141,128,0.04)',
                    border: '2px solid rgba(0,141,128,0.2)',
                  }}
                >
                  <Box
                    sx={{
                      width: 60,
                      height: 60,
                      borderRadius: '50%',
                      bgcolor: 'rgba(0,141,128,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 2,
                    }}
                  >
                    <CheckCircle sx={{ fontSize: 36, color: '#008d80' }} />
                  </Box>
                  <Typography
                    sx={{
                      fontFamily: '"Playfair Display", serif',
                      fontWeight: 700,
                      fontSize: '1.3rem',
                      color: '#008d80',
                      mb: 1,
                    }}
                  >
                    Card Saved Successfully
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: '"Source Sans Pro", sans-serif',
                      fontSize: '0.95rem',
                      color: '#666',
                    }}
                  >
                    Your card has been securely stored. Click &quot;Confirm Booking&quot; to complete
                    your appointment.
                  </Typography>
                </Box>
              ) : (
                /* Square Web Payments SDK Card Form */
                <Box>
                  <SquareCardForm
                    applicationId={process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID!}
                    locationId={locationId || ''}
                    loading={cardSaving}
                    customerName={`${customerDetails.firstName} ${customerDetails.lastName}`.trim()}
                    onTokenize={async (token, verificationToken) => {
                      await saveCardOnFile(token, verificationToken);
                    }}
                    onError={(msg) => setCardError(msg)}
                  />

                  {/* Security note */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 0.8,
                      mt: 2.5,
                    }}
                  >
                    <LockIcon sx={{ fontSize: 14, color: '#aaa' }} />
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.8rem',
                        color: '#aaa',
                      }}
                    >
                      Secured by Square. Your card details are encrypted and never stored on our servers.
                    </Typography>
                  </Box>
                </Box>
              )}
            </Card>
          </Fade>
        )}

        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {/* STEP 6: Confirmation                                       */}
        {/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */}
        {activeStep === 6 && (
          <Fade in>
            <Card sx={{ ...cardStyle, textAlign: 'center', py: { xs: 3, md: 5 } }}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  bgcolor: 'rgba(0,141,128,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 3,
                }}
              >
                <CheckCircle sx={{ fontSize: 48, color: '#008d80' }} />
              </Box>
              <Typography
                sx={{
                  fontFamily: '"Playfair Display", serif',
                  fontWeight: 700,
                  fontSize: { xs: '1.8rem', md: '2.2rem' },
                  color: '#008d80',
                  mb: 1,
                }}
              >
                Booking Confirmed!
              </Typography>
              <Typography
                sx={{
                  fontFamily: '"Source Sans Pro", sans-serif',
                  fontSize: '1.05rem',
                  color: '#666',
                  mb: 4,
                  maxWidth: 500,
                  mx: 'auto',
                }}
              >
                Your appointment has been successfully scheduled. You&apos;ll receive a
                confirmation at {customerDetails.email}.
              </Typography>

              {bookingResult && (
                <Box
                  sx={{
                    p: 3,
                    borderRadius: '16px',
                    bgcolor: 'rgba(0,141,128,0.04)',
                    border: '1px solid rgba(0,141,128,0.1)',
                    maxWidth: 450,
                    mx: 'auto',
                    textAlign: 'left',
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: '"Source Sans Pro", sans-serif',
                      fontWeight: 700,
                      color: '#333',
                      mb: 2,
                    }}
                  >
                    Appointment Details
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#666' }}>
                        Service
                      </Typography>
                      <Typography
                        sx={{
                          fontFamily: '"Source Sans Pro", sans-serif',
                          fontWeight: 600,
                          color: '#333',
                        }}
                      >
                        {selectedService?.name}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#666' }}>
                        Date & Time
                      </Typography>
                      <Typography
                        sx={{
                          fontFamily: '"Source Sans Pro", sans-serif',
                          fontWeight: 600,
                          color: '#333',
                        }}
                      >
                        {selectedSlot
                          ? new Date(selectedSlot.startAt).toLocaleDateString('en-CA', {
                              month: 'short',
                              day: 'numeric',
                            })
                          : ''}
                        {' at '}
                        {selectedSlot ? formatSlotTime(selectedSlot.startAt) : ''}
                      </Typography>
                    </Box>
                    {selectedVariation?.priceCents && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#666' }}>
                          Price
                        </Typography>
                        <Typography
                          sx={{
                            fontFamily: '"Source Sans Pro", sans-serif',
                            fontWeight: 700,
                            color: '#008d80',
                          }}
                        >
                          {formatPrice(selectedVariation.priceCents, selectedVariation.currency)}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Box>
              )}

              {!isLoggedIn && (
                <Box
                  sx={{
                    mt: 4,
                    p: 2.5,
                    borderRadius: '12px',
                    bgcolor: 'rgba(0,141,128,0.04)',
                    maxWidth: 450,
                    mx: 'auto',
                  }}
                >
                  <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#666', mb: 1 }}>
                    Want faster booking next time? Save your details with a free account.
                  </Typography>
                  <Button
                    component="a"
                    href="/account/register"
                    sx={{
                      color: '#008d80',
                      textTransform: 'none',
                      fontFamily: '"Source Sans Pro", sans-serif',
                      fontWeight: 700,
                    }}
                  >
                    Create an account
                  </Button>
                </Box>
              )}

              <Button
                component="a"
                href="/"
                sx={{
                  mt: 4,
                  bgcolor: '#008d80',
                  color: 'white',
                  textTransform: 'none',
                  fontFamily: '"Source Sans Pro", sans-serif',
                  fontWeight: 700,
                  fontSize: '1rem',
                  px: 4,
                  py: 1.5,
                  borderRadius: '12px',
                  '&:hover': {
                    bgcolor: '#007067',
                  },
                }}
              >
                Return to Home
              </Button>
            </Card>
          </Fade>
        )}

        {/* â”€â”€â”€ Navigation Buttons â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        {activeStep > 0 && activeStep < 6 && (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              mt: 4,
            }}
          >
            <Button
              onClick={handleBack}
              startIcon={<ArrowBack />}
              sx={{
                color: '#008d80',
                textTransform: 'none',
                fontFamily: '"Source Sans Pro", sans-serif',
                fontWeight: 600,
                fontSize: '1rem',
                px: 3,
                py: 1.2,
                borderRadius: '12px',
                '&:hover': {
                  bgcolor: 'rgba(0,141,128,0.08)',
                },
              }}
            >
              Back
            </Button>
            <Button
              onClick={handleNext}
              disabled={!canProceed() || loading}
              endIcon={
                loading ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <ArrowForward />
                )
              }
              sx={{
                bgcolor: '#008d80',
                color: 'white',
                textTransform: 'none',
                fontFamily: '"Source Sans Pro", sans-serif',
                fontWeight: 700,
                fontSize: '1rem',
                px: 4,
                py: 1.2,
                borderRadius: '12px',
                boxShadow: '0 4px 16px rgba(0,141,128,0.3)',
                '&:hover': {
                  bgcolor: '#007067',
                  boxShadow: '0 6px 24px rgba(0,141,128,0.4)',
                },
                '&.Mui-disabled': {
                  bgcolor: '#ccc',
                  color: 'white',
                },
              }}
            >
              {activeStep === 5 ? 'Confirm Booking' : 'Continue'}
            </Button>
          </Box>
        )}
      </Container>
    </Box>
  );
}




