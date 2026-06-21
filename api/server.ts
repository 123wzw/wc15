import http from 'http';
import app, { recordStorage } from './app.js';
import { SocketHandler } from './game/SocketHandler.js';

const PORT = process.env.PORT || 3001;

const server = http.createServer(app);
const socketHandler = new SocketHandler(server, recordStorage);

server.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
