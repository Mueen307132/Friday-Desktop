import { io } from 'socket.io-client';

const masterSocket = io('http://localhost:8000', {
  query: {
    type: 'internal',
  },
  autoConnect: true,
});
export default masterSocket;
