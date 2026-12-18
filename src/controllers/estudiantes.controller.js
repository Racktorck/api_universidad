import { leerDB, guardarDB } from "../services/db.service.js";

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
            error: `Los campos nombre, email y carrera son requeridos y deben ser cadenas de texto no vacías.`
        }
    }

    if (!Number.isInteger(semestre) || semestre < 1) {
        return {
            error: `El campo semestre es requerido y debe ser un número entero positivo.`
        }
    }
    
    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado.includes("@") || !emailNormalizado.includes(".")) {
        return {
            error: `El campo email debe ser una dirección de correo electrónico válida.`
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
export async function obtenerEstudianteId(req, res, next) {
    try {
        const id = parsearId(req.params.id);
        if (!id) {
            return res.status(400).json({ error: `El id debe ser un número entero positivo.` });
        }

        const db = await leerDB();
        const estudiante = db.estudiantes.find(est => est.id === id);
        
        if (!estudiante) {
            return res.status(404).json({ error: `Estudiante con id ${id} no encontrado.` });
        }

        res.json(estudiante);
    } catch (error) {
        next(error);
    }
}

// POST /api/estudiantes
export async function crearEstudiante(req, res, next) {
    try {
        const {datos, error} = validarDatosEstudiante(req.body);
        if (error) {
            return res.status(400).json({ error });
        }

        const db = await leerDB();
        const emailExiste = db.estudiantes.some((e) => e.email.toLowerCase() === datos.email);
        
        if (emailExiste) {
            return res.status(409).json({ error: `El email ${datos.email} ya está registrado.` });
        }

        const nuevoId =
            db.estudiantes.length > 0
            ? Math.max(...db.estudiantes.map((e) => e.id)) + 1
            : 1;
        

        const nuevoEstudiante = {
            id: nuevoId, ...datos
        };
        db.estudiantes.push(nuevoEstudiante);
        await guardarDB(db);

        res.status(201).json(nuevoEstudiante);
    }   catch (error) {
        next(error);
    }
}

// PUT /api/estudiantes/:id
export async function actualizarEstudiante(req, res, next) {
    try {
        const id = parsearId(req.params.id);
        if (!id) {
            return res.status(400).json({ error: `El id debe ser un número entero positivo.` });
        }

        const {datos, error} = validarDatosEstudiante(req.body);
        if (error) {
            return res.status(400).json({ error });
        }

        const db = await leerDB();
        const indice = db.estudiantes.findIndex((e) => e.id === id);

        if (indice === -1) {
            return res.status(404).json({ error: `Estudiante con id ${id} no encontrado.` });
        }

        const emailEnUso = db.estudiantes.some((e) => e.email.toLowerCase() === datos.email && e.id !== id);

        if (emailEnUso) {
            return res.status(409).json({ error: `El email ${datos.email} ya está registrado por otro estudiante.` });
        }

        const estudianteActualizado = { id, ...datos };
        db.estudiantes[indice] = estudianteActualizado;
        await guardarDB(db);

        res.json(estudianteActualizado);
    } catch (error) {
        next(error);
    }
}

// DELETE /api/estudiantes/:id
export async function eliminarEstudiante(req, res, next) {
    try {
        const id = parsearId(req.params.id);
        if (!id) {
            return res.status(400).json({ error: `El id debe ser un número entero positivo.` });
        }

        const db = await leerDB();
        const indice = db.estudiantes.findIndex((e) => e.id === id);

        if (indice === -1) {
            return res.status(404).json({ error: `Estudiante con id ${id} no encontrado.` });
        }

        const [eliminado] = db.estudiantes.splice(indice, 1);

        // Retirar ID eliminado de los cursos en los que estaba inscrito
        for (const curso of db.cursos) {
            if (Array.isArray(curso.estudiantesIds)) {
                curso.estudiantesIds = curso.estudiantesIds.filter((estudianteId) => estudianteId !== id);
            }
        }

        await guardarDB(db);

        res.json({ 
            message: `Estudiante con id ${id} eliminado correctamente.` 
        });
    } catch (error) {
        next(error);
    }
}
