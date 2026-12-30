export type Section<T> =
  | { status: 'ok'; data: T }
  | { status: 'not_connected'; message: string }
  | { status: 'error'; message: string };

export type Row = { name: string; [metric: string]: string | number };

export interface SquareReport {
  made: number;
  madeOnline: number;
  madeByPartner: number;
  madeByStaff: number;
  cancelledByCustomer: number;
  cancelledByClinic: number;
  noShow: number;
  onlineValue: number;
  revenue: number;
  payments: number;
  newClients: number;
  previous: { made: number; madeOnline: number; revenue: number };
  daily: { date: string; online: number; partner: number; staff: number; revenue: number }[];
  services: Row[];
  staff: Row[];
  hourBooked: Row[];
  leadTime: Row[];
}

export interface GoogleReport {
  totals: Record<string, number>;
  previous: Record<string, number>;
  daily: { date: string; visitors: number; bookClicks: number }[];
  channels: Row[];
  sources: Row[];
  pages: Row[];
  landingPages: Row[];
  devices: Row[];
  cities: Row[];
  events: Row[];
  bookClickPages: Row[];
}

export interface SearchReport {
  clicks: number;
  impressions: number;
  keywords: Row[];
  pages: Row[];
}

export interface AnalyticsResponse {
  days: number;
  from: string;
  to: string;
  square: Section<SquareReport>;
  google: Section<GoogleReport>;
  search: Section<SearchReport>;
}
