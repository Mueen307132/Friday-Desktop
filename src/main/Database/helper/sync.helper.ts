import moment from 'moment';
import { SYNC_ORDER } from '../../../utils/types';
import { DecodeJwt } from '../../../utils/helper';

import {
  syncLogsListing,
  syncLogsStatusUpdate,
  syncOrders,
  syncRefundOrders,
  syncStatusUpdate,
} from '../Services/sync.service';

import {
  fetchEmployeeAttendanceListing,
  syncEmployeeAttendaceUpdate,
} from '../Services/employee.service';
import { store } from '../../events/storageEvents';

import { getStorageData } from '../../../shared/serverHelpers';
import {
  getOrderCustomersWithoutRecord,
  updateCustomerRecordId,
} from '../Services/customer.service';
import axiosInstance from './axios';

export const syncOrdersMethod = async ({
  type,
  isRefunded,
}: {
  isRefunded: boolean;
  type: string;
}) => {
  const token = store.get('token');

  if (token) {
    const accessToken = JSON.parse(token)?.access_token;
    const { tenantid } = DecodeJwt(accessToken);
    const storeStr = store.get('store-config');
    const STORE_CONFIGURATION = JSON.parse(storeStr);

    const orderResponse = isRefunded
      ? await syncRefundOrders()
      : await syncOrders(token);

    const { orders, orderIds } = orderResponse;

    if (orders?.length > 0 && type === 'all') {
      const orderPayload: SYNC_ORDER = {
        tenantId: tenantid,
        terminalId: STORE_CONFIGURATION?.terminals?.id,
        buildNumber: '1',
        shifts: [],
        customers: [],
        orders,
        macaddress: '',
        apiKey: `${STORE_CONFIGURATION?.id}`,
      };
      //changeHere
      const apiUrl =
        // 'https://synchub.secure.fposclients.com/api/app/order/enqueue-pos-order';
        'https://synchub.preprod.fridaypos.com/api/app/order/enqueue-pos-order';

      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      };

      try {
        await axiosInstance.post(apiUrl, orderPayload, { headers });

        await syncStatusUpdate(orderIds);
        await store.set('syncTime', moment());

        return true;
      } catch (error) {
        console.error('Error fetching data:', error);
        throw error;
      }
    } else if (orders?.length > 0 && type === 'single') {
      //changeHere
      const apiUrl =
        // 'https://synchub.secure.fposclients.com/api/app/order/enqueue-pos-order';
        'https://synchub.preprod.fridaypos.com/api/app/order/enqueue-pos-order';

      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      };

      await Promise.all(
        orders.map(async (order) => {
          const orderPayload: SYNC_ORDER = {
            tenantId: tenantid,
            terminalId: STORE_CONFIGURATION?.terminals?.id,
            buildNumber: '1',
            shifts: [],
            customers: [],
            orders: [order],
            macaddress: '',
            apiKey: `${STORE_CONFIGURATION?.id}`,
          };

          await axiosInstance.post(apiUrl, orderPayload, { headers });

          await syncStatusUpdate([order.POSOrderId || order?.id]);
        }),
      );

      await store.set('syncTime', moment());

      return true;
    } else {
      await store.set('syncTime', moment());
    }
  }
};

export const syncAttendanceMethod = async () => {
  const token = store.get('token');
  if (token) {
    const accessToken = JSON.parse(token)?.access_token;
    const attendance = await fetchEmployeeAttendanceListing();
    if (attendance?.length > 0) {
      const attendancePayload = attendance?.map((item: any) => {
        const clockInTime = moment.utc(`${item?.date} ${item?.clockIn}`);
        const clockOutTime = moment.utc(`${item?.date} ${item?.clockOut}`);

        const duration = moment.duration(clockOutTime.diff(clockInTime));
        return {
          clockIn: clockInTime.format(),
          clockOut: clockOutTime.format(),
          employeeId: item.employeeId,
          workingHours: duration.asHours().toFixed(2),
          name: item.name,
          role: item.role,
        };
      });
      //changeHere
      const apiUrl =
        // 'https://gateway.secure.fposclients.com/core/api/app/employee-attendance/sync-employee-attedance';
        'https://coreapp.preprod.fridaypos.com/api/app/employee-attendance/sync-employee-attedance';

      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      };
      await axiosInstance
        .post(apiUrl, attendancePayload, { headers })
        .then(async (response: any) => {
          await syncEmployeeAttendaceUpdate(
            attendance.map((att: { id: number }) => att.id),
          );
          console.log('Attendence Synced:', response.data);
          return true;
        })
        .catch((error) => {
          console.error('Error During Syncing Attendance', error);
          throw error;
        });
    }
  }
};

export const syncCustomersByReservations = async (
  token: string,
  type?: any,
) => {
  const reservations = await getOrderCustomersWithoutRecord();
  const storeData = (await getStorageData('store-config')) as any;
  const addresses = JSON.parse(storeData).addresses;
  const accessToken = JSON.parse(token)?.access_token;

  //changeHere
  const apiUrl =
    // 'https://gateway.secure.fposclients.com/core/api/app/customer/or-update-customer';
    'https://coreapp.preprod.fridaypos.com/api/app/customer/or-update-customer';

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };
  if (reservations && token) {
    for (const reservation of reservations) {
      const payload = {
        firstName: !type ? reservation.customerName : reservation.firstName,
        lastName: '',
        code: '',
        phoneNumber: !type
          ? `+${parseInt(reservation.customerNumber)}`
          : `+${parseInt(reservation.phoneNumber)}`,
        secondaryPhoneNumber: '',
        email: reservation.email || '',
        dob: '',
        isActive: true,
        title: '',
        customerAddress: [
          {
            address: '',
            contactNumber: !type
              ? `+${reservation.customerNumber}`
              : `+${reservation.phoneNumber}`,
            email: '',
            countryId: addresses[0].country.id,
            stateId: addresses[0].state.id,
            cityId: addresses[0].city.id,
            zipCode: null,
          },
        ],
      };

      try {
        const response = await axiosInstance.post(apiUrl, payload, { headers });

        if (type) {
          await updateCustomerRecordId(response.data);
        }
      } catch (error) {
        console.error('Error During Syncing Reservations', error);

        throw error;
      }
    }
  }
};

export const synLogs = async () => {
  const token = store.get('token');
  const logs: any = await syncLogsListing();

  if (logs?.length > 0 && token) {
    const accessToken = JSON.parse(token)?.access_token;
    const { tenantid } = DecodeJwt(accessToken);

    const apiUrl =
      // 'https://gateway.secure.fposclients.com/core/api/app/store/logs/sync-logs';
      'https://coreapp.dev.fridaypos.com/api/app/p-oSLogs';

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    };

    // 🔄 Loop through logs & send one by one
    for (const log of logs) {
      const payload = {
        name: log.name,
        description: log.description,
        tenantId: tenantid,
        date: new Date(log.date).toISOString(),
        role: log.role,
        actionType: log.actionType,
        employeeId: log.employeeId,
        employeeName: log.employeeName,
        orderId: log.orderId ?? 0,
        storeId: log.storeId ?? 0,
      };

      try {
        await axiosInstance.post(apiUrl, payload, { headers });
        // ✅ Mark this log as synced
        await syncLogsStatusUpdate([log.id]);
      } catch (error) {
        console.error(`Error syncing log ID ${log.id}`, error);
      }
    }

    return true;
  }
};
