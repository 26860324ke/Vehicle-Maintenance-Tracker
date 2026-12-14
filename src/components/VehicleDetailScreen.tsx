import React, { useMemo, useState } from 'react';
import { BellPlus, ChevronLeft, Gauge, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { api } from '../lib/api';
import { completeReminder, describeReminder, formatDate, formatKm, serviceLabel, snoozeReminder } from '../lib/service';
import { formatCurrencyValue } from '../lib/i18n';
import { MaintenanceLog, Reminder, ReminderType } from '../types';
import { ConfirmDialog, OdometerDialog, ReminderDialog, VehicleDialog } from './dialogs';
import { btn, ProgressBar } from './ui';

type Pending = { kind: 'log'; item: MaintenanceLog } | { kind: 'reminder'; item: Reminder } | { kind: 'vehicle' };

export default function VehicleDetailScreen() {
  const { activeVehicleDetails: car, vehicleDetailError, selectedVehicleId, navigateTo, refreshAllData, openLogService, languagePreference, currencyPreference, tx } = useAppState();
  const [dialog, setDialog] = useState<'odometer' | 'reminder' | 'edit' | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const infos = useMemo(() => {
    if (!car) return [];
    return car.reminders
      .filter((r) => !r.isCompleted)
      .map((r) => describeReminder(r, car, car.logs, languagePreference))
      .sort((a, b) => a.urgency - b.urgency);
  }, [car, languagePreference]);

  // Still loading the car the user picked.
  if (selectedVehicleId && !vehicleDetailError && (!car || car.id !== selectedVehicleId)) {
    return (
      <div id="vehicle-detail-loading" className="flex justify-center py-16">
        <div className="h-10 w-10 rounded-full border-4 border-brand-soft border-t-brand animate-spin" />
      </div>
    );
  }

  if (!car) {
    return (
      <div id="no-vehicle-context" className="bg-white rounded-3xl p-8 text-center flex flex-col items-center gap-3">
        <p className="text-gray-600">{tx('This car could not be found.', '找不到這輛車。')}</p>
        <button onClick={() => navigateTo('vehicles')} className={btn.primary}>
          {tx('Back to garage', '返回車庫')}
        </button>
      </div>
    );
  }

  const fmtMoney = (n: number) => formatCurrencyValue(n, currencyPreference, languagePreference);
  const totalSpend = car.logs.reduce((s, l) => s + (l.cost || 0), 0);
  const lastLog = car.logs[0];
  const run = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
      await refreshAllData();
    } finally {
      setBusyId(null);
    }
  };

  const quick = 'flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 h-16 sm:h-11 px-3 sm:px-4 rounded-2xl sm:rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition';

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <button onClick={() => navigateTo('vehicles')} className="self-start -ml-1 inline-flex items-center gap-0.5 h-10 pr-2 text-[15px] font-semibold text-brand hover:underline cursor-pointer">
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        {tx('Garage', '車庫')}
      </button>

      <div className="flex flex-wrap justify-between items-end gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-600">
            {car.year} {car.make}
            {car.vin ? ` · VIN ${car.vin}` : ''}
          </p>
          <h1 className="font-display text-[30px] sm:text-[40px] leading-tight font-extrabold tracking-tight">{car.model}</h1>
        </div>
        <div className="flex gap-1">
          <button onClick={() => setDialog('edit')} className={btn.ghost}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            {tx('Edit', '編輯')}
          </button>
          <button onClick={() => setPending({ kind: 'vehicle' })} className={`${btn.ghost} hover:!text-red-700 hover:!bg-red-50`}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {tx('Delete', '刪除')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:flex gap-2 sm:gap-2.5">
        <button onClick={() => openLogService(car.id)} className={`${quick} bg-gray-900 text-white hover:bg-gray-800`}>
          <Plus className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
          {tx('Log service', '登錄保養')}
        </button>
        <button onClick={() => setDialog('odometer')} className={`${quick} bg-white sm:border sm:border-gray-300 hover:bg-gray-50`}>
          <Gauge className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
          {tx('Update km', '更新里程')}
        </button>
        <button onClick={() => setDialog('reminder')} className={`${quick} bg-white sm:border sm:border-gray-300 hover:bg-gray-50`}>
          <BellPlus className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
          {tx('Reminder', '新增提醒')}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {[
          { label: tx('Odometer', '里程'), value: car.currentMileage.toLocaleString(), unit: 'km' },
          { label: tx('Total spent', '總花費'), value: fmtMoney(totalSpend), unit: '' },
          { label: tx('Last service', '上次保養'), value: lastLog ? formatDate(lastLog.date, languagePreference, false) : '—', unit: '' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl p-3 sm:p-5 min-w-0">
            <p className="text-xs sm:text-sm text-gray-600 truncate">{s.label}</p>
            <p className="mt-0.5 font-display text-base sm:text-[28px] leading-tight font-extrabold break-words tabular-nums">
              {s.value} {s.unit && <span className="font-sans text-xs sm:text-sm font-medium text-gray-600">{s.unit}</span>}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-6 items-start">
        <section className="flex-[3_1_420px] min-w-0 bg-white rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-xl font-extrabold mb-4">{tx('Timeline', '時間軸')}</h2>
          <ol className="grid grid-cols-[16px_1fr] gap-x-3 items-start">
            {[...infos].reverse().map((i) => {
              const urgent = i.status !== 'upcoming';
              return (
                <li key={i.reminder.id} className="contents">
                  <span aria-hidden="true" className={`mt-1 h-3 w-3 rounded-full ${urgent ? 'bg-urgent' : 'border-[2.5px] border-gray-900'}`} />
                  <div className="pb-4 min-w-0 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                  <div className="min-w-0 flex-[1_1_180px]">
                    <p className="font-semibold">{serviceLabel(i.reminder.serviceType, languagePreference)}</p>
                    <p className={`text-sm ${urgent ? 'text-urgent font-semibold' : 'text-gray-600'}`}>
                      {i.whenText} · {i.targetText}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      disabled={busyId === i.reminder.id}
                      onClick={() => run(i.reminder.id, () => completeReminder(car, i.reminder))}
                      className={`h-9 px-3 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 ${urgent ? 'bg-urgent text-white hover:brightness-110' : 'border border-gray-300 hover:bg-gray-50'}`}
                    >
                      {tx('Done', '完成')}
                    </button>
                    {urgent && (
                      <button
                        disabled={busyId === i.reminder.id}
                        onClick={() => run(i.reminder.id, () => snoozeReminder(car, i.reminder))}
                        className="h-9 px-2.5 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer"
                      >
                        {i.reminder.type === ReminderType.MILEAGE ? tx('+500 km', '+500 km') : tx('+1 week', '+1 週')}
                      </button>
                    )}
                    <button onClick={() => setPending({ kind: 'reminder', item: i.reminder })} aria-label={tx('Delete reminder', '刪除提醒')} className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-red-700 cursor-pointer">
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  </div>
                </li>
              );
            })}

            <li className="col-span-2 flex items-center gap-2.5 pt-0.5 pb-4 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-600">
              {tx('Today', '今天')}
              <span className="flex-1 h-px bg-gray-300" />
            </li>

            {car.logs.length === 0 && (
              <li className="col-span-2 text-sm text-gray-600 pb-2">{tx('No services logged yet.', '尚未登錄任何保養。')}</li>
            )}
            {car.logs.map((l) => (
              <li key={l.id} className="contents group">
                <span aria-hidden="true" className="mt-1 h-3 w-3 rounded-full bg-gray-400" />
                <div className="pb-4 min-w-0 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <div className="min-w-0 flex-[1_1_180px]">
                  <p className="font-semibold">{serviceLabel(l.serviceType, languagePreference)}</p>
                  <p className="text-sm text-gray-600">
                    {formatDate(l.date, languagePreference)} · {formatKm(l.mileageAtService)}
                  </p>
                  {l.notes && <p className="text-sm text-gray-600 mt-0.5 break-words">{l.notes}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <span className="font-semibold tabular-nums">{fmtMoney(l.cost || 0)}</span>
                  <button onClick={() => setPending({ kind: 'log', item: l })} aria-label={tx('Delete service', '刪除保養紀錄')} className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-red-700 cursor-pointer">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex-[2_1_280px] min-w-0 bg-white rounded-3xl p-5 sm:p-6 flex flex-col gap-5">
          <h2 className="font-display text-xl font-extrabold">{tx('Service progress', '保養進度')}</h2>
          {infos.length === 0 ? (
            <div className="text-sm text-gray-600">
              <p>{tx('No reminders for this car.', '這輛車尚無提醒。')}</p>
              <button onClick={() => setDialog('reminder')} className="mt-2 font-bold text-brand hover:underline cursor-pointer">
                {tx('Add a reminder', '新增提醒')}
              </button>
            </div>
          ) : (
            infos.map((i) => {
              const urgent = i.status !== 'upcoming';
              return (
                <div key={i.reminder.id} className="flex flex-col gap-2">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-semibold">{serviceLabel(i.reminder.serviceType, languagePreference)}</span>
                    <span className={urgent ? 'text-urgent font-semibold' : 'text-gray-600'}>{i.whenText}</span>
                  </div>
                  <ProgressBar value={i.progress} tone={urgent ? 'urgent' : 'brand'} thick />
                  <p className="text-xs text-gray-600">{i.targetText}</p>
                </div>
              );
            })
          )}
        </section>
      </div>

      {dialog === 'odometer' && <OdometerDialog vehicle={car} onClose={() => setDialog(null)} />}
      {dialog === 'reminder' && <ReminderDialog vehicle={car} onClose={() => setDialog(null)} />}
      {dialog === 'edit' && <VehicleDialog vehicle={car} onClose={() => setDialog(null)} />}
      {pending?.kind === 'vehicle' && (
        <ConfirmDialog
          title={tx('Delete this car?', '刪除這輛車？')}
          message={tx(`${car.year} ${car.make} ${car.model} and all its services and reminders will be removed from this device. This can't be undone.`, `${car.year} ${car.make} ${car.model} 及其所有保養紀錄與提醒將從此裝置移除，且無法復原。`)}
          confirmLabel={tx('Delete car', '刪除車輛')}
          onConfirm={async () => {
            await api.vehicles.delete(car.id);
            navigateTo('vehicles');
          }}
          onClose={() => setPending(null)}
        />
      )}
      {pending?.kind === 'log' && (
        <ConfirmDialog
          title={tx('Delete this service?', '刪除此保養紀錄？')}
          message={`${serviceLabel(pending.item.serviceType, languagePreference)} · ${formatDate(pending.item.date, languagePreference)}`}
          confirmLabel={tx('Delete', '刪除')}
          onConfirm={async () => {
            await api.logs.delete(car.id, pending.item.id);
            await refreshAllData();
          }}
          onClose={() => setPending(null)}
        />
      )}
      {pending?.kind === 'reminder' && (
        <ConfirmDialog
          title={tx('Delete this reminder?', '刪除此提醒？')}
          message={serviceLabel(pending.item.serviceType, languagePreference)}
          confirmLabel={tx('Delete', '刪除')}
          onConfirm={async () => {
            await api.reminders.delete(car.id, pending.item.id);
            await refreshAllData();
          }}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  );
}
