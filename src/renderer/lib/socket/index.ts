import { io } from 'socket.io-client';

const socketConnection = (ip: any) => {
  const socket = io(`http://${ip}:8000`, {
    autoConnect: true,
    reconnectionDelay: 2000,
  });
  return socket;
};
export default socketConnection;

export const socketInternal = io('http://localhost:8000', {
  query: {
    type: 'internal',
  },
  autoConnect: true,
});
