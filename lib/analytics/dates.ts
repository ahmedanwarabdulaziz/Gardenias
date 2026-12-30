export const CLINIC_TIME_ZONE = 'America/Toronto';

const day = new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TIME_ZONE });
const hour = new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TIME_ZONE, hour: '2-digit', hourCycle: 'h23' });

/** YYYY-MM-DD as seen at the clinic. */
export const clinicDay = (date: Date) => day.format(date);
export const clinicHour = (date: Date) => Number(hour.format(date).slice(0, 2));

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);
