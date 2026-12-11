# Roll Master

A bancada de testes abre em `index.html`. O jogo roda no navegador e pode ser
servido por qualquer servidor HTTP estático. A partir da pasta `RollMaster`:

```sh
python3 -m http.server 8000
```

Abra [Roll Master](http://localhost:8000/). Use o menu para resolver ações
manualmente ou abra **Configurar Groq** para digitar uma chave e selecionar
**Interpretar com IA**. A chave fica no formulário até a página ser recarregada.

O motor em `src/rules.js` resolve o d20, os bônus e o estado da cena.
`src/groq.js` interpreta intenções e gera as falas da personagem.
`src/app.js` liga as mecânicas à interface e `styles/` contém os estilos.

Para rodar os testes, execute `npm test` a partir desta pasta.
