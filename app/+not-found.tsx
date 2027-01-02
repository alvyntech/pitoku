import { Redirect } from 'expo-router'

// A link to a screen that does not exist opens the app on Today, instead of the English notice from
// Expo Router.
export default function NotFound() {
  return <Redirect href="/" />
}
