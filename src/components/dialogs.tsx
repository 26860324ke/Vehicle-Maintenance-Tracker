import React, { useState } from 'react';
import { useAppState } from '../context/AppContext';
import { api } from '../lib/api';
import { SERVICE_TYPES, logService, todayISO, formatKm } from '../lib/service';
import { ReminderType, Vehicle } from '../types';
import { Modal, Field, inputClass, btn, ErrorBanner, Segmented } from './ui';

function ServiceSelect({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const { languagePreference } = useAppState();
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
      {SERVICE_TYPES.map((s) => (
        <option key={s.value} value={s.value}>
          {languagePreference === 'zh-TW' ? s.zh : s.en}
        </option>
      ))}
    </select>
  );
}

function Actions({ onCancel, submitLabel, busy }: { onCancel: () => void; submitLabel: string; busy?: boolean }) {
  const { tx } = useAppState();
  return (
    <div className="flex gap-2 pt-2">
      <button type="button" onClick={onCancel} className={`${btn.secondary} flex-1`}>
        {tx('Cancel', '取消')}
      </button>
      <button type="submit" disabled={busy} className={`${btn.primary} flex-[1.4]`}>
        {submitLabel}
      </button>
    </div>
  );
}

/** Log a completed service. With no vehicle given, asks which car first. */
export function LogServiceDialog({ vehicleId, onClose }: { vehicleId: string; onClose: () => void }) {
  const { vehicles, refreshAllData, tx, currencyPreference } = useAppState();
  const [carId, setCarId] = useState(vehicleId || vehicles[0]?.id || '');
  const car = vehicles.find((v) => v.id === carId);
  const [serviceType, setServiceType] = useState('Oil Change');
  const [custom, setCustom] = useState('');
  const [date, setDate] = useState(todayISO());
  const [mileage, setMileage] = useState(car ? String(car.currentMileage) : '');
  const [cost, setCost] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (vehicles.length === 0) {
    return (
      <Modal title={tx('Log a service', '登錄保養')} onClose={onClose} closeLabel={tx('Close', '關閉')}>
        <p className="text-gray-600">{tx('Add a car to your garage first.', '請先在車庫新增一輛車。')}</p>
      </Modal>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const name = serviceType === 'Other Repair' ? custom.trim() : serviceType;
    const costNum = Number(cost);
    const kmNum = Number(mileage);
    if (!carId || !name || !date || cost === '' || mileage === '') {
      setError(tx('Please fill in the service, date, odometer and cost.', '請填寫保養項目、日期、里程與費用。'));
      return;
    }
    if (isNaN(costNum) || costNum < 0 || isNaN(kmNum) || kmNum < 0) {
      setError(tx('Cost and odometer cannot be negative.', '費用與里程不得為負數。'));
      return;
    }
    setBusy(true);
    try {
      await logService(carId, { date, serviceType: name, cost: costNum, mileageAtService: kmNum, notes: notes.trim() });
      await refreshAllData();
      onClose();
    } catch (err: any) {
      setError(err?.message || tx('Could not save this service.', '無法儲存保養紀錄。'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={tx('Log a service', '登錄保養')} onClose={onClose} closeLabel={tx('Close', '關閉')}>
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBanner>{error}</ErrorBanner>}
        {!vehicleId && vehicles.length > 1 && (
          <Field label={tx('Car', '車輛')}>
            {(id) => (
              <select
                id={id}
                value={carId}
                onChange={(e) => {
                  setCarId(e.target.value);
                  const v = vehicles.find((x) => x.id === e.target.value);
                  if (v) setMileage(String(v.currentMileage));
                }}
                className={inputClass}
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.year} {v.make} {v.model}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <Field label={tx('Service', '保養項目')}>{(id) => <ServiceSelect id={id} value={serviceType} onChange={setServiceType} />}</Field>
        {serviceType === 'Other Repair' && (
          <Field label={tx('What was done?', '維修內容')}>
            {(id) => <input id={id} required value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={tx('e.g. Starter replacement', '例如：啟動馬達更換')} className={inputClass} />}
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label={tx('Date', '日期')}>{(id) => <input id={id} type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />}</Field>
          <Field label={tx('Odometer (km)', '里程 (km)')}>
            {(id) => <input id={id} type="number" inputMode="numeric" min="0" required value={mileage} onChange={(e) => setMileage(e.target.value)} className={inputClass} />}
          </Field>
        </div>
        <Field label={tx(`Cost (${currencyPreference})`, `費用 (${currencyPreference})`)}>
          {(id) => <input id={id} type="number" inputMode="decimal" step="0.01" min="0" required value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" className={inputClass} />}
        </Field>
        <Field label={tx('Notes (optional)', '備註（選填）')}>
          {(id) => (
            <textarea id={id} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={tx('e.g. 0W-16 synthetic oil', '例如：使用 0W-16 全合成機油')} className={`${inputClass} h-auto py-2.5`} />
          )}
        </Field>
        <p className="text-xs text-gray-500">{tx('The next reminder for this service is scheduled automatically.', '系統會自動排定此項目的下一次提醒。')}</p>
        <Actions onCancel={onClose} submitLabel={busy ? tx('Saving…', '儲存中…') : tx('Save service', '儲存保養')} busy={busy} />
      </form>
    </Modal>
  );
}

export function OdometerDialog({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const { refreshAllData, tx } = useAppState();
  const [value, setValue] = useState(String(vehicle.currentMileage));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const num = Number(value);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (value === '' || isNaN(num) || num < 0) {
      setError(tx('Odometer cannot be negative.', '里程不得為負數。'));
      return;
    }
    setBusy(true);
    try {
      await api.vehicles.updateMileage(vehicle.id, num);
      await refreshAllData();
      onClose();
    } catch (err: any) {
      setError(err?.message || tx('Could not update the odometer.', '無法更新里程。'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={tx('Update odometer', '更新里程')} onClose={onClose} closeLabel={tx('Close', '關閉')}>
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <p className="text-sm text-gray-600">
          {vehicle.year} {vehicle.make} {vehicle.model} · {tx('now', '目前')} <b className="text-gray-900">{formatKm(vehicle.currentMileage)}</b>
        </p>
        <Field label={tx('New reading (km)', '最新里程 (km)')}>
          {(id) => <input id={id} type="number" inputMode="numeric" min="0" required autoFocus value={value} onChange={(e) => setValue(e.target.value)} className={`${inputClass} text-lg font-semibold`} />}
        </Field>
        {value !== '' && num < vehicle.currentMileage && (
          <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-sm text-amber-900">
            {tx('This is lower than the current reading, so the odometer will go backwards.', '輸入值低於目前紀錄，里程將會倒退。')}
          </p>
        )}
        <Actions onCancel={onClose} submitLabel={busy ? tx('Saving…', '儲存中…') : tx('Save reading', '儲存里程')} busy={busy} />
      </form>
    </Modal>
  );
}

export function ReminderDialog({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const { refreshAllData, tx } = useAppState();
  const [serviceType, setServiceType] = useState('Oil Change');
  const [custom, setCustom] = useState('');
  const [kind, setKind] = useState<ReminderType>(ReminderType.MILEAGE);
  const [targetKm, setTargetKm] = useState(String(vehicle.currentMileage + 5000));
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const name = serviceType === 'Other Repair' ? custom.trim() : serviceType;
    if (!name) return setError(tx('Say which service to be reminded about.', '請指定提醒的保養項目。'));
    const payload: { serviceType: string; type: ReminderType; targetMileage?: number; targetDate?: string } = { serviceType: name, type: kind };
    if (kind === ReminderType.MILEAGE) {
      const n = Number(targetKm);
      if (!targetKm || isNaN(n) || n <= 0) return setError(tx('Enter the odometer reading to be reminded at.', '請輸入提醒的目標里程。'));
      payload.targetMileage = n;
    } else {
      if (!targetDate) return setError(tx('Pick a date.', '請選擇日期。'));
      payload.targetDate = targetDate;
    }
    setBusy(true);
    try {
      await api.reminders.create(vehicle.id, payload);
      await refreshAllData();
      onClose();
    } catch (err: any) {
      setError(err?.message || tx('Could not save the reminder.', '無法儲存提醒。'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={tx('Add reminder', '新增提醒')} onClose={onClose} closeLabel={tx('Close', '關閉')}>
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <Field label={tx('Service', '保養項目')}>{(id) => <ServiceSelect id={id} value={serviceType} onChange={setServiceType} />}</Field>
        {serviceType === 'Other Repair' && (
          <Field label={tx('Which service?', '保養內容')}>
            {(id) => <input id={id} required value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={tx('e.g. AC recharge', '例如：補冷媒')} className={inputClass} />}
          </Field>
        )}
        <div>
          <p className="text-sm font-semibold text-gray-700 mb-1.5">{tx('Remind me', '提醒方式')}</p>
          <Segmented
            label={tx('Remind me', '提醒方式')}
            value={kind}
            onChange={setKind}
            options={[
              { value: ReminderType.MILEAGE, label: tx('At a km reading', '依里程') },
              { value: ReminderType.DATE, label: tx('On a date', '依日期') },
            ]}
          />
        </div>
        {kind === ReminderType.MILEAGE ? (
          <Field label={tx('Odometer (km)', '目標里程 (km)')} hint={`${tx('Now', '目前')} ${formatKm(vehicle.currentMileage)}`}>
            {(id) => <input id={id} type="number" inputMode="numeric" min="1" required value={targetKm} onChange={(e) => setTargetKm(e.target.value)} className={inputClass} />}
          </Field>
        ) : (
          <Field label={tx('Date', '日期')}>{(id) => <input id={id} type="date" required min={todayISO()} value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClass} />}</Field>
        )}
        <Actions onCancel={onClose} submitLabel={busy ? tx('Saving…', '儲存中…') : tx('Add reminder', '新增提醒')} busy={busy} />
      </form>
    </Modal>
  );
}

export function VehicleDialog({ vehicle, onClose, onSaved }: { vehicle: Vehicle | null; onClose: () => void; onSaved?: (id: string) => void }) {
  const { refreshAllData, tx } = useAppState();
  const [make, setMake] = useState(vehicle?.make ?? '');
  const [model, setModel] = useState(vehicle?.model ?? '');
  const [year, setYear] = useState(String(vehicle?.year ?? new Date().getFullYear()));
  const [vin, setVin] = useState(vehicle?.vin ?? '');
  const [mileage, setMileage] = useState(vehicle ? String(vehicle.currentMileage) : '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const y = Number(year);
    const km = Number(mileage || 0);
    if (!make.trim() || !model.trim()) return setError(tx('Please enter the make and model.', '請輸入品牌與車型。'));
    if (isNaN(y) || y < 1920 || y > new Date().getFullYear() + 2) return setError(tx('Please enter a real model year.', '請輸入正確的年份。'));
    if (!vehicle && mileage === '') return setError(tx('Please enter the current odometer.', '請輸入目前里程。'));
    if (isNaN(km) || km < 0) return setError(tx('Odometer cannot be negative.', '里程不得為負數。'));
    setBusy(true);
    try {
      if (vehicle) {
        await api.vehicles.update(vehicle.id, { make, model, year: y, vin });
        await refreshAllData();
        onSaved?.(vehicle.id);
      } else {
        const created = await api.vehicles.create({ make, model, year: y, vin, currentMileage: km });
        await refreshAllData();
        onSaved?.(created.id);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || tx('Could not save this car.', '無法儲存車輛。'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={vehicle ? tx('Edit car', '編輯車輛') : tx('Add a car', '新增車輛')} onClose={onClose} closeLabel={tx('Close', '關閉')}>
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <div className="grid grid-cols-2 gap-3">
          <Field label={tx('Make', '品牌')}>{(id) => <input id={id} required value={make} onChange={(e) => setMake(e.target.value)} placeholder="Toyota" className={inputClass} />}</Field>
          <Field label={tx('Model', '車型')}>{(id) => <input id={id} required value={model} onChange={(e) => setModel(e.target.value)} placeholder="RAV4" className={inputClass} />}</Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tx('Year', '年份')}>
            {(id) => <input id={id} type="number" inputMode="numeric" required min="1920" max={new Date().getFullYear() + 2} value={year} onChange={(e) => setYear(e.target.value)} className={inputClass} />}
          </Field>
          <Field label={tx('Odometer (km)', '里程 (km)')} hint={vehicle ? tx('Change it with Update km', '請用「更新里程」修改') : undefined}>
            {(id) => <input id={id} type="number" inputMode="numeric" min="0" required={!vehicle} disabled={!!vehicle} value={mileage} onChange={(e) => setMileage(e.target.value)} className={inputClass} />}
          </Field>
        </div>
        <Field label={tx('VIN (optional)', '車身號碼 VIN（選填）')}>
          {(id) => <input id={id} value={vin} onChange={(e) => setVin(e.target.value)} maxLength={17} className={`${inputClass} uppercase`} />}
        </Field>
        <Actions onCancel={onClose} submitLabel={busy ? tx('Saving…', '儲存中…') : vehicle ? tx('Save changes', '儲存變更') : tx('Add car', '新增車輛')} busy={busy} />
      </form>
    </Modal>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}) {
  const { tx } = useAppState();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal title={title} onClose={onClose} closeLabel={tx('Close', '關閉')}>
      <div className="space-y-4">
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <p className="text-gray-700">{message}</p>
        <div className="flex gap-2">
          <button onClick={onClose} className={`${btn.secondary} flex-1`}>
            {tx('Cancel', '取消')}
          </button>
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                onClose();
              } catch (err: any) {
                setError(err?.message || tx('Something went wrong.', '發生錯誤。'));
              } finally {
                setBusy(false);
              }
            }}
            className={`${btn.danger} flex-1`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
