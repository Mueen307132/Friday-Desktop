import { gatewayInstance } from './axios';

const BASE = 'order/payment-terminal';

export interface PgTerminalConfig {
  id: number;
  storeId: number;
  terminalId: number;
  ipAddress: string;
  port: number;
  timeoutSeconds: number;
  terminalName: string;
  ecrId: string;
  isActive: boolean;
}

export interface PgPaymentResponse {
  success: boolean;
  message: string;
  transactionId: string;
  terminalResponse: {
    cmdResultSuccess: boolean;
    responseCode: string;
    responseMessage: string;
    maskedPAN: string;
    cardType: string;
    authCode: string;
    entryMode: string;
    referenceNumber: string;
    tranNo: string;
    isDuplicate?: boolean;
    duplicateOriginalAuthCode?: string;
  };
}

// GET /configs?storeId=X — used by the renderer to populate terminal selection UI
export const pgGetTerminals = async (
  storeId: number,
): Promise<PgTerminalConfig[]> => {
  const res = await gatewayInstance.get(`${BASE}/configs`, {
    params: { storeId },
  });
  return res.data;
};

// POST /payment — called by the backend (order.service) before creating the order
export const pgProcessSale = async (payload: {
  orderId: string;
  terminalConfigId: number;
  amount: number;
}): Promise<PgPaymentResponse> => {
  const res = await gatewayInstance.post(`${BASE}/process-payment`, payload);

  return res.data;
};

// POST /refund — called by the backend before creating the refund order
export const pgProcessRefund = async (params: {
  originalTransactionId: number;
  amount: number;
}): Promise<PgPaymentResponse> => {
  const res = await gatewayInstance.post(
    `${BASE}/process-refund/${params.originalTransactionId}?amount=${params.amount}`,
  );

  return res.data;
};
