import { act, useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Platform, sistema } from '../../tests/apoio/react-native'
import {
  achar,
  estaMarcada,
  estiloDe,
  nomeDe,
  renderizar,
  textoDe,
  tocar,
  todos,
} from '../../tests/apoio/renderizar'
import { AvisoComDesfazer } from './AvisoComDesfazer'
import { Botao } from './Botao'
import { Campo } from './Campo'
import { FolhaInferior } from './FolhaInferior'
import { ListaDeOpcoes } from './ListaDeOpcoes'
import { CORES } from './tokens'

beforeEach(() => {
  sistema.modo = 'light'
  sistema.reduzirMovimento = false
  sistema.anuncios = []
  Platform.OS = 'ios'
})

describe('Botao', () => {
  it('avisa o toque', async () => {
    const aoTocar = vi.fn()
    await tocar(
      await renderizar(<Botao rotulo="Guardar" aoTocar={aoTocar} />),
      'Pressable',
      'Guardar',
    )
    expect(aoTocar).toHaveBeenCalledOnce()
  })

  it('desativado, não responde e diz isso ao leitor de tela', async () => {
    Platform.OS = 'android'
    const tela = await renderizar(<Botao desativado rotulo="Guardar" aoTocar={() => {}} />)
    const { disabled, accessibilityState } = achar(tela, 'Pressable', 'Guardar').props
    expect(disabled).toBe(true)
    expect(accessibilityState).toEqual({ disabled: true, busy: false })
  })

  it('ocupado, não responde e diz que está trabalhando', async () => {
    Platform.OS = 'android'
    const tela = await renderizar(<Botao ocupado rotulo="Guardando…" aoTocar={() => {}} />)
    const { disabled, accessibilityState } = achar(tela, 'Pressable', 'Guardando…').props
    expect(disabled).toBe(true)
    expect(accessibilityState).toEqual({ disabled: true, busy: true })
  })

  it('no iPhone, não manda o estado que o React Native diria em inglês', async () => {
    const tela = await renderizar(<Botao ocupado rotulo="Guardando…" aoTocar={() => {}} />)
    const { accessibilityState } = achar(tela, 'Pressable', 'Guardando…').props
    expect(accessibilityState).toEqual({ disabled: true, busy: undefined })
  })

  it('segue o modo do sistema', async () => {
    const corDoRotulo = async () => {
      const tela = await renderizar(<Botao tipo="texto" rotulo="Ver" aoTocar={() => {}} />)
      return estiloDe(todos(tela, 'Text')[0]!).color
    }
    expect(await corDoRotulo()).toBe(CORES.claro.destaque)
    sistema.modo = 'dark'
    expect(await corDoRotulo()).toBe(CORES.escuro.destaque)
  })
})

describe('Campo', () => {
  it('leva rótulo, erro e ajuda ao leitor de tela', async () => {
    const tela = await renderizar(
      <Campo rotulo="Horas" valor="27" aoMudar={() => {}} erro="Use até 24." ajuda="Opcional." />,
    )
    const { accessibilityLabel, accessibilityHint } = todos(tela, 'TextInput')[0]!.props
    expect(accessibilityLabel).toBe('Horas')
    expect(accessibilityHint).toBe('Use até 24. Opcional.')
  })

  // O nome não pode ir como accessibilityLabel: ele entraria no lugar do que a pessoa escreveu.
  it('no Android, o nome vem do texto acima do campo', async () => {
    Platform.OS = 'android'
    const tela = await renderizar(
      <>
        <Campo rotulo="Senha" valor="" aoMudar={() => {}} />
        <Campo rotulo="Horas" valor="27" aoMudar={() => {}} />
      </>,
    )
    const campos = todos(tela, 'TextInput')
    expect(campos.map(({ props }) => props.accessibilityLabel)).toEqual([undefined, undefined])
    expect(campos.map(nomeDe)).toEqual(['Senha', 'Horas'])
  })

  it('mostra o erro por escrito, não só na borda', async () => {
    const tela = await renderizar(
      <Campo rotulo="Horas" valor="27" aoMudar={() => {}} erro="Use até 24." />,
    )
    expect(estiloDe(todos(tela, 'TextInput')[0]!).borderColor).toBe(CORES.claro.perigo)
    expect(() => achar(tela, 'Text', 'Use até 24.')).not.toThrow()
  })

  it('anuncia o erro quando ele surge ou muda, uma vez só em cada sistema', async () => {
    function Horas() {
      const [valor, setValor] = useState('1')
      const erro = valor === '' ? 'Diga quantas.' : Number(valor) > 24 ? 'Use até 24.' : undefined
      return <Campo rotulo="Horas" valor={valor} aoMudar={setValor} erro={erro} />
    }
    const digitar = async (...valores: string[]) => {
      const tela = await renderizar(<Horas />)
      for (const valor of valores) {
        const { onChangeText } = todos(tela, 'TextInput')[0]!.props
        await act(async () => (onChangeText as (valor: string) => void)(valor))
      }
      return tela
    }

    await digitar('2')
    expect(sistema.anuncios).toEqual([])
    await digitar('27', '270', '')
    expect(sistema.anuncios).toEqual(['Use até 24.', 'Diga quantas.'])

    Platform.OS = 'android'
    const tela = await digitar('27')
    expect(sistema.anuncios).toHaveLength(2)
    const avisos = todos(tela, 'View').filter((no) => no.props.accessibilityLiveRegion === 'polite')
    expect(avisos.map(textoDe)).toEqual(['Use até 24.'])
  })

  it('a borda muda com o foco', async () => {
    const tela = await renderizar(<Campo rotulo="Horas" valor="" aoMudar={() => {}} />)
    const campo = todos(tela, 'TextInput')[0]!
    expect(estiloDe(campo).borderColor).toBe(CORES.claro.contorno)
    await act(async () => (campo.props.onFocus as () => void)())
    expect(estiloDe(todos(tela, 'TextInput')[0]!).borderColor).toBe(CORES.claro.destaque)
  })
})

describe('ListaDeOpcoes', () => {
  const opcoes = [
    { valor: 'sim', rotulo: 'Sim' },
    { valor: 'nao', rotulo: 'Não' },
  ] as const

  it('com uma escolha, troca a opção', async () => {
    const aoEscolher = vi.fn()
    const tela = await renderizar(
      <ListaDeOpcoes rotulo="Aconteceu?" opcoes={opcoes} escolhida="sim" aoEscolher={aoEscolher} />,
    )
    expect(todos(tela, 'Pressable').map(estaMarcada)).toEqual([true, false])
    await tocar(tela, 'Pressable', 'Não')
    expect(aoEscolher).toHaveBeenCalledWith('nao')
  })

  it('com várias, marca e desmarca', async () => {
    const aoEscolher = vi.fn()
    const tela = await renderizar(
      <ListaDeOpcoes
        varias
        rotulo="Quais?"
        opcoes={opcoes}
        escolhidas={['sim']}
        aoEscolher={aoEscolher}
      />,
    )
    expect(todos(tela, 'Pressable').map(estaMarcada)).toEqual([true, false])
    await tocar(tela, 'Pressable', 'Não')
    expect(aoEscolher).toHaveBeenLastCalledWith(['sim', 'nao'])
    await tocar(tela, 'Pressable', 'Sim')
    expect(aoEscolher).toHaveBeenLastCalledWith([])
  })
})

// No iPhone, o React Native diz “radio button”, “checkbox” e “checked” em inglês. Os papéis e estados do
// próprio VoiceOver saem no idioma do aparelho.
it.each([
  ['android', false, 'radio', { checked: true }],
  ['android', true, 'checkbox', { checked: true }],
  ['ios', false, 'button', { selected: true }],
  ['ios', true, 'switch', { checked: true }],
] as const)(
  'no %s, com várias: %s, a opção marcada é %s',
  async (sistemaAtual, varias, papel, estado) => {
    Platform.OS = sistemaAtual
    const lista = {
      rotulo: 'Quais?',
      opcoes: [{ valor: 'sim', rotulo: 'Sim' }],
      aoEscolher: () => {},
    }
    const tela = await renderizar(
      varias ? (
        <ListaDeOpcoes {...lista} varias escolhidas={['sim']} />
      ) : (
        <ListaDeOpcoes {...lista} escolhida="sim" />
      ),
    )
    const { accessibilityRole, accessibilityState } = achar(tela, 'Pressable', 'Sim').props
    expect([accessibilityRole, accessibilityState]).toEqual([papel, estado])
  },
)

describe('AvisoComDesfazer', () => {
  const montar = (aoDesfazer = () => {}, aoFechar = () => {}) =>
    renderizar(
      <AvisoComDesfazer
        mensagem="Registro apagado."
        textoDesfazer="Desfazer"
        aoDesfazer={aoDesfazer}
        textoFechar="Fechar aviso"
        aoFechar={aoFechar}
      />,
    )

  it('desfaz e fecha', async () => {
    const aoDesfazer = vi.fn()
    const aoFechar = vi.fn()
    const tela = await montar(aoDesfazer, aoFechar)
    await tocar(tela, 'Pressable', 'Desfazer')
    expect(aoDesfazer).toHaveBeenCalledOnce()
    expect(aoFechar).not.toHaveBeenCalled()
    await tocar(tela, 'Pressable', 'Fechar aviso')
    expect(aoFechar).toHaveBeenCalledOnce()
  })

  it('é anunciado uma vez só em cada sistema', async () => {
    await montar()
    expect(sistema.anuncios).toEqual(['Registro apagado.'])
    Platform.OS = 'android'
    await montar()
    expect(sistema.anuncios).toHaveLength(1)
  })
})

describe('FolhaInferior', () => {
  const montar = (visivel: boolean, aoFechar = () => {}) =>
    renderizar(
      <FolhaInferior
        visivel={visivel}
        titulo="Novo registro"
        textoFechar="Fechar"
        aoFechar={aoFechar}
      >
        {null}
      </FolhaInferior>,
    )

  it('só aparece quando visível', async () => {
    expect(todos(await montar(false), 'Modal')).toEqual([])
    expect(todos(await montar(true), 'Modal')).toHaveLength(1)
  })

  it('fecha pelo botão, pelo toque fora e pelo Voltar do Android', async () => {
    const aoFechar = vi.fn()
    const tela = await montar(true, aoFechar)
    await tocar(tela, 'Pressable', 'Fechar')
    await tocar(tela, 'Pressable', '')
    await act(async () => (todos(tela, 'Modal')[0]!.props.onRequestClose as () => void)())
    expect(aoFechar).toHaveBeenCalledTimes(3)
  })

  it('não se move com “reduzir movimento”', async () => {
    expect(todos(await montar(true), 'Modal')[0]!.props.animationType).toBe('fade')
    sistema.reduzirMovimento = true
    expect(todos(await montar(true), 'Modal')[0]!.props.animationType).toBe('none')
  })
})
