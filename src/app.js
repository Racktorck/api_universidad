import express from 'express';
import { leerDB } from './services/db.services.js';

const app = express();
// Middleware para parsear JSON en req.body
app.use(express.json());

// Ruta de prueba inicial (Health check)
app.get('/api/status', async (req, res) => {
  const db = await leerDB();
  res.json({ mensaje: 'API de Universidad funcionando correctamente', resumen: {
    totalEstudiantes: db.estudiantes.length,
    totalProfesores: db.profesores.length,
    totalCursos: db.cursos.length
    } 
  });   
});

export default app;