const { getDefaultConfig } = require('expo/metro-config')
const { sep } = require('node:path')

const config = getDefaultConfig(__dirname)

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// O protótipo, o site e os worktrees não fazem parte do app. A expressão começa na raiz do
// projeto para continuar valendo quando o próprio projeto está dentro de .claude/worktrees.
const outsideApp = ['.claude', 'docs/prototype', 'site'].map(
  (folder) => new RegExp(`^${escape([__dirname, ...folder.split('/'), ''].join(sep))}`),
)

config.resolver.blockList = [config.resolver.blockList, ...outsideApp].flat()

module.exports = config
