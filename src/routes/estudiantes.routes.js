import { Router } from "express";
import { 
    obtenerEstudiantes,
    obtenerEstudiantesPorSemestre,
    obtenerEstudiantesPorMateria,
    obtenerEstudiantePorId,
    crearEstudiante,
    actualizarEstudiante,
    eliminarEstudiante
} from "../controllers/estudiantes.controller.js";

const router = Router();

router.get("/", obtenerEstudiantes);
router.get("/semestre/:semestre", obtenerEstudiantesPorSemestre);
router.get("/materia/:materia", obtenerEstudiantesPorMateria);
router.get("/:id", obtenerEstudiantePorId);
router.post("/", crearEstudiante);
router.put("/:id", actualizarEstudiante);
router.delete("/:id", eliminarEstudiante);

export default router;