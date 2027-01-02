import Check from 'lucide-react-native/icons/check'
import Clock3 from 'lucide-react-native/icons/clock-3'
import Plus from 'lucide-react-native/icons/plus'
import { useState } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { UndoNotice } from '@/design-system/UndoNotice'
import { Button } from '@/design-system/Button'
import { TextField } from '@/design-system/TextField'
import { Card } from '@/design-system/Card'
import { Tag } from '@/design-system/Tag'
import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { useAparencia } from '@/features/aparencia/AparenciaProvider'

type Apoio = 'roteiro' | 'tempo' | 'pausa'

const semAcao = () => {}

/** Só para desenvolvimento: mostra cada componente em cada estado. A rota é app/componentes.tsx. */
export function TelaDeComponentes() {
  const cores = useColors()
  const { fontScale } = useWindowDimensions()
  const { aparencia, mudarAparencia } = useAparencia()
  const [apoios, setApoios] = useState<Apoio[]>(['roteiro'])
  const [nota, setNota] = useState('')
  const [papel, setPapel] = useState('Direção')
  const [data, setData] = useState('2026-12-25')
  const [folhaAberta, setFolhaAberta] = useState(false)
  const [avisoAberto, setAvisoAberto] = useState(true)

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.background }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.conteudo}>
        <AppText variant="title" header>
          Componentes
        </AppText>
        <AppText color="textSecondary">
          {`Letra do sistema em ${Math.round(fontScale * 100)}%. Mude nos ajustes do aparelho para testar.`}
        </AppText>
        <OptionList
          label="Modo"
          options={[
            { value: 'system', rotulo: 'Do sistema' },
            { value: 'light', rotulo: 'Claro' },
            { value: 'dark', rotulo: 'Escuro' },
          ]}
          selected={aparencia.theme}
          onSelect={(tema) => mudarAparencia({ theme: tema })}
        />

        <Card>
          <AppText variant="section" header>
            Textos
          </AppText>
          <AppText variant="brand">Pitoku</AppText>
          <AppText variant="title">Título da tela</AppText>
          <AppText variant="section">Título de seção</AppText>
          <AppText>Com o roteiro visual, começou a atividade por conta própria.</AppText>
          <AppText variant="label">Rótulo de campo ou botão</AppText>
          <AppText variant="caption" color="textSecondary">
            Só a data é obrigatória.
          </AppText>
          <AppText variant="label" color="accent">
            Texto em destaque
          </AppText>
        </Card>

        <Card>
          <AppText variant="section" header>
            Botões
          </AppText>
          <Button label="Guardar no diário" icon={Check} onPress={semAcao} />
          <Button variant="secondary" label="Adicionar meta" icon={Plus} onPress={semAcao} />
          <Button variant="text" label="Ver diário" onPress={semAcao} />
          <Button variant="danger" label="Apagar registro" onPress={semAcao} />
          <Button disabled label="Guardar no diário" icon={Check} onPress={semAcao} />
          <Button busy label="Guardando…" onPress={semAcao} />
        </Card>

        <Card>
          <AppText variant="section" header>
            Campos
          </AppText>
          <TextField label="Quem participou" value={papel} onChange={setPapel} />
          <TextField
            label="O que ajudou?"
            value={nota}
            onChange={setNota}
            example="Uma frase já basta."
            help="Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças."
            multiline
          />
          <DatePicker
            date={data}
            to="2026-12-25"
            onChange={setData}
            label={data}
            hint="Abre o calendário"
            title="Dia do registro"
            confirmText="Usar esta data"
            cancelText="Cancelar"
            closeText="Fechar"
          />
          <TextField
            label="Horas fora da escola"
            value="27"
            onChange={semAcao}
            error="Use um número de 0 a 24."
            keyboard={{ inputMode: 'numeric' }}
          />
        </Card>

        <Card>
          <OptionList
            multiple
            label="Quais apoios ajudaram?"
            options={[
              { value: 'roteiro', rotulo: 'Roteiro visual', ajuda: 'Combinado no plano escolar' },
              { value: 'tempo', rotulo: 'Tempo extra', ajuda: 'Nas provas e nas tarefas' },
              { value: 'pausa', rotulo: 'Pausa em local tranquilo' },
            ]}
            selectedValues={apoios}
            onSelect={setApoios}
          />
        </Card>

        <Card>
          <AppText variant="section" header>
            Etiquetas
          </AppText>
          <View style={estilos.etiquetas}>
            <Tag text="Só eu" />
            <Tag tone="positive" icon={Check} text="Respondida" />
            <Tag tone="waiting" icon={Clock3} text="Aguardando resposta" />
          </View>
        </Card>

        <Card>
          <AppText variant="section" header>
            Aviso e folha
          </AppText>
          <Button variant="secondary" label="Mostrar aviso" onPress={() => setAvisoAberto(true)} />
          <Button variant="secondary" label="Abrir folha" onPress={() => setFolhaAberta(true)} />
        </Card>
      </ScrollView>

      {avisoAberto && (
        <View style={estilos.aviso}>
          <UndoNotice
            message="Dia completo guardado."
            undoText="Desfazer"
            onUndo={() => setAvisoAberto(false)}
            closeText="Fechar aviso"
            onClose={() => setAvisoAberto(false)}
          />
        </View>
      )}

      <Sheet
        visible={folhaAberta}
        title="Novo registro"
        closeText="Fechar"
        onClose={() => setFolhaAberta(false)}
      >
        <TextField
          label="O que aconteceu?"
          value={nota}
          onChange={setNota}
          example="Uma frase já basta."
          multiline
        />
        <Button label="Guardar no diário" onPress={() => setFolhaAberta(false)} />
      </Sheet>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: SPACE.l, gap: SPACE.l },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
  aviso: { padding: SPACE.s },
})
