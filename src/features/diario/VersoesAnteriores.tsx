import Clock3 from 'lucide-react-native/icons/clock-3'
import History from 'lucide-react-native/icons/history'
import { useState } from 'react'

import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { Etiqueta } from '@/design-system/Etiqueta'
import { Texto } from '@/design-system/Texto'
import type { Data } from '@/domain/data'
import type { VersaoDoRegistro } from '@/domain/registro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { Fatos } from './Fatos'

type Props = {
  versoes: VersaoDoRegistro[]
  /** O texto do apoio, pelo id. */
  apoioDe: (id: string | null) => string | null
  hoje: Data
}

/** Como o registro estava antes de cada edição, da mais recente para a mais antiga. */
export function VersoesAnteriores({ versoes, apoioDe, hoje }: Props) {
  const { diario, registro, datas } = useTextos()
  const textos = diario.registro
  const [aberta, setAberta] = useState(false)

  if (versoes.length === 0) return null

  return (
    <>
      <Botao
        tipo="texto"
        icone={History}
        rotulo={aberta ? textos.esconderVersoes : textos.verVersoes(versoes.length)}
        aoTocar={() => setAberta(!aberta)}
      />
      {aberta && (
        <>
          <Texto variante="secao" cabecalho>
            {textos.versoes}
          </Texto>
          {versoes.map(({ id, alteradoEm, dados }) => (
            <Cartao key={id}>
              <Texto variante="rotulo" cabecalho>
                {textos.ate(datas.comHora(alteradoEm, hoje))}
              </Texto>
              <Texto>{registro.tipos[dados.tipo].titulo}</Texto>
              <Fatos dados={dados} apoio={apoioDe(dados.apoioId)} hoje={hoje} />
              {dados.aguardandoResposta && (
                <Etiqueta tom="aguardando" icone={Clock3} texto={registro.aguardando} />
              )}
            </Cartao>
          ))}
        </>
      )}
    </>
  )
}
