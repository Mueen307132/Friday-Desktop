import { createSlice } from '@reduxjs/toolkit';
// import { fetchEmployeeAttendanceListing } from '@friday//Services/employee.service';
import { employeeApi } from './employee.api';

type EmployeeType = {
  userId: string;
  company_id: string;
  name: string;
  email: string;
  pin_number: number;
  store_id: number;
  disable: boolean;
  role: string;
};

export interface IStateEmployee {
  employeeList: EmployeeType[];
  selectedEmployee: string;
  employeeEdited: boolean;
  employeesAttendace: any;
}

const initialState: IStateEmployee = {
  employeeList: [],
  selectedEmployee: '',
  employeeEdited: false,
  employeesAttendace: [],
};



const employeeSlice = createSlice({
  name: 'employeeReducer',
  initialState,
  reducers: {
    setEmployeeId: (state: IStateEmployee, action) => {
      state.selectedEmployee = action.payload;
    },
    setEmployeesList: (state: IStateEmployee, action) => {
      state.employeeList = action.payload;
    },
    setEmployeeEditMode: (state: IStateEmployee, action) => {
      state.employeeEdited = action.payload;
    },
    setEmployeesAttendaceList: (state: IStateEmployee, action) => {
      state.employeesAttendace = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(
      employeeApi.endpoints.fetchEmployees.matchFulfilled,
      (state, action) => {
        const { page } = action.payload.arg;
        state.employeeList =
          page === 1
            ? action.payload.response.items
            : [...state.employeeList, ...action.payload.response.items];
      },
    );
  },
});

export const {
  setEmployeeId,
  setEmployeesList,
  setEmployeesAttendaceList,
  setEmployeeEditMode,
} = employeeSlice.actions;
export const employeeReducer = employeeSlice.reducer;
