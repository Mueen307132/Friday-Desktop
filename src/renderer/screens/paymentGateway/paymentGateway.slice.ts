import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { TerminalConfig } from 'renderer/hooks/masterSlaveHooksSlices/paymentTerminal/paymentTerminal.api';

export type StoredTerminal = TerminalConfig;

interface PaymentGatewayState {
  terminals: StoredTerminal[];
  activeTerminalId: number | null;
}

const initialState: PaymentGatewayState = {
  terminals: [],
  activeTerminalId: null,
};

const paymentGatewaySlice = createSlice({
  name: 'paymentGateway',
  initialState,
  reducers: {
    setTerminals(state, action: PayloadAction<TerminalConfig[]>) {
      const active = action.payload.filter((t) => t.isActive);

      state.terminals = active;

      // auto-select when there is exactly one active terminal
      if (active.length === 1) {
        state.activeTerminalId = active[0].terminalId;
      }
    },
    setActiveTerminal(state, action: PayloadAction<number>) {
      state.activeTerminalId = action.payload;
    },
    clearTerminals(state) {
      state.terminals = [];
      state.activeTerminalId = null;
    },
  },
});

export const { setTerminals, setActiveTerminal, clearTerminals } =
  paymentGatewaySlice.actions;

export const paymentGatewayReducer = paymentGatewaySlice.reducer;
