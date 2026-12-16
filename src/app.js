import express from 'express';

const app = express();

// Middleware para parsear JSON en req.body
app.use(express.json());

// Ruta de prueba inicial (Health check)
app.get('/api/status', (req, res) => {
  res.json({ mensaje: 'API de Universidad funcionando correctamente' });
});

export default app;