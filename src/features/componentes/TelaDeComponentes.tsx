import Check from 'lucide-react-native/icons/check'
import Clock3 from 'lucide-react-native/icons/clock-3'
import Plus from 'lucide-react-native/icons/plus'
import { useState } from 'react'
import { Appearance, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { AvisoComDesfazer } from '@/design-system/AvisoComDesfazer'
import { Botao } from '@/design-system/Botao'
import { Campo } from '@/design-system/Campo'
import { Cartao } from '@/design-system/Cartao'
import { Etiqueta } from '@/design-system/Etiqueta'
import { FolhaInferior } from '@/design-system/FolhaInferior'
import { ListaDeOpcoes } from '@/design-system/ListaDeOpcoes'
import { SeletorDeData } from '@/design-system/SeletorDeData'
import { Texto } from '@/design-system/Texto'
import { ESPACO } from '@/design-system/tokens'
import { useCores } from '@/design-system/useCores'

type Modo = 'auto' | 'light' | 'dark'
type Apoio = 'roteiro' | 'tempo' | 'pausa'

const semAcao = () => {}

/** Só para desenvolvimento: mostra cada componente em cada estado. A rota é app/componentes.tsx. */
export function TelaDeComponentes() {
  const cores = useCores()
  const { fontScale } = useWindowDimensions()
  const [modo, setModo] = useState<Modo>('auto')
  const [apoios, setApoios] = useState<Apoio[]>(['roteiro'])
  const [nota, setNota] = useState('')
  const [papel, setPapel] = useState('Direção')
  const [data, setData] = useState('2026-12-25')
  const [folhaAberta, setFolhaAberta] = useState(false)
  const [avisoAberto, setAvisoAberto] = useState(true)

  const mudarModo = (novo: Modo) => {
    setModo(novo)
    Appearance.setColorScheme(novo)
  }

  return (
    <SafeAreaView style={[estilos.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.conteudo}>
        <Texto variante="titulo" cabecalho>
          Componentes
        </Texto>
        <Texto cor="textoSecundario">
          {`Letra do sistema em ${Math.round(fontScale * 100)}%. Mude nos ajustes do aparelho para testar.`}
        </Texto>
        <ListaDeOpcoes
          rotulo="Modo"
          opcoes={[
            { valor: 'auto', rotulo: 'Do sistema' },
            { valor: 'light', rotulo: 'Claro' },
            { valor: 'dark', rotulo: 'Escuro' },
          ]}
          escolhida={modo}
          aoEscolher={mudarModo}
        />

        <Cartao>
          <Texto variante="secao" cabecalho>
            Textos
          </Texto>
          <Texto variante="marca">Pitoku</Texto>
          <Texto variante="titulo">Título da tela</Texto>
          <Texto variante="secao">Título de seção</Texto>
          <Texto>Com o roteiro visual, começou a atividade por conta própria.</Texto>
          <Texto variante="rotulo">Rótulo de campo ou botão</Texto>
          <Texto variante="apoio" cor="textoSecundario">
            Só a data é obrigatória.
          </Texto>
          <Texto variante="rotulo" cor="destaque">
            Texto em destaque
          </Texto>
        </Cartao>

        <Cartao>
          <Texto variante="secao" cabecalho>
            Botões
          </Texto>
          <Botao rotulo="Guardar no diário" icone={Check} aoTocar={semAcao} />
          <Botao tipo="secundario" rotulo="Adicionar meta" icone={Plus} aoTocar={semAcao} />
          <Botao tipo="texto" rotulo="Ver diário" aoTocar={semAcao} />
          <Botao tipo="perigo" rotulo="Apagar registro" aoTocar={semAcao} />
          <Botao desativado rotulo="Guardar no diário" icone={Check} aoTocar={semAcao} />
          <Botao ocupado rotulo="Guardando…" aoTocar={semAcao} />
        </Cartao>

        <Cartao>
          <Texto variante="secao" cabecalho>
            Campos
          </Texto>
          <Campo rotulo="Quem participou" valor={papel} aoMudar={setPapel} />
          <Campo
            rotulo="O que ajudou?"
            valor={nota}
            aoMudar={setNota}
            exemplo="Uma frase já basta."
            ajuda="Use funções, como “direção” ou “colega A”. Evite nomes de outras crianças."
            variasLinhas
          />
          <SeletorDeData
            data={data}
            ate="2026-12-25"
            aoMudar={setData}
            rotulo={data}
            dica="Escolhe o dia do registro"
            titulo="Dia do registro"
            textoUsar="Usar esta data"
            textoCancelar="Cancelar"
            textoFechar="Fechar"
          />
          <Campo
            rotulo="Horas fora da escola"
            valor="27"
            aoMudar={semAcao}
            erro="Use um número de 0 a 24."
            teclado={{ inputMode: 'numeric' }}
          />
        </Cartao>

        <Cartao>
          <ListaDeOpcoes
            varias
            rotulo="Quais apoios ajudaram?"
            opcoes={[
              { valor: 'roteiro', rotulo: 'Roteiro visual', ajuda: 'Combinado no plano escolar' },
              { valor: 'tempo', rotulo: 'Tempo extra', ajuda: 'Nas provas e nas tarefas' },
              { valor: 'pausa', rotulo: 'Pausa em local tranquilo' },
            ]}
            escolhidas={apoios}
            aoEscolher={setApoios}
          />
        </Cartao>

        <Cartao>
          <Texto variante="secao" cabecalho>
            Etiquetas
          </Texto>
          <View style={estilos.etiquetas}>
            <Etiqueta texto="Só eu" />
            <Etiqueta tom="positivo" icone={Check} texto="Respondida" />
            <Etiqueta tom="aguardando" icone={Clock3} texto="Aguardando resposta" />
          </View>
        </Cartao>

        <Cartao>
          <Texto variante="secao" cabecalho>
            Aviso e folha
          </Texto>
          <Botao tipo="secundario" rotulo="Mostrar aviso" aoTocar={() => setAvisoAberto(true)} />
          <Botao tipo="secundario" rotulo="Abrir folha" aoTocar={() => setFolhaAberta(true)} />
        </Cartao>
      </ScrollView>

      {avisoAberto && (
        <View style={estilos.aviso}>
          <AvisoComDesfazer
            mensagem="Dia completo guardado."
            textoDesfazer="Desfazer"
            aoDesfazer={() => setAvisoAberto(false)}
            textoFechar="Fechar aviso"
            aoFechar={() => setAvisoAberto(false)}
          />
        </View>
      )}

      <FolhaInferior
        visivel={folhaAberta}
        titulo="Novo registro"
        textoFechar="Fechar"
        aoFechar={() => setFolhaAberta(false)}
      >
        <Campo
          rotulo="O que aconteceu?"
          valor={nota}
          aoMudar={setNota}
          exemplo="Uma frase já basta."
          variasLinhas
        />
        <Botao rotulo="Guardar no diário" aoTocar={() => setFolhaAberta(false)} />
      </FolhaInferior>
    </SafeAreaView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: ESPACO.g, gap: ESPACO.g },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO.p },
  aviso: { padding: ESPACO.p },
})
