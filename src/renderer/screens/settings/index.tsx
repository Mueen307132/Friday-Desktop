import { useEffect, useState } from 'react';
import HeaderContainer from 'renderer/components/HeaderContainer';
import { useAppSelector } from 'renderer/hooks/useRedux';
import { STRINGS } from 'utils/language/en';
import SettingsListSidebar from './components/SettingsSide';
import SettingsDetails from './views/SettingDetails';

function Settings() {
  const [activeTab, setActiveTab] = useState(1);
  const { internalSetting } = useAppSelector((state) => state.store);
  useEffect(() => {
    window.app.setIntoStorage({
      key: 'internalSettings',
      value: JSON.stringify(internalSetting),
    });
  }, [internalSetting]);
  return (
    <div className="h-full overflow-auto">
      <HeaderContainer>
        <span className="text-xl font-semibold">{STRINGS.setting}</span>
      </HeaderContainer>
      <div className="flex h-[92%]">
        <div className="w-[20%] h-full border border-l-2 border-gray bg">
          <SettingsListSidebar
            setActiveTab={setActiveTab}
            activeTab={activeTab}
          />
        </div>
        <div
          className={`w-[80%] bg-'white' bg-[#CDCFD1] bg-opacity-30 h-[100%] overflow-auto`}
        >
          <SettingsDetails setActiveTab={setActiveTab} activeTab={activeTab} />
        </div>
      </div>
    </div>
  );
}

export default Settings;
