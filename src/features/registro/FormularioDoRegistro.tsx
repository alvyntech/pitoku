import { useRef, type ComponentRef, type ReactNode } from 'react'
import { StyleSheet, View, type TextInput } from 'react-native'

import { Botao } from '@/design-system/Botao'
import { Campo } from '@/design-system/Campo'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { SeletorDeData } from '@/design-system/SeletorDeData'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import type { Data } from '@/domain/data'
import { horasValidas, pede, type Rascunho } from '@/domain/rascunho'
import { MEIOS, PAPEIS } from '@/domain/registro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { CampoDeEscolha } from './CampoDeEscolha'
import { CampoDoApoio } from './CampoDoApoio'
import { DesenhoDoTipo } from './DesenhoDoTipo'
import type { Problema } from './useRascunho'

type Props = {
  rascunho: Rascunho
  hoje: Data
  /** `respostaAntes` só acontece ao editar: um registro novo não tem o dia da resposta. */
  problema: Problema | 'respostaAntes' | null
  guardando: boolean
  /** Sem ele, “Guardar no diário”. */
  textoGuardar?: string
  /** Entra no lugar de “Aguardando resposta”, quando dá para dizer mais que isso. */
  resposta?: ReactNode
  aoMudar: (mudancas: Partial<Rascunho>) => void
  aoTrocarTipo: () => void
  aoGuardar: () => void
}

/** Os campos que o tipo pede, e só eles. Quem decide é `CAMPOS_DO_TIPO`, no domínio. */
export function FormularioDoRegistro({
  rascunho,
  hoje,
  problema,
  guardando,
  textoGuardar,
  resposta,
  aoMudar,
  aoTrocarTipo,
  aoGuardar,
}: Props) {
  const { registro: textos, hoje: textosDaData, datas, navegacao } = useTextos()
  const campoDasHoras = useRef<ComponentRef<typeof TextInput>>(null)
  const { tipo, data } = rascunho
  const erroDasHoras = !horasValidas(rascunho.horasFora)

  const mensagens = {
    horas: textos.confiraAsHoras,
    jaGuardado: textosDaData.jaGuardado,
    naoGuardou: textos.naoGuardou,
    respostaAntes: textos.editar.respostaAntes,
  }

  return (
    <>
      <View style={estilos.tipo}>
        <DesenhoDoTipo tipo={tipo} tamanho={40} />
        <View style={estilos.nomeDoTipo}>
          <Texto variante="secao" cabecalho>
            {textos.tipos[tipo].titulo}
          </Texto>
          <Texto variante="apoio" cor="textoSecundario">
            {textos.tipos[tipo].quando}
          </Texto>
        </View>
      </View>
      <Botao tipo="texto" rotulo={textos.trocarTipo} aoTocar={aoTrocarTipo} />

      <View style={estilos.grupo}>
        <Texto variante="rotulo">{textos.data}</Texto>
        <SeletorDeData
          data={data}
          ate={hoje}
          aoMudar={(nova) => aoMudar({ data: nova < hoje ? nova : hoje })}
          rotulo={textosDaData.dataEscolhida(datas.porExtenso(data, hoje))}
          dica={textosDaData.dicaDaData}
          titulo={textosDaData.tituloDaData}
          textoUsar={textosDaData.usarData}
          textoCancelar={textosDaData.cancelar}
          textoFechar={navegacao.fechar}
        />
        <Texto variante="apoio" cor="textoSecundario">
          {textos.soAData}
        </Texto>
      </View>

      {pede(rascunho, 'horasFora') && (
        <Campo
          ref={campoDasHoras}
          rotulo={textos.horasFora}
          valor={rascunho.horasFora}
          aoMudar={(horasFora) => aoMudar({ horasFora })}
          exemplo={textos.exemploDeHoras}
          erro={erroDasHoras ? textos.horasInvalidas : undefined}
          teclado={{ inputMode: 'decimal' }}
        />
      )}
      {pede(rascunho, 'meio') && (
        <CampoDeEscolha
          rotulo={textos.meio}
          opcoes={MEIOS.map((valor) => ({ valor, rotulo: textos.meios[valor] }))}
          escolhida={rascunho.meio}
          aoEscolher={(meio) => aoMudar({ meio })}
        />
      )}
      {pede(rascunho, 'apoioId') && (
        <CampoDoApoio escolhido={rascunho.apoioId} aoEscolher={(apoioId) => aoMudar({ apoioId })} />
      )}
      {pede(rascunho, 'papel') && (
        <CampoDeEscolha
          rotulo={tipo === 'ficar_em_casa' ? textos.quemPediu : textos.quemParticipou}
          opcoes={PAPEIS.map((valor) => ({ valor, rotulo: textos.papeis[valor] }))}
          escolhida={rascunho.papel}
          aoEscolher={(papel) => aoMudar({ papel })}
        />
      )}
      <Campo
        rotulo={textos.perguntas[tipo]}
        valor={rascunho.nota}
        aoMudar={(nota) => aoMudar({ nota })}
        exemplo={textos.exemplo}
        ajuda={textos.lembreteDeNomes}
        variasLinhas
      />
      {pede(rascunho, 'aguardandoResposta') &&
        (resposta ?? (
          <ListaDeOpcoes
            varias
            rotulo={textos.resposta}
            opcoes={[{ valor: 'aguardando', rotulo: textos.aguardando }]}
            escolhidas={rascunho.aguardandoResposta ? ['aguardando'] : []}
            aoEscolher={(marcadas) => aoMudar({ aguardandoResposta: marcadas.length > 0 })}
          />
        ))}

      {problema && <MensagemDeErro texto={mensagens[problema]} />}
      <Botao
        rotulo={guardando ? textos.guardando : (textoGuardar ?? textos.guardar)}
        ocupado={guardando}
        aoTocar={() => {
          if (pede(rascunho, 'horasFora') && erroDasHoras) campoDasHoras.current?.focus()
          aoGuardar()
        }}
      />
    </>
  )
}

const estilos = StyleSheet.create({
  tipo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO.m },
  nomeDoTipo: { flex: 1, gap: ESPACO.pp },
  grupo: { gap: ESPACO.p },
})
