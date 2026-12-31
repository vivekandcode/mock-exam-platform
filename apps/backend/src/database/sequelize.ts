import fs from 'node:fs';
import pg from 'pg';
import { Sequelize } from 'sequelize';
import { env } from '../config/env.js';
import { initModels } from './models/index.js';

const DEFAULT_RDS_CA_PATH = '/home/ubuntu/global-bundle.pem';

const isRemoteDatabase =
  env.DATABASE_URL.includes('sslmode=require') ||
  (!env.DATABASE_URL.includes('localhost') && !env.DATABASE_URL.includes('127.0.0.1'));

function buildSslOptions() {
  const caPath = process.env.DB_SSL_CA_PATH || DEFAULT_RDS_CA_PATH;
  const sslOptions: {
    require: boolean;
    rejectUnauthorized: boolean;
    ca?: string;
  } = {
    require: true,
    rejectUnauthorized: true,
  };

  if (fs.existsSync(caPath)) {
    sslOptions.ca = fs.readFileSync(caPath, 'utf8');
  }

  return sslOptions;
}

export const sequelize = env.DATABASE_URL
  ? new Sequelize(env.DATABASE_URL, {
      dialect: 'postgres',
      dialectModule: pg,
      logging: env.NODE_ENV === 'development' ? console.log : false,
      dialectOptions: isRemoteDatabase
        ? {
            ssl: buildSslOptions(),
          }
        : undefined,
    })
  : null;

if (sequelize) {
  initModels(sequelize);
}

export * from './models/index.js';
