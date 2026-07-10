import { Sequelize } from 'sequelize';
import { app } from 'electron';

import path from 'path';
const sequelize = new Sequelize({
  dialect: 'sqlite',
  // storage: 'database.sqlite',
  storage: app.isPackaged
    ? path.join(process.resourcesPath, `frirdayPos.db`)
    : path.join(__dirname, `../../fridayPos.db`),
}) as any;

export default sequelize;
