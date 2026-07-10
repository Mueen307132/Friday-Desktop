/* eslint-disable react/require-default-props */
// import ArrowUp from '@fridayfood/shared/components/Svgs/ArrowUp';
// import { useDispatch } from 'react-redux';
import moment from 'moment';
// import { weekDays } from './utils';
// import { setActiveRoleTab, setSelectedDay } from '../../shiftmanagement.slice';
const weekDays = [
  {
    dayName: 'Sunday',
    date: '',
    time: '',
  },
  {
    dayName: 'Monday',
    date: '',
    time: '',
  },
  {
    dayName: 'Tuesday',
    date: '',
    time: '',
  },
  {
    dayName: 'Wednesday',
    date: '',
    time: '',
  },
  {
    dayName: 'Thursday',
    date: '',
    time: '',
  },
  {
    dayName: 'Friday',
    date: '',
    time: '',
  },
  {
    dayName: 'Saturday',
    date: '',
    time: '',
  },
];
function WeekDaysHeader({
  currentDate = [],
  ordinalDates,
}: {
  ordinalDates: string[];
  currentDate?: string[];
}) {
  // const dispatch = useDispatch();
  return (
    <div className="flex justify-between flex-row  ">
      {weekDays?.map(
        (
          items: { dayName: string; date?: string; time: string },
          index: number,
        ) => (
          <div
            key={index}
            className="w-full py-4 pl-8 mr-2 my-1 bg-primary-light"
            role="button"
            // onClick={() => {
            //   dispatch(setActiveRoleTab(1));
            //   dispatch(setSelectedDay(currentDate[index]));
            // }}
          >
            <div>
              <p className="custom-p-14 grey-color shift-header-title font-bold">
                {items?.dayName}
              </p>
              <p className="custom-p-14 grey-color shift-header-date">
                {ordinalDates?.length
                  ? `${ordinalDates[index]} ${moment(currentDate[index]).format(
                      'MMM',
                    )}`
                  : items?.date}
              </p>
            </div>
            <div>
              <div className="mt-3 d-flex justify-content-between align-items-center">
                <p className="grey-color shift-header-time">{items?.time}</p>
                {/* <ArrowUp /> */}
              </div>
            </div>
          </div>
        ),
      )}
    </div>
  );
}

export default WeekDaysHeader;
