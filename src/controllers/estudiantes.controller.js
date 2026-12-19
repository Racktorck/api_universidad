import { leerDB, guardarDB } from "../services/db.service.js";

/**
 * Convierte y valida que un parametro sea un numero entero positivo
 */
function parsearId(valor) {
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero < 1) {
        return null;
    }
    return numero;
}

/**
 * Comprobar el formato de la fecha de nacimiento (YYYY-MM-DD) y exista en el calendario
 */
function validarFechaNacimiento(fechaStr) {
    if (typeof fechaStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fechaStr.trim())) {
        return false;
    }
    const [anio, mes, dia] = fechaStr.trim().split("-").map(Number);
    const fechaObj = new Date(Date.UTC(anio, mes - 1, dia));
    const hoy = new Date();
    const esValida = 
        fechaObj.getUTCFullYear() === anio &&
        fechaObj.getUTCMonth() === mes - 1 &&
        fechaObj.getUTCDate() === dia

    return esValida && fechaObj <= hoy; // La fecha debe ser anterior a hoy
}

/**
 * Validar que la foto sea una URL o un texto no vacío
 */
function validarFoto(foto) {
    if (typeof foto !== "string" || !foto.trim()) {
        return false;
    }
    const limpia = foto.trim();
    if (limpia.startsWith("/")) {
        return true; // Ruta relativa
    }
    try {
        const url = new URL(limpia); // Intentar crear un objeto URL
        return url.protocol === "http:" || url.protocol === "https:"; // Solo http o https
    } catch {
        return false;
    }
}

/**
 * Valida y normaliza los campos requeridos de un estudiante
 */
function validarEstudiante(body, materiasDisponibles) {
    const { nombre, apellido, direccion, fechaNacimiento, foto, email, carrera, semestre, materias } = body ?? {};

    const camposTexto = { nombre, apellido, direccion, carrera, email };
    for (const [campo, valor] of Object.entries(camposTexto)) {
        if (typeof valor !== "string" || !valor.trim()) {
            return { error: `El campo ${campo} es obligatorio y debe ser un texto no vacío.` };
        }
    }


    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado.includes("@") || !emailNormalizado.includes(".")) {
        return {
            error: `El campo email debe ser una dirección de correo electrónico válida.`
        }
    }

    if (!validarFechaNacimiento(fechaNacimiento)) {
        return { error: `El campo fechaNacimiento debe ser una fecha válida en formato YYYY-MM-DD y anterior a hoy.` };
    }

    if (!validarFoto(foto)) {
        return { error: `El campo foto debe ser una URL válida o una ruta relativa.` };
    }

    if (typeof semestre !== "number" || !Number.isInteger(semestre) || semestre < 1) {
        return { error: `El campo semestre debe ser un número entero positivo.` };
    }

    if (!Array.isArray(materias)) { 
        return { error: `El campo materias debe ser un arreglo de IDs numéricos no vacíos.` };
    }

    for (const materiaId of materias) {
        if (!Number.isInteger(materiaId) || materiaId < 1) {
            return { error: `Cada materia debe ser un ID numérico entero positivo.` };
        }
    }

    const materiasUnicas = [...new Set(materias)];
    const idsExistentes = new Set(materiasDisponibles.map((m) => m.id));
    const inexistentes = materiasUnicas.filter((id) => !idsExistentes.has(id));
    if (inexistentes.length > 0) {
        return { error: `Las siguientes materias no existen en la base de datos: ${inexistentes.join(", ")}` };
    }

    return {
        datos: {
            nombre: nombre.trim(),
            apellido: apellido.trim(),
            direccion: direccion.trim(),
            fechaNacimiento: fechaNacimiento.trim(), 
            foto: foto.trim(),
            email: emailNormalizado,
            carrera: carrera.trim(),
            semestre,
            materias: materiasUnicas
        }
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

// GET /api/estudiantes/semestre/:semestre
export async function obtenerEstudiantesPorSemestre(req, res, next) {
    try {
        const semestre = parsearId(req.params.semestre);
        if (!semestre) {
            return res.status(400).json({ error: `El semestre debe ser un número entero positivo.` });
        }

        const db = await leerDB();
        const estudiantesFiltrados = db.estudiantes.filter((e) => e.semestre === semestre);
        
        res.json({
            semestre,
            totalEstudiantes: estudiantesFiltrados.length,
            estudiantes: estudiantesFiltrados
        });
    } catch (error) {
        next(error);
    }
}

// GET /api/estudiantes/materia/:materia
export async function obtenerEstudiantesPorMateria(req, res, next) {
    try {
        const parametro = req.params.materia.trim();
        const db = await leerDB();

        const idNumerico = parsearId(parametro);
        const materia = db.materias.find((m) => idNumerico
            ? m.id === idNumerico
            : m.codigo.toLowerCase() === parametro.toLowerCase() || m.nombre.toLowerCase() === parametro.toLowerCase()
        );

        if (!materia) {
            return res.status(404).json({
                error: 'No se encontró la materia "${parametro}"'
            })
        }

        const filtrados = db.estudiantes.filter((e => Array.isArray(e.materias) && e.materias.includes(materia.id))
        );
        
        res.json({
            materia,
            totalEstudiantes: filtrados.length,
            estudiante: filtrados
        });
    } catch (error) {
        next(error);
    }
}

// GET /api/estudiantes/:id
export async function obtenerEstudiantePorId(req, res, next) {
    try {
        const id = parsearId(req.params.id);
        if (!id) {
            return res.status(400).json({ error: `El id debe ser un número entero positivo.` });
        }

        const db = await leerDB();
        const estudiante = db.estudiantes.find((e) => e.id === id);
        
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
        const db = await leerDB();

        const {datos, error} = validarEstudiante(req.body, db.materias);
        if (error) {
            return res.status(400).json({ error });
        }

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

        const db = await leerDB();
        const indice = db.estudiantes.findIndex((e) => e.id === id);
        if (indice === -1) {
            return res.status(404).json({ error: `Estudiante con id ${id} no encontrado.` });
        }

        const {datos, error} = validarEstudiante(req.body, db.materias);
        if (error) {
            return res.status(400).json({ error });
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
        await guardarDB(db);

        res.json({ 
            message: `Estudiante con id ${id} eliminado correctamente.`,
            estudiante: eliminado
        });
    } catch (error) {
        next(error);
    }
}