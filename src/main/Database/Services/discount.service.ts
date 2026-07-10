import moment from 'moment';
import { ConvertUTCTimeToLocal } from '../../../utils';
import {
  DISCOUNT_TYPE,
  ORDER_DISCOUNT,
  PRODUCT_DISCOUNT,
} from '../../../utils/types';
import { truncateAndBulkInsert } from '../Generics/GenericService';
import { sqLiteClient } from '..';
import { SQLiteDatabase } from '../types';

export const insertProductDiscounts = async (
  productDiscounts: PRODUCT_DISCOUNT[],
) => {
  await truncateAndBulkInsert(productDiscounts, 'ProductDiscounts');
};

const validateDiscount = (resultSet: any) => {
  const currentLocal = moment(); // Current local date and time
  
  const validDiscount = resultSet.filter((discount: any) => {
    // Create moments in local time (assuming startTime/endTime are already in local format)
    const startDateTime = moment(`${discount.startDate} ${discount.startTime}`, 'YYYY-MM-DD HH:mm');
    const endDateTime = moment(`${discount.endDate} ${discount.endTime}`, 'YYYY-MM-DD HH:mm');
    return currentLocal.isBetween(startDateTime, endDateTime, undefined, '[]');
  });

  return validDiscount.length > 0 ? validDiscount : [];
};

export const getValidProductDiscount = async (prodId: number) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const currentDate = moment(new Date()).format('YYYY-MM-DD');
  const currentDay = moment(new Date()).day();
  const query = `SELECT * FROM ProductDiscounts WHERE ? >= startDate AND ? <= endDate AND productId = ? AND weekday = ?`;

  const resultSet: any = await dB.all(query, [
    currentDate,
    currentDate,
    prodId,
    currentDay,
  ]);

  if (resultSet.length > 0) {
    const validDiscount = validateDiscount(resultSet);
    return validDiscount.length > 0 ? validDiscount[0] : null;
  }
  return null;
};

export const getValidVariantDiscount = async (
  prodId: number,
  variantId: number = 0,
) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const currentDate = moment(new Date()).format('YYYY-MM-DD');
  const currentDay = moment(new Date()).day();
  const query = `SELECT * FROM ProductDiscounts WHERE ? >= startDate AND ? <= endDate AND productId = ? AND weekday = ? AND variantId = ?`;
  console.log(currentDate, currentDay, prodId, variantId);

  const resultSet: any = await dB.all(query, [
    currentDate,
    currentDate,
    prodId,
    currentDay,
    variantId,
  ]);
  if (resultSet.length > 0) {
    return validateDiscount(resultSet);
  }
  return [];
};

export const insertOrderDiscounts = async (
  orderDiscounts: ORDER_DISCOUNT[],
) => {
  await truncateAndBulkInsert(orderDiscounts, 'OrderLevelDiscounts');
};

export const getValidOrderDiscount = async () => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const currentDate = moment().format('YYYY-MM-DD');
  const currentDay = moment(new Date()).day();
  const query = `SELECT * FROM OrderLevelDiscounts WHERE ? >= startDate AND ? <= endDate AND weekday = ? AND type=?`;
  const resultSet = await dB.all(query, [
    currentDate,
    currentDate,
    currentDay,
    DISCOUNT_TYPE.Order,
  ]);

  if (resultSet.length > 0) {
    return validateDiscount(resultSet);
  }
  return [];
};

export const getValidVoucherDiscount = async () => {
  const { dB } = sqLiteClient;
  const currentDate = moment().format('YYYY-MM-DD');
  const currentDay = moment().day();

  const query = `SELECT * FROM OrderLevelDiscounts WHERE ? >= startDate AND ? <= endDate AND weekday = ? AND type=?`;
  const resultSet: any = await dB?.all(query, [
    currentDate,
    currentDate,
    currentDay,
    DISCOUNT_TYPE.Voucher,
  ]);

  if (resultSet.length > 0) {
    return validateDiscount(resultSet);
  }
  return [];
};

export const getValidPOSLimitDiscount = async (role: string) => {
  const { dB } = sqLiteClient;
  const currentDate = moment(new Date()).format('YYYY-MM-DD');
  const currentDay = moment(new Date()).day();

  const query = `SELECT * FROM POSLimitDiscounts WHERE ? >= startDate AND ? <= endDate AND weekday = ? AND roleName = ?`;
  const resultSet: any = await dB?.all(query, [
    currentDate,
    currentDate,
    currentDay,
    role,
  ]);

  console.log(resultSet);
  
  if (resultSet.length > 0) {
    const validDiscount = validateDiscount(resultSet);
    return validDiscount?.length > 0 ? validDiscount : null;
  }

  return null;
};
