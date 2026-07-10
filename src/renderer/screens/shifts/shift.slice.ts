import { createSlice } from '@reduxjs/toolkit';
import moment from 'moment';

type ShiftState = {
  selectedDate: string;
  role: number;
};

const initialState: ShiftState = {
  selectedDate: moment(new Date()).format(),
  role: 2,
};

const shiftSlice = createSlice({
  name: 'employeeReducer',
  initialState,
  reducers: {
    setRole: (state: ShiftState, action) => {
      state.role = action.payload;
    },
    setSelectedDate: (state: ShiftState, action) => {
      state.selectedDate = action.payload;
    },
    setData: (state: ShiftState, action) => {
      state.selectedDate = action.payload.selectedDate;
      state.role = action.payload.role;
    },
  },
});

export const { setRole, setData, setSelectedDate } = shiftSlice.actions;
export const shiftReducer = shiftSlice.reducer;
