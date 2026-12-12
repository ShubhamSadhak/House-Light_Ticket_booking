import type {
  AdminEventItem,
  BookingItem,
  EventCategory,
  EventItem,
  User,
} from '../types/index.ts';
import { apiClient } from './client.ts';

export interface AuthResponse {
  user: User;
  token: string;
}

export interface SearchEventsParams {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
}

export const authApi = {
  async getBootstrapStatus(): Promise<{ adminConfigured: boolean }> {
    const { data } = await apiClient.get<{ adminConfigured: boolean }>('/auth/bootstrap-status');
    return data;
  },
  async getSession(): Promise<{ user: User | null; token: string | null }> {
    const { data } = await apiClient.get<{ user: User | null; token: string | null }>('/auth/session');
    return data;
  },
  async register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
    return data;
  },
  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },
  async setupAdmin(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/setup-admin', payload);
    return data;
  },
  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },
};

export const eventsApi = {
  async listUpcoming(): Promise<EventItem[]> {
    const { data } = await apiClient.get<{ data: EventItem[] }>('/events');
    return data.data;
  },
  async listAdmin(): Promise<AdminEventItem[]> {
    const { data } = await apiClient.get<{ data: AdminEventItem[] }>('/events/admin');
    return data.data;
  },
  async search(params: SearchEventsParams): Promise<EventItem[]> {
    const cleanParams: Record<string, string | number> = {};
    if (params.name?.trim()) cleanParams.name = params.name.trim();
    if (params.venue?.trim()) cleanParams.venue = params.venue.trim();
    if (params.category) cleanParams.category = params.category;
    if (params.dateFrom) cleanParams.dateFrom = params.dateFrom;
    if (params.dateTo) cleanParams.dateTo = params.dateTo;
    if (params.minPrice !== undefined) cleanParams.minPrice = params.minPrice;
    if (params.maxPrice !== undefined) cleanParams.maxPrice = params.maxPrice;

    const { data } = await apiClient.get<{ data: EventItem[] }>('/events/search', {
      params: cleanParams,
    });
    return data.data;
  },
  async getById(id: string): Promise<EventItem> {
    const { data } = await apiClient.get<EventItem>(`/events/${id}`);
    return data;
  },
  async create(payload: EventPayload): Promise<EventItem> {
    const { data } = await apiClient.post<EventItem>('/events', payload);
    return data;
  },
  async update(id: string, payload: EventPayload): Promise<EventItem> {
    const { data } = await apiClient.put<EventItem>(`/events/${id}`, payload);
    return data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/events/${id}`);
  },
  async addSeats(id: string, seats: number): Promise<EventItem> {
    const { data } = await apiClient.post<EventItem>(`/events/${id}/add-seats`, { seats });
    return data;
  },
  async book(id: string, tickets: number): Promise<BookingItem> {
    const { data } = await apiClient.post<BookingItem>(`/events/${id}/book`, { tickets });
    return data;
  },
};

export const bookingsApi = {
  async listMine(): Promise<BookingItem[]> {
    const { data } = await apiClient.get<{ data: BookingItem[] }>('/bookings/me');
    return data.data;
  },
  async cancel(id: string): Promise<BookingItem> {
    const { data } = await apiClient.post<BookingItem>(`/bookings/${id}/cancel`);
    return data;
  },
};
