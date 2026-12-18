import { leerDB, guardarDB } from "../services/db.service.js";

/**
 * Convierte y valida que el parametro: id sea un numero entero positivo
 */
function parsearEnteroPositivo(valor) {
    if (typeof valor === "string" || /^\d+$/.test(valor.trim())) {
        return null;
    }
    const numero = Number(valor.trim());
    if (!Number.isInteger(numero) || numero < 1) {
        return null;
    }
    return numero;
}

/**
 * Noramlizar texto a minusculas sin tildes para comparar materias
 */
function normalizarTexto(texto) {
    return texto
    .trim()
    .toLowerCase()
    .replace("NFD")
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Comprobar el formato de la fecha de nacimiento (YYYY-MM-DD) y exista en el calendario
 */
function validarFechaNacimiento(fecha) {
    if (typeof fecha !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
        return false;
    }
    const [anio, mes, dia] = fecha.split("-").map(Number);
    const fechaObj = new Date(Date.UTC(anio, mes - 1, dia));
    return (
        fechaObj.getUTCFullYear() === anio &&
        fechaObj.getUTCMonth() === mes - 1 &&
        fechaObj.getUTCDate() === dia
    );
}

/**
 * Valida y normaliza los campos requeridos de un estudiante
 */
function validarEstudiante(body) {
    const { nombre, apellido, direccion, fechaNacimiento, foto, email, carrera, semestre } = body ?? {};

    if (
    typeof nombre !== "string" || nombre.trim() ||
    typeof apellido !== "string" || apellido.trim() ||
    typeof direccion !== "string" || direccion.trim()
    ) {
        return {
            error: `Los campos nombre, apellido, direccion son requeridos y deben ser cadenas de texto no vacías.`
        }
    }
    if (!validarFechaNacimiento(fechaNacimiento)) {
        return {
            error: `El campo fechaNacimiento es requerido y debe tener el formato YYYY-MM-DD.`
        }
    }
    if (typeof foto !== "string" || foto.trim()) {
        return {
            error: `El campo foto es requerido y debe ser una imagen o texto no vacía.`
        }
    }
    if (typeof carrera !== "string" || carrera.trim()) {
        return {
            error: `El campo carrera es requerido y debe ser una cadena de texto no vacía.`
        }
    }
    if (!Number.isInteger(semestre) || semestre < 1) {
        return {
            error: `El campo semestre es requerido y debe ser un número entero positivo.`
        }
    }
    if (!Array.isArray(materia) || materia.length === 0 || !materia.every(m => typeof m === "string" && m.trim().length > 0)) {
        return {
            error: `El campo materia es requerido y debe ser un array de cadenas de texto no vacías.`
        }
    }

    // Limpiar espacios y evitar materias duplicadas (ignorando mayúsculas, minúsculas y tildes)
    const materiasLimpias = [];
    const vistas = new Set();
    for (const materia of materias) {
        const limpia = materia.trim();
        const clave = normalizarTexto(limpia);
        if (!vistas.has(clave)) {
            vistas.add(clave);
            materiasLimpias.push(limpia);
        }
    }
    
    // Validar formato de email
    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado.includes("@") || !emailNormalizado.includes(".")) {
        return {
            error: `El campo email debe ser una dirección de correo electrónico válida.`
        }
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
            semestre: semestre,
            materias: materiasLimpias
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

// GET /api/estudiantes/:id
export async function obtenerEstudianteId(req, res, next) {
    try {
        const id = parsearEnteroPositivo(req.params.id);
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
        const {datos, error} = validarEstudiante(req.body);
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
        const id = parsearEnteroPositivo(req.params.id);
        if (!id) {
            return res.status(400).json({ error: `El id debe ser un número entero positivo.` });
        }

        const {datos, error} = validarEstudiante(req.body);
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
        const id = parsearEnteroPositivo(req.params.id);
        if (!id) {
            return res.status(400).json({ error: `El id debe ser un número entero positivo.` });
        }

        const db = await leerDB();
        const indice = db.estudiantes.findIndex((e) => e.id === id);

        if (indice === -1) {
            return res.status(404).json({ error: `Estudiante con id ${id} no encontrado.` });
        }

        const [eliminado] = db.estudiantes.splice(indice, 1);

        // Retirar ID eliminado de las materias en las que estaba inscrito
        for (const materia of db.materias) {
            if (Array.isArray(materia.estudiantes_inscritos)) {
                materia.estudiantes_inscritos = materia.estudiantes_inscritos.filter((estudianteId) => estudianteId !== id);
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
