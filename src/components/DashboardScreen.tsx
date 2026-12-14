import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { activeReminderInfos, completeReminder, snoozeReminder, serviceLabel, todayISO, ReminderInfo } from '../lib/service';
import { formatCurrencyValue } from '../lib/i18n';
import { ReminderType } from '../types';
import VehicleCard, { nextFor } from './VehicleCard';
import { VehicleDialog } from './dialogs';
import { btn, SectionTitle } from './ui';

function NextUpCard({ info }: { info: ReminderInfo }) {
  const { refreshAllData, languagePreference, tx } = useAppState();
  const [busy, setBusy] = useState(false);
  const urgent = info.status !== 'upcoming';
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
      await refreshAllData();
    } finally {
      setBusy(false);
    }
  };
  const snoozeLabel = info.reminder.type === ReminderType.MILEAGE ? tx('Snooze 500 km', '延後 500 km') : tx('Snooze a week', '延後一週');
  const car = `${info.vehicle.year} ${info.vehicle.make} ${info.vehicle.model}`;

  return (
    <section
      aria-label={tx('Next up', '下一項保養')}
      className={`rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-end sm:justify-between gap-4 ${urgent ? 'bg-urgent text-white' : 'bg-white'}`}
    >
      <div className="min-w-0">
        <p className={`text-xs font-bold uppercase tracking-[0.12em] ${urgent ? 'text-urgent-soft' : 'text-brand'}`}>{tx('Next up', '下一項保養')}</p>
        <h2 className="mt-1 font-display text-[28px] sm:text-[34px] leading-[1.05] font-extrabold tracking-tight">{serviceLabel(info.reminder.serviceType, languagePreference)}</h2>
        <p className={`mt-2 text-[15px] ${urgent ? 'text-urgent-soft' : 'text-gray-600'}`}>
          {info.whenText} · {info.targetText} · {car}
        </p>
      </div>
      <div className="flex gap-2.5">
        <button
          disabled={busy}
          onClick={() => run(() => completeReminder(info.vehicle, info.reminder))}
          className={`flex-1 sm:flex-none h-12 px-3 sm:px-6 rounded-2xl font-bold whitespace-nowrap cursor-pointer disabled:opacity-60 ${urgent ? 'bg-white text-gray-900 hover:bg-gray-100' : 'bg-brand text-white hover:brightness-110'}`}
        >
          {tx('Done', '完成')}
        </button>
        <button
          disabled={busy}
          onClick={() => run(() => snoozeReminder(info.vehicle, info.reminder))}
          className={`flex-1 sm:flex-none h-12 px-3 sm:px-5 rounded-2xl font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60 ${urgent ? 'border-[1.5px] border-white/60 text-white hover:bg-white/10' : 'border border-gray-300 text-gray-900 hover:bg-gray-50'}`}
        >
          {snoozeLabel}
        </button>
      </div>
    </section>
  );
}

export default function DashboardScreen() {
  const { vehicles, allLogs, allReminders, languagePreference, currencyPreference, navigateTo, tx } = useAppState();
  const [adding, setAdding] = useState(false);

  const infos = useMemo(() => activeReminderInfos(vehicles, allReminders, allLogs, languagePreference), [vehicles, allReminders, allLogs, languagePreference]);
  const hero = infos[0];
  const comingUp = infos.slice(1, 5);
  const year = todayISO().slice(0, 4);
  const yearLogs = allLogs.filter((l) => l.date?.startsWith(year) && vehicles.some((v) => v.id === l.vehicleId));
  const yearSpend = yearLogs.reduce((sum, l) => sum + (l.cost || 0), 0);
  const carsWithoutReminders = vehicles.filter((v) => !infos.some((i) => i.vehicle.id === v.id));

  const today = new Intl.DateTimeFormat(languagePreference === 'zh-TW' ? 'zh-TW' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());

  return (
    <div className="flex flex-col gap-6 sm:gap-7">
      <div className="flex justify-between items-end gap-3">
        <div>
          <p className="text-sm font-medium text-gray-600">{today}</p>
          <h1 className="mt-0.5 font-display text-[30px] sm:text-4xl font-extrabold tracking-tight">{tx('Your garage', '我的車庫')}</h1>
        </div>
        <span className="hidden sm:block">
          <button onClick={() => setAdding(true)} className={btn.secondary}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {tx('Add car', '新增車輛')}
          </button>
        </span>
        <button onClick={() => setAdding(true)} aria-label={tx('Add car', '新增車輛')} className="sm:hidden h-11 w-11 rounded-full border border-gray-300 bg-white inline-flex items-center justify-center cursor-pointer">
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {vehicles.length === 0 ? (
        <section className="bg-white rounded-3xl p-8 text-center flex flex-col items-center gap-3">
          <h2 className="font-display text-2xl font-extrabold">{tx('Add your first car', '新增您的第一輛車')}</h2>
          <p className="text-gray-600 max-w-md">{tx('Track services, get reminders before things are due, and see what you spend.', '記錄保養、在到期前收到提醒，並掌握花費。')}</p>
          <button onClick={() => setAdding(true)} className={btn.primary}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {tx('Add a car', '新增車輛')}
          </button>
        </section>
      ) : (
        <div className="flex flex-wrap gap-6 items-start">
          <div className="flex-[2_1_440px] min-w-0 flex flex-col gap-6">
            {hero ? (
              <React.Fragment key={hero.reminder.id}>
                <NextUpCard info={hero} />
              </React.Fragment>
            ) : (
              <section className="bg-white rounded-3xl p-6">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand">{tx('Next up', '下一項保養')}</p>
                <h2 className="mt-1 font-display text-3xl font-extrabold">{tx('Nothing due', '目前沒有待辦')}</h2>
                <p className="mt-1.5 text-gray-600">{tx('Log a service and the next reminder is set for you.', '登錄保養後，系統會自動設定下一次提醒。')}</p>
              </section>
            )}

            <SectionTitle action={<span className="text-sm text-gray-600">{vehicles.length} {tx(vehicles.length === 1 ? 'car' : 'cars', '輛車')}</span>}>{tx('Vehicles', '車輛')}</SectionTitle>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
              {vehicles.map((v) => (
                <React.Fragment key={v.id}>
                  <VehicleCard vehicle={v} next={nextFor(v.id, infos)} />
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="flex-[1_1_280px] min-w-0 flex flex-col gap-6">
            <section className="bg-white rounded-3xl p-5 sm:p-6">
              <h2 className="font-display text-xl font-extrabold mb-4">{tx('Coming up', '即將到來')}</h2>
              {comingUp.length === 0 && carsWithoutReminders.length === 0 ? (
                <p className="text-sm text-gray-600">{tx('Nothing else scheduled.', '沒有其他排程。')}</p>
              ) : (
                <ol className="grid grid-cols-[16px_1fr] gap-x-3">
                  {comingUp.map((i) => (
                    <li key={i.reminder.id} className="contents">
                      <span aria-hidden="true" className={`mt-1 h-3 w-3 rounded-full ${i.status === 'upcoming' ? 'border-[2.5px] border-gray-900' : 'bg-urgent'}`} />
                      <button onClick={() => navigateTo('vehicle-detail', i.vehicle.id)} className="text-left pb-4 cursor-pointer group">
                        <p className="font-semibold group-hover:underline">{serviceLabel(i.reminder.serviceType, languagePreference)}</p>
                        <p className={`text-sm ${i.status === 'upcoming' ? 'text-gray-600' : 'text-urgent font-semibold'}`}>
                          {i.whenText} · {i.vehicle.model}
                        </p>
                      </button>
                    </li>
                  ))}
                  {carsWithoutReminders.map((v) => (
                    <li key={v.id} className="contents">
                      <span aria-hidden="true" className="mt-1 h-3 w-3 rounded-full border-[2.5px] border-gray-400" />
                      <div className="pb-4">
                        <p className="font-semibold text-gray-700">{tx(`${v.model} has no reminders`, `${v.model} 尚無提醒`)}</p>
                        <button onClick={() => navigateTo('vehicle-detail', v.id)} className="text-sm font-bold text-brand hover:underline cursor-pointer">
                          {tx('Add one', '新增提醒')}
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className="bg-white rounded-3xl p-5 sm:p-6">
              <p className="text-sm font-medium text-gray-600">{tx(`Spent in ${year}`, `${year} 年花費`)}</p>
              <p className="font-display text-3xl font-extrabold mt-0.5">{formatCurrencyValue(yearSpend, currencyPreference, languagePreference)}</p>
              <p className="text-sm text-gray-600 mt-0.5">
                {tx(`${yearLogs.length} service${yearLogs.length === 1 ? '' : 's'} · ${vehicles.length} car${vehicles.length === 1 ? '' : 's'}`, `${yearLogs.length} 次保養 · ${vehicles.length} 輛車`)}
              </p>
              <button onClick={() => navigateTo('history')} className="mt-3 text-sm font-bold text-brand hover:underline cursor-pointer">
                {tx('See history', '查看紀錄')}
              </button>
            </section>
          </div>
        </div>
      )}

      {adding && <VehicleDialog vehicle={null} onClose={() => setAdding(false)} onSaved={(id) => navigateTo('vehicle-detail', id)} />}
    </div>
  );
}

