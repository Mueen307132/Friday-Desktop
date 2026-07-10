import { createSlice } from '@reduxjs/toolkit';

export interface IStateHistory {
  orderId: number;
  refresh: boolean;
}

const initialState: IStateHistory = {
  orderId: 0,
  refresh: false,
};

const historySlice = createSlice({
  name: 'historyReducer',
  initialState,
  reducers: {
    setActiveOrder: (state: IStateHistory, action) => {
      state.orderId = action.payload;
    },
    setRefresh: (state: IStateHistory, action) => {
      state.refresh = action.payload;
    },
  },
});

export const { setActiveOrder, setRefresh } = historySlice.actions;
export const historyReducer = historySlice.reducer;
