const { getDefaultConfig } = require('expo/metro-config')
const { sep } = require('node:path')

const config = getDefaultConfig(__dirname)

const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// O protótipo, o site e os worktrees não fazem parte do app. A expressão começa na raiz do
// projeto para continuar valendo quando o próprio projeto está dentro de .claude/worktrees.
const foraDoApp = ['.claude', 'docs/prototype', 'site'].map(
  (pasta) => new RegExp(`^${escapar([__dirname, ...pasta.split('/'), ''].join(sep))}`),
)

config.resolver.blockList = [config.resolver.blockList, ...foraDoApp].flat()

module.exports = config
