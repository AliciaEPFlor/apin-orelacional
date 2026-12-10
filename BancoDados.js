// API de catálogo de animes — Node.js, Express e MongoDB
require('dotenv').config();

const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
app.use(express.json());

const client = new MongoClient(process.env.MONGO_URI);
const animes = client.db(process.env.MONGO_DB || 'catalogo_anime').collection('animes');

function idValido(id) {
    return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}

// Cadastrar anime
app.post('/animes', async (req, res) => {
    try {
        const { titulo, genero, ano, estudio, episodios, status, sinopse } = req.body;
        if (!titulo || !genero) {
            return res.status(400).json({ erro: 'Os campos titulo e genero são obrigatórios.' });
        }

        const novoAnime = {
            titulo,
            genero,
            ano: ano ?? null,
            estudio: estudio ?? null,
            episodios: episodios ?? null,
            status: status ?? 'Não informado',
            sinopse: sinopse ?? ''
        };

        const resultado = await animes.insertOne(novoAnime);
        res.status(201).json({ mensagem: 'Anime cadastrado com sucesso.', _id: resultado.insertedId, ...novoAnime });
    } catch (erro) {
        res.status(500).json({ erro: 'Não foi possível cadastrar o anime.' });
    }
});

// Listar animes; filtros opcionais por gênero, ano e status
app.get('/animes', async (req, res) => {
    try {
        const filtro = {};
        if (req.query.genero) filtro.genero = { $regex: String(req.query.genero), $options: 'i' };
        if (req.query.ano) filtro.ano = Number(req.query.ano);
        if (req.query.status) filtro.status = { $regex: String(req.query.status), $options: 'i' };

        const listaAnimes = await animes.find(filtro).sort({ titulo: 1 }).toArray();
        res.json(listaAnimes);
    } catch (erro) {
        res.status(500).json({ erro: 'Não foi possível listar os animes.' });
    }
});

// Consultar um anime pelo ID
app.get('/animes/:id', async (req, res) => {
    try {
        if (!idValido(req.params.id)) return res.status(400).json({ erro: 'ID inválido.' });
        const anime = await animes.findOne({ _id: new ObjectId(req.params.id) });
        if (!anime) return res.status(404).json({ erro: 'Anime não encontrado.' });
        res.json(anime);
    } catch (erro) {
        res.status(500).json({ erro: 'Não foi possível consultar o anime.' });
    }
});

// Atualizar dados de um anime pelo ID
app.put('/animes/:id', async (req, res) => {
    try {
        if (!idValido(req.params.id)) return res.status(400).json({ erro: 'ID inválido.' });
        const camposPermitidos = ['titulo', 'genero', 'ano', 'estudio', 'episodios', 'status', 'sinopse'];
        const dados = {};
        for (const campo of camposPermitidos) {
            if (req.body[campo] !== undefined) dados[campo] = req.body[campo];
        }
        if (Object.keys(dados).length === 0) {
            return res.status(400).json({ erro: 'Informe ao menos um campo permitido para atualizar.' });
        }

        const resultado = await animes.updateOne({ _id: new ObjectId(req.params.id) }, { $set: dados });
        if (resultado.matchedCount === 0) return res.status(404).json({ erro: 'Anime não encontrado.' });
        res.json({ mensagem: 'Anime atualizado com sucesso.', modificados: resultado.modifiedCount });
    } catch (erro) {
        res.status(500).json({ erro: 'Não foi possível atualizar o anime.' });
    }
});

// Excluir um anime pelo ID
app.delete('/animes/:id', async (req, res) => {
    try {
        if (!idValido(req.params.id)) return res.status(400).json({ erro: 'ID inválido.' });
        const resultado = await animes.deleteOne({ _id: new ObjectId(req.params.id) });
        if (resultado.deletedCount === 0) return res.status(404).json({ erro: 'Anime não encontrado.' });
        res.json({ mensagem: 'Anime excluído com sucesso.' });
    } catch (erro) {
        res.status(500).json({ erro: 'Não foi possível excluir o anime.' });
    }
});

// Rota inicial para verificar se a API está ativa
app.get('/', (req, res) => {
    res.json({ mensagem: 'API Catálogo de Animes está funcionando!', rotas: ['/animes', '/animes/:id'] });
});

const PORT = process.env.PORT || 3000;

async function iniciarServidor() {
    try {
        await client.connect();
        console.log('Conectado ao MongoDB');
        app.listen(PORT, () => console.log(`API rodando na porta ${PORT}`));
    } catch (erro) {
        console.error('Erro ao conectar ao MongoDB:', erro.message);
        process.exit(1);
    }
}

iniciarServidor();
