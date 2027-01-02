import { hostComponent } from './host-component'

export type OpenCall = {
  value: Date
  minimumDate?: Date
  maximumDate: Date
  onValueChange: (event: unknown, date: Date) => void
}

/** What the app asked of the Android dialog, from oldest to newest. */
export const openCalls: OpenCall[] = []

export const DateTimePickerAndroid = {
  open: (openCall: OpenCall) => void openCalls.push(openCall),
}
export default hostComponent('DateTimePicker')
