import { useAppSelector } from 'renderer/hooks/useRedux';
import EmployeeListSidebar from '../components/EmployeeListSidebar';
import Account from './Account';
import EditProfile from './EditProfile';

function TeamView() {
  const isEdited = useAppSelector((state) => state.employee.employeeEdited);

  return (
    <div className="flex h-full">
      <div className="w-[25%] h-full border border-l-2 border-gray">
        <EmployeeListSidebar />
      </div>
      <div
        className={`w-[75%] bg-${!isEdited && 'white'} h-full overflow-auto`}
      >
        {isEdited ? <EditProfile asComponent /> : <Account asComponent />}
      </div>
    </div>
  );
}

export default TeamView;
