export type Role = 'USER' | 'ADMIN';

export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface UserRecord extends UserPublic {
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminEventDTO extends EventDTO {
  confirmedBookingsCount: number;
}

export interface BookingEventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
}

export interface BookingDTO {
  id: string;
  eventId: string;
  userId: string;
  tickets: number;
  unitPriceCents: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: BookingEventSummary;
}

export interface ErrorDetail {
  field?: string;
  issue: string;
}
