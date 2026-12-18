import express from 'express';
import { leerDB } from './services/db.service.js';
import estudiantesRoutes from './routes/estudiantes.routes.js';

const app = express();
// Middleware para parsear JSON en req.body
app.use(express.json());

//Estado general de la API
app.get('/api/status', async (req, res, next) => {
  try {
    const db = await leerDB();
    res.json({ mensaje: 'API de Universidad funcionando correctamente', resumen: {
      totalEstudiantes: db.estudiantes.length,
      totalProfesores: db.profesores.length,
      totalCursos: db.cursos.length
    } });
  } catch (error) {
    next(error);
  }
});

//Ruta a recursos de estudiantes
app.use('/api/estudiantes', estudiantesRoutes);

//Respuesta JSON para rutas no encontradas
app.use((req, res) => {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
});

//Middleware de manejo de errores
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'El cuerpo de la solicitud JSON no es válido', detalles: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor', detalles: err.message });
});

export default app;