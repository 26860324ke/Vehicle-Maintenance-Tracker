/**
 * Shared service-type data, reminder status logic and the multi-step
 * actions (log a service, complete or snooze a reminder) used across screens.
 */
import { api } from './api';
import { MaintenanceLog, Reminder, ReminderType, Vehicle } from '../types';
import { LanguageType } from './i18n';

export const SERVICE_TYPES: Array<{ value: string; en: string; zh: string; interval: number }> = [
  { value: 'Oil Change', en: 'Oil Change', zh: '機油與油芯更換', interval: 5000 },
  { value: 'Tire Rotation', en: 'Tire Rotation', zh: '輪胎對調與平衡', interval: 8000 },
  { value: 'Brake Pad Replacement', en: 'Brake Pad Replacement', zh: '煞車片更換', interval: 30000 },
  { value: 'Brake Fluid Flush', en: 'Brake Fluid Flush', zh: '煞車油更換', interval: 30000 },
  { value: 'Engine Cabin Filter', en: 'Engine Cabin Filter', zh: '引擎或冷氣濾網', interval: 25000 },
  { value: 'Spark Plug Upgrade', en: 'Spark Plug Upgrade', zh: '火星塞升級與更換', interval: 50000 },
  { value: 'Timing Belt Renewal', en: 'Timing Belt Renewal', zh: '正時皮帶/皮帶更換', interval: 70000 },
  { value: 'Battery Inspection', en: 'Battery Inspection', zh: '電瓶檢測與更換', interval: 25000 },
  { value: 'Transmission Fluid Flush', en: 'Transmission Fluid Flush', zh: '變速箱油更換', interval: 50000 },
  { value: 'Coolant Refill', en: 'Coolant Refill', zh: '水箱冷卻液補充/更換', interval: 50000 },
  { value: 'General Inspection', en: 'General Inspection / Diagnostic', zh: '常規全車檢查 / 診斷', interval: 8000 },
  { value: 'Other Repair', en: 'Other Specific Repair', zh: '其他特定維修項目', interval: 8000 },
];

const ALIASES: Record<string, string> = {
  'general inspection / diagnostic': 'General Inspection',
  'other specific repair': 'Other Repair',
};

function findType(name: string) {
  const key = name.trim().toLowerCase();
  const canonical = ALIASES[key]?.toLowerCase() ?? key;
  return SERVICE_TYPES.find(
    (s) => s.value.toLowerCase() === canonical || s.en.toLowerCase() === canonical || s.zh.toLowerCase() === canonical,
  );
}

/** Display name of a service type in the chosen language; custom names pass through. */
export function serviceLabel(name: string, lang: LanguageType): string {
  const found = findType(name);
  if (!found) return name;
  return lang === 'zh-TW' ? found.zh : found.en;
}

/** True when two service names mean the same service, in either language. */
export function sameService(a: string, b: string): boolean {
  if (a.trim().toLowerCase() === b.trim().toLowerCase()) return true;
  const fa = findType(a);
  const fb = findType(b);
  return !!fa && fa === fb;
}

export function serviceInterval(name: string): number {
  return findType(name)?.interval ?? 8000;
}

// ---------- Dates ----------

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseISO(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function daysUntil(date: string): number {
  return Math.round((parseISO(date).getTime() - parseISO(todayISO()).getTime()) / 86400000);
}

export function formatDate(date: string | undefined, lang: LanguageType, withYear = true): string {
  if (!date) return '';
  const d = parseISO(date);
  return new Intl.DateTimeFormat(lang === 'zh-TW' ? 'zh-TW' : 'en-US', {
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  }).format(d);
}

export function formatKm(value: number): string {
  return `${Math.round(value).toLocaleString()} km`;
}

// ---------- Reminder status ----------

export type ReminderStatus = 'overdue' | 'due' | 'upcoming';

export interface ReminderInfo {
  reminder: Reminder;
  vehicle: Vehicle;
  status: ReminderStatus;
  /** 0–1, how far along the way to the target we are. */
  progress: number;
  /** Lower = more urgent; used to sort. */
  urgency: number;
  /** Short "when" text, e.g. "Tomorrow", "in 3,550 km", "Overdue by 4 days". */
  whenText: string;
  /** Target text, e.g. "At 56,000 km" or "Dec 15, 2026". */
  targetText: string;
}

export function describeReminder(
  reminder: Reminder,
  vehicle: Vehicle,
  logs: MaintenanceLog[],
  lang: LanguageType,
): ReminderInfo {
  const zh = lang === 'zh-TW';
  if (reminder.type === ReminderType.MILEAGE) {
    const target = reminder.targetMileage || 0;
    const current = vehicle.currentMileage;
    const left = target - current;
    const lastSame = logs
      .filter((l) => l.vehicleId === vehicle.id && sameService(l.serviceType, reminder.serviceType) && l.mileageAtService < target)
      .sort((a, b) => b.mileageAtService - a.mileageAtService)[0];
    const start = lastSame ? lastSame.mileageAtService : target - serviceInterval(reminder.serviceType);
    const span = Math.max(1, target - start);
    const progress = Math.min(1, Math.max(0, (current - start) / span));
    const status: ReminderStatus = left <= 0 ? 'overdue' : left <= 800 ? 'due' : 'upcoming';
    const whenText =
      left <= 0
        ? zh ? `已超過 ${formatKm(-left)}` : `Overdue by ${formatKm(-left)}`
        : zh ? `還有 ${formatKm(left)}` : `in ${formatKm(left)}`;
    return {
      reminder,
      vehicle,
      status,
      progress,
      urgency: left / 50, // ~50 km a day of driving
      whenText,
      targetText: zh ? `目標 ${formatKm(target)}` : `At ${formatKm(target)}`,
    };
  }

  const date = reminder.targetDate || todayISO();
  const days = daysUntil(date);
  const created = (reminder.createdAt || '').slice(0, 10) || todayISO();
  // Measure against the time since the reminder was set, but at least a 30-day window,
  // so a reminder created recently that is due soon still reads as nearly full.
  const span = Math.max(30, -daysUntil(created) + days);
  const progress = Math.min(1, Math.max(0, 1 - days / span));
  const status: ReminderStatus = days < 0 ? 'overdue' : days <= 7 ? 'due' : 'upcoming';
  let whenText: string;
  if (days < 0) whenText = zh ? `已逾期 ${-days} 天` : `Overdue by ${-days} day${days === -1 ? '' : 's'}`;
  else if (days === 0) whenText = zh ? '今天' : 'Today';
  else if (days === 1) whenText = zh ? '明天' : 'Tomorrow';
  else whenText = zh ? `${days} 天後` : `in ${days} days`;
  return {
    reminder,
    vehicle,
    status,
    progress,
    urgency: days,
    whenText,
    targetText: formatDate(date, lang),
  };
}

/** Active reminders of the given vehicles, most urgent first. */
export function activeReminderInfos(
  vehicles: Vehicle[],
  reminders: Reminder[],
  logs: MaintenanceLog[],
  lang: LanguageType,
): ReminderInfo[] {
  const byId = new Map(vehicles.map((v) => [v.id, v]));
  return reminders
    .filter((r) => !r.isCompleted && byId.has(r.vehicleId))
    .map((r) => describeReminder(r, byId.get(r.vehicleId)!, logs, lang))
    .sort((a, b) => a.urgency - b.urgency);
}

// ---------- Actions ----------

export interface NewLog {
  date: string;
  serviceType: string;
  cost: number;
  mileageAtService: number;
  notes: string;
}

/**
 * Save a service, close any open reminder for the same service,
 * and schedule the next one by the usual interval.
 */
export async function logService(vehicleId: string, data: NewLog): Promise<void> {
  await api.logs.create(vehicleId, data);
  const reminders = await api.reminders.list(vehicleId);
  for (const r of reminders) {
    if (!r.isCompleted && sameService(r.serviceType, data.serviceType)) {
      await api.reminders.complete(vehicleId, r.id);
    }
  }
  await api.reminders.create(vehicleId, {
    serviceType: data.serviceType.trim(),
    type: ReminderType.MILEAGE,
    targetMileage: data.mileageAtService + serviceInterval(data.serviceType),
  });
}

/** Mark a reminder done and record it in the history at today's odometer. */
export async function completeReminder(vehicle: Vehicle, reminder: Reminder): Promise<void> {
  await api.reminders.complete(vehicle.id, reminder.id);
  await api.logs.create(vehicle.id, {
    date: todayISO(),
    serviceType: reminder.serviceType,
    cost: 0,
    mileageAtService: vehicle.currentMileage,
    notes: `Completed from reminder: ${reminder.serviceType}`,
  });
}

/** Push a reminder back: a week for date reminders, 500 km for odometer reminders. */
export async function snoozeReminder(vehicle: Vehicle, reminder: Reminder): Promise<void> {
  if (reminder.type === ReminderType.MILEAGE) {
    const base = Math.max(reminder.targetMileage || 0, vehicle.currentMileage);
    await api.reminders.update(vehicle.id, reminder.id, { targetMileage: base + 500 });
  } else {
    const base = reminder.targetDate && daysUntil(reminder.targetDate) > 0 ? parseISO(reminder.targetDate) : parseISO(todayISO());
    base.setDate(base.getDate() + 7);
    const iso = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
    await api.reminders.update(vehicle.id, reminder.id, { targetDate: iso });
  }
}
