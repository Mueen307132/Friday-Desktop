import { STRINGS } from 'utils/language/en';

function SplitBillingButtons({
  onCancel,
  onAccept,
  forItems,
}: {
  onCancel: any;
  onAccept: any;
  forItems?: boolean;
}) {
  return (
    <div
      className={` ${forItems ? 'w-full ml-[15%]' : 'w-[50%] mx-auto'} pt-6 flex justify-center text-white gap-3`}
    >
      <button
        className="bg-gray-400 py-2 px-6 font-bold rounded-md"
        onClick={onCancel}
      >
        {STRINGS.cancel}
      </button>
      <button
        className="bg-blue-600 py-2 px-6 font-bold rounded-md"
        onClick={onAccept}
      >
        {STRINGS.confirm}
      </button>
    </div>
  );
}

export default SplitBillingButtons;
