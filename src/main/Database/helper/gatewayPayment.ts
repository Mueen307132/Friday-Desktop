import net from 'node:net';
import { sqLiteClient } from '..';
import { insertSingleRow } from '../Generics/GenericService';
import {
  PaymentRequest,
  PaymentResponse,
  PaymentTerminalTransactionRecord,
  SQLiteDatabase,
} from '../types';
import { PgTerminalConfig } from './paymentGateway.helper';

// ── UPA TCP packet framing ───────────────────────────────────────────────────
const PACKET_START = Buffer.from([0x02, 0x0a]);
const PACKET_END = Buffer.from([0x0a, 0x03, 0x0a]);

const TRANSACTION_TYPE = {
  SALE: 1,
  REFUND: 2,
  BATCH_CLOSE: 3,
} as const;

const amt = (v: number) => Number(v).toFixed(2);
const generateRequestId = () => String(Date.now() % 1_000_000);
const generateInvoiceNumber = () => String(Date.now()).slice(0, 16);

const wrapMessage = (json: string): Buffer =>
  Buffer.concat([PACKET_START, Buffer.from(json, 'utf8'), PACKET_END]);

const unwrapMessage = (packet: Buffer): string => {
  if (packet.length < PACKET_START.length + PACKET_END.length) {
    throw new Error('Invalid UPA packet length');
  }
  return packet
    .subarray(PACKET_START.length, packet.length - PACKET_END.length)
    .toString('utf8');
};

const buildAckPacket = (): Buffer => wrapMessage('{"data":"","message":"ACK"}');

const getMessageType = (json: string): string => {
  try {
    return (JSON.parse(json)?.message || 'UNKNOWN').toUpperCase();
  } catch {
    return 'UNKNOWN';
  }
};

const findPacketEnd = (buffer: Buffer): number => {
  for (let i = 2; i < buffer.length; i += 1) {
    if (buffer[i - 2] === 0x0a && buffer[i - 1] === 0x03 && buffer[i] === 0x0a) {
      return i;
    }
  }
  return -1;
};

// ── UPA command builders ─────────────────────────────────────────────────────
const buildEnvelope = (
  command: string,
  reqId: string,
  data: Record<string, unknown> | null,
  ecrId: string,
): string =>
  JSON.stringify({
    message: 'MSG',
    data: {
      command,
      EcrId: ecrId,
      requestId: reqId,
      ...(data != null ? { data } : {}),
    },
  });

const buildSale = (params: {
  invoiceNumber: string;
  baseAmount: number;
  taxAmount?: number;
  tipAmount?: number;
  ecrId: string;
}): string => {
  const transaction: Record<string, unknown> = {
    baseAmount: amt(params.baseAmount),
    invoiceNbr: params.invoiceNumber,
    allowDuplicate: 0,
  };

  if (Number(params.taxAmount) > 0) transaction.taxAmount = amt(params.taxAmount as number);
  if (Number(params.tipAmount) > 0) transaction.tipAmount = amt(params.tipAmount as number);

  return buildEnvelope('Sale', generateRequestId(), { transaction }, params.ecrId);
};

const buildRefund = (params: {
  invoiceNumber: string;
  amount: number;
  originalReferenceNumber?: string | null;
  originalTranNo?: string | null;
  ecrId: string;
}): string => {
  const transaction: Record<string, unknown> = {
    totalAmount: amt(params.amount),
    invoiceNbr: params.invoiceNumber,
    allowDuplicate: 0,
  };

  if (params.originalReferenceNumber) {
    transaction.invoiceNbr = params.originalReferenceNumber;
    if (params.originalTranNo) transaction.tranNo = params.originalTranNo;
  }

  return buildEnvelope('Refund', generateRequestId(), { transaction }, params.ecrId);
};

const buildBatchClose = (ecrId: string): string =>
  buildEnvelope('EODProcessing', generateRequestId(), null, ecrId);

// ── UPA response parsing ─────────────────────────────────────────────────────
const get = (obj: any, path: string, fallback: any = null) =>
  path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? fallback;

type ParsedUpaResponse = {
  commandSucceeded: boolean;
  paymentApproved: boolean;
  message: string;
  responseCode: string | null;
  gatewayResponseCode: string | null;
  gatewayTranNo: string | null;
  gatewayReferenceNumber: string | null;
  authCode: string | null;
  maskedPAN: string | null;
  cardType: string | null;
  cardHolderName: string | null;
  entryMode: string | null;
  emvAid: string | null;
  emvTvr: string | null;
  emvTsi: string | null;
  emvTtq: string | null;
  requiresSignature: boolean;
  pinVerified: boolean;
  isDuplicate: boolean;
  duplicateOriginalAuthCode: string | null;
  duplicateOriginalReference: string | null;
  isPartialApproval: boolean;
  authorizedAmount: number | null;
  balanceDue: number | null;
};

const EMPTY_PARSED: ParsedUpaResponse = {
  commandSucceeded: false,
  paymentApproved: false,
  message: 'Unknown terminal response',
  responseCode: null,
  gatewayResponseCode: null,
  gatewayTranNo: null,
  gatewayReferenceNumber: null,
  authCode: null,
  maskedPAN: null,
  cardType: null,
  cardHolderName: null,
  entryMode: null,
  emvAid: null,
  emvTvr: null,
  emvTsi: null,
  emvTtq: null,
  requiresSignature: false,
  pinVerified: false,
  isDuplicate: false,
  duplicateOriginalAuthCode: null,
  duplicateOriginalReference: null,
  isPartialApproval: false,
  authorizedAmount: null,
  balanceDue: null,
};

const parseUpaResponse = (responseJson: string): ParsedUpaResponse => {
  let root: any;
  try {
    root = JSON.parse(responseJson);
  } catch (e) {
    return { ...EMPTY_PARSED, message: `Malformed JSON: ${(e as Error).message}` };
  }

  const outerData = root?.data;
  const cmdResult = outerData?.cmdResult;
  if (!outerData || !cmdResult) {
    return { ...EMPTY_PARSED, message: 'Response missing data/cmdResult' };
  }

  const commandSucceeded = String(cmdResult.result || '').toLowerCase() === 'success';
  const innerData = outerData?.data || {};
  const host = innerData?.host || {};
  const payment = innerData?.payment || {};
  const emv = innerData?.emv || {};

  const responseCode = get(host, 'responseCode');
  const gatewayResponseCode = get(host, 'gatewayResponseCode');
  const paymentApproved = responseCode ? responseCode === '00' : gatewayResponseCode === '0';

  const parsed: ParsedUpaResponse = {
    ...EMPTY_PARSED,
    commandSucceeded,
    paymentApproved,
    responseCode,
    gatewayResponseCode,
    gatewayTranNo: get(host, 'tranNo'),
    gatewayReferenceNumber: get(host, 'referenceNumber'),
    authCode: get(host, 'approvalCode') || get(host, 'authCode'),
    maskedPAN: get(payment, 'maskedPan') || get(payment, 'maskedPAN'),
    cardType: get(payment, 'cardType'),
    cardHolderName: get(payment, 'cardHolderName'),
    entryMode: get(payment, 'cardAcquisition') || get(payment, 'entryMode'),
    emvAid: get(emv, '9F06') || get(emv, 'aid'),
    emvTvr: get(emv, '95'),
    emvTsi: get(emv, '9B'),
    emvTtq: get(emv, '9F66'),
    requiresSignature: get(payment, 'signatureLine') === '1',
    pinVerified: get(payment, 'PinVerified') === '1',
    isPartialApproval: get(host, 'partialApproval') === '1' || get(host, 'partialApproval') === true,
    authorizedAmount:
      get(host, 'authorizedAmount') != null ? Number(get(host, 'authorizedAmount')) : null,
    balanceDue: get(host, 'balanceDue') != null ? Number(get(host, 'balanceDue')) : null,
  };

  if (!commandSucceeded) {
    const errorCode = get(cmdResult, 'errorCode') || gatewayResponseCode || 'UNKNOWN';
    const errorMessage = get(cmdResult, 'errorMessage') || get(host, 'gatewayResponseMessage') || 'Command failed';
    return {
      ...parsed,
      paymentApproved: false,
      message: `${errorMessage} (Error: ${errorCode})`,
    };
  }

  if (parsed.responseCode === '2') {
    return {
      ...parsed,
      isDuplicate: true,
      paymentApproved: false,
      duplicateOriginalAuthCode: get(innerData, 'duplicate.approvalCode'),
      duplicateOriginalReference: get(innerData, 'duplicate.referenceNumber'),
      message: 'Duplicate transaction detected',
    };
  }

  return {
    ...parsed,
    message: parsed.paymentApproved
      ? 'Transaction approved'
      : `Transaction declined (responseCode: ${parsed.responseCode || parsed.gatewayResponseCode || 'UNKNOWN'})`,
  };
};

// ── TCP transport: ACK / BUSY / READY / NAK / TO handshake ──────────────────
const sendUpaCommand = (
  terminalConfig: PgTerminalConfig,
  commandJson: string,
  responseTimeoutMs: number,
): Promise<string> => {
  const ackTimeoutMs = Math.min(10000, terminalConfig.timeoutSeconds * 1000);

  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let buffer = Buffer.alloc(0);
    let busyRetries = 0;
    let settled = false;

    const finish = (err: Error | null, value?: string) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (err) reject(err);
      else resolve(value as string);
    };

    const readPacketJson = (timeoutMs: number): Promise<string> =>
      new Promise((res, rej) => {
        let timer: NodeJS.Timeout;
        const tryResolve = () => {
          const idx = findPacketEnd(buffer);
          if (idx < 0) return false;
          const packet = buffer.subarray(0, idx + 1);
          buffer = buffer.subarray(idx + 1);
          clearTimeout(timer);
          socket.off('data', onData);
          res(unwrapMessage(packet));
          return true;
        };
        const onData = () => {
          tryResolve();
        };
        timer = setTimeout(() => {
          socket.off('data', onData);
          rej(new Error('Read timeout'));
        }, timeoutMs);
        if (!tryResolve()) socket.on('data', onData);
      });

    const writePacket = (packet: Buffer): Promise<void> =>
      new Promise((res, rej) => {
        socket.write(packet, (err) => (err ? rej(err) : res()));
      });

    const connectTimer = setTimeout(
      () => finish(new Error('Connection timeout')),
      terminalConfig.timeoutSeconds * 1000,
    );

    socket.on('data', (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
    });
    socket.once('error', (err) => finish(err));

    socket.connect(terminalConfig.port, terminalConfig.ipAddress, () => {
      clearTimeout(connectTimer);

      const run = async (): Promise<string> => {
        for (;;) {
          await writePacket(wrapMessage(commandJson));

          const ackJson = await readPacketJson(ackTimeoutMs);
          const ackType = getMessageType(ackJson);

          if (ackType === 'NAK') throw new Error('Terminal returned NAK (framing issue).');

          if (ackType === 'BUSY') {
            busyRetries += 1;
            if (busyRetries > 5) throw new Error('Terminal remained BUSY after retries.');
            await new Promise((r) => setTimeout(r, 2000));
            // eslint-disable-next-line no-continue
            continue;
          }

          let responseJson = await readPacketJson(responseTimeoutMs);
          let responseType = getMessageType(responseJson);

          if (responseType === 'TO') throw new Error('Terminal reported timeout (TO).');

          if (responseType === 'READY') {
            responseJson = await readPacketJson(responseTimeoutMs);
            responseType = getMessageType(responseJson);
          }

          if (responseType !== 'MSG') {
            throw new Error(`Unexpected terminal response type: ${responseType}`);
          }

          await writePacket(buildAckPacket());

          try {
            await readPacketJson(15000); // consume trailing READY
          } catch {
            // non-fatal
          }

          return responseJson;
        }
      };

      run()
        .then((responseJson) => finish(null, responseJson))
        .catch((err) => finish(err));
    });
  });
};

const runUpaCommand = async (
  cfg: PgTerminalConfig,
  requestJson: string,
  responseTimeoutMs: number,
): Promise<{ responseJson: string; parsed: ParsedUpaResponse }> => {
  try {
    const responseJson = await sendUpaCommand(cfg, requestJson, responseTimeoutMs);
    return { responseJson, parsed: parseUpaResponse(responseJson) };
  } catch (ex) {
    return { responseJson: '', parsed: { ...EMPTY_PARSED, message: (ex as Error).message } };
  }
};

// ── Persistence ───────────────────────────────────────────────────────────────
const saveTransaction = async (record: PaymentTerminalTransactionRecord): Promise<void> => {
  await insertSingleRow(record, 'PaymentTerminalTransactions');
};

const fetchOriginalTransaction = async (
  invoiceNumber: string,
): Promise<{ gatewayTranNo: string | null; gatewayReferenceNumber: string | null } | undefined> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  return dB.get(
    `SELECT gatewayTranNo, gatewayReferenceNumber FROM PaymentTerminalTransactions WHERE invoiceNumber = ? AND transactionType = ? ORDER BY id DESC LIMIT 1`,
    [invoiceNumber, TRANSACTION_TYPE.SALE],
  );
};

const toPaymentResponse = (parsed: ParsedUpaResponse, invoiceNumber: string | null): PaymentResponse => ({
  success: parsed.paymentApproved,
  message: parsed.message,
  invoiceNumber,
  responseCode: parsed.responseCode,
  gatewayResponseCode: parsed.gatewayResponseCode,
  gatewayTranNo: parsed.gatewayTranNo,
  gatewayReferenceNumber: parsed.gatewayReferenceNumber,
  authCode: parsed.authCode,
  maskedPAN: parsed.maskedPAN,
  cardType: parsed.cardType,
  cardHolderName: parsed.cardHolderName,
  entryMode: parsed.entryMode,
  emvAid: parsed.emvAid,
  emvTvr: parsed.emvTvr,
  emvTsi: parsed.emvTsi,
  emvTtq: parsed.emvTtq,
  requiresSignature: parsed.requiresSignature,
  pinVerified: parsed.pinVerified,
  isDuplicate: parsed.isDuplicate,
  duplicateOriginalAuthCode: parsed.duplicateOriginalAuthCode,
  duplicateOriginalReference: parsed.duplicateOriginalReference,
  isPartialApproval: parsed.isPartialApproval,
  authorizedAmount: parsed.authorizedAmount,
  balanceDue: parsed.balanceDue,
});

const toTransactionRecord = (params: {
  parsed: ParsedUpaResponse;
  orderId?: string | null;
  invoiceNumber: string;
  terminalConfigId: number;
  transactionType: number;
  amount: number;
  baseAmount?: number | null;
  taxAmount?: number | null;
  tipAmount?: number | null;
  originalTransactionId?: string | null;
  requestJson: string;
  responseJson: string;
}): PaymentTerminalTransactionRecord => {
  const { parsed } = params;
  return {
    orderId: params.orderId ?? null,
    invoiceNumber: params.invoiceNumber,
    terminalConfigId: params.terminalConfigId,
    transactionType: params.transactionType,
    amount: params.amount,
    status: parsed.paymentApproved ? 1 : 0,
    responseCode: parsed.responseCode,
    responseMessage: parsed.message,
    authCode: parsed.authCode,
    maskedPAN: parsed.maskedPAN,
    cardType: parsed.cardType,
    cardHolderName: parsed.cardHolderName,
    entryMode: parsed.entryMode,
    gatewayTranNo: parsed.gatewayTranNo,
    gatewayReferenceNumber: parsed.gatewayReferenceNumber,
    errorMessage: parsed.commandSucceeded ? null : parsed.message,
    originalTransactionId: params.originalTransactionId ?? null,
    baseAmount: params.baseAmount ?? null,
    taxAmount: params.taxAmount ?? null,
    tipAmount: params.tipAmount ?? null,
    emvAid: parsed.emvAid,
    emvTvr: parsed.emvTvr,
    emvTsi: parsed.emvTsi,
    emvTtq: parsed.emvTtq,
    requiresSignature: parsed.requiresSignature ? 1 : 0,
    pinVerified: parsed.pinVerified ? 1 : 0,
    isDuplicate: parsed.isDuplicate ? 1 : 0,
    duplicateOriginalAuthCode: parsed.duplicateOriginalAuthCode,
    duplicateOriginalReference: parsed.duplicateOriginalReference,
    isPartialApproval: parsed.isPartialApproval ? 1 : 0,
    authorizedAmount: parsed.authorizedAmount,
    balanceDue: parsed.balanceDue,
    partialApprovalParentId: null,
    requestJson: params.requestJson,
    responseJson: params.responseJson,
    creationTime: new Date().toISOString(),
  };
};

// ── Public API ────────────────────────────────────────────────────────────────
export async function processPayment(req: PaymentRequest): Promise<PaymentResponse> {
  const { terminalConfig: cfg, orderId, amount } = req;
  const invoiceNumber = generateInvoiceNumber();
  const requestJson = buildSale({ invoiceNumber, baseAmount: amount, ecrId: cfg.ecrId });

  const { responseJson, parsed } = await runUpaCommand(cfg, requestJson, cfg.timeoutSeconds * 1000);

  await saveTransaction(
    toTransactionRecord({
      parsed,
      orderId,
      invoiceNumber,
      terminalConfigId: cfg.id,
      transactionType: TRANSACTION_TYPE.SALE,
      amount,
      baseAmount: amount,
      requestJson,
      responseJson,
    }),
  );

  return toPaymentResponse(parsed, invoiceNumber);
}

export async function processRefund(
  originalTransactionId: string | number,
  amount: number,
  terminalConfig: PgTerminalConfig,
  orderId?: string,
): Promise<PaymentResponse> {
  const cfg = terminalConfig;
  const invoiceNumber = generateInvoiceNumber();
  const original = await fetchOriginalTransaction(String(originalTransactionId));

  const requestJson = buildRefund({
    invoiceNumber,
    amount,
    originalReferenceNumber: original?.gatewayReferenceNumber ?? null,
    // originalTranNo: original?.gatewayTranNo ?? null,
    ecrId: cfg.ecrId,
  });

  const { responseJson, parsed } = await runUpaCommand(cfg, requestJson, cfg.timeoutSeconds * 1000);

  await saveTransaction(
    toTransactionRecord({
      parsed,
      orderId,
      invoiceNumber,
      terminalConfigId: cfg.id,
      transactionType: TRANSACTION_TYPE.REFUND,
      amount,
      originalTransactionId: String(originalTransactionId),
      requestJson,
      responseJson,
    }),
  );

  return toPaymentResponse(parsed, invoiceNumber);
}

export async function processBatchClose(terminalConfig: PgTerminalConfig): Promise<PaymentResponse> {
  const cfg = terminalConfig;
  const requestJson = buildBatchClose(cfg.ecrId);
  // Batch close can take significantly longer than a normal transaction.
  const responseTimeoutMs = Math.max(cfg.timeoutSeconds * 1000, 120000);

  const { parsed } = await runUpaCommand(cfg, requestJson, responseTimeoutMs);

  return toPaymentResponse(parsed, null);
}
