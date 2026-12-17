import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

//Obtención de la ruta del hacia data/inversidad.json
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../../data/universidad.json');

/**
 * Lee y parsea todo el contenido de la base de datos JSON.
 * @returns {Promise<Object>} Un objeto que representa los datos de la base de datos.
 */
export async function leerDB() {
    try {
        const data = await fs.readFile(DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') {
            const estructuraInicial = {
                estudiantes: [],
                profesores: [],
                cursos: []
            };
            await guardarDB(estructuraInicial);
            // Si el archivo no existe, devolvemos un objeto vacío
            return estructuraInicial;
        }
        throw new Error('Error al leer la base de datos: {error.message}');
    }
}

/** 
 * Serializar y escribir los datos en la base de datos JSON.
 * @param {Object} data - Los datos a guardar en la base de datos.
 */
export async function guardarDB(data) {
    try {
        // null, 2 para formatear el JSON con indentación de 2 espacios para lectura humana
        const jsonformateado = JSON.stringify(data, null, 2);
        await fs.writeFile(DB_PATH, jsonformateado, 'utf8');
    }
        catch (error) {
            throw new Error('Error al guardar la base de datos: {error.message}');
    }
}