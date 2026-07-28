import express from 'express';
import session from 'express-session';
import multer from 'multer';
import path from 'path';
import bcrypt from 'bcryptjs';
import qrcode from 'qrcode-terminal';
import db from './database.js';

const app = express();

// O Render define automaticamente a porta global na variável process.env.PORT
const port = process.env.PORT || 3000;

// Configuração de upload de imagens
const storage = multer.diskStorage({
    destination: 'public/uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
    secret: 'chave-secreta-do-mural',
    resave: false,
    saveUninitialized: false
}));

// Middleware de Proteção de Rota Admin
const verificarAutenticacao = (req, res, next) => {
    if (req.session.usuarioId) return next();
    res.status(401).json({ erro: 'Não autorizado' });
};

// --- ROTAS DA API ---

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get('SELECT * FROM usuarios WHERE username = ?', [username], (err, usuario) => {
        if (err || !usuario) return res.status(400).json({ erro: 'Usuário não encontrado' });
        
        const senhaValida = bcrypt.compareSync(password, usuario.password);
        if (!senhaValida) return res.status(400).json({ erro: 'Senha incorreta' });

        req.session.usuarioId = usuario.id;
        res.json({ sucesso: true });
    });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ sucesso: true });
});

app.get('/api/avisos', (req, res) => {
    db.all('SELECT * FROM avisos ORDER BY data_criacao DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ erro: err.message });
        res.json(rows);
    });
});

app.post('/api/avisos', verificarAutenticacao, upload.single('imagem'), (req, res) => {
    const { titulo, conteudo } = req.body;
    const imagem = req.file ? `/uploads/${req.file.filename}` : null;

    db.run('INSERT INTO avisos (titulo, conteudo, imagem) VALUES (?, ?, ?)', 
        [titulo, conteudo, imagem], 
        function(err) {
            if (err) return res.status(500).json({ erro: err.message });
            res.json({ sucesso: true, id: this.lastID });
        }
    );
});

app.delete('/api/avisos/:id', verificarAutenticacao, (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM avisos WHERE id = ?', [id], (err) => {
        if (err) return res.status(500).json({ erro: err.message });
        res.json({ sucesso: true });
    });
});

// Inicialização estável na Nuvem
app.listen(port, () => {
    console.clear();
    console.log(`==================================================`);
    console.log(`🚀 MURAL DIGITAL ESCOLAR PRONTO PARA PRODUÇÃO!`);
    console.log(`🌍 Monitorando tráfego global na porta: ${port}`);
    console.log(`==================================================\n`);
    
    // Se houver uma URL configurada no servidor, gera o QR Code dela automaticamente
    if (process.env.RENDER_EXTERNAL_URL) {
        console.log(`👇 ESCANEIE COM QUALQUER CELULAR (4G/5G OU WI-FI) 👇\n`);
        qrcode.generate(process.env.RENDER_EXTERNAL_URL, { small: true });
    }
});
