# StudioLink (código da ponte)

Este repositório é o próprio StudioLink, não um jogo. Instalado no PC com `install.cmd` (npm link global).

- `bin/studiolink.js`: comando global. `init`/`start`/`plugin`/`mcp`/`version`; o resto vai pra `bridge/cli.js`.
- `bridge/project.js`: acha o projeto subindo pastas até um `studiolink.json`. Versão vem do `package.json`.
- `bridge/server.js`: um por projeto (cwd = projeto). Mudou? `studiolink restart` no projeto.
- `bridge/sync.js`: sync de `src/` e dos Packages do Wally com o Studio (junção ao reconectar, backups). O plugin
  fala em caminhos do Studio; o `scan()` traduz o disco (layout do StudioLink, do Rojo, Wally). Teste: `node bridge/sync.test.js`.
- `bridge/sourcemap.js`: `sourcemap.json` pro luau-lsp a partir do `scan()`; o sync regrava sozinho. Teste: `node bridge/sourcemap.test.js`.
- `bridge/check.js`: `studiolink check` e `studio_check` (StyLua, Selene, luau-lsp analyze), rodam sem o servidor.
- `bridge/mcp.js`: registrado uma vez com `claude mcp add -s user`; o projeto é a pasta onde o Claude abriu.
- `plugin/StudioLink.server.lua`: depois de mudar, `studiolink plugin` (o Studio recarrega sozinho).
  A versão do plugin instalado sai do `package.json`.
- `template/`: o que o `init` copia pros projetos (CLAUDE.md do jogo, settings do Claude Code, StyLua, Selene, VS Code).

Fluxo de atualização: editar → `node bridge/sync.test.js`, `node bridge/sourcemap.test.js` e `studiolink selftest` num projeto → subir a versão
no `package.json` → `git commit` → `git push` → `install.cmd`.
