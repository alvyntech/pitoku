import { Redirect } from 'expo-router'

// Um link para uma tela que não existe abre o app em Hoje, no lugar do aviso em inglês do Expo Router.
export default function NaoEncontrada() {
  return <Redirect href="/" />
}
