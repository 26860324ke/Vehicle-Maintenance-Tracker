import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { THEMES } from '../lib/theme';
import { ConfirmDialog } from './dialogs';
import { Logo, ProgressBar, Segmented } from './ui';

const INTERVALS: Array<{ en: string; zh: string; km: string; time: { en: string; zh: string } }> = [
  { en: 'Oil change', zh: '機油與油芯更換', km: '5,000 – 8,000 km', time: { en: '6 months', zh: '6 個月' } },
  { en: 'Tire rotation', zh: '輪胎對調', km: '8,000 – 13,000 km', time: { en: '6 months', zh: '6 個月' } },
  { en: 'Engine air filter', zh: '引擎空氣濾網', km: '25,000 – 50,000 km', time: { en: '1 year', zh: '1 年' } },
  { en: 'Cabin air filter', zh: '冷氣濾網', km: '20,000 – 25,000 km', time: { en: '1 year', zh: '1 年' } },
  { en: 'Brake fluid flush', zh: '煞車油更換', km: '30,000 – 70,000 km', time: { en: '2 years', zh: '2 年' } },
  { en: 'Transmission fluid', zh: '變速箱油', km: '50,000 – 100,000 km', time: { en: '3 years', zh: '3 年' } },
  { en: 'Coolant flush', zh: '冷卻液更換', km: '50,000 – 80,000 km', time: { en: '3 years', zh: '3 年' } },
  { en: 'Spark plugs', zh: '火星塞', km: '100,000 – 160,000 km', time: { en: '5 years', zh: '5 年' } },
];

export default function SettingsScreen() {
  const { user, themePreference, setThemePreference, languagePreference, setLanguagePreference, currencyPreference, setCurrencyPreference, logout, tx } = useAppState();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const zh = languagePreference === 'zh-TW';
  const current = THEMES.find((t) => t.id === themePreference) || THEMES[0];

  const row = 'flex flex-wrap justify-between items-center gap-3 py-4';

  return (
    <div className="flex flex-col gap-6 max-w-[880px] w-full mx-auto">
      <h1 className="font-display text-[30px] sm:text-4xl font-extrabold tracking-tight">{tx('Settings', '設定')}</h1>

      <section className="bg-white rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span aria-hidden="true" className="h-12 w-12 shrink-0 rounded-full bg-brand-soft text-brand font-display text-xl font-extrabold inline-flex items-center justify-center">
            {(user?.name || user?.email || '?').trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="font-semibold truncate">{user?.name || tx('Your account', '您的帳號')}</p>
            <p className="text-sm text-gray-600 truncate">{user?.email}</p>
          </div>
        </div>
        <button onClick={() => setConfirmSignOut(true)} className="h-10 px-4 rounded-xl border border-gray-300 bg-white text-sm font-semibold hover:bg-gray-50 cursor-pointer">
          {tx('Sign out', '登出')}
        </button>
      </section>

      <section className="bg-white rounded-3xl p-5 sm:p-6 flex flex-wrap gap-7">
        <div className="flex-[3_1_320px] min-w-0 flex flex-col gap-4">
          <div>
            <h2 className="font-display text-xl font-extrabold">{tx('Theme colour', '主題顏色')}</h2>
            <p className="text-sm text-gray-600 mt-1">
              {tx('Changes buttons, highlights, progress bars and the app icon. Things that are due always stay orange.', '會變更按鈕、標示、進度條與 App 圖示。到期項目一律維持橘色。')}
            </p>
          </div>
          <div role="radiogroup" aria-label={tx('Theme colour', '主題顏色')} className="grid grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-y-3 gap-x-2">
            {THEMES.map((t) => {
              const selected = t.id === themePreference;
              return (
                <button
                  key={t.id}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setThemePreference(t.id)}
                  className="flex flex-col items-center gap-1.5 text-xs font-semibold text-gray-700 cursor-pointer py-1 rounded-xl focus-visible:outline-2 focus-visible:outline-gray-900"
                >
                  <span
                    className="h-12 w-12 rounded-full inline-flex items-center justify-center transition"
                    style={{ background: t.hex, boxShadow: selected ? `0 0 0 3px #fff, 0 0 0 5px ${t.hex}` : 'none' }}
                  >
                    {selected && <Check className="h-5 w-5 text-white" strokeWidth={3} aria-hidden="true" />}
                  </span>
                  {zh ? t.name['zh-TW'] : t.name.en}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-[2_1_240px] min-w-0 bg-gray-50 rounded-2xl p-5 flex flex-col gap-4">
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-gray-600">{tx('Preview', '預覽')}</p>
          <div className="flex items-center gap-4">
            <Logo size={72} />
            <div>
              <p className="font-display text-xl font-extrabold">DriveCare</p>
              <p className="text-sm text-gray-600">{tx(`${current.name.en} theme`, `${current.name['zh-TW']}主題`)}</p>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-gray-700">{tx('Next: Oil change', '下一項：機油更換')}</span>
              <span className="text-gray-600">{tx('in 3,550 km', '還有 3,550 km')}</span>
            </div>
            <ProgressBar value={0.56} />
          </div>
          <div className="flex gap-2">
            <span className="h-9 px-3.5 rounded-lg bg-brand text-white text-sm font-semibold inline-flex items-center">{tx('Button', '按鈕')}</span>
            <span className="h-9 px-3.5 rounded-lg bg-brand-soft text-brand text-sm font-bold inline-flex items-center">{tx('Selected', '已選取')}</span>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-3xl px-5 sm:px-6 py-1 divide-y divide-gray-100">
        <div className={row}>
          <div>
            <p className="font-semibold">{tx('Language', '語言')}</p>
            <p className="text-sm text-gray-600">{tx('App text', '介面文字')}</p>
          </div>
          <Segmented
            label={tx('Language', '語言')}
            value={languagePreference}
            onChange={setLanguagePreference}
            options={[
              { value: 'en', label: 'English' },
              { value: 'zh-TW', label: '繁體中文' },
            ]}
          />
        </div>
        <div className={row}>
          <div>
            <p className="font-semibold">{tx('Currency', '幣別')}</p>
            <p className="text-sm text-gray-600">{tx('Used for service costs', '用於保養費用')}</p>
          </div>
          <Segmented
            label={tx('Currency', '幣別')}
            value={currencyPreference}
            onChange={setCurrencyPreference}
            options={[
              { value: 'CAD', label: 'CAD $' },
              { value: 'TWD', label: 'TWD NT$' },
            ]}
          />
        </div>
      </section>

      <section className="bg-white rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-xl font-extrabold">{tx('Service interval guide', '保養週期參考')}</h2>
        <p className="text-sm text-gray-600 mt-1 mb-3">{tx('Typical intervals; check your owner’s manual for your car.', '一般建議週期，實際請依車主手冊為準。')}</p>
        <ul className="divide-y divide-gray-100">
          {INTERVALS.map((i) => (
            <li key={i.en} className="py-2.5 flex flex-wrap justify-between gap-x-4 text-sm">
              <span className="font-semibold">{zh ? i.zh : i.en}</span>
              <span className="text-gray-600 tabular-nums">
                {i.km} {tx('or', '或')} {zh ? i.time.zh : i.time.en}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {confirmSignOut && (
        <ConfirmDialog
          title={tx('Sign out?', '要登出嗎？')}
          message={tx('Your cars and services stay saved in your account. Sign in again any time to see them.', '您的車輛與保養紀錄會保存在帳號中，隨時重新登入即可查看。')}
          confirmLabel={tx('Sign out', '登出')}
          onConfirm={logout}
          onClose={() => setConfirmSignOut(false)}
        />
      )}
    </div>
  );
}
