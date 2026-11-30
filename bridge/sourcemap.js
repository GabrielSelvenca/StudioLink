'use strict';
// sourcemap.json (formato do Rojo): diz ao luau-lsp qual instância cada arquivo vira. Sai do scan() do sync, então
// segue a semântica do StudioLink: Kit.luau + pasta Kit/ é um script com filhos, Kit/init.luau também, e
// Init.server.luau na raiz de um serviço é um Script chamado Init (o `rojo sourcemap` erra esse no Windows, onde o
// disco não diferencia maiúscula). Os Packages do Wally entram em ReplicatedStorage/Packages.
const fs = require('fs');
const path = require('path');

const CLASS = { '.server': 'Script', '.client': 'LocalScript', '': 'ModuleScript' };

// files: caminho no Studio ("A/B.server.luau") -> arquivo no disco, como o scan().files
function build(ROOT, files) {
    const root = { name: path.basename(ROOT), className: 'DataModel', children: [] };
    const nodes = new Map([['', root]]);
    // Serviços (e as pastas do StarterPlayer) têm a classe com o próprio nome; o resto é Folder até virar script.
    const node = (inst) => {
        if (nodes.has(inst)) return nodes.get(inst);
        const i = inst.lastIndexOf('/');
        const parent = i < 0 ? '' : inst.slice(0, i);
        const name = inst.slice(i + 1);
        const n = { name, className: parent === '' || parent === 'StarterPlayer' ? name : 'Folder', children: [] };
        node(parent).children.push(n);
        nodes.set(inst, n);
        return n;
    };
    for (const [rel, abs] of files) {
        const [, inst, kind = ''] = /^(.*?)(\.server|\.client)?\.luau$/.exec(rel);
        const n = node(inst);
        n.className = CLASS[kind];
        n.filePaths = [path.relative(ROOT, abs).split(path.sep).join('/')];
    }
    return root;
}

// Só grava se mudou: o luau-lsp recarrega a cada gravação. Devolve se gravou.
function write(ROOT, files) {
    const file = path.join(ROOT, 'sourcemap.json');
    const text = JSON.stringify(build(ROOT, files), null, 1);
    try { if (fs.readFileSync(file, 'utf8') === text) return false; } catch {}
    fs.writeFileSync(file, text);
    return true;
}

// studiolink sourcemap / check: gera na hora, sem o servidor (o VS Code chama isto a cada mudança de arquivo)
function generate(ROOT) {
    const { createSync } = require('./sync'); // aqui dentro: o sync.js também requer este arquivo
    const sync = createSync({ SRC: path.join(ROOT, 'src'), ROOT, log: (msg) => console.error(msg) }); // só o scan()
    return write(ROOT, sync.scan().files);
}

module.exports = { build, write, generate };
