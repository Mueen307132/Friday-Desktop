/* eslint-disable react/require-default-props */
/* eslint-disable no-undef */
import moment from 'moment';
import { useRef } from 'react';
import { DecoratedPrice } from 'utils/helper';

export const TABLE_DATA_TYPE = {
  text: 'text',
  currency: 'currency',
  date: 'date',
  orderType: 'text',
  component: 'component',
  time: 'time',
};

export type TableProps = {
  config: {
    name: string;
    key: string;
    width?: string;
    customCss?: string;
    type: (typeof TABLE_DATA_TYPE)[keyof typeof TABLE_DATA_TYPE];
    renderer?: ({ row }: any) => JSX.Element;
  }[];
  data: any[];
  loading?: boolean;
  ActionComponent?: ({ row }: any) => JSX.Element;
  selectionRequired?: boolean;
  onRowSelection?: (selection: number[]) => void;
  selection?: number[];
};

function TableData(
  type: (typeof TABLE_DATA_TYPE)[keyof typeof TABLE_DATA_TYPE],
  value: string,
  ActionComponent: () => JSX.Element,
) {
  switch (type) {
    case 'currency':
      return DecoratedPrice(value);
    case 'date':
      return moment(value).format('DD-MM-YYYY');
    case 'time':
      return moment(value).format('LT');
    case 'component':
      if (ActionComponent) {
        return <ActionComponent />;
      }
      break;
    default:
      return value;
  }
}

function Table({
  config,
  data,
  ActionComponent = () => <div />,
  loading,
  selectionRequired,
  onRowSelection,
  selection = [],
}: TableProps) {
  const ref = useRef<HTMLInputElement>(null);

  const onSelectSingleRow = (id: number) => {
    if (onRowSelection) {
      const indexOfRow = selection.indexOf(id);
      if (indexOfRow === -1) {
        onRowSelection([...selection, id]);
      } else {
        const rowCopy = [...selection];
        rowCopy.splice(indexOfRow, 1);
        onRowSelection(rowCopy);
      }
    }
  };

  const onChangeAll = () => {
    if (onRowSelection) {
      if (ref.current !== null && ref.current.checked) {
        const allRows = data.map((row) => row.id);
        onRowSelection(allRows);
      } else {
        onRowSelection([]);
      }
    }
  };

  return (
    <div className="overflow-y-scroll w-full h-full min-h-[20vh]">
      <table className="w-full table-fixed">
        <thead>
          <tr className="sticky top-0 bg-primary-light w-full">
            {selectionRequired && (
              <th className="w-[28px] md:w-[30px] px-2 md:px-4" key="checkbox">
                {/* <label htmlFor="vehicle1"> I have a bike</label> */}
                <input
                  ref={ref}
                  type="checkbox"
                  id="checkAll"
                  name="checkAll"
                  checked={
                    data.length !== 0 && selection.length === data.length
                  }
                  onChange={onChangeAll}
                  className="w-4 h-4 text-primary border-gray-300 rounded-lg"
                />
              </th>
            )}

            {config.map((header, index) => (
              <th
                key={header.name}
                className={`text-xs xl:text-sm ${header.width ? `w-[${header.width}]` : ''} font-bold text-left ${header.customCss} py-1.5 md:py-2 ${index === 0 ? 'px-2 md:px-4' : 'px-1'}`}
              >
                {header.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr className="bg-gray-light items-center" key={`${row.id}`}>
              {selectionRequired && (
                <td className="border-b px-2 md:px-4">
                  {/* <label htmlFor="vehicle1"> I have a bike</label> */}
                  <input
                    id="default-checkbox"
                    type="checkbox"
                    checked={selection.includes(row.id)}
                    className="w-4 h-4 text-primary border-gray-300 rounded-lg"
                    onChange={() => onSelectSingleRow(row.id)}
                  />
                </td>
              )}
              {config.map((col, index) => (
                <td
                  className={`border-b px-1 ${index === 0 ? 'px-2 md:px-4' : ''} text-xs xl:text-sm ${col.customCss}`}
                  key={`${row.id}-${col.name}`}
                >
                  {col.renderer
                    ? col.renderer(row)
                    : TableData(
                        col?.type ? col.type : TABLE_DATA_TYPE.text,
                        row[col.key],
                        () => <ActionComponent row={row} />,
                      )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && (
        <div className="text-center py-8">
          <span className="text-gray-dark">NO DATA</span>
        </div>
      )}

      {loading ? (
        <div className="py-2 flex justify-center items-center">
          <svg
            aria-hidden="true"
            className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-dark fill-primary"
            viewBox="0 0 100 101"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
              fill="currentColor"
            />
            <path
              d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
              fill="currentFill"
            />
          </svg>
          <span className="sr-only">Loading...</span>
        </div>
      ) : (
        <div />
      )}
    </div>
  );
}

export default Table;
