import { useRouter } from 'expo-router'
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'

import { AvisoComDesfazer } from '@/design-system/AvisoComDesfazer'
import { Botao } from '@/design-system/Botao'
import { Cartao } from '@/design-system/Cartao'
import { MensagemDeErro } from '@/design-system/MensagemDeErro'
import { SeletorDeData } from '@/design-system/SeletorDeData'
import { Texto } from '@/design-system/Texto'
import { ESPACO, RAIO } from '@/design-system/tokens'
import type { Data } from '@/domain/data'
import type { Registro, TipoDeRegistro } from '@/domain/registro'
import { useTextos } from '@/features/localidade/LocalidadeProvider'
import { TelaDeAba } from '@/features/navegacao/TelaDeAba'
import { usePerfil } from '@/features/perfil/PortaDoPerfil'
import { BotoesDeRegistro } from '@/features/registro/BotoesDeRegistro'
import { LinhaDoRegistro } from '@/features/registro/LinhaDoRegistro'
import passarinho from '../../../assets/marca/passarinho.png'
import { useHoje } from './useHoje'

/** Acima disto, o desenho apertaria a pergunta. */
const LETRA_COM_DESENHO = 1.3

/** A variante A do protótipo: os seis tipos à vista, depois o que espera resposta e os últimos. */
export function TelaHoje() {
  const router = useRouter()
  const { fontScale } = useWindowDimensions()
  const { apelido } = usePerfil()
  const { hoje: textos, datas, navegacao, registro } = useTextos()
  const { data, hoje, listas, aviso, falha, ...acoes } = useHoje()
  const porExtenso = datas.porExtenso(data, hoje)

  const escolher = (tipo: TipoDeRegistro) => {
    if (tipo === 'dia_completo') void acoes.guardarDiaCompleto()
    else router.navigate({ pathname: '/novo-registro', params: { tipo, data } })
  }

  const mensagem = () => {
    if (aviso?.tipo === 'jaGuardado') return textos.jaGuardado
    if (aviso?.tipo === 'devolvido') return textos.devolvido
    if (aviso?.tipo !== 'guardado') return textos.desfeito
    const { tipo, data: dia } = aviso.registro
    const guardado = tipo === 'dia_completo' ? textos.diaCompleto : textos.registro
    return dia === hoje ? guardado.hoje : guardado.outroDia(datas.curta(dia, hoje))
  }

  const voltarAtras = () => {
    if (aviso?.tipo === 'guardado') return () => void acoes.desfazer(aviso.registro)
    if (aviso?.tipo === 'desfeito') return () => void acoes.devolver(aviso.apagado)
  }

  const abrir = ({ id }: Registro) =>
    router.navigate({ pathname: '/registro/[id]', params: { id } })

  const erroDeEscrita = falha !== null && falha !== 'naoLeu'

  return (
    <TelaDeAba
      titulo={textos.titulo}
      rodape={
        (aviso || erroDeEscrita) && (
          <View style={estilos.rodape}>
            {erroDeEscrita && <MensagemDeErro texto={textos[falha]} />}
            {aviso && (
              <AvisoComDesfazer
                mensagem={mensagem()}
                textoDesfazer={aviso.tipo === 'desfeito' ? textos.devolver : textos.desfazer}
                aoDesfazer={voltarAtras()}
                textoFechar={textos.fecharAviso}
                aoFechar={acoes.fecharAviso}
              />
            )}
          </View>
        )
      }
    >
      <SeletorDeData
        data={data}
        ate={hoje}
        aoMudar={acoes.escolherData}
        rotulo={textos.dataEscolhida(porExtenso)}
        dica={textos.dicaDaData}
        titulo={textos.tituloDaData}
        textoUsar={textos.usarData}
        textoCancelar={textos.cancelar}
        textoFechar={navegacao.fechar}
      />
      {data !== hoje && (
        <Botao
          tipo="texto"
          rotulo={textos.voltarParaHoje}
          aoTocar={() => acoes.escolherData(hoje)}
        />
      )}

      <View style={estilos.abertura}>
        <View style={estilos.pergunta}>
          <Texto variante="secao" cabecalho>
            {textos.pergunta(apelido)}
          </Texto>
          <Texto variante="apoio" cor="textoSecundario">
            {textos.umToque}
          </Texto>
        </View>
        {/* Enfeite: o leitor de tela vai da pergunta aos botões. */}
        {fontScale <= LETRA_COM_DESENHO && (
          <View style={estilos.recorte}>
            <Image
              source={passarinho}
              accessible={false}
              importantForAccessibility="no"
              style={estilos.desenho}
            />
          </View>
        )}
      </View>
      <BotoesDeRegistro
        aoEscolher={escolher}
        dicas={{
          dia_completo: textos.dicaDiaCompleto,
          dia_encurtado: registro.tipos.dia_encurtado.quando,
          ficar_em_casa: registro.tipos.ficar_em_casa.quando,
          incidente: registro.tipos.incidente.quando,
          conversa: registro.tipos.conversa.quando,
          funcionou: registro.tipos.funcionou.quando,
        }}
      />

      {falha === 'naoLeu' && (
        <Cartao>
          <MensagemDeErro texto={textos.naoLeu} />
          <Botao tipo="secundario" rotulo={textos.tentarDeNovo} aoTocar={() => void acoes.ler()} />
        </Cartao>
      )}
      {listas && listas.aguardando.length > 0 && (
        <Lista
          titulo={registro.aguardando}
          registros={listas.aguardando}
          hoje={hoje}
          aoAbrir={abrir}
        />
      )}
      {listas && listas.ultimos.length > 0 && (
        <Lista titulo={textos.ultimos} registros={listas.ultimos} hoje={hoje} aoAbrir={abrir}>
          <Botao
            tipo="texto"
            rotulo={textos.verDiario}
            aoTocar={() => router.navigate('/diario')}
          />
        </Lista>
      )}
      {listas?.ultimos.length === 0 && (
        <Cartao>
          <Texto variante="secao" cabecalho>
            {textos.primeiroDia.titulo}
          </Texto>
          <Texto>{textos.primeiroDia.descricao}</Texto>
        </Cartao>
      )}
    </TelaDeAba>
  )
}

type PropsDaLista = {
  titulo: string
  registros: Registro[]
  hoje: Data
  aoAbrir: (registro: Registro) => void
  children?: React.ReactNode
}

function Lista({ titulo, registros, hoje, aoAbrir, children }: PropsDaLista) {
  return (
    <Cartao>
      <Texto variante="secao" cabecalho>
        {titulo}
      </Texto>
      {registros.map((registro) => (
        <LinhaDoRegistro
          key={registro.id}
          registro={registro}
          hoje={hoje}
          aoTocar={() => aoAbrir(registro)}
        />
      ))}
      {children}
    </Cartao>
  )
}

const estilos = StyleSheet.create({
  abertura: { flexDirection: 'row', alignItems: 'center', gap: ESPACO.m },
  pergunta: { flex: 1, gap: ESPACO.pp },
  // A cena é larga: aqui aparece só o passarinho, que fica entre 30% e 75% da largura.
  recorte: { width: 124, height: 100, borderRadius: RAIO.cartao, overflow: 'hidden' },
  desenho: { position: 'absolute', left: -76, width: 262, height: 100 },
  rodape: { gap: ESPACO.p, paddingHorizontal: ESPACO.g, paddingVertical: ESPACO.p },
})
