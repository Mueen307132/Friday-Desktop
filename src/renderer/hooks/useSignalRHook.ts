import { useCallback, useEffect, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import { HubConnectionBuilder } from '@microsoft/signalr';

export interface OutgoingMessage {
  correlationId: string;
  connectionId: string;
  timestamp: string;
  command: number;
  terminalId: string;
  event: string;
  object: string;
  tenantId: string;
  storeId: number;
  externalId: string;
}

export interface IncomingMessage {
  correlationId: string;
  timestamp: string;
  event: string;
  tenantId: string;
  command: number;
  object: string;
}

export interface POSOrderStatus {
  HqOrderId: number;
  PosOrderId: number;
  Status: string;
  Reason: string;
  TerminalId: number;
  TerminalName: string;
  EmployeeName: string;
}

export enum MessageCommand {
  AggregatorNewOrder = 1,
  TerminalOrderAccepted = 7,
  TerminalOrderRejected = 8,
  OrderCompleted = 10,
}

interface UseSignalROptions {
  onNewOrder?: (order: any) => void;
  onStatusUpdate?: (status: any) => void;
  onConnected?: (connectionId: string) => void;
  onDisconnected?: () => void;
}

export const useSignalR = (options: UseSignalROptions) => {
  const { onNewOrder, onStatusUpdate, onConnected, onDisconnected } = options;
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  const [connection, setConnection] = useState<signalR.HubConnection | null>(
    null,
  );
  const [isConnected, setIsConnected] = useState(false);
  const [connectionId, setConnectionId] = useState<string | null>(null);

  const streamSubscriptionRef = useRef<any>(null);

  // -----------------------------------------------------
  // Handle Incoming Messages
  // -----------------------------------------------------
  const handleIncomingMessage = useCallback(
    (message: OutgoingMessage) => {
      try {
        console.log('📨 Received message:', message);

        switch (message.command) {
          case MessageCommand.AggregatorNewOrder:
            onNewOrder?.(JSON.parse(message.object));
            break;

          case MessageCommand.TerminalOrderAccepted:
          case MessageCommand.TerminalOrderRejected:
          case MessageCommand.OrderCompleted:
            onStatusUpdate?.(JSON.parse(message.object));
            break;

          default:
            console.log('Unknown command:', message.command);
        }
      } catch (err) {
        console.error('Error handling message:', err);
      }
    },
    [onNewOrder, onStatusUpdate],
  );

  // -----------------------------------------------------
  // Stream Subscription
  // -----------------------------------------------------
  const subscribeToOrders = useCallback(
    (hubConnection: signalR.HubConnection) => {
      if (streamSubscriptionRef.current) {
        console.log('⚠ Already subscribed — skipping.');
        return;
      }

      // try {
      //   const stream =
      //     hubConnection.stream<OutgoingMessage>('EventFeedHandler');

      //   const subscription = stream.subscribe({
      //     next: (msg) => handleIncomingMessage(msg),
      //     complete: () => {
      //       console.log('Stream completed — reconnecting to stream...');
      //       streamSubscriptionRef.current = null;

      //       setTimeout(() => {
      //         if (
      //           hubConnection.state === signalR.HubConnectionState.Connected
      //         ) {
      //           subscribeToOrders(hubConnection);
      //         }
      //       }, 2000);
      //     },
      //     error: (err) => {
      //       console.error('Stream error:', err);
      //       streamSubscriptionRef.current = null;

      //       setTimeout(() => {
      //         if (
      //           hubConnection.state === signalR.HubConnectionState.Connected
      //         ) {
      //           subscribeToOrders(hubConnection);
      //         }
      //       }, 3000);
      //     },
      //   });

      //   streamSubscriptionRef.current = subscription;
      // } catch (err) {
      //   console.error('Failed to subscribe:', err);
      //   streamSubscriptionRef.current = null;
      // }
    },
    [handleIncomingMessage],
  );

  useEffect(() => {
    const startSignalR = async () => {
      const connection = new HubConnectionBuilder()
        .withUrl(`https://synchub.dev.fridaypos.com/hubs/aggregator`)
        .withAutomaticReconnect()
        .build();
      const hubconnection = new HubConnectionBuilder()
        .withUrl(`https://synchub.dev.fridaypos.com/hubs/terminal`)
        .withAutomaticReconnect()
        .build();
      connection.onclose((error: any) => {
        if (error) {
          console.error('SignalR connection closed with error:', error.message);
          if (
            error.message.includes('401') ||
            error.message.includes('Unauthorized')
          ) {
            console.warn('Token expired or unauthorized. Closing connection.');
          }
        } else {
          console.log('SignalR connection closed cleanly.');
        }
      });
      // subscribeToOrders(connection);
      subscribeToOrders(hubconnection);

      try {
        // await connection.start();
        // await hubconnection.start();
        console.log('SignalR connected');
        connectionRef.current = connection;
      } catch (err: any) {
        console.error('SignalR connection failed to start:', err.message);
        if (
          err.message.includes('401') ||
          err.message.includes('Unauthorized')
        ) {
          console.warn('Token expired on connect attempt. Not connecting.');
        }
      }
    };

    startSignalR();

    return () => {
      connectionRef.current?.stop();
    };
  }, []);
  // -----------------------------------------------------
  // Returned API
  // -----------------------------------------------------
  return {
    connection,
    isConnected,
    connectionId,
  };
};
