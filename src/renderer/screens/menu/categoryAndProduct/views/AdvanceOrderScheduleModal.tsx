import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import {
  setCategory,
  setAdvancedOrderFlow,
  setAdvancedOrderScheduledAtUtc,
} from 'renderer/screens/menu/menu.slice';
import {
  setCustomDeliveryCharges,
  setOrderSourceId,
  setOrderSourceType,
  setOrderType,
  setPickupTime,
} from 'renderer/screens/cart/cart.slice';
import { ORDER_SOURCE_TYPE } from 'renderer/screens/cart/constant';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { ORDER_TYPE } from 'utils/types';
import { delivery, takeaway } from 'utils/icons';
import moment from 'moment';

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Minute tabs requested in 5-minute intervals. */
const MINUTE_TABS = Array.from({ length: 12 }, (_, i) => i * 5);

function ceilMomentToFiveMinutes(m: moment.Moment): moment.Moment {
  const out = m.clone().seconds(0).milliseconds(0);
  const rem = out.minute() % 5;
  if (rem !== 0) out.add(5 - rem, 'minutes');
  return out;
}

function getMinSelectableMoment(): moment.Moment {
  // Minimum 45-minute lead time from now
  return ceilMomentToFiveMinutes(moment().add(45, 'minutes'));
}

function isSlotValid(dateStr: string, hour: number, minute: number): boolean {
  const slot = moment(
    `${dateStr} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    'YYYY-MM-DD HH:mm',
  );
  const min = getMinSelectableMoment();
  return !slot.isBefore(min);
}

function clampSelectionToRange(
  dateStr: string,
  timeStr: string,
): { date: string; time: string } {
  let m = moment(`${dateStr} ${timeStr}`, 'YYYY-MM-DD HH:mm');
  const min = getMinSelectableMoment();
  if (m.isBefore(min)) m = min.clone();
  return { date: m.format('YYYY-MM-DD'), time: m.format('HH:mm') };
}

/** Default: today (when possible) and time = next 5-minute mark at least 45 min ahead. */
function getInitialScheduleSelection(): { date: string; time: string } {
  const min = getMinSelectableMoment();
  const todayStr = moment().format('YYYY-MM-DD');
  let candidate = ceilMomentToFiveMinutes(moment().add(45, 'minutes'));
  if (candidate.isBefore(min)) candidate = min.clone();

  if (candidate.format('YYYY-MM-DD') === todayStr) {
    return {
      date: candidate.format('YYYY-MM-DD'),
      time: candidate.format('HH:mm'),
    };
  }

  const lastSlotToday = moment(`${todayStr} 23:55`, 'YYYY-MM-DD HH:mm');
  if (!lastSlotToday.isBefore(min)) {
    return { date: todayStr, time: '23:55' };
  }

  return {
    date: candidate.format('YYYY-MM-DD'),
    time: candidate.format('HH:mm'),
  };
}

const ORDER_OPTIONS: {
  type: (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE];
  label: string;
  icon: string;
}[] = [
  { type: ORDER_TYPE.Delivery, label: STRINGS.delivery, icon: delivery },
  { type: ORDER_TYPE.Collection, label: STRINGS.pickup, icon: takeaway },
];

type AdvanceOrderScheduleModalProps = {
  onClose: () => void;
};

function AdvanceOrderScheduleModal({
  onClose,
}: AdvanceOrderScheduleModalProps) {
  const dispatch = useAppDispatch();
  const priceExclusiveTax = useAppSelector(
    (s) => s.store.store?.config?.priceExclusiveTax ?? false,
  );
  const storeTaxes = useAppSelector((s) => s.store.taxes);
  const { firstName, lastName } = useAppSelector((s) => s.customer.customer);
  const customerDisplayName = useMemo(() => {
    const parts = [firstName, lastName].filter(
      (p) => typeof p === 'string' && p.trim().length > 0,
    );
    return parts.join(' ').trim();
  }, [firstName, lastName]);
  // Tick every 30 s so disabled-state (past times) stays current without user interaction
  const [nowTick, setNowTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setNowTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  const [seed] = useState(() => getInitialScheduleSelection());
  const [visibleMonth, setVisibleMonth] = useState(() =>
    moment(seed.date, 'YYYY-MM-DD').startOf('month'),
  );
  const [date, setDate] = useState(seed.date);
  const [time, setTime] = useState(seed.time);

  // Auto-advance selection forward if it has drifted into the past
  useEffect(() => {
    const [h, m] = time.split(':').map(Number);
    if (!isSlotValid(date, h, m)) {
      const clamped = clampSelectionToRange(date, time);
      setDate(clamped.date);
      setTime(clamped.time);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowTick]);
  const [selectedType, setSelectedType] = useState<
    (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE]
  >(ORDER_TYPE.Delivery);

  const combinedMoment = useMemo(
    () => moment(`${date} ${time}`, 'YYYY-MM-DD HH:mm'),
    [date, time],
  );
  const hour24 = combinedMoment.hour();
  const minuteVal = combinedMoment.minute();
  const selectedDateMoment = useMemo(() => moment(date, 'YYYY-MM-DD'), [date]);

  const calendarCells = useMemo(() => {
    const monthStart = visibleMonth.clone().startOf('month');
    const gridStart = monthStart.clone().startOf('week');
    return Array.from({ length: 42 }).map((_, idx) => {
      const day = gridStart.clone().add(idx, 'day');
      return {
        key: day.format('YYYY-MM-DD'),
        day,
        inMonth: day.month() === visibleMonth.month(),
      };
    });
  }, [visibleMonth]);

  const setHourAndMinute = (hour24: number, minute: number) => {
    const h = Math.min(23, Math.max(0, hour24));
    const m = MINUTE_TABS.includes(minute)
      ? minute
      : MINUTE_TABS.reduce(
          (prev, cur) =>
            Math.abs(cur - minute) < Math.abs(prev - minute) ? cur : prev,
          0,
        );
    const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const next = clampSelectionToRange(date, timeStr);
    setDate(next.date);
    setTime(next.time);
  };

  const pickCalendarDay = (dayKey: string) => {
    const next = clampSelectionToRange(dayKey, time);
    setDate(next.date);
    setTime(next.time);
  };

  const isSelectionValid = useMemo(
    () => isSlotValid(date, hour24, minuteVal),
    // nowTick forces re-evaluation when time advances so stale valid selections get disabled
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [date, hour24, minuteVal, nowTick],
  );

  // True when visibleMonth is the earliest allowed month (current month — can't go back further)
  const isAtMinMonth = visibleMonth.isSameOrBefore(moment(), 'month');

  const isDayDisabled = (day: moment.Moment) => day.isBefore(moment(), 'day');

  const isHourDisabled = (hour: number) =>
    !MINUTE_TABS.some((min) => isSlotValid(date, hour, min));

  const isMinuteDisabled = (min: number) => !isSlotValid(date, hour24, min);

  const handleConfirm = () => {
    if (!isSlotValid(date, hour24, minuteVal)) return;

    const pickupTimeStr = combinedMoment.format('MMM D h:mm a');
    dispatch(setAdvancedOrderScheduledAtUtc(combinedMoment.toISOString()));

    if (selectedType !== ORDER_TYPE.Delivery) {
      dispatch(
        setCustomDeliveryCharges({
          charges: 0,
          storeTaxes: storeTaxes ?? [],
          exclusiveTax: priceExclusiveTax,
        }),
      );
      dispatch(setOrderSourceId({ id: 0, name: '' }));
      dispatch(setOrderSourceType(ORDER_SOURCE_TYPE.POS));
    } else {
      dispatch(
        setCustomDeliveryCharges({
          charges: 3.99,
          storeTaxes: storeTaxes ?? [],
          exclusiveTax: priceExclusiveTax,
        }),
      );
    }

    dispatch(setCategory({ id: 0, name: '' }));

    dispatch(setOrderType(selectedType));
    dispatch(setPickupTime(pickupTimeStr));
    dispatch(setAdvancedOrderFlow({ active: true, quickKind: 'order' }));
    onClose();
    if (selectedType === ORDER_TYPE.Delivery) {
      window.dispatchEvent(new Event('friday:openDeliveryAddressModal'));
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 p-2 sm:p-3">
      <div className="flex h-[calc(100vh-40px)] w-full max-w-[100vw] flex-col overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-gray-300 sm:h-[calc(100vh-50px)]">
        {/* Header: title | date & time | close — no scroll */}
        <div className="flex shrink-0 items-center gap-2 border-b border-gray-200 bg-gray-50 px-2 py-2 sm:gap-4 sm:px-4 sm:py-2.5">
          <div className="min-w-0 max-w-[38%] sm:max-w-[32%]">
            <h2 className="truncate text-sm font-bold uppercase tracking-wide text-gray-900 sm:text-base">
              Advance order
            </h2>
            {customerDisplayName ? (
              <p
                className="truncate text-xs font-semibold leading-tight text-gray-600 sm:text-sm"
                title={customerDisplayName}
              >
                {customerDisplayName}
              </p>
            ) : null}
          </div>
          <div className="min-w-0 flex-1 text-center text-gray-800">
            <p className="break-words px-0.5 text-[11px] font-semibold leading-snug text-gray-700 sm:text-sm md:text-base">
              {combinedMoment.format('dddd, MMMM D, YYYY')}
            </p>
            <p className="text-xl font-extrabold tabular-nums text-primary sm:text-2xl md:text-3xl">
              {combinedMoment.format('hh:mm A')}
            </p>
          </div>
          <button
            type="button"
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-200 p-0 text-gray-700 shadow-sm transition-colors hover:bg-gray-300 active:scale-[0.98] sm:h-12 sm:w-12"
            onClick={() => {
              dispatch(setAdvancedOrderFlow({ active: false }));
              onClose();
            }}
            aria-label="Close"
          >
            <img
              src={btnClose}
              alt=""
              className="h-full w-full object-contain"
            />
          </button>
        </div>

        {/* Main: 50% calendar | 50% controls — overflow hidden, no scroll */}
        <div className="flex min-h-0 flex-1 flex-row overflow-hidden px-2 pb-2 pt-2 sm:px-3 sm:pb-3 sm:pt-3">
          {/* Calendar — 50% width */}
          <div className="flex h-full min-h-0 w-1/2 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-300 bg-white p-1.5 shadow-sm sm:p-2">
            <div className="mb-1 flex shrink-0 items-center justify-between gap-1">
              <button
                type="button"
                disabled={isAtMinMonth}
                className={`flex h-8 min-w-[36px] items-center justify-center rounded-lg border-2 text-lg font-bold shadow-md transition-colors active:scale-95 sm:h-9 sm:min-w-[40px] sm:text-xl ${
                  isAtMinMonth
                    ? 'cursor-not-allowed border-slate-300 bg-slate-200 text-slate-400 opacity-50'
                    : 'border-indigo-400 bg-indigo-500 text-white hover:bg-indigo-400 hover:shadow-indigo-400/50'
                }`}
                onClick={() =>
                  !isAtMinMonth &&
                  setVisibleMonth((prev) => prev.clone().subtract(1, 'month'))
                }
              >
                {'<'}
              </button>
              <div className="min-w-0 truncate text-center text-xs font-extrabold text-violet-800 sm:text-sm">
                {visibleMonth.format('MMMM YYYY')}
              </div>
              <button
                type="button"
                className="flex h-8 min-w-[36px] items-center justify-center rounded-lg border-2 border-indigo-400 bg-indigo-500 text-lg font-bold text-white shadow-md transition-colors hover:bg-indigo-400 hover:shadow-indigo-400/50 active:scale-95 sm:h-9 sm:min-w-[40px] sm:text-xl"
                onClick={() =>
                  setVisibleMonth((prev) => prev.clone().add(1, 'month'))
                }
              >
                {'>'}
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="grid shrink-0 grid-cols-7 gap-0.5 pb-0.5">
                {WEEK_DAYS.map((day) => (
                  <div
                    key={day}
                    className="py-0 text-center text-[7px] font-bold uppercase leading-tight text-gray-600 sm:text-[8px]"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-[repeat(6,minmax(0,1fr))] gap-0.5 overflow-hidden">
                {calendarCells.map(({ key, day, inMonth }) => {
                  const isSelected = day.isSame(selectedDateMoment, 'day');
                  const disabled = isDayDisabled(day);
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        !disabled && pickCalendarDay(day.format('YYYY-MM-DD'))
                      }
                      className={`flex min-h-0 w-full min-w-0 items-center justify-center rounded-lg border-2 text-[10px] font-bold leading-none shadow-sm transition-colors sm:text-xs ${
                        disabled
                          ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-300 opacity-50'
                          : isSelected
                            ? 'border-primary bg-primary text-white shadow-sm'
                            : inMonth
                              ? 'border-cyan-300 bg-cyan-100 text-cyan-950 hover:bg-cyan-200 hover:border-cyan-400'
                              : 'border-slate-200 bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      {day.date()}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 50%: hours | minutes (side by side), order below — no scroll */}
          <div className="ml-2 flex h-full min-h-0 w-1/2 min-w-0 flex-col overflow-hidden rounded-xl border border-gray-300 bg-white p-1.5 shadow-sm sm:ml-3 sm:p-2">
            <div className="flex min-h-0 flex-1 flex-row gap-1.5 overflow-hidden sm:gap-2">
              {/* Hours: 2 cols × 12 rows — fills height */}
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <div className="mb-0.5 shrink-0 text-[10px] font-bold text-sky-700 sm:text-xs">
                  Hours
                </div>
                <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[repeat(8,minmax(0,1fr))] gap-0.5 overflow-hidden sm:gap-1">
                  {Array.from({ length: 24 }, (_, i) => {
                    const active = hour24 === i;
                    const disabled = isHourDisabled(i);
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          !disabled && setHourAndMinute(i, minuteVal)
                        }
                        className={`flex min-h-0 min-w-0 items-center justify-center rounded-lg border-2 text-[11px] font-bold shadow-sm transition-colors sm:text-sm ${
                          disabled
                            ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-300 opacity-50'
                            : active
                              ? 'border-primary bg-primary text-white shadow-sm'
                              : 'border-sky-200 bg-sky-100 text-sky-950 hover:bg-sky-200 hover:border-sky-400 active:scale-[0.98]'
                        }`}
                      >
                        {String(i).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Minutes: 2 cols × 6 rows */}
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <div className="mb-0.5 shrink-0 text-[10px] font-bold text-amber-700 sm:text-xs">
                  Min (5)
                </div>
                <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-[repeat(6,minmax(0,1fr))] gap-0.5 overflow-hidden sm:gap-1">
                  {MINUTE_TABS.map((m) => {
                    const active = minuteVal === m;
                    const disabled = isMinuteDisabled(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        disabled={disabled}
                        onClick={() => !disabled && setHourAndMinute(hour24, m)}
                        className={`flex min-h-0 min-w-0 items-center justify-center rounded-lg border-2 text-xs font-bold shadow-sm transition-colors sm:text-sm ${
                          disabled
                            ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-300 opacity-50'
                            : active
                              ? 'border-primary bg-primary text-white shadow-sm'
                              : 'border-amber-200 bg-amber-100 text-amber-950 hover:bg-amber-200 hover:border-amber-400 active:scale-[0.98]'
                        }`}
                      >
                        {String(m).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 shrink-0 border-t border-gray-200 pt-1.5">
                  <div className="mb-1 text-[10px] font-bold text-gray-700 sm:text-xs">
                    Order type
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                    {ORDER_OPTIONS.map(({ type, label, icon }) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setSelectedType(type);
                        }}
                        className={`flex min-h-[44px] items-center gap-2 rounded-xl border-2 p-2 text-left text-sm font-bold shadow-md transition-colors sm:min-h-[52px] sm:gap-3 sm:p-3 sm:text-base ${
                          selectedType === type
                            ? 'border-primary bg-primary text-white shadow-sm'
                            : type === ORDER_TYPE.Delivery
                              ? 'border-emerald-300 bg-emerald-100 text-emerald-900 hover:bg-emerald-200 hover:border-emerald-500'
                              : 'border-orange-300 bg-orange-100 text-orange-900 hover:bg-orange-200 hover:border-orange-500'
                        }`}
                      >
                        <img
                          src={icon}
                          alt=""
                          className={`h-8 w-8 shrink-0 sm:h-9 sm:w-9 ${
                            selectedType === type ? 'brightness-0 invert' : ''
                          }`}
                        />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer row — full width */}
        <div className="shrink-0 border-t border-gray-200 bg-gray-50 px-2 py-2 sm:px-4 sm:py-3">
          <button
            type="button"
            disabled={!isSelectionValid}
            className="w-full min-h-[56px] rounded-xl border border-primary bg-primary py-3 text-lg font-extrabold text-white shadow-sm transition-all hover:bg-primary-dark active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[64px] sm:text-xl"
            onClick={handleConfirm}
          >
            Continue
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default AdvanceOrderScheduleModal;
