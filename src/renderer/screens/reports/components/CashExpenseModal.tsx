import moment from 'moment';
import { useState } from 'react';
import {
  useCreateCashExpenseMutation,
  useDeleteExpenseByQueryMutation,
  useGetExpensesListingQuery,
} from 'renderer/hooks/masterSlaveHooksSlices/cashExpense/cashExpense.api';
import { useAppDispatch, useAppSelector } from 'renderer/hooks/useRedux';
import { setCustomerLabel } from 'renderer/screens/customer/customer.slice';
import { ConvertDateTimeToUTC, DecoratedPrice } from 'utils/helper';
import { btnClose } from 'utils/icons';
import { STRINGS } from 'utils/language/en';

function CashExpenseModal({ onCloseModal }: { onCloseModal: () => void }) {
  const dispatch = useAppDispatch();
  const [formData, setformData] = useState({
    name: '',
    description: '',
    value: '',
  });
  const [shift, setShift] = useState(false);
  const [keyBoardType, setKeyBoardType] = useState('text');
  const [field, setField] = useState('name');
  const [create, setCreate] = useState(false);
  const [createExpenseAPI, { isLoading }] = useCreateCashExpenseMutation();
  const { data: expensesListing, isFetching } = useGetExpensesListingQuery({
    refetchOnMountOrArgChange: true,
  });
  const [deleteExpenseApi] = useDeleteExpenseByQueryMutation();
  const handleKeyBoardClick = (key: string) => {
    if (field !== 'value') {
      setformData({ ...formData, [field]: `${formData[field]}${key}` });
    } else {
      const value = `${formData.value}${key}`
        .replace(/[^0-9.]/g, '')
        .replace(/(\..*)\./g, '$1');
      if (formData.value.split('.')[1]?.length !== 2) {
        setformData({ ...formData, value: value });
      }
    }
  };

  const handleDelete = () => {
    setformData({ ...formData, [field]: formData[field].slice(0, -1) });
  };
  const createExpense = async () => {
    const response: any = await createExpenseAPI({
      ...formData,
      date: ConvertDateTimeToUTC(moment().format()),
    });
    if (response.data) {
      onCloseModal();
    }
  };
  const deleteExpense = async (id: any) => {
    const response = await deleteExpenseApi(id);
  };
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-fade">
      <div className="absolute bg-stone-100 p-4 rounded-lg h-[650px] w-[720px] overflow-auto">
        <div className="flex flex-col space-y-5 static">
          <div className="w-full text-center">
            <p className="font-medium uppercase">{STRINGS.cashExpenses}</p>
          </div>
          <div className="w-full flex justify-end">
            {!create ? (
              <div>
                <button
                  className="bg-primary px-4 py-2 text-white rounded-md"
                  onClick={() => {
                    setCreate(true);
                  }}
                >
                  Create New
                </button>
              </div>
            ) : (
              <div>
                {' '}
                <button
                  className="px-4 py-2 text-white rounded-md bg-gray-400"
                  onClick={() => {
                    setCreate(false);
                  }}
                >
                  Back
                </button>
              </div>
            )}
          </div>
          {create ? (
            <div className="py-2 flex flex-col text-center">
              <div className="flex">
                <label className="py-2 my-2 w-[20%] font-bold">
                  {STRINGS.name}
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => {
                    setformData({ ...formData, name: e.target.value });
                  }}
                  className="p-2 w-[50%] my-2"
                  onFocus={() => {
                    setKeyBoardType('text');
                    setField('name');
                  }}
                  placeholder="Enter Charges Name"
                ></input>
              </div>
              <div className="flex">
                <label className="py-2 my-2 w-[20%] font-bold">
                  {STRINGS.description}
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => {
                    setformData({ ...formData, description: e.target.value });
                  }}
                  onFocus={() => {
                    setKeyBoardType('text');
                    setField('description');
                  }}
                  className="p-2 w-[50%] my-2"
                  placeholder="Enter Charges Description"
                ></input>
              </div>
              <div className="flex">
                <label className="py-2 my-2 w-[20%] font-bold">
                  {STRINGS.amount}
                </label>
                <input
                  type="text"
                  value={formData.value}
                  onChange={(e: { target: { value: string } }) => {
                    const formattedAmount = e.target.value
                      .replace(/[^0-9.]/g, '')
                      .replace(/(\..*)\./g, '$1');
                    if (formattedAmount.split('.')[1]?.length > 2) {
                      setformData({
                        ...formData,
                        value: parseFloat(formattedAmount)
                          .toFixed(2)
                          .replace(/\d(?=(\d{3})+\.)/g, '$&,'),
                      });
                    } else {
                      setformData({ ...formData, value: formattedAmount });
                    }
                  }}
                  onFocus={() => {
                    setKeyBoardType('number');
                    setField('value');
                  }}
                  className="p-2 w-[50%]  my-2"
                  placeholder="Enter Charges Value"
                ></input>
              </div>
              <button
                // disabled={customerLabel === ''}
                className=" flex justify-end px-4 bg-primary max-w-[150px] mx-auto py-2 text-white rounded-md my-2"
                onClick={() => {
                  createExpense();
                }}
              >
                Create
              </button>
              {keyBoardType === 'text' ? (
                <div className="grid grid-cols-10 bg-gray-200">
                  {[
                    '1',
                    '2',
                    '3',
                    '4',
                    '5',
                    '6',
                    '7',
                    '8',
                    '9',
                    '0',
                    'A',
                    'B',
                    'C',
                    'D',
                    'E',
                    'F',
                    'G',
                    'H',
                    'I',
                    'J',
                    'Shift',
                    'K',
                    'L',
                    'M',
                    'N',
                    'O',
                    'P',
                    'Q',
                    'R',
                    'S',
                    'T',
                    'U',
                    'V',
                    'W',
                    'X',
                    'Y',
                    'Z',
                    '.',
                    '@',
                    '<-',
                  ].map((key) => (
                    <button
                      key={key}
                      type="button"
                      className={`bg-gray-300 py-2 rounded-md transition duration-300 m-1 text-2xl`}
                      onClick={() => {
                        if (key === '<-') {
                          handleDelete();
                        } else if (key === 'Shift') {
                          setShift(!shift);
                        } else {
                          handleKeyBoardClick(
                            String(!shift ? key.toLowerCase() : key),
                          );
                        }
                      }}
                    >
                      {!shift ? key.toLowerCase() : key}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 bg-gray-200">
                  {[7, 8, 9, 4, 5, 6, 1, 2, 3, 0, '.', '<-'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      className={`bg-gray-300 py-2 rounded transition duration-300 text-2xl m-1`}
                      onClick={() => {
                        if (key === '<-') {
                          handleDelete();
                        } else {
                          handleKeyBoardClick(String(key));
                        }
                      }}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              {expensesListing?.map((val: any) => {
                return (
                  <div className="border-2 border-solid border-gray-200 rounded-md p-2 m-2">
                    <div className="flex justify-between">
                      {' '}
                      <div className="font-bold">
                        <span className="font-normal">Name:</span>
                        {val.name}
                      </div>{' '}
                      <div>{DecoratedPrice(val.value)}</div>
                    </div>
                    <div className="flex justify-between">
                      <div>Description:{val.description}</div>
                      <button
                        className="bg-red-300 text-white px-4 py-1 rounded-sm"
                        onClick={() => {
                          deleteExpense(val.id);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div
          className="cursor-pointer hover:shadow-sm absolute top-3 right-2 w-[30px]"
          onClick={onCloseModal}
          aria-hidden
        >
          <img src={btnClose} alt="close-btn" />
        </div>
      </div>
    </div>
  );
}

export default CashExpenseModal;
