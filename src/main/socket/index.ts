import { ORDER_PREPARATION_STATUS } from '../../utils/types';
import {
  updateOrderPreparationStatus,
  updateParkOrderPreparationStatus,
  updateProductPreparationStatus,
} from '../Database/Services/orderStatus.service';
import { fetchSingleOrder } from '../Database/Services/order.service';
import {
  BUMP_ALL,
  CANCEL_ORDERS,
  CLOSE_SHIFT,
  CONNECTION,
  EMIT_CART_TO_CDS,
  ON_NEW_ORDER,
  ON_ORDER_STATUS_UPDATE,
  REFRESH_KDS_ORDERS,
  ON_PARK_ORDER_STATUS_UPDATE,
  ORDER_COMPLETE,
  ORDER_COMPLETE_CDS,
  ORDER_EMIT_TO_KDS,
  SHIFT_CLOSED,
  UPDATE_CLIENT_CART,
  UPDATE_PROD_STATUS,
} from '../../utils/SocketEvents';
import { IStateCart } from 'renderer/screens/cart/types';

const socketEvents = (io: any) => {
  const clients: { id: string; type: 'internal' | 'external' }[] = [];

  io.sockets.on(CONNECTION, (client: any) => {
    client.join(client.id);
    clients.push({
      id: client.id,
      type: client.handshake.query?.type ?? 'external',
    });

    // ON NEW ORDER
    client.on(
      ON_NEW_ORDER,
      async ({ orderId, isParked }: { orderId: number; isParked: boolean }) => {
        const orderDetails = await fetchSingleOrder({ orderId: orderId });
        if (isParked) {
          io.emit(ORDER_EMIT_TO_KDS, { ...orderDetails, isParked: true });
        } else io.emit(ORDER_EMIT_TO_KDS, orderDetails);
      },
    );
    client.on(
      REFRESH_KDS_ORDERS,
      async (
        payload: {
          orderId?: number;
          isParked?: boolean;
          categoriesChanged?: number[];
        } = {},
      ) => {
        io.emit(REFRESH_KDS_ORDERS, payload);
      },
    );
    client.on(
      UPDATE_CLIENT_CART,
      async ({ cart, customer, enableLoyalty }: any) => {
        io.emit(EMIT_CART_TO_CDS, { cart, customer, enableLoyalty });
      },
    );

    client.on(SHIFT_CLOSED, async () => {
      io.emit(CLOSE_SHIFT);
    });
    client.on(CANCEL_ORDERS, async ({ orderIds }: any) => {
      io.emit(CANCEL_ORDERS, orderIds);
    });

    client.on(
      ORDER_COMPLETE,
      async ({
        paid,
        change,
        loyaltySaved,
      }: {
        paid: string;
        change: string;
        loyaltySaved: string;
      }) => {
        io.emit(ORDER_COMPLETE_CDS, { paid, change, loyaltySaved });
      },
    );
    // ON ORDER STATUS UPDATE
    client.on(
      ON_ORDER_STATUS_UPDATE,
      async ({ orderId, categories }: { orderId: number; categories: any }) => {
        await updateOrderPreparationStatus(
          orderId,
          categories,
          ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
          io,
        );
      },
    );
    client.on(
      BUMP_ALL,
      async ({
        orderIds,
        categories,
      }: {
        orderIds: number[];
        categories: any;
      }) => {
        orderIds.map(async (orderId: number) => {
          await updateOrderPreparationStatus(
            orderId,
            categories,
            ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
            io,
          );
        });
      },
    );
    client.on(
      ON_PARK_ORDER_STATUS_UPDATE,
      async ({ orderId, categories }: { orderId: number; categories: any }) => {
        await updateOrderPreparationStatus(
          orderId,
          categories,
          ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
          io,
        );
      },
    );
    client.on(
      UPDATE_PROD_STATUS,
      async ({
        orderId,
        productId,
        isParked,
      }: {
        orderId: number;
        productId: number;
        isParked: boolean;
      }) => {
        await updateProductPreparationStatus(
          orderId,
          productId,
          isParked,
          ORDER_PREPARATION_STATUS.READY_TO_COLLECT,
          io,
        );
      },
    );
    client.on('disconnect', () => {
      const clientsLength = clients.length;
      for (let i = 0; i < clientsLength; i += 1) {
        if (clients[i].id === client.id) {
          clients.splice(i, 1);
          break;
        }
      }
      console.warn(
        `- User ${client.id} disconnected (${client.handshake.address.address}). Total users: ${clients.length}`,
      );
    });
  });
};
export default socketEvents;
