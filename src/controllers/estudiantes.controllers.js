import { leerDB, guardarDB } from "../services/db.services,js";

/**
 * Convierte y valida que el parametro: id sea un numero entero positivo
 */
function parsearId(paramId) {
    const id = parseInt(paramId);
    if (!Number.isInteger(id) || id < 1) {
        return null;
    }
    return id;
}

/**
 * Valida y normaliza los campos requeridos de un estudiante
 */
function validarEstudiante(body) {
    const { nombre, email, carrera, semestre } = body ?? {};

    if (
    typeof nombre !== "string" || nombre.trim() ||
    typeof email !== "string" || email.trim() ||
    typeof carrera !== "string" || carrera.trim()
    ) {
        return {
            error: "Los campos nombre, email y carrera son requeridos y deben ser cadenas de texto no vacías."
        }
    }

    if (!Number.isInteger(semestre) || semestre < 1) {
        return {
            error: "El campo semestre es requerido y debe ser un número entero positivo."
        }
    }
    
    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado.includes("@") || !emailNormalizado.includes(".")) {
        return {
            error: "El campo email debe ser una dirección de correo electrónico válida."
        }
    }

    return {
        nombre: nombre.trim(),
        email: emailNormalizado,
        carrera: carrera.trim(),
        semestre
    };
}

// GET /api/estudiantes
export async function obtenerEstudiantes(req, res, next) {
    try {
        const db = await leerDB();
        res.json(db.estudiantes);
    } catch (error) {
        next(error);
    }
}

// GET /api/estudiantes/:id
export async function obtenerEstudiante(req, res, next) {
    try {
        const id = parsearId(req.params.id);
        if (!id) {
            return res.status(400).json({ error: "El id debe ser un número entero positivo." });
        }

        const db = await leerDB();
        const estudiante = db.estudiantes.find(est => est.id === id);
        
        if (!estudiante) {
            return res.status(404).json({ error: "Estudiante no encontrado." });
        }

        res.json(estudiante);
    } catch (error) {
        next(error);
    }
}