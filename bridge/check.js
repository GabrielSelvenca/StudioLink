'use strict';
// Confere src/: formatação (StyLua), lint (Selene) e tipos (luau-lsp, com o sourcemap do StudioLink).
// Usado pelo `studiolink check` e pela ferramenta MCP studio_check; não precisa do servidor nem do Studio.
// Com fix o StyLua formata, e o sync leva a mudança pro Studio. Só sob demanda: formatar o que acabou de vir do
// Studio faria a versão formatada voltar pro editor enquanto a pessoa digita.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sourcemap = require('./sourcemap');

const MAX_LINES = 40; // por ferramenta: a resposta é pra ser curta

// O server.exe do luau-lsp e os tipos do Roblox vêm da extensão do VS Code (a versão mais nova instalada).
function luauLsp() {
    const ext = path.join(os.homedir(), '.vscode', 'extensions');
    const dir = (fs.existsSync(ext) ? fs.readdirSync(ext) : [])
        .filter((d) => d.startsWith('johnnymorganz.luau-lsp-'))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .pop();
    const defs = path.join(
        process.env.APPDATA || '', 'Code', 'User', 'globalStorage', 'johnnymorganz.luau-lsp', 'globalTypes.PluginSecurity.d.luau'
    );
    if (!dir || !fs.existsSync(defs)) return null;
    return [path.join(ext, dir, 'bin', 'server.exe'), ['analyze', '--platform=roblox', `--definitions=@roblox=${defs}`, '--sourcemap=sourcemap.json', 'src']];
}

// { ok, passou: [etapa], falhas: { etapa: saída }, pulado: [motivo] }
function check(ROOT, fix) {
    sourcemap.generate(ROOT);
    const steps = [
        ['StyLua', 'stylua', fix ? ['src'] : ['--check', '--output-format=Summary', 'src']],
        ['Selene', 'selene', ['--display-style=quiet', 'src']],
    ];
    const r = { ok: true, passou: [], falhas: {}, pulado: [] };
    const lsp = luauLsp();
    if (lsp) steps.push(['luau-lsp', ...lsp]);
    else r.pulado.push('luau-lsp: abra o projeto no VS Code com a extensão Luau uma vez para baixar os tipos');
    for (const [name, cmd, args] of steps) {
        const p = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8' });
        if (p.error && p.error.code === 'ENOENT') {
            r.pulado.push(`${name}: não achei "${cmd}" (instale com winget e abra um terminal novo)`);
            continue;
        }
        if (!p.error && p.status === 0) { r.passou.push(name); continue; }
        const lines = `${p.stdout || ''}${p.stderr || ''}${p.error ? p.error.message : ''}`
            .split(/\r?\n/)
            .filter((l) => l.trim() && !/\[INFO\]|didChangeWatchedFiles/.test(l));
        if (lines.length > MAX_LINES) lines.splice(MAX_LINES, Infinity, `... (+${lines.length - MAX_LINES} linhas)`);
        r.ok = false;
        r.falhas[name] = lines.join('\n');
    }
    if (!Object.keys(r.falhas).length) delete r.falhas;
    if (!r.pulado.length) delete r.pulado;
    return r;
}

module.exports = { check };
