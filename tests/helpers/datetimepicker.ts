import { hostComponent } from './host-component'

export type OpenCall = {
  value: Date
  minimumDate?: Date
  maximumDate: Date
  onValueChange: (event: unknown, date: Date) => void
}

/** O que o app pediu ao diálogo do Android, do mais antigo ao mais recente. */
export const openCalls: OpenCall[] = []

export const DateTimePickerAndroid = {
  open: (openCall: OpenCall) => void openCalls.push(openCall),
}
export default hostComponent('DateTimePicker')
