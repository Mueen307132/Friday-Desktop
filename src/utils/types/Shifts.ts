export type IeventsMapper = {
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

export type IresourceMapper = { resourceId: string; resourceTitle: string };
export type ADD_SHIFTMANAGEMENT = {
  selectedDay?: string;
  isPrimary?: boolean;
  isAdditional?: boolean;
  Day?: string;
  role?: string;
  additionalRole?: string;
  closeModal?: boolean;
  shiftId?: number;
  employeeId?: string;
  employeeName?: string;
  EmployeeId?: string;
  name?: string;
  roleId?: string;
  additionalRoleIdName?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  notes?: string;
  color?: string;

  additionalname?: string;
  additionalRoleId?: string;
  additionalstartDate?: string;
  additionalendDate?: string;
  additionalstartTime?: string;
  additionalendTime?: string;
  additionalnotes?: string;
  additionalcolor?: string;
};

export type ADD_UPDATE_SHIFTMANAGEMENT = {
  selectedDay?: string;
  Day?: string;
  role?: string;
  additionalRole?: string;
  closeModal?: boolean;
  shiftId?: number;
  employeeId?: string;
  employeeName?: string;
  EmployeeId?: string;
  id?: string;
  name?: string;
  roleId?: string;
  additionalRoleIdName?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  notes?: string;
  color?: string;
  shiftDetails?: ADD_SHIFTMANAGEMENT[];
  shiftDetail?: ADD_SHIFTMANAGEMENT[];

  additionalname?: string;
  additionalRoleId?: string;
  additionalstartDate?: string;
  additionalendDate?: string;
  additionalstartTime?: string;
  additionalendTime?: string;
  additionalnotes?: string;
  additionalcolor?: string;
};

export type SHIFTMANAGEMENT_DETAILS = {
  selectedDay?: string;
  isPrimary?: boolean;
  isAdditional?: boolean;
  Day?: string;
  role?: string;
  additionalRole?: string;
  closeModal?: boolean;
  shiftId?: number;
  employeeId?: string;
  employeeName?: string;
  EmployeeId?: string;
  name?: string;
  roleId?: string;
  additionalRoleIdName?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  notes?: string;
  color?: string;
  shiftDetails?: ADD_SHIFTMANAGEMENT[];
  shiftDetail?: ADD_SHIFTMANAGEMENT[];

  id?: string;

  additionalname?: string;
  additionalRoleId?: string;
  additionalstartDate?: string;
  additionalendDate?: string;
  additionalstartTime?: string;
  additionalendTime?: string;
  additionalnotes?: string;
  additionalcolor?: string;
};
export interface IGeneralListing {
  dates: {
    start?: string;
    end?: string;
    filter?: boolean;
  };
  Employee: any;
  shiftList?: object[];
  activeRole?: number;
}
