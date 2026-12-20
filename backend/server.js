require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const api = require('./routes/api');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json({ limit:'1mb' }));
app.use(morgan('dev'));
app.get('/api/health', (req,res)=>res.json({status:'ok'}));
app.use('/api', api);
app.use(notFound);
app.use(errorHandler);

if (require.main===module) {
  const port=process.env.PORT||5000;
  app.listen(port,()=>console.log(`BloodLink API listening on port ${port}`));
}

module.exports = app;
