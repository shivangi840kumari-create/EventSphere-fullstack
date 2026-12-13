export type EventCategory = 'Concert' | 'Conference' | 'Sports' | 'Theatre';

export type UserRole = 'USER' | 'ADMIN';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  price: number;
  totalSeats: number;
  availableSeats: number;
  featured?: boolean;
  imageUrl?: string;
}

export interface EventFormInput {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  date: string;
  time: string;
  price: number;
  availableSeats: number;
  featured?: boolean;
  imageUrl?: string;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  startDate?: string;
  endDate?: string;
  minPrice?: number | '';
  maxPrice?: number | '';
}

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  eventCode: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  ticketsCount: number;
  totalPrice: number;
  bookedAt: string; // ISO string
  status: BookingStatus;
}

export interface UserSession {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  token: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface AdminDashboardStats {
  totalEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalAvailableSeats: number;
  revenue: number;
}
