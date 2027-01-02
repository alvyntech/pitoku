import { CartaoDeApagar } from '@/features/erase/EraseCard'
import { CartaoDaAparencia } from '@/features/appearance/AppearanceCard'
import { CartaoDaCopia } from '@/features/backup/BackupCard'
import { useTextos } from '@/features/region/RegionProvider'
import { TelaEmpilhada } from '@/features/navigation/StackScreen'
import { CartaoDoPerfil } from '@/features/profile/ProfileCard'
import { CartaoSobre } from '@/features/about/AboutCard'

export function TelaAjustes() {
  const { settings: ajustes } = useTextos()

  return (
    <TelaEmpilhada titulo={ajustes.title}>
      <CartaoDoPerfil />
      <CartaoDaAparencia />
      <CartaoDaCopia />
      <CartaoDeApagar />
      <CartaoSobre />
    </TelaEmpilhada>
  )
}
