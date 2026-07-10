import TabsWithSearchBar from 'renderer/components/TabsWithSearch';
import NotificationListSidebar from './components/NotificationListSideBar';
import NotificationDetails from './components/OrderFullDetail';

function Notifications() {
  const tabs = ['All', 'Take Away', 'Delivery', 'Dine-In', 'Pickup'];
  return (
    <div className="h-full">
      <TabsWithSearchBar onSelectTab={() => {}} tabs={tabs} current="All" />
      <div className="flex h-[92%]">
        <div className="w-[25%] h-full border border-l-2 border-gray">
          <NotificationListSidebar />
        </div>
        <div className="w-[75%]">
          <NotificationDetails />
        </div>
      </div>
    </div>
  );
}

export default Notifications;
