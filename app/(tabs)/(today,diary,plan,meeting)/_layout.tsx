export { TabStack as default } from '@/features/navigation/TabStack'

// Anyone who arrives by a direct link, such as pitoku://help, also finds the tab when going back.
export const unstable_settings = {
  today: { anchor: 'index' },
  diary: { anchor: 'diary' },
  plan: { anchor: 'plan' },
  meeting: { anchor: 'meeting' },
}
