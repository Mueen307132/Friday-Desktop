import { ReactNode, useEffect, useState } from 'react';
import SearchInput from '../SearchInput';
import HeaderContainer from '../HeaderContainer';

type TabsWithSearchBarType = {
  tabs: string[];
  onSelectTab: (_value: string) => void;
  current: string;
  searchRequied?: boolean;
  refreshButton?: boolean;
  onRefresh?: () => void;
  onSearch?: (value: string) => void;
  extraContent?: ReactNode;
};

function TabsWithSearchBar({
  tabs,
  onSelectTab,
  current,
  searchRequied = true,
  refreshButton = false,
  onSearch,
  onRefresh,
  extraContent,
}: TabsWithSearchBarType) {
  const [currentTab, setTab] = useState('');
  const [loading, setLoading] = useState(false); // loader state

  useEffect(() => {
    if (tabs.length > 0) {
      setTab(current);
    }
  }, [tabs, current]);

  const onTabSelection = (tabToSet: string) => {
    setTab(tabToSet);
    onSelectTab(tabToSet);
  };

  const handleRefresh = () => {
    setLoading(true);
    onRefresh?.(); // optional chaining in case it's undefined
    setTimeout(() => {
      setLoading(false);
    }, 1500); // 1.5 seconds animation
  };

  return (
    <HeaderContainer>
      <div className="flex items-center gap-8">
        {tabs.map((tab) => (
          <div
            key={tab}
            className={`cursor-pointer hover:color-gray hover:text-primary py-1 rounded-md ${
              currentTab === tab ? 'bg-primary px-2' : ''
            }`}
            onClick={() => onTabSelection(tab)}
            aria-hidden="true"
          >
            <span
              className={`text-lg font-semibold w-max ${
                currentTab === tab ? 'text-white' : ''
              }`}
            >
              {tab}
            </span>
          </div>
        ))}
      </div>

      {searchRequied ? (
        <div className="w-[20%] min-w-[200px]">
          <SearchInput onChangeValue={(value) => onSearch?.(value)} />
        </div>
      ) : (
        <div />
      )}

      {extraContent ? extraContent : <div />}

      {refreshButton ? (
        <div
          className="bg-primary p-3 rounded-md mr-4 cursor-pointer"
          onClick={handleRefresh}
        >
          {loading ? (
            <svg
              aria-hidden="true"
              role="status"
              className="w-6 h-6 animate-spin text-white"
              viewBox="0 0 100 101"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M100 50.5908C100 78.2051 77.6142 100.591 
                50 100.591C22.3858 100.591 0 78.2051 
                0 50.5908C0 22.9766 22.3858 0.59082 
                50 0.59082C77.6142 0.59082 100 22.9766 
                100 50.5908ZM9.08144 50.5908C9.08144 
                73.1895 27.4013 91.5094 50 91.5094C72.5987 
                91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 
                27.9921 72.5987 9.67226 50 9.67226C27.4013 
                9.67226 9.08144 27.9921 9.08144 50.5908Z"
                fill="currentColor"
              />
              <path
                d="M93.9676 39.0409C96.393 38.4038 
                97.8624 35.9116 97.0079 33.5536C95.2932 
                28.8227 92.871 24.3692 89.8167 20.348C85.8452 
                15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 
                4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 
                0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 
                1.69328 37.813 4.19778 38.4501 6.62326C39.0873 
                9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 
                9.54855 51.7191 9.52689 55.5402 10.0491C60.864 
                10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 
                17.9648 79.3347 21.5619 82.5849 25.841C84.9175 
                28.9121 86.7993 32.2913 88.1811 35.8758C89.083 
                38.2158 91.5421 39.6781 93.9676 39.0409Z"
                fill="currentColor"
              />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2.5"
              stroke="currentColor"
              className="w-6 h-6 text-white"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
              />
            </svg>
          )}
        </div>
      ) : (
        <div />
      )}
    </HeaderContainer>
  );
}

export default TabsWithSearchBar;
