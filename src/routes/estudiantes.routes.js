import { Router } from "express";
import { 
    obtenerEstudiantes,
    obtenerEstudianteId,
    crearEstudiante,
    actualizarEstudiante,
    eliminarEstudiante
} from "../controllers/estudiantes.controller.js";

const router = Router();

router.get("/", obtenerEstudiantes);
router.get("/:id", obtenerEstudianteId);
router.post("/", crearEstudiante);
router.put("/:id", actualizarEstudiante);
router.delete("/:id", eliminarEstudiante);

export default router;