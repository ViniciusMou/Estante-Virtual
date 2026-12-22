import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useRota } from './useRota'

describe('useRota', () => {
  beforeEach(() => {
    // jsdom não implementa rolagem.
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  it('começa na tela do hash atual, sem marcar navegação', () => {
    window.location.hash = '#/biblioteca'
    const { result } = renderHook(() => useRota())
    expect(result.current).toMatchObject({ rota: 'biblioteca', navegou: false })
  })

  it('troca de tela quando o hash muda (inclusive pelo Voltar) e volta ao topo', async () => {
    const { result } = renderHook(() => useRota())
    expect(result.current.rota).toBe('indicacoes')

    act(() => {
      window.location.hash = '#/biblioteca'
    })

    await waitFor(() => expect(result.current.rota).toBe('biblioteca'))
    expect(result.current.navegou).toBe(true)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' })
  })

  it('âncora (#pilha) só rola: a tela continua a mesma', async () => {
    window.location.hash = '#/biblioteca'
    const { result } = renderHook(() => useRota())

    act(() => {
      window.location.hash = '#pilha'
    })
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(result.current.rota).toBe('biblioteca')
  })

  it('irPara muda o hash da tela', async () => {
    const { result } = renderHook(() => useRota())

    act(() => result.current.irPara('biblioteca'))

    expect(window.location.hash).toBe('#/biblioteca')
    await waitFor(() => expect(result.current.rota).toBe('biblioteca'))
  })

  it('irPara a tela em que já está só volta ao topo, sem criar histórico', () => {
    const { result } = renderHook(() => useRota())
    const tamanhoHistorico = window.history.length

    act(() => result.current.irPara('indicacoes'))

    expect(window.location.hash).toBe('#/')
    expect(window.history.length).toBe(tamanhoHistorico)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
  })
})
