# Textos

Os textos da interface, uma pasta por idioma e um arquivo por funcionalidade. Os termos que mudam conforme o lugar da escola, como PEI, vêm de [`src/localidades/`](../localidades/README.md).

Cada arquivo é uma função que recebe os termos:

```ts
export const plan = ({ plan: { acronym } }: Terms) => ({
  title: 'Plano escolar',
  description: `Aqui vão ficar as metas e os apoios do ${acronym}, copiados pela família.`,
})
```

A tela lê o texto pronto:

```tsx
const { plan } = useTextos()
```

## Acrescentar textos

1. Crie `pt-BR/<funcionalidade>.ts`, com o mesmo nome no `export`.
2. Acrescente a linha em `pt-BR/index.ts`.

- Nunca escreva na tela uma sigla ou um papel que muda de lugar. Use os termos.
- Leia os textos dentro do componente. Guardados em uma constante ou no estado, eles não mudam com a localidade.
- Texto com número é uma função: `days: (n: number) => (n === 1 ? '1 dia' : n + ' dias')`.
- Escreva no [tom das convenções](../../docs/design/conventions/interface.md#tom) e com as palavras do [glossário](../../docs/GLOSSARY.md).
