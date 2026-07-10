import { useEffect, useState } from 'react';
import Button from 'renderer/components/Button';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';
import { setNotes, updateProductNotes } from '../cart.slice';
import { GetVariantText } from 'utils/helper';

function NotesModal({
  onCloseModal,
  product,
  products,
  onSaveNote,
}: {
  onCloseModal: () => void;
  product?: any;
  products?: any[];
  onSaveNote?: (note: string) => void;
}) {
  const [note, setNote] = useState('');
  const currentNotes = useAppSelector((state) => state.cart.notes);
  const dispatch = useAppDispatch();
  const {
    config: { priceExclusiveTax },
  } = useAppSelector((state) => state.store.store);
  const { virtualkeyBoard } = useAppSelector(
    (state) => state.store.internalSetting,
  );

  const noteTargets = products?.length ? products : product ? [product] : [];

  useEffect(() => {
    if (noteTargets.length > 0) {
      const existingNotes = noteTargets
        .map((p) => String(p?.notes ?? '').trim())
        .filter(Boolean);
      const allSame =
        existingNotes.length > 0 &&
        existingNotes.every((n) => n === existingNotes[0]);
      setNote(allSame ? existingNotes[0] : noteTargets[0]?.notes ?? '');
    } else {
      setNote(currentNotes);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onNotesChange = (e: any) => {
    setNote(e.target.value);
  };

  const onDone = () => {
    if (onSaveNote) {
      onSaveNote(note);
    } else if (noteTargets.length === 0) {
      dispatch(setNotes(note));
    } else {
      noteTargets.forEach((target) => {
        dispatch(
          updateProductNotes({
            internalId: target.internalId,
            notes: note,
            exclusiveTax: priceExclusiveTax,
          }),
        );
      });
    }
    onCloseModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fade">
      <div className=" bg-stone-100 p-4 rounded-lg w-[400px]">
        <div className="flex flex-col space-y-5">
          <div className="flex w-full justify-between">
            <div className="w-[30px]" />
            <p className="font-medium uppercase">{STRINGS.notes}</p>
            <div
              className="cursor-pointer hover:shadow-sm w-[30px]"
              onClick={onCloseModal}
              aria-hidden
            >
              <img src={btnClose} alt="close-btn" />
            </div>
          </div>
          <div>
            {' '}
            <span className="font-medium text-sm line-clamp-2">
              {product?.name}
            </span>
            <span className="font-medium text-xs text-gray-dark py-0">
              {GetVariantText(product?.variant)}
            </span>
          </div>
          <textarea
            rows={8}
            onClick={() => {
              if (virtualkeyBoard) {
                window.app.enableKeyboard();
              }
            }}
            className="border border-2 border-gray-300 p-3 rounded w-full placeholder-gray-dark focus:outline-none focus-visible:outline-none"
            onChange={onNotesChange}
            value={note}
            placeholder="Add Notes"
          />
          <Button label={STRINGS.done} onClick={onDone} />
        </div>
      </div>
    </div>
  );
}

export default NotesModal;
