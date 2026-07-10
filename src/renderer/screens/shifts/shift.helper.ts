/* eslint-disable react-hooks/exhaustive-deps */
import moment from 'moment';
import { useMemo } from 'react';
import {
  ADD_SHIFTMANAGEMENT,
  ADD_UPDATE_SHIFTMANAGEMENT,
  IeventsMapper,
  IresourceMapper,
} from 'utils/types/Shifts';

export const useDayDeatils = (events: []) => {
  const eventsMapper: IeventsMapper[] = [];
  const resourceMapper: IresourceMapper[] = [];

  const { eventsData, sourcesData } = useMemo(() => {
    events?.forEach((items?: ADD_UPDATE_SHIFTMANAGEMENT) => {
      resourceMapper.push({
        resourceId: items?.employeeId as string,
        resourceTitle: items?.employeeName as string,
      });
      items?.shiftDetails?.map((shift: ADD_SHIFTMANAGEMENT, index: number) => {
        eventsMapper.push({
          isPrimary: !!shift?.roleId,
          isAdditional: !!shift?.additionalRoleId,
          employeeName: items?.employeeName,
          id: index++,
          title: `${shift?.role || shift?.additionalRole} 
          (${items?.employeeName})
          `,
          selectedDay: shift?.startDate,
          start: new Date(shift?.startDate as string),
          end: new Date(shift?.endDate as string),
          resourceId: items?.employeeId as string,
          color: shift?.color || '',
          child: !!eventsMapper?.some(
            (alreadyExists: IeventsMapper) =>
              items?.employeeId === alreadyExists?.resourceId,
          ),
        });
      });
    });

    return {
      eventsData: eventsMapper?.length ? eventsMapper : [],
      sourcesData: resourceMapper?.length ? resourceMapper : [],
    };
  }, [events, eventsMapper, resourceMapper]);
  return {
    eventsData,
    sourcesData,
  };
};

export const getMonthDateTime = (date: string) => {
  const splittedDates = date?.includes('T') ? date?.split('T') : date;
  const splittedTime = splittedDates ? splittedDates[1]?.split('Z')[0] : '';
  const derivedDate = date?.includes('T') ? splittedDates[0] : splittedDates;
  return {
    date: derivedDate === '0001-01-01' ? '' : derivedDate,
    time: splittedTime ?? '',
  };
};
const sortedDates = (list: []) => {
  if (list?.length) {
    return [...(list || [])]?.sort(
      (a: { startDate?: string }, b: { endDate?: string }) =>
        moment(getMonthDateTime(a?.startDate as string)?.date).valueOf() -
        moment(getMonthDateTime(b?.endDate as string)?.date).valueOf(),
    );
  }
  return [];
};
export const sortedEmployeeData = (rolesDetails: []) => {
  const copyList = rolesDetails?.length ? rolesDetails : [];

  const sortedByDate = [...(copyList || [])]?.map(
    (detail: {
      employeeName?: string;
      shiftDetails: { startDate: string; endDate: string }[];
    }) => ({
      ...detail,
      shiftDetails: [
        ...sortedDates(detail?.shiftDetails as []),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ]?.reduce((pre: any, cr: { startDate: string }) => {
        if (!pre[`${getMonthDateTime(cr?.startDate)?.date}`]) {
          pre[`${getMonthDateTime(cr?.startDate)?.date}`] = [cr];
        } else {
          pre[`${getMonthDateTime(cr?.startDate)?.date}`]?.push(cr);
          return pre;
        }
        return pre;
      }, {}),
    }),
  );
  return sortedByDate;
};
export const dateOrdinal = (start: number, end: number, dates?: string[]) => {
  const dateRanges = [...(dates || [])]?.map((date: string) => {
    const result = Number(date?.split('-')[2]);
    return result;
  });

  // this functuon return Ordinal Date .. eg: 1st,2nd,3rd, 4th,....
  const nth = (d: number) => {
    const dString = String(d);
    const last = +dString.slice(-2);
    if (last > 3 && last < 21) return 'th';
    switch (last % 10) {
      case 1:
        return 'st';
      case 2:
        return 'nd';
      case 3:
        return 'rd';
      default:
        return 'th';
    }
  };
  if (end) {
    const results = [...dateRanges]?.map((i) => `${i}${nth(Number(i))}`);
    return results;
  }
  return `${start}${nth(start)}`;
};

export const getAllDatesInBetween = (startDate: string, endDate: string) => {
  const startDt = moment(startDate);
  const endDt = moment(endDate).add(1, 'days');
  const date = [];

  for (let m = moment(startDt); m.isBefore(endDt); m.add(1, 'days')) {
    date.push(m.format('YYYY-MM-DD'));
  }
  return date;
};

export const getMonthDayNumber = (date: string) =>
  date?.split('T')[0]?.split('-')[2] || 0;
