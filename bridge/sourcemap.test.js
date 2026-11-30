'use strict';
// node bridge/sourcemap.test.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createSync } = require('./sync');
const sourcemap = require('./sourcemap');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studiolink-sourcemap-'));
const put = (rel, s = '') => {
    const f = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, s);
};
// "ReplicatedStorage/Kit" -> o nó do sourcemap
const find = (tree, inst) => inst.split('/').reduce((n, name) => n && n.children.find((c) => c.name === name), tree);

try {
    put('src/ReplicatedStorage/Kit.luau'); // layout do StudioLink: Kit.luau + pasta Kit/
    put('src/ReplicatedStorage/Kit/A.luau');
    put('src/ReplicatedStorage/Rojo/init.luau'); // layout do Rojo
    put('src/ReplicatedStorage/Rojo/B.luau');
    put('src/ReplicatedStorage/Shared/Util.luau');
    put('src/ServerScriptService/Init.server.luau'); // o `rojo sourcemap` trata o serviço inteiro como este script
    put('src/ServerScriptService/Init/Combate.luau');
    put('src/StarterPlayer/StarterPlayerScripts/Init.client.luau');
    put('wally.toml', '[dependencies]\n');
    put('Packages/Trove.lua');
    put('Packages/_Index/sleitnick_trove@1.8.0/trove/init.lua');
    put('ServerPackages/Data.lua');

    const sync = createSync({ SRC: path.join(dir, 'src'), log: () => {} });
    const tree = sourcemap.build(dir, sync.scan().files);
    const is = (inst, className, file) => {
        const n = find(tree, inst);
        assert.ok(n, inst + ' não está no sourcemap');
        assert.strictEqual(n.className, className, inst);
        assert.deepStrictEqual(n.filePaths, file && [file], inst);
    };
    assert.strictEqual(tree.className, 'DataModel');
    is('ReplicatedStorage', 'ReplicatedStorage');
    is('ReplicatedStorage/Kit', 'ModuleScript', 'src/ReplicatedStorage/Kit.luau');
    is('ReplicatedStorage/Kit/A', 'ModuleScript', 'src/ReplicatedStorage/Kit/A.luau');
    assert.strictEqual(find(tree, 'ReplicatedStorage').children.filter((c) => c.name === 'Kit').length, 1, 'Kit duplicado');
    is('ReplicatedStorage/Rojo', 'ModuleScript', 'src/ReplicatedStorage/Rojo/init.luau');
    is('ReplicatedStorage/Rojo/B', 'ModuleScript', 'src/ReplicatedStorage/Rojo/B.luau');
    assert.ok(!find(tree, 'ReplicatedStorage/Rojo/init'), 'init é o próprio pai');
    is('ReplicatedStorage/Shared', 'Folder');
    is('ServerScriptService', 'ServerScriptService');
    is('ServerScriptService/Init', 'Script', 'src/ServerScriptService/Init.server.luau');
    is('ServerScriptService/Init/Combate', 'ModuleScript', 'src/ServerScriptService/Init/Combate.luau');
    is('StarterPlayer', 'StarterPlayer');
    is('StarterPlayer/StarterPlayerScripts', 'StarterPlayerScripts');
    is('StarterPlayer/StarterPlayerScripts/Init', 'LocalScript', 'src/StarterPlayer/StarterPlayerScripts/Init.client.luau');
    is('ReplicatedStorage/Packages', 'Folder');
    is('ReplicatedStorage/Packages/Trove', 'ModuleScript', 'Packages/Trove.lua');
    is('ReplicatedStorage/Packages/_Index/sleitnick_trove@1.8.0/trove', 'ModuleScript', 'Packages/_Index/sleitnick_trove@1.8.0/trove/init.lua');
    is('ServerScriptService/ServerPackages/Data', 'ModuleScript', 'ServerPackages/Data.lua');

    // grava só quando muda
    assert.strictEqual(sourcemap.generate(dir), true);
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'sourcemap.json'), 'utf8')), tree);
    assert.strictEqual(sourcemap.generate(dir), false);
    put('src/Workspace/Porta.server.luau');
    assert.strictEqual(sourcemap.generate(dir), true);
    console.log('sourcemap: ok');
} finally {
    fs.rmSync(dir, { recursive: true, force: true });
}
