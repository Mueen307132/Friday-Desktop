import { useState } from 'react';
import HistoryHeader from './components/HistoryHeader';
import HistoryOrderDetails from './components/HistoryOrderDetails';
import HistorySidebar from './components/HistorySidebar';

function History() {
  const [toggleRefetch, setRefetch] = useState(false);
  const [searchString, setSearchString] = useState('');
  return (
    <div className="h-full">
      <HistoryHeader
        setToggleRefetch={() => {
          setRefetch(!toggleRefetch);
        }}
        onSearch={(value) => {
          setSearchString(value);
        }}
      />
      <div className="h-[92%] w-full flex">
        <div className="w-[30%]">
          <HistorySidebar
            toggleRefetch={toggleRefetch}
            searchString={searchString}
          />
        </div>
        <div className="w-[70%]">
          <HistoryOrderDetails
            toggleRefetch={toggleRefetch}
            refetchSidebar={() => setRefetch((prev) => !prev)}
          />
        </div>
      </div>
    </div>
  );
}

export default History;
