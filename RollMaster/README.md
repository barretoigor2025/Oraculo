# Roll Master

A bancada de testes abre em `index.html`. O jogo roda no navegador e pode ser
servido por qualquer servidor HTTP estático. A partir da pasta `RollMaster`:

```sh
python3 -m http.server 8000
```

Abra [Roll Master](http://localhost:8000/). Na tela inicial, informe uma chave da API da Groq e confirme em **OK**. A chave fica salva no navegador. Escolha **Ação** ou **Fala** e escreva livremente.
A Groq interpreta a intenção e pode pedir um teste. Nesse caso, toque no d20
para resolver e receber as consequências. O estado da cena e o histórico ficam
na sessão do navegador.

`src/groq.js` interpreta o turno e narra as consequências via API da Groq.
`src/rules.js` valida a perícia e a dificuldade e calcula o d20.
`src/app.js` liga a partida à interface e `styles/` contém os estilos.

Para rodar os testes, execute `npm test` a partir desta pasta.

## Personagens e salas

Crie e edite até quatro fichas de personagens adultos neste navegador. Há seis classes. Noviço e noviça usam mana para amparar aliados com Cura e Bênção. Fichas de paladino passam a usar a classe de suporte. Cada classe tem atributos,
uma habilidade e um recurso. Marque a habilidade junto da sua ação para
usá-la. O custo é aplicado quando a jogada é concluída.

O modo solo funciona na versão estática. As salas usam uma API separada,
em Cloudflare Workers com Durable Objects. A configuração e o código da API
ficam em `cloudflare/`. Com uma conta Cloudflare autorizada:

```sh
npx wrangler deploy --config cloudflare/wrangler.toml
```

Informe a URL pública desse Worker em **Sala multiplayer** e compartilhe o
código da sala. Cada navegador mantém a própria chave da Groq. Ela é enviada
apenas à API da Groq. O Worker recebe fichas, jogadas e resultados resolvidos
em modo cooperativo entre os participantes.

## Mhoried

Beast of Black Keep abre na Feira de St. Phanourios. O Roll Master usa uma
adaptação das cenas, rotas e NPCs de `public/catalogo/mhoried`, com os testes
de d20 e os recursos das próprias fichas. No site e no Vite, as cenas e
retratos reutilizam o catálogo de imagens servido pelo Oráculo.

O mestre recebe as orientações do roteiro jogável e do registro do elenco
para a cena atual. Notas por NPC ajudam a preservar promessas, segredos já
revelados e mudanças de atitude ao longo da partida.
