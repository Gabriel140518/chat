import { describe, expect, it, vi } from 'vitest'
import { buscarNovidade } from '@/app/atualizacao'

const registroQue = (...respostas: ('falha' | 'ok')[]) => {
  const update = vi.fn(async () => {
    if (respostas.shift() === 'falha') throw new TypeError('Load failed')
    return {} as ServiceWorkerRegistration
  })
  return { update }
}

describe('busca de versão nova', () => {
  it('não repete quando dá certo de primeira', async () => {
    const r = registroQue('ok')
    await buscarNovidade(r, 0)
    expect(r.update).toHaveBeenCalledTimes(1)
  })

  it('supera uma falha isolada, comum logo depois de a conexão voltar', async () => {
    const r = registroQue('falha', 'ok')
    await buscarNovidade(r, 0)
    expect(r.update).toHaveBeenCalledTimes(2)
  })

  it('avisa quando a falha persiste', async () => {
    const r = registroQue('falha', 'falha')
    await expect(buscarNovidade(r, 0)).rejects.toThrow('Load failed')
    expect(r.update).toHaveBeenCalledTimes(2)
  })
})
