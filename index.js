const express = require('express');
const pool = require('./db');
const app = express();

// Para que Express entienda JSON
app.use(express.json());

// Para permitir peticiones desde Angular
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Hola mundo
app.get('/hola-mundo', (req, res) => {
  res.send('Hello World! - API Libros')
})

/*
CREATE TABLE libros (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(200) NOT NULL,
  autor_id INT NOT NULL,
  anio INT
);
*/

// --- RUTAS ---

// 1. OBTENER TODOS LOS LIBROS
app.get('/libros', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT * FROM libros');
    res.json(resultado.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. OBTENER UN LIBRO POR ID
app.get('/libros/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query('SELECT * FROM libros WHERE id = $1', [id]);
    if (resultado.rows.length === 0)
      return res.status(404).json({ error: 'Libro no encontrado' });
    res.json(resultado.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. CREAR UN LIBRO
app.post('/libros', async (req, res) => {
  try {
    const { titulo, autor_id, anio } = req.body;
    const nuevoLibro = await pool.query(
      'INSERT INTO libros (titulo, autor_id, anio) VALUES ($1, $2, $3) RETURNING *',
      [titulo, autor_id, anio]
    );
    res.status(201).json(nuevoLibro.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. ELIMINAR UN LIBRO
app.delete('/libros/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM libros WHERE id = $1', [id]);
    res.json({ mensaje: 'Libro eliminado correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. ACTUALIZAR UN LIBRO DE MANERA TOTAL
app.put('/libros/:id', async (req, res) => {
  const { id } = req.params;
  const { titulo, autor_id, anio } = req.body;
  try {
    const query = 'UPDATE libros SET titulo = $1, autor_id = $2, anio = $3 WHERE id = $4 RETURNING *';
    const resultado = await pool.query(query, [titulo, autor_id, anio, id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Libro no encontrado' });
    }
    res.json({ mensaje: 'Actualizado con éxito', libro: resultado.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. ACTUALIZAR UN LIBRO DE MANERA PARCIAL
app.patch('/libros/:id', async (req, res) => {
  const { id } = req.params;
  const campos = req.body;
  if (Object.keys(campos).length === 0) {
    return res.status(400).json({ error: 'No se enviaron campos para actualizar' });
  }
  try {
    const llaves = Object.keys(campos);
    const valores = Object.values(campos);
    const setQuery = llaves
      .map((llave, index) => `${llave} = $${index + 1}`)
      .join(', ');
    const query = `UPDATE libros SET ${setQuery} WHERE id = $${llaves.length + 1} RETURNING *`;
    const resultado = await pool.query(query, [...valores, id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Libro no encontrado' });
    }
    res.json({
      mensaje: 'Campo(s) actualizado(s) con éxito',
      libro: resultado.rows[0]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API Libros corriendo en http://localhost:${PORT}`);
});
