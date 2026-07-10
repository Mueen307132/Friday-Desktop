export type NOTIFICATION = {
  tenantId: string;
  storeId: number;
  isRead: boolean;
  object: string;
  correlationId: string;
  connectionId: string;
  event: string;
};

export type NOTIFICATION_ENTITY = {
  tenantId: string;
  storeId: number;
  isRead: number;
  object: string;
  correlationId: string;
  connectionId: string;
  event: string;
};
