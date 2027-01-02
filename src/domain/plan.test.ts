import { expect, it } from 'vitest'

import { isOpenGoal, goalQuestion, prepareSupport, prepareGoal } from './plan'

it.each([undefined, null, '', '   '])('a goal with criterion %j is open', (criterion) => {
  const goal = prepareGoal({ text: 'Participar das conversas em grupo', criterion })
  expect(goal.criterion).toBeNull()
  expect(isOpenGoal(goal)).toBe(true)
})

it('a goal with a criterion is not open', () => {
  const goal = prepareGoal({ text: 'Começar a tarefa', criterion: ' Em 3 de 5 atividades ' })
  expect(goal.criterion).toBe('Em 3 de 5 atividades')
  expect(isOpenGoal(goal)).toBe(false)
})

it.each([
  { criterion: null, archived: false, expected: 'Como saber?' },
  { criterion: 'Em 3 de 5 atividades', archived: false, expected: null },
  { criterion: null, archived: true, expected: null },
  { criterion: 'Em 3 de 5 atividades', archived: true, expected: null },
])(
  'with criterion $criterion and archived $archived, the question is $expected',
  ({ expected, ...goal }) => {
    expect(goalQuestion(goal, 'Como saber?')).toBe(expected)
  },
)

it('goal and support need a sentence', () => {
  expect(() => prepareGoal({ text: ' ' })).toThrow('Dados inválidos: text')
  expect(() => prepareSupport({ text: ' ' })).toThrow('Dados inválidos: text')
})
