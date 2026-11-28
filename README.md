# Guerra de Pipas 🪁

Primeira versão jogável 3D para navegador, celular e PC.

## O que já funciona
- Cenário 3D com céu, nuvens e bairro.
- Pipa controlável.
- Modo offline com pipas controladas pelo jogo.
- Modo online inicial com sala compartilhada via Socket.IO.
- Pontuação e botão para tentar cortar a linha.
- Controles por teclado e botões de toque.

## Rodar no computador
1. Instale Node.js 18 ou superior.
2. Abra o terminal nesta pasta.
3. Execute `npm install`.
4. Execute `npm start`.
5. Acesse `http://localhost:3000`.

## Publicar no Render
1. Crie um repositório no GitHub e envie todos os arquivos desta pasta.
2. No Render, escolha **New > Web Service** e conecte o repositório.
3. Runtime: Node.
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Plano gratuito pode hibernar após inatividade; o primeiro acesso pode demorar.

Não precisa configurar banco de dados nesta primeira versão. O multiplayer funciona por sala em tempo real enquanto o servidor estiver ativo. Para persistir contas, inventário e ranking será adicionada uma base PostgreSQL numa próxima etapa.

## Controles
- PC: W/A/S/D ou setas para mover; Espaço ou botão “Cortar linha”.
- Celular: setas na tela e botão “Cortar”.

## Observação da versão inicial
O modo online já sincroniza a posição dos jogadores conectados ao mesmo serviço. A mecânica de corte nesta versão é uma demonstração inicial: o modo offline valida proximidade de bots; o modo online registra pontos ao acionar o corte perto de outro jogador, sem ainda remover a pipa adversária. Próxima etapa: física da linha, colisões online validadas no servidor, salas e apelidos persistentes.


## Versão 2.0
- Pipeiro 3D andando pelo bairro (WASD no PC; setas na tela no celular).
- Pipa voa acima do personagem, com linha visível.
- Controles de direção/altura da pipa no teclado.
- Batalha online com pedido de corte validado no servidor pela distância entre pipas.
- O servidor atualiza a pontuação e anuncia cortes aos jogadores.
