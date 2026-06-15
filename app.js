const express = require('express');
const fs = require('fs');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');
const { renderPage } = require('./renderers/personas-page');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const fileContent = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of fileContent.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const app = express();
const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI;
const mongoDbName = process.env.MONGODB_DB || 'crud_node';
const mongoCollectionName = process.env.MONGODB_COLLECTION || 'personas';

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let collection;

function serializePersona(persona) {
  return {
    _id: persona._id.toString(),
    nombre: persona.nombre,
    apellido: persona.apellido,
    edad: persona.edad,
    correoElectronico: persona.correoElectronico,
    createdAt: persona.createdAt ?? null,
    updatedAt: persona.updatedAt ?? null,
  };
}

function readPersonaPayload(body) {
  const nombre = body.nombre?.trim();
  const apellido = body.apellido?.trim();
  const edad = Number(body.edad);
  const correoElectronico = body.correoElectronico?.trim().toLowerCase();

  if (!nombre || !apellido || !Number.isInteger(edad) || edad < 0 || !correoElectronico) {
    return null;
  }

  return {
    nombre,
    apellido,
    edad,
    correoElectronico,
  };
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildPersonaLookup(identifier) {
  const value = String(identifier ?? '').trim();

  if (!value) {
    return null;
  }

  if (ObjectId.isValid(value)) {
    return {
      kind: 'id',
      filter: { _id: new ObjectId(value) },
    };
  }

  return {
    kind: 'name',
    filter: {
      nombre: new RegExp(`^${escapeRegex(value)}$`, 'i'),
    },
  };
}

app.get('/', async (req, res, next) => {
  try {
    const editId = req.query.edit;
    const personas = await collection.find({}).sort({ _id: -1 }).toArray();
    const editPersona = editId ? personas.find((persona) => persona._id.toString() === editId) : null;

    if (editId && !editPersona) {
      return res.redirect('/?message=El registro solicitado no existe');
    }

    res.send(
      renderPage({
        personas,
        editPersona,
        message: req.query.message,
      })
    );
  } catch (error) {
    next(error);
  }
});

app.post('/personas', async (req, res, next) => {
  try {
    const payload = readPersonaPayload(req.body);
    if (!payload) {
      return res.status(400).send('Datos invalidos');
    }

    await collection.insertOne({
      ...payload,
      createdAt: new Date(),
    });

    res.redirect('/?message=Registro guardado correctamente');
  } catch (error) {
    next(error);
  }
});

app.post('/personas/:id/update', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send('ID invalido');
    }

    const payload = readPersonaPayload(req.body);
    if (!payload) {
      return res.status(400).send('Datos invalidos');
    }

    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...payload,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.redirect('/?message=El registro no fue encontrado');
    }

    res.redirect('/?message=Registro actualizado correctamente');
  } catch (error) {
    next(error);
  }
});

app.get('/api/personas', async (req, res, next) => {
  try {
    const { nombre } = req.query;
    const filter = nombre
      ? {
          nombre: new RegExp(`^${escapeRegex(nombre)}$`, 'i'),
        }
      : {};

    const personas = await collection.find(filter).sort({ _id: -1 }).toArray();
    res.json(personas.map(serializePersona));
  } catch (error) {
    next(error);
  }
});

app.get('/api/personas/:identifier', async (req, res, next) => {
  try {
    const lookup = buildPersonaLookup(req.params.identifier);

    if (!lookup) {
      return res.status(400).json({ message: 'Identificador invalido' });
    }

    if (lookup.kind === 'id') {
      const persona = await collection.findOne(lookup.filter);

      if (!persona) {
        return res.status(404).json({ message: 'Persona no encontrada' });
      }

      return res.json(serializePersona(persona));
    }

    const personas = await collection.find(lookup.filter).sort({ _id: -1 }).toArray();

    if (!personas.length) {
      return res.status(404).json({ message: 'Persona no encontrada' });
    }

    res.json(personas.map(serializePersona));
  } catch (error) {
    next(error);
  }
});

app.post('/api/personas', async (req, res, next) => {
  try {
    const payload = readPersonaPayload(req.body);

    if (!payload) {
      return res.status(400).json({ message: 'Datos invalidos' });
    }

    const result = await collection.insertOne({
      ...payload,
      createdAt: new Date(),
    });

    res.status(201).json({
      message: 'Persona creada correctamente',
      id: result.insertedId.toString(),
    });
  } catch (error) {
    next(error);
  }
});

app.put('/api/personas/:identifier', async (req, res, next) => {
  try {
    const lookup = buildPersonaLookup(req.params.identifier);

    if (!lookup) {
      return res.status(400).json({ message: 'Identificador invalido' });
    }

    const payload = readPersonaPayload(req.body);

    if (!payload) {
      return res.status(400).json({ message: 'Datos invalidos' });
    }

    if (lookup.kind === 'id') {
      const result = await collection.updateOne(
        lookup.filter,
        {
          $set: {
            ...payload,
            updatedAt: new Date(),
          },
        }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({ message: 'Persona no encontrada' });
      }

      return res.json({ message: 'Persona actualizada correctamente' });
    }

    const matches = await collection.find(lookup.filter).toArray();

    if (matches.length === 0) {
      return res.status(404).json({ message: 'Persona no encontrada' });
    }

    if (matches.length > 1) {
      return res.status(409).json({
        message: 'El nombre no es unico. Usa el id para actualizar.',
      });
    }

    const result = await collection.updateOne(
      { _id: matches[0]._id },
      {
        $set: {
          ...payload,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'Persona no encontrada' });
    }

    res.json({ message: 'Persona actualizada correctamente' });
  } catch (error) {
    next(error);
  }
});

app.delete('/api/personas/:identifier', async (req, res, next) => {
  try {
    const lookup = buildPersonaLookup(req.params.identifier);

    if (!lookup) {
      return res.status(400).json({ message: 'Identificador invalido' });
    }

    if (lookup.kind === 'id') {
      const result = await collection.deleteOne(lookup.filter);

      if (result.deletedCount === 0) {
        return res.status(404).json({ message: 'Persona no encontrada' });
      }

      return res.json({ message: 'Persona eliminada correctamente' });
    }

    const matches = await collection.find(lookup.filter).toArray();

    if (matches.length === 0) {
      return res.status(404).json({ message: 'Persona no encontrada' });
    }

    if (matches.length > 1) {
      return res.status(409).json({
        message: 'El nombre no es unico. Usa el id para eliminar.',
      });
    }

    await collection.deleteOne({ _id: matches[0]._id });
    res.json({ message: 'Persona eliminada correctamente' });
  } catch (error) {
    next(error);
  }
});

app.post('/personas/:id/delete', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send('ID invalido');
    }

    await collection.deleteOne({ _id: new ObjectId(id) });
    res.redirect('/?message=Registro eliminado correctamente');
  } catch (error) {
    next(error);
  }
});



app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).send('Error interno del servidor');
});

async function start() {
  if (!mongoUri) {
    throw new Error('Falta definir MONGODB_URI en el archivo .env');
  }

  const client = new MongoClient(mongoUri);
  await client.connect();

  collection = client.db(mongoDbName).collection(mongoCollectionName);

  app.listen(port, () => {
    console.log(`Servidor ejecutandose en http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error('No se pudo iniciar la aplicacion:', error);
  process.exit(1);
});
