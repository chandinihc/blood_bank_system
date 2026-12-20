require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const api = require('./routes/api');
const { notFound, errorHandler } = require('./middleware/error');
const pool = require('./config/db');

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
const allowedOrigins = (process.env.FRONTEND_URL ||
  (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173'))
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('Origin is not allowed by CORS'));
  }
}));
app.use(express.json({ limit:'1mb' }));
app.use(morgan('dev'));
app.get('/api/health', (req,res)=>res.json({status:'ok'}));
app.get('/api/health/db', async (req,res,next)=>{
  try {
    await pool.query('SELECT 1');
    res.json({status:'ok',database:'connected'});
  } catch (error) {
    next(error);
  }
});
app.use('/api', api);
app.use(notFound);
app.use(errorHandler);

if (require.main===module) {
  const port=process.env.PORT||5000;
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.JWT_SECRET) {
      console.error('Missing required production environment variable: JWT_SECRET');
      process.exit(1);
    }
    if (!process.env.FRONTEND_URL) {
      console.error('Missing required production environment variable: FRONTEND_URL');
      process.exit(1);
    }
  }
  pool.query('SELECT 1')
    .then(()=>{
      app.listen(port,()=>console.log(`BloodLink API listening on port ${port}`));
    })
    .catch(error=>{
      console.error('Database connection failed:', error.message);
      process.exit(1);
    });
}

module.exports = app;
