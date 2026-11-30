# Guerra de Pipas 3.0 🪁

Atualização visual do projeto enviado, mantendo a estrutura simples sem pastas `src` ou `public`.

## Melhorias visuais
- Bairro brasileiro com fachadas variadas, platibandas/telhados, portas, janelas, muros e portões.
- Rua asfaltada, sarjetas, calçadas, marcações e detalhes de rua.
- Postes, braços, isoladores e fios elétricos.
- Árvores, vegetação, campinho e carros estacionados.
- Céu com nuvens, neblina atmosférica, luz quente e sombras.
- Pipas com varetas, tecido e rabiola.
- Interface escura e moderna, sem estilo infantil.
- Ajustes de desempenho para celular e PC.

## Recursos mantidos
- Modo offline com pipas controladas pelo jogo.
- Multiplayer inicial via Socket.IO.
- Personagem, pipa, linha, pontuação e controles touch/teclado.

## Rodar no computador
1. Instale Node.js 18 ou superior.
2. Extraia esta pasta.
3. Abra o terminal dentro da pasta.
4. Execute `npm install`.
5. Execute `npm start`.
6. Acesse `http://localhost:3000`.

## Publicar no Render
- Build Command: `npm install`
- Start Command: `npm start`
- Runtime: Node
- Envie todos os arquivos desta pasta para o repositório GitHub conectado ao Render.

Não precisa configurar PostgreSQL nesta versão.

## Controles
- PC: WASD para andar; setas para direcionar a pipa; Espaço ou botão para cortar.
- Celular: botões direcionais e botão Cortar.

## Observação
Esta atualização é principalmente gráfica. A mecânica de corte online continua sendo a validação simplificada por distância da versão anterior; não representa ainda um sistema competitivo completo com colisão física de linhas, salas privadas ou ranking persistente.


## Atualização visual V4
- Texturas procedurais leves para asfalto, concreto, gramado, reboco e telhas.
- Câmera mais afastada e enquadramento reposicionado para mostrar melhor a rua.
- Personagem começa na rua, evitando que a fachada da casa ocupe o primeiro plano.


## V5 – câmera em terceira pessoa
- Câmera acompanha o personagem por trás, com enquadramento mais próximo.
- Personagem permanece visível durante a movimentação.
- Animação simples de braços e pernas ao andar.
- Mantidos os controles, o modo livre e a conexão multiplayer da V4.
