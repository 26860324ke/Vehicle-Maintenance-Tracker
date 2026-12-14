import React from 'react';
import { Check } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { ReminderInfo, serviceLabel } from '../lib/service';
import { Vehicle } from '../types';
import { ProgressBar } from './ui';

/** A car with its odometer and progress towards its next service. */
export default function VehicleCard({ vehicle, next, footer }: { vehicle: Vehicle; next?: ReminderInfo; footer?: React.ReactNode }) {
  const { navigateTo, languagePreference, tx } = useAppState();
  const urgent = next && next.status !== 'upcoming';

  return (
    <div className="bg-white rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,.05)] flex flex-col">
      <button
        onClick={() => navigateTo('vehicle-detail', vehicle.id)}
        className="text-left p-4 sm:p-5 flex flex-col gap-3.5 rounded-2xl hover:bg-gray-50/70 transition cursor-pointer"
      >
        <div className="flex justify-between items-start gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-600">
              {vehicle.year} {vehicle.make}
            </p>
            <p className="text-lg font-bold truncate">{vehicle.model}</p>
          </div>
          <p className="text-[15px] font-bold tabular-nums whitespace-nowrap">
            {vehicle.currentMileage.toLocaleString()} <span className="text-xs font-medium text-gray-600">km</span>
          </p>
        </div>
        {next ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-2 text-xs">
              <span className="text-gray-700 truncate">
                {tx('Next:', '下一項：')} {serviceLabel(next.reminder.serviceType, languagePreference)}
              </span>
              <span className={`whitespace-nowrap ${urgent ? 'text-urgent font-semibold' : 'text-gray-600'}`}>{next.whenText}</span>
            </div>
            <ProgressBar value={next.progress} tone={urgent ? 'urgent' : 'brand'} />
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-green-800 min-h-6">
            <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            {tx('All caught up', '保養皆已完成')}
          </div>
        )}
      </button>
      {footer}
    </div>
  );
}

export function nextFor(vehicleId: string, infos: ReminderInfo[]): ReminderInfo | undefined {
  return infos.find((i) => i.vehicle.id === vehicleId);
}

