/* eslint-disable react/require-default-props */
import moment from 'moment';
import React, { useMemo, useCallback } from 'react';
import { Calendar, Views, momentLocalizer } from 'react-big-calendar';
import 'react-big-calendar/lib/css/react-big-calendar.css';

type IeventsMapper = {
  selectedDay?: string;
  isPrimary?: boolean;
  isAdditional?: boolean;
  employeeName?: string;
  resourceTitle?: string;
  id: number;
  title: string;
  start: Date;
  end: Date;
  resourceId: string;
  color: string;
  child: boolean;
};

const localizer = momentLocalizer(moment);
const views = ['day'];

function BigCalendars({
  eventsData = [],
  sourcesData = [],
  defaultDates = '',
}: {
  eventsData?: [];
  sourcesData?: [];
  defaultDates?: string;
}) {
  const year = new Date(defaultDates)?.getFullYear();
  const month = Number(new Date(defaultDates)?.getMonth());
  const day = new Date(defaultDates)?.getDate();

  const { defaultDate } = useMemo(
    () => ({
      defaultDate: new Date(year, month, day),
    }),
    [year, month, day],
  );

  const { formats } = useMemo(
    () => ({
      formats: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-shadow
        eventDateRangeStartFormat: (date: string, localizer: any) =>
          localizer?.format(date, 'YYYY-MM-DD'),
      },
    }),
    [],
  );

  const eventPropGetter = useCallback(
    (event?: { color?: string; child?: boolean }) => {
      return {
        ...(event?.color && {
          style: {
            backgroundColor: `${event?.color}50`,
            minWidth: '130px',
            zIndex: '1',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          },
        }),
        ...(event?.color &&
          event?.child && {
            style: {
              backgroundColor: `${event?.color}50`,
              zIndex: '1',
              minWidth: '130px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            },
          }),
        ...(event?.child && {
          className: 'shift-day-view',
        }),
      };
    },
    [],
  );

  return (
    <div className="h-[600]">
      <Calendar
        defaultDate={defaultDate}
        defaultView={Views.DAY}
        events={eventsData?.map((items: IeventsMapper) => ({
          ...items,
          start: new Date(items?.start),
          end: new Date(items?.end),
        }))}
        localizer={localizer}
        resourceIdAccessor="resourceId"
        resources={sourcesData}
        resourceTitleAccessor="resourceTitle"
        step={15}
        views={views}
        date={defaultDates}
        startAccessor="start"
        endAccessor="end"
        eventPropGetter={eventPropGetter}
        dayLayoutAlgorithm="overlap"
        formats={formats}
        timeslots={4}
      />
    </div>
  );
}

export default BigCalendars;
