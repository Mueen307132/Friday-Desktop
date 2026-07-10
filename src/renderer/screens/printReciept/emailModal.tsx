import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

function EmailModal({
  onCloseModal,
  onChangeValue,
  emailValue,
}: {
  onCloseModal: (isConfirmed?: boolean) => void;
  onChangeValue: (email: string) => void;
  emailValue: string;
}) {
  const { virtualkeyBoard } = useAppSelector(
    (state) => state.store.internalSetting,
  );

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg h-[450px] w-[420px]">
        <div className="flex flex-col space-y-5 static">
          <div className="w-full text-center">
            <p className="font-medium uppercase">Email</p>
          </div>
          <div className="py-2 flex flex-col text-center justify-between h-[320px]">
            <input
              type="text"
              value={emailValue}
              onClick={async () => {
                if (virtualkeyBoard) {
                  await window.app.enableKeyboard();
                }
              }}
              onChange={(e) => {
                onChangeValue(e.target.value);
              }}
              className="p-2"
              placeholder="Enter Customer Email"
            ></input>
            <button
              disabled={emailValue === ''}
              className="px-4 bg-primary max-w-[150px] mx-auto py-2 text-white rounded-md"
              onClick={() => {
                onCloseModal(true);
              }}
            >
              {STRINGS.confirm}
            </button>
          </div>
        </div>
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-2 w-[30px]"
          onClick={() => onCloseModal(false)}
          aria-hidden
        >
          <img src={btnClose} alt="close-btn" />
        </div>
      </div>
    </div>
  );
}

export default EmailModal;
