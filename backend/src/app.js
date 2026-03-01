const express = require('express');
const cors = require('cors');
const routes = require('./routes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(routes);

app.use((error, req, res, next) => {
  console.error('Erro nao tratado:', error);
  res.status(500).json({ error: error.message || 'Erro interno do servidor' });
});

module.exports = app;
