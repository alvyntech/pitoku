/**
 * Takes the development keys out of store builds. expo-dev-client writes what it needs to find a
 * computer on the local network, and the Expo template allows plain HTTP there. Runs only with
 * PITOKU_STORE_BUILD=1, which eas.json sets for preview and production.
 * It is first in app.json because the steps run in reverse order: it sees what the others wrote.
 */
const { withInfoPlist } = require('expo/config-plugins')

const DEV_SERVICE = '_expo._tcp'

function removeDevelopmentKeys(plist) {
  const services = (plist.NSBonjourServices ?? []).filter((name) => name !== DEV_SERVICE)
  if (services.length > 0) plist.NSBonjourServices = services
  else delete plist.NSBonjourServices

  // Another library could need the local network. Only the text of expo-dev-launcher goes.
  if (plist.NSLocalNetworkUsageDescription?.includes('Expo Dev Launcher')) {
    delete plist.NSLocalNetworkUsageDescription
  }
  delete plist.NSAppTransportSecurity?.NSAllowsLocalNetworking

  plist.CFBundleURLTypes = (plist.CFBundleURLTypes ?? [])
    .map((type) => ({
      ...type,
      CFBundleURLSchemes: type.CFBundleURLSchemes.filter((scheme) => !scheme.startsWith('exp+')),
    }))
    .filter((type) => type.CFBundleURLSchemes.length > 0)
}

module.exports = (config) => {
  if (process.env.PITOKU_STORE_BUILD !== '1') return config
  return withInfoPlist(config, (mod) => {
    removeDevelopmentKeys(mod.modResults)
    return mod
  })
}
