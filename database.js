import sqlite3 from 'sqlite3';
import bcrypt from 'bcryptjs';

const db = new sqlite3.Database('./mural.db');

db.serialize(() => {
    // Cria a tabela de usuários se não existir
    db.run(`CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        password TEXT
    )`);

    // Cria a tabela de avisos se não existir
    db.run(`CREATE TABLE IF NOT EXISTS avisos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT,
        conteudo TEXT,
        imagem TEXT,
        data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Gera o hash seguro da senha "admin123" em tempo real
    const salt = bcrypt.genSaltSync(10);
    const hashSenha = bcrypt.hashSync('admin123', salt);

    // Remove o usuário antigo para garantir que não haverá conflito de senha
    db.run(`DELETE FROM usuarios WHERE username = 'admin'`, () => {
        // Insere o novo administrador atualizado
        db.run(`INSERT INTO usuarios (username, password) VALUES ('admin', ?)`, [hashSenha], (err) => {
            if (!err) {
                console.log('✅ Usuário administrador atualizado com sucesso! (Senha: admin123)');
            }
        });
    });
});

export default db;

