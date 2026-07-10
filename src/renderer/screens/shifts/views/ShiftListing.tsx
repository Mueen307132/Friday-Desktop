/* eslint-disable react/no-array-index-key */
/* eslint-disable react/require-default-props */
import { useMemo } from 'react';
import { IGeneralListing } from 'utils/types/Shifts';
import { useAppSelector } from 'renderer/hooks/useRedux';
import WeekDaysHeader from '../components/WeekDaysHeader';
import ShiftUsers from '../components/ShiftUsers';
import ShiftDetailView from '../components/ShiftDetailView';
import BigCalendars from '../components/BigCalendar';
import ShiftTopBar from '../components/ShiftTopBar';
import {
  dateOrdinal,
  getAllDatesInBetween,
  getMonthDayNumber,
  sortedEmployeeData,
  useDayDeatils,
} from '../shift.helper';

function ShiftsListing({
  shiftList = [],
  Employee,
  dates = { start: '', end: '', filter: false },
}: IGeneralListing) {
  const { role } = useAppSelector((state) => state.shift);

  const selectedDates = useMemo(() => {
    const allDates = getAllDatesInBetween(
      dates?.start?.split('T')[0] as string,
      dates?.end?.split('T')[0] as string,
    );
    return allDates?.length === 8 ? allDates?.splice(0, 7) : allDates;
  }, [dates]);
  const selectedStartDate = getMonthDayNumber(dates?.start || '');
  const selectedEndDate = getMonthDayNumber(dates?.end || '');
  const ordinalDates = dateOrdinal(
    Number(selectedStartDate),
    Number(selectedEndDate),
    selectedDates,
  );
  const sortedByDate = useMemo(() => {
    return sortedEmployeeData([...(shiftList || [])] as []);
  }, [shiftList]);

  const { eventsData, sourcesData } = useDayDeatils(shiftList as []);

  const { selectedDay } = useMemo(() => {
    return { selectedDay: dates?.start };
  }, [dates?.start]);
  return (
    <div className="h-full overflow-hidden bg-white">
      <div className="grid grid-cols-9">
        <div className="col-span-9 bg-primary-light">
          <ShiftTopBar />
        </div>
        <div className="bottom  col-span-2">{Employee || null}</div>

        <div className="col-span-7 ">
          {Number(role) === 2 ? (
            <WeekDaysHeader
              ordinalDates={ordinalDates as string[]}
              currentDate={selectedDates}
            />
          ) : (
            <div className="mt-2 w-[100%] h-[70%] col-span-7 overflow-auto pr-2">
              <BigCalendars
                eventsData={eventsData as []}
                sourcesData={sourcesData as []}
                defaultDates={selectedDay}
              />
            </div>
          )}
        </div>
      </div>
      <div className="h-[80%] overflow-auto pr-2">
        {Number(role) === 2 ? (
          <div className=" grid w-full bg-gray-100">
            <div className="w-full ">
              {sortedByDate?.map((views: any, index: number) => (
                <div className="grid grid-cols-9 gap-4" key={index}>
                  {selectedDates?.map((dt: string, inds: number) => (
                    <>
                      {inds === 0 ? (
                        <div className="col-span-2">
                          <ShiftUsers
                            roleName={
                              inds === 0
                                ? `${sortedByDate[index]?.employeeName as any}`
                                : ''
                            }
                          />
                        </div>
                      ) : null}
                      <div className="">
                        {Object.hasOwn(views?.shiftDetails, dt) ? (
                          <div>
                            <ShiftDetailView
                              shiftDetails={views?.shiftDetails[dt]}
                            />
                          </div>
                        ) : (
                          <div className="bg-white my-2 h-[100px] rounded-md" />
                        )}
                      </div>
                    </>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default ShiftsListing;
