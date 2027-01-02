# Sprites retrabalhados (base64)

Os 72 arquivos `*.webp.b64` desta pasta são os sprites de diálogo e cartas de
batalha de elfos, anões e meio-orcs de "Os Sinos de Âmbar" com o acabamento
unificado no traço canônico do jogo (cel shading limpo, contorno fino, cores
sóbrias), preservando identidade, anatomia, equipamento e cultura de cada
raça/classe.

## Por que base64?

A rota de escrita disponível para publicar neste repositório só aceita texto
UTF-8 e corrompe binários. Para não mudar nomes nem referências do jogo, os
sprites são versionados aqui em base64 e o plugin `decode-art-restyle` no
`vite.config.js` (raiz) decodifica cada arquivo para
`MasterRolePlay/assets/sprites/<mesmo nome>.webp` no início do build, antes
de o Rollup resolver os assets. O site publicado recebe os binários novos;
os `.webp` versionados na pasta de sprites continuam sendo os antigos.

## Como reverter / limpar

Quando houver uma rota de escrita binária: decodifique cada `.b64` para
`MasterRolePlay/assets/sprites/` com o nome sem o sufixo `.b64`, commite os
`.webp` resultantes, apague esta pasta e remova o plugin do `vite.config.js`.
