import OrderStatusSidebar from './components/OrderStatusSideBar';
import OrderStatusHeader from './components/OrderStatusHeader';
import OrderStatusTable from './components/OrderStatusTableContainer';

function OrderStatusScreen() {
  return (
    <div className="h-[100%]">
      <OrderStatusHeader />
      <div className="h-[92%] px-2 md:px-4 flex gap-2 md:gap-3">
        <div className="w-[16%] min-w-[72px] md:w-[20%] xl:w-[15%] flex-shrink-0">
          <OrderStatusSidebar />
        </div>
        <div className="flex-1 min-w-0">
          <OrderStatusTable />
        </div>
      </div>
    </div>
  );
}
export default OrderStatusScreen;
