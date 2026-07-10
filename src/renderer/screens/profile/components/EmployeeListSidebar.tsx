import { useEffect, useState } from 'react';
import { Employee } from 'utils/types';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { getInitails } from '../profile.helper';
import { setEmployeeEditMode, setEmployeeId } from '../employee.slice';
import { useFetchAllEmployeesQuery } from 'renderer/hooks/masterSlaveHooksSlices/employee/employee.api';
import SearchInput from 'renderer/components/SearchInput';

function EmployeeListSidebar() {
  const dispatch = useAppDispatch();
  const selected = useAppSelector((state) => state.employee.selectedEmployee);

  const [search, setSearch] = useState('');

  const { data: allEmployees, isSuccess } = useFetchAllEmployeesQuery(
    {
      pageIndex: 1,
      pageSize: 1000,
      SearchKeyword: search,
    },
    { refetchOnMountOrArgChange: true },
  );

  useEffect(() => {
    if (isSuccess) {
      if (allEmployees?.groupedData?.length > 0) {
        dispatch(setEmployeeId(allEmployees?.groupedData[0]?.data[0]?.id));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuccess, allEmployees]);

  const onSelectEmployee = (employeeId: string) => {
    dispatch(setEmployeeEditMode(false));
    dispatch(setEmployeeId(employeeId));
  };

  return (
    <div className="h-full overflow-auto">
      <SearchInput
        onChangeValue={(sers: any) => {
          setSearch(sers);
        }}
      />
      {allEmployees?.groupedData?.map(
        (employeeList: { label: string; data: Employee[] }) => {
          return (
            <div className="flex flex-col" key={employeeList.label}>
              <span className="py-1 px-2 font-semibold text-lg bg-gray">
                {employeeList.label}
              </span>
              <div className="divide-y divide-gray-light">
                {employeeList.data.map((employee: Employee) => {
                  return (
                    <div
                      key={employee?.id}
                      className={`flex gap-2 py-2 px-4 items-center ${selected === employee.id ? 'bg-primary text-white' : 'bg-white'} cursor-pointer`}
                      onClick={() => onSelectEmployee(employee.id)}
                      aria-hidden
                    >
                      <div>
                        <span className="h-[60px] w-[60px] rounded-[30px] bg-gray text-black flex justify-center items-center">
                          {getInitails(employee?.name)}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold">{employee.name}</span>
                        <p className="text-sm font-light">{employee.email}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      )}
    </div>
  );
}

export default EmployeeListSidebar;
