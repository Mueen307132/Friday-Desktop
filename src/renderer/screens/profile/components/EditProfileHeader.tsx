import { useNavigate } from 'react-router-dom';
import Button from 'renderer/components/Button';
import { angleBlack } from 'utils/icons';

function EditProfileHeader() {
  const navigate = useNavigate();

  const onBack = () => {
    navigate(-1);
  };

  return (
    <div className="flex justify-between items-center px-2 h-[9%] bg-primary-light border-b-2">
      <div className="flex gap-2 items-center">
        <div onClick={onBack} aria-hidden className="cursor-pointer">
          <img src={angleBlack} alt="arrow-back" />
        </div>
        <span className="text-lg font-semibold">Edit</span>
      </div>

      <div className="pr-4">
        {/* <Button label="Delete" onClick={} disabled={false} customClass="mx-3" /> */}
        <Button btnType="submit" label="Save" disabled={false} />
      </div>
    </div>
  );
}

export default EditProfileHeader;
