import { getInitails } from 'renderer/screens/profile/profile.helper';
import { string } from 'yup';

function ShiftUsers({ roleName = '' }: { roleName?: string }) {
  return (
    <div className=" h-[100%] border-r-4 border-gray-400" aria-hidden>
      <div className="flex my-2 py-2 px-4 items-center  bg-white cursor-pointer h-[90%] ">
        <div>
          <span className="h-[60px] w-[60px] rounded-[30px] bg-gray text-black flex justify-center items-center">
            {getInitails(roleName)}
          </span>
        </div>
        <div className="flex flex-col px-2">
          <span className="font-semibold">{roleName}</span>
        </div>
      </div>
    </div>
  );
}

export default ShiftUsers;

ShiftUsers.defaultProps = { roleName: string };
