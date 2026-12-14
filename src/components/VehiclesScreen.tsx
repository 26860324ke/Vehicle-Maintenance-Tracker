import React, { useMemo, useState } from 'react';
import { Gauge, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { api } from '../lib/api';
import { activeReminderInfos } from '../lib/service';
import { Vehicle } from '../types';
import VehicleCard, { nextFor } from './VehicleCard';
import { ConfirmDialog, OdometerDialog, VehicleDialog } from './dialogs';
import { btn } from './ui';

export default function VehiclesScreen() {
  const { vehicles, allLogs, allReminders, languagePreference, refreshAllData, navigateTo, tx } = useAppState();
  const [editing, setEditing] = useState<Vehicle | null | 'new'>(null);
  const [odometerFor, setOdometerFor] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState<Vehicle | null>(null);
  const infos = useMemo(() => activeReminderInfos(vehicles, allReminders, allLogs, languagePreference), [vehicles, allReminders, allLogs, languagePreference]);

  const action = 'flex-1 h-11 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-end gap-3">
        <div>
          <h1 className="font-display text-[30px] sm:text-4xl font-extrabold tracking-tight">{tx('Garage', '車庫')}</h1>
          <p className="text-sm text-gray-600 mt-0.5">{tx('Your cars, their odometers and what is next.', '您的車輛、里程與下一項保養。')}</p>
        </div>
        <button onClick={() => setEditing('new')} className={btn.primary}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {tx('Add car', '新增車輛')}
        </button>
      </div>

      {vehicles.length === 0 ? (
        <section className="bg-white rounded-3xl p-8 text-center">
          <p className="text-gray-600">{tx('No cars yet. Add one to start tracking.', '尚未新增車輛。新增一輛開始追蹤吧。')}</p>
        </section>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-4">
          {vehicles.map((v) => (
            <React.Fragment key={v.id}>
            <VehicleCard
              vehicle={v}
              next={nextFor(v.id, infos)}
              footer={
                <div className="flex border-t border-gray-100 divide-x divide-gray-100 rounded-b-2xl overflow-hidden">
                  <button onClick={() => setOdometerFor(v)} className={action}>
                    <Gauge className="h-4 w-4" aria-hidden="true" />
                    {tx('Update km', '更新里程')}
                  </button>
                  <button onClick={() => setEditing(v)} className={action}>
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    {tx('Edit', '編輯')}
                  </button>
                  <button onClick={() => setDeleting(v)} className={`${action} !text-red-700 hover:!bg-red-50`}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {tx('Delete', '刪除')}
                  </button>
                </div>
              }
            />
            </React.Fragment>
          ))}
        </div>
      )}

      {editing && (
        <VehicleDialog
          vehicle={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(id) => editing === 'new' && navigateTo('vehicle-detail', id)}
        />
      )}
      {odometerFor && <OdometerDialog vehicle={odometerFor} onClose={() => setOdometerFor(null)} />}
      {deleting && (
        <ConfirmDialog
          title={tx('Delete this car?', '刪除這輛車？')}
          message={tx(
            `${deleting.year} ${deleting.make} ${deleting.model} and all its services and reminders will be removed from this device. This can't be undone.`,
            `${deleting.year} ${deleting.make} ${deleting.model} 及其所有保養紀錄與提醒將從此裝置移除，且無法復原。`,
          )}
          confirmLabel={tx('Delete car', '刪除車輛')}
          onConfirm={async () => {
            await api.vehicles.delete(deleting.id);
            await refreshAllData();
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
