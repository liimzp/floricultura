
// Caminho: api/src/server.js
import 'dotenv/config';

import express from 'express';
import cors from 'cors';

import { requireAuth } from './middleware/auth.js';
import productsRouter from './routes/products.js';
import salesRouter from './routes/sales.js';
import reportsRouter from './routes/reports.js';

const app = express();
const port = Number(process.env.API_PORT) || 3000;

const allowedOrigins = (process.env.API_ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Origem não permitida pelo CORS.'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '100kb' }));

// Rota pública para verificar se o servidor está funcionando.
app.get('/health', (req, res) => {
  return res.json({
    status: 'ok',
    service: 'bairro-vendas-api',
  });
});

// Rotas protegidas: exigem token válido do Firebase.
app.use('/products', requireAuth, productsRouter);
app.use('/sales', requireAuth, salesRouter);
app.use('/reports', requireAuth, reportsRouter);

app.use((req, res) => {
  return res.status(404).json({
    error: 'Rota não encontrada.',
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.message === 'Origem não permitida pelo CORS.') {
    return res.status(403).json({
      error: 'Esta origem não está autorizada a acessar a API.',
    });
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({
      error: 'O corpo da requisição contém JSON inválido.',
    });
  }

  console.error('Erro na API:', error.message || 'Erro desconhecido');

  return res.status(500).json({
    error: 'Ocorreu um erro interno. Tente novamente.',
  });
});

app.listen(port, () => {
  console.log(`Bairro Vendas API disponível na porta ${port}.`);
  console.log(`Verificação: http://localhost:${port}/health`);
});
