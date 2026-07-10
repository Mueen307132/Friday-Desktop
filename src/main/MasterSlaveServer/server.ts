import express from 'express';
import cors from 'cors';
import sequelize from './sequelize';
import bodyParser from 'body-parser';
import appRoutes from './routes/index';
import { getStorageData } from '../../shared/serverHelpers';
// Initialize Express app
const app = express();
let server: any = null;

const PORT = 3000;

async function initApp() {
  try {
    // await startServer(); // Call the async function
  } catch (error) {
    console.error('Failed to initialize the app:', error);
  }
}

const startServer = async () => {
  try {
    // Database connection and sync
    app.use(cors());
    app.use(express.json({ limit: '500mb' }));
    app.use(express.urlencoded({ limit: '500mb', extended: true }));

    app.use(bodyParser.json({ limit: '500mb' }));
    app.use(bodyParser.urlencoded({ limit: '500mb', extended: true }));
    await sequelize.authenticate();
    console.log('Database connected successfully.');

    const [productColumns]: any = await sequelize.query(
      'PRAGMA table_info(Products)',
    );
    const hasDiscountApplicable = (productColumns ?? []).some(
      (col: { name?: string }) => col.name === 'discountApplicable',
    );
    if (!hasDiscountApplicable) {
      await sequelize.query(
        'ALTER TABLE Products ADD COLUMN discountApplicable BOOLEAN DEFAULT TRUE',
      );
    }

    app.use('/api', appRoutes);
    server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server is running on http://localhost:${PORT}`);
      console.log(`Service advertised as master-pos.local`);
    });
  } catch (err: any) {
    console.error('Error starting server:', err?.message);
  }
};
export const stopServer = () => {
  if (server) {
    server.close((err: any) => {
      if (err) {
        console.error('Error stopping server:', err.message);
      } else {
        console.log(`Server stopped on http://localhost:${PORT}`);
      }
    });
    server = null;
  } else {
    console.log('Server is not running.');
  }
};

export default startServer;
