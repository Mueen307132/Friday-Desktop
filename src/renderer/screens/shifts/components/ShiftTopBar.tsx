import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { ChangeEvent } from 'react';
import moment from 'moment';
import { setRole, setSelectedDate } from '../shift.slice';

function ShiftTopBar() {
  const { selectedDate, role } = useAppSelector((state) => state.shift);
  const dispatch = useAppDispatch();
  return (
    <div className="grid grid-cols-9">
      <div className=" align-items-center bg-white col-span-2 " />

      <div className="w-full p-4 ">
        <button
          type="button"
          onClick={() => {
            dispatch(setRole(1));
          }}
          className={`${role === 1 ? 'bg-blue-400 hover:bg-blue-400 text-white' : 'bg-white text-blue-400'} font-semibold py-2 px-4 border border-blue-400  rounded-l w-[50%]`}
        >
          Day
        </button>
        <button
          type="button"
          onClick={() => {
            dispatch(setRole(2));
          }}
          className={`${role === 2 ? 'bg-blue-400 hover:bg-blue-400 text-white' : 'bg-white text-blue-400'} font-semibold py-2 px-4 border border-blue-400 rounded-r w-[50%]`}
        >
          Week
        </button>
      </div>

      <div className="col-span-2  p-4 mx-auto">
        <input
          type="date"
          value={moment(selectedDate).format('YYYY-MM-DD')}
          className="border-2 border-gray-300 rounded-md px-4 py-1 text-primary font-bold"
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            dispatch(setSelectedDate(e.target.value));
          }}
        />
      </div>
    </div>
  );
}

export default ShiftTopBar;
