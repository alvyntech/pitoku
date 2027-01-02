const { getDefaultConfig } = require('expo/metro-config')
const { sep } = require('node:path')

const config = getDefaultConfig(__dirname)

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// The prototype, the site and the worktrees are not part of the app. The expression starts at the
// project root so that it still works when the project itself is inside .claude/worktrees.
const outsideApp = ['.claude', 'docs/prototype', 'site'].map(
  (folder) => new RegExp(`^${escape([__dirname, ...folder.split('/'), ''].join(sep))}`),
)

config.resolver.blockList = [config.resolver.blockList, ...outsideApp].flat()

module.exports = config
