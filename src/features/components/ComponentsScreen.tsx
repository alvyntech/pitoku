import Check from 'lucide-react-native/icons/check'
import Clock3 from 'lucide-react-native/icons/clock-3'
import ListFilter from 'lucide-react-native/icons/list-filter'
import Plus from 'lucide-react-native/icons/plus'
import Settings from 'lucide-react-native/icons/settings'
import Sun from 'lucide-react-native/icons/sun'
import Trash2 from 'lucide-react-native/icons/trash-2'
import { useState } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { UndoNotice } from '@/design-system/UndoNotice'
import { Button } from '@/design-system/Button'
import { IconButton } from '@/design-system/IconButton'
import { TextField } from '@/design-system/TextField'
import { Card } from '@/design-system/Card'
import { Group } from '@/design-system/Group'
import { Row } from '@/design-system/Row'
import { Tag } from '@/design-system/Tag'
import { Sheet } from '@/design-system/Sheet'
import { OptionList } from '@/design-system/OptionList'
import { DatePicker } from '@/design-system/DatePicker'
import { AppText } from '@/design-system/AppText'
import { SPACE } from '@/design-system/tokens'
import { useColors } from '@/design-system/useColors'
import { useAppearance } from '@/features/appearance/AppearanceProvider'

type Support = 'visualSchedule' | 'extraTime' | 'pause'

const noAction = () => {}

/** Development only: shows every component in every state. The route is app/components.tsx. */
export function ComponentsScreen() {
  const colors = useColors()
  const { fontScale } = useWindowDimensions()
  const { appearance, changeAppearance } = useAppearance()
  const [supports, setSupports] = useState<Support[]>(['visualSchedule'])
  const [note, setNote] = useState('')
  const [role, setRole] = useState('Direção')
  const [date, setDate] = useState('2026-12-25')
  const [waiting, setWaiting] = useState(true)
  const [openSheet, setOpenSheet] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(true)

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <AppText variant="title" header>
          Componentes
        </AppText>
        <AppText color="textSecondary">
          {`Letra do sistema em ${Math.round(fontScale * 100)}%. Mude nos ajustes do aparelho para testar.`}
        </AppText>
        <OptionList
          label="Modo"
          options={[
            { value: 'system', label: 'Do sistema' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Escuro' },
          ]}
          selected={appearance.theme}
          onSelect={(theme) => changeAppearance({ theme })}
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
          <Button label="Guardar no diário" icon={Check} onPress={noAction} />
          <Button variant="secondary" label="Adicionar meta" icon={Plus} onPress={noAction} />
          <Button variant="text" label="Ver diário" onPress={noAction} />
          <Button variant="danger" label="Apagar registro" onPress={noAction} />
          <Button disabled label="Guardar no diário" icon={Check} onPress={noAction} />
          <Button busy label="Guardando…" onPress={noAction} />
          <View style={styles.tags}>
            <IconButton label="Ajustes" icon={Settings} onPress={noAction} />
            <IconButton
              label="Filtrar registros, filtro ligado"
              icon={ListFilter}
              color="accent"
              background="accentSubtle"
              onPress={noAction}
            />
            <IconButton
              label="Registrar"
              icon={Plus}
              color="textOnAction"
              background="action"
              pressedColor="actionPressed"
              onPress={noAction}
            />
          </View>
        </Card>

        <Card>
          <AppText variant="section" header>
            Campos
          </AppText>
          <TextField label="Quem participou" value={role} onChange={setRole} />
          <TextField
            label="O que ajudou?"
            value={note}
            onChange={setNote}
            example="Uma frase já basta."
            help="Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças."
            multiline
          />
          <DatePicker
            date={date}
            to="2026-12-25"
            onChange={setDate}
            label={date}
            hint="Abre o calendário"
            title="Dia do registro"
            confirmText="Usar esta data"
            cancelText="Cancelar"
            closeText="Fechar"
          />
          <TextField
            label="Horas fora da escola"
            value="27"
            onChange={noAction}
            error="Use um número de 0 a 24."
            keyboard={{ inputMode: 'numeric' }}
          />
        </Card>

        <Card>
          <OptionList
            multiple
            label="Quais apoios ajudaram?"
            options={[
              {
                value: 'visualSchedule',
                label: 'Roteiro visual',
                help: 'Combinado no plano escolar',
              },
              { value: 'extraTime', label: 'Tempo extra', help: 'Nas provas e nas tarefas' },
              { value: 'pause', label: 'Pausa em local tranquilo' },
            ]}
            selectedValues={supports}
            onSelect={setSupports}
          />
        </Card>

        <AppText variant="section" header>
          Linhas
        </AppText>
        <Group>
          <Row
            icon={Sun}
            name="Aparência"
            value="Como no aparelho"
            hint="Abre as opções"
            onPress={noAction}
          />
          <Row icon={Clock3} name="Aguardando resposta" checked={waiting} onChange={setWaiting} />
          <Row
            name="Já respondida"
            checked={!waiting}
            onChange={(answered) => setWaiting(!answered)}
          />
          <Row name="Meio da conversa" value="Agenda ou caderno" />
          <Row icon={Check} name="Só para ler" />
          <Row name="Apoio">
            <Button variant="text" label="Escolher" onPress={noAction} />
          </Row>
          <Row icon={Plus} name="Adicionar apoio" onPress={noAction} />
          <Row danger icon={Trash2} name="Apagar tudo" onPress={noAction} />
        </Group>

        <Card>
          <AppText variant="section" header>
            Etiquetas
          </AppText>
          <View style={styles.tags}>
            <Tag text="Só eu" />
            <Tag tone="positive" icon={Check} text="Respondida" />
            <Tag tone="waiting" icon={Clock3} text="Aguardando resposta" />
          </View>
        </Card>

        <Card>
          <AppText variant="section" header>
            Aviso e folha
          </AppText>
          <Button variant="secondary" label="Mostrar aviso" onPress={() => setNoticeOpen(true)} />
          <Button variant="secondary" label="Abrir folha" onPress={() => setOpenSheet(true)} />
        </Card>
      </ScrollView>

      {noticeOpen && (
        <View style={styles.notice}>
          <UndoNotice
            message="Dia completo guardado."
            undoText="Desfazer"
            onUndo={() => setNoticeOpen(false)}
            closeText="Fechar aviso"
            onClose={() => setNoticeOpen(false)}
          />
        </View>
      )}

      <Sheet
        visible={openSheet}
        title="Novo registro"
        closeText="Fechar"
        onClose={() => setOpenSheet(false)}
      >
        <TextField
          label="O que aconteceu?"
          value={note}
          onChange={setNote}
          example="Uma frase já basta."
          multiline
        />
        <Button label="Guardar no diário" onPress={() => setOpenSheet(false)} />
      </Sheet>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: SPACE.l, gap: SPACE.l },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s },
  notice: { padding: SPACE.s },
})
