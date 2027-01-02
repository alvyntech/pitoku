import { useRouter } from 'expo-router'
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'

import { UndoNotice } from '@/design-system/UndoNotice'
import { Button } from '@/design-system/Button'
import { Card } from '@/design-system/Card'
import { ErrorMessage } from '@/design-system/ErrorMessage'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE, RADIUS } from '@/design-system/tokens'
import type { IsoDate } from '@/domain/date'
import type { Entry, EntryType } from '@/domain/entry'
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
  const { nickname: apelido } = usePerfil()
  const { hoje: textos, datas, navegacao, entry: registro } = useTextos()
  const { data, hoje, listas, aviso, falha, ...acoes } = useHoje()
  const porExtenso = datas.porExtenso(data, hoje)

  const escolher = (tipo: EntryType) => {
    if (tipo === 'full_day') void acoes.guardarDiaCompleto()
    else router.navigate({ pathname: '/novo-registro', params: { tipo, data } })
  }

  const mensagem = () => {
    if (aviso?.tipo === 'jaGuardado') return textos.jaGuardado
    if (aviso?.tipo === 'devolvido') return textos.devolvido
    if (aviso?.tipo !== 'guardado') return textos.desfeito
    const { type: tipo, date: dia } = aviso.registro
    const guardado = tipo === 'full_day' ? textos.diaCompleto : textos.registro
    return dia === hoje ? guardado.hoje : guardado.outroDia(datas.curta(dia, hoje))
  }

  const voltarAtras = () => {
    if (aviso?.tipo === 'guardado') return () => void acoes.desfazer(aviso.registro)
    if (aviso?.tipo === 'desfeito') return () => void acoes.devolver(aviso.apagado)
  }

  const abrir = ({ id }: Entry) => router.navigate({ pathname: '/registro/[id]', params: { id } })

  const erroDeEscrita = falha !== null && falha !== 'naoLeu'

  return (
    <TelaDeAba
      titulo={textos.titulo}
      rodape={
        (aviso || erroDeEscrita) && (
          <View style={estilos.rodape}>
            {erroDeEscrita && <ErrorMessage text={textos[falha]} />}
            {aviso && (
              <UndoNotice
                message={mensagem()}
                undoText={aviso.tipo === 'desfeito' ? textos.devolver : textos.desfazer}
                onUndo={voltarAtras()}
                closeText={textos.fecharAviso}
                onClose={acoes.fecharAviso}
              />
            )}
          </View>
        )
      }
    >
      <DatePicker
        date={data}
        to={hoje}
        onChange={acoes.escolherData}
        label={textos.dataEscolhida(porExtenso)}
        hint={textos.dicaDaData}
        title={textos.tituloDaData}
        confirmText={textos.usarData}
        cancelText={textos.cancelar}
        closeText={navegacao.fechar}
      />
      {data !== hoje && (
        <Button
          variant="text"
          label={textos.voltarParaHoje}
          onPress={() => acoes.escolherData(hoje)}
        />
      )}

      <View style={estilos.abertura}>
        <View style={estilos.pergunta}>
          <AppText variant="section" header>
            {textos.pergunta(apelido)}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {textos.umToque}
          </AppText>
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
          full_day: textos.dicaDiaCompleto,
          short_day: registro.types.short_day.quando,
          stay_home: registro.types.stay_home.quando,
          incident: registro.types.incident.quando,
          chat: registro.types.chat.quando,
          worked: registro.types.worked.quando,
        }}
      />

      {falha === 'naoLeu' && (
        <Card>
          <ErrorMessage text={textos.naoLeu} />
          <Button
            variant="secondary"
            label={textos.tentarDeNovo}
            onPress={() => void acoes.ler()}
          />
        </Card>
      )}
      {listas && listas.aguardando.length > 0 && (
        <Lista
          titulo={registro.waiting}
          registros={listas.aguardando}
          hoje={hoje}
          aoAbrir={abrir}
        />
      )}
      {listas && listas.ultimos.length > 0 && (
        <Lista titulo={textos.ultimos} registros={listas.ultimos} hoje={hoje} aoAbrir={abrir}>
          <Button
            variant="text"
            label={textos.verDiario}
            onPress={() => router.navigate('/diario')}
          />
        </Lista>
      )}
      {listas?.ultimos.length === 0 && (
        <Card>
          <AppText variant="section" header>
            {textos.primeiroDia.titulo}
          </AppText>
          <AppText>{textos.primeiroDia.descricao}</AppText>
        </Card>
      )}
    </TelaDeAba>
  )
}

type PropsDaLista = {
  titulo: string
  registros: Entry[]
  hoje: IsoDate
  aoAbrir: (registro: Entry) => void
  children?: React.ReactNode
}

function Lista({ titulo, registros, hoje, aoAbrir, children }: PropsDaLista) {
  return (
    <Card>
      <AppText variant="section" header>
        {titulo}
      </AppText>
      {registros.map((registro) => (
        <LinhaDoRegistro
          key={registro.id}
          registro={registro}
          hoje={hoje}
          aoTocar={() => aoAbrir(registro)}
        />
      ))}
      {children}
    </Card>
  )
}

const estilos = StyleSheet.create({
  abertura: { flexDirection: 'row', alignItems: 'center', gap: SPACE.m },
  pergunta: { flex: 1, gap: SPACE.xs },
  // A cena é larga: aqui aparece só o passarinho, que fica entre 30% e 75% da largura.
  recorte: { width: 124, height: 100, borderRadius: RADIUS.card, overflow: 'hidden' },
  desenho: { position: 'absolute', left: -76, width: 262, height: 100 },
  rodape: { gap: SPACE.s, paddingHorizontal: SPACE.l, paddingVertical: SPACE.s },
})
