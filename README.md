# Pipa 3D: Laje & Relo (Offline & Online)

Jogo 3D de pipa para navegador construído com **Three.js**, **Node.js** e **Socket.io**, com todos os arquivos organizados diretamente na pasta raiz para facilitar o upload no GitHub e deploy no **Render**.

## Estrutura de Arquivos (Pasta Raiz)
- `package.json`
- `server.js`
- `index.html`
- `style.css`
- `game.js`
- `README.md`

## Como subir no Render
1. Envie todos os arquivos para a raiz do seu repositório no **GitHub**.
2. No [Render](https://render.com), crie um **Web Service** conectado ao repositório:
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
