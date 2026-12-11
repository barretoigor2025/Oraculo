# Roll Master

A bancada de testes abre em `index.html`. O jogo roda no navegador e pode ser
servido por qualquer servidor HTTP estático. A partir da pasta `RollMaster`:

```sh
python3 -m http.server 8000
```

Abra [Roll Master](http://localhost:8000/). Abra **Partida** e informe uma chave da API da xAI com acesso ao Grok e confirme em **OK**. A chave
vale até recarregar a página. Escolha **Ação** ou **Fala** e escreva livremente.
O Grok interpreta a intenção e pode pedir um teste. Nesse caso, toque no d20
para resolver e receber as consequências. O estado da cena e o histórico ficam
na sessão do navegador.

`src/grok.js` interpreta o turno e narra as consequências via API da xAI.
`src/rules.js` valida a perícia e a dificuldade e calcula o d20.
`src/app.js` liga a partida à interface e `styles/` contém os estilos.

Para rodar os testes, execute `npm test` a partir desta pasta.
