import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { formatDate, formatKm, serviceLabel } from '../lib/service';
import { formatCurrencyValue } from '../lib/i18n';
import { btn, inputClass } from './ui';
import { Vehicle } from '../types';

/** Every service on every car, newest first, grouped by year. */
export default function HistoryScreen() {
  const { vehicles, allLogs, languagePreference, currencyPreference, navigateTo, openLogService, tx } = useAppState();
  const [carFilter, setCarFilter] = useState('all');
  const byId = new Map<string, Vehicle>(vehicles.map((v) => [v.id, v]));
  const logs = allLogs.filter((l) => byId.has(l.vehicleId) && (carFilter === 'all' || l.vehicleId === carFilter));
  const money = (n: number) => formatCurrencyValue(n, currencyPreference, languagePreference);

  const years = new Map<string, typeof logs>();
  for (const l of logs) {
    const y = (l.date || '').slice(0, 4) || '—';
    years.set(y, [...(years.get(y) || []), l]);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap justify-between items-end gap-3">
        <div>
          <h1 className="font-display text-[30px] sm:text-4xl font-extrabold tracking-tight">{tx('History', '保養紀錄')}</h1>
          <p className="text-sm text-gray-600 mt-0.5">
            {logs.length} {tx(logs.length === 1 ? 'service' : 'services', '次保養')} · {money(logs.reduce((s, l) => s + (l.cost || 0), 0))}
          </p>
        </div>
        <div className="flex gap-2 items-center">
          {vehicles.length > 1 && (
            <select aria-label={tx('Filter by car', '依車輛篩選')} value={carFilter} onChange={(e) => setCarFilter(e.target.value)} className={`${inputClass} w-auto`}>
              <option value="all">{tx('All cars', '所有車輛')}</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.make} {v.model}
                </option>
              ))}
            </select>
          )}
          <span className="hidden sm:block">
            <button onClick={() => openLogService(carFilter === 'all' ? undefined : carFilter)} className={btn.primary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {tx('Log service', '登錄保養')}
            </button>
          </span>
        </div>
      </div>

      {logs.length === 0 ? (
        <section className="bg-white rounded-3xl p-8 text-center text-gray-600">{tx('No services logged yet.', '尚未登錄任何保養。')}</section>
      ) : (
        [...years.entries()].map(([year, items]) => (
          <section key={year} className="bg-white rounded-3xl p-5 sm:p-6">
            <div className="flex justify-between items-baseline mb-2">
              <h2 className="font-display text-xl font-extrabold">{year}</h2>
              <span className="text-sm font-semibold text-gray-700">{money(items.reduce((s, l) => s + (l.cost || 0), 0))}</span>
            </div>
            <ul className="divide-y divide-gray-100">
              {items.map((l) => {
                const v = byId.get(l.vehicleId)!;
                return (
                  <li key={l.id}>
                    <button onClick={() => navigateTo('vehicle-detail', v.id)} className="w-full text-left py-3 flex justify-between gap-4 cursor-pointer group">
                      <span className="min-w-0">
                        <span className="block font-semibold group-hover:underline">{serviceLabel(l.serviceType, languagePreference)}</span>
                        <span className="block text-sm text-gray-600">
                          {formatDate(l.date, languagePreference)} · {v.model} · {formatKm(l.mileageAtService)}
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums whitespace-nowrap">{money(l.cost || 0)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
