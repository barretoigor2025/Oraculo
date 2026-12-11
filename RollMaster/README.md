# Roll Master

A bancada de testes abre em `index.html`. O jogo roda no navegador e pode ser
servido por qualquer servidor HTTP estático. A partir da pasta `RollMaster`:

```sh
python3 -m http.server 8000
```

Abra [Roll Master](http://localhost:8000/). Escolha **Ação** ou **Fala** e escreva no mesmo campo. Em jogadas que pedem um teste, toque no d20 para resolver. Para ativar a narração por IA, abra **Partida** e informe uma chave Groq. A chave fica no formulário até a página ser recarregada.

O motor em `src/rules.js` resolve o d20, os bônus e o estado da cena.
`src/groq.js` interpreta intenções e gera as falas da personagem.
`src/app.js` liga as mecânicas à interface e `styles/` contém os estilos.

Para rodar os testes, execute `npm test` a partir desta pasta.
