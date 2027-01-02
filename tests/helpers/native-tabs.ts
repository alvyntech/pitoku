import { hostComponent } from './host-component'

/** The bar is drawn by the system: these only keep what the app asks of it. */
const Trigger = Object.assign(hostComponent('Tab'), {
  Label: hostComponent('TabLabel'),
  Icon: hostComponent('TabIcon'),
})
export const NativeTabs = Object.assign(hostComponent('NativeTabs'), { Trigger })
