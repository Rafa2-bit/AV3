import { createContext, useContext, useState, useEffect } from 'react'
import { api } from './api'
import { mockAeronaves, mockFuncionarios, mockUsuarios } from './mockData'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

async function backendDisponivel() {
  try {
    const res = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:3001/api') + '/health', { signal: AbortSignal.timeout(2000) })
    return res.ok
  } catch {
    return false
  }
}

function normalizarAeronaves(lista) {
  return lista.map(a => ({
    ...a,
    pecas:  a.pecas  || [],
    testes: a.testes || [],
    etapas: (a.etapas || []).map(e => ({
      ...e,
      responsaveis: Array.isArray(e.responsaveis) ? e.responsaveis : [],
    })),
  }))
}

export function AppProvider({ children }) {
  const [aeronaves, setAeronaves]         = useState([])
  const [funcionarios, setFuncionarios]   = useState([])
  const [usuarioLogado, setUsuarioLogado] = useState(null)
  const [loading, setLoading]             = useState(false)
  const [modoOffline, setModoOffline]     = useState(false)
  const [usuarios, setUsuarios]           = useState(mockUsuarios)

  useEffect(() => {
    const token   = localStorage.getItem('aerocode_token')
    const userRaw = localStorage.getItem('aerocode_user')
    if (token && userRaw) {
      setUsuarioLogado(JSON.parse(userRaw))
      carregarDados()
    }
  }, [])

  async function carregarDados() {
    setLoading(true)
    const online = await backendDisponivel()
    if (!online) {
      setModoOffline(true)
      setAeronaves(normalizarAeronaves(mockAeronaves))
      setFuncionarios(mockFuncionarios)
      setLoading(false)
      return
    }
    setModoOffline(false)
    try {
      const [aero, funcs] = await Promise.all([api.getAeronaves(), api.getFuncionarios()])
      setAeronaves(normalizarAeronaves(aero))
      setFuncionarios(funcs)
    } catch (err) {
      console.error('Erro ao carregar dados:', err)
      setModoOffline(true)
      setAeronaves(normalizarAeronaves(mockAeronaves))
      setFuncionarios(mockFuncionarios)
    } finally {
      setLoading(false)
    }
  }

  // ── Auth
  async function login(loginStr, senha) {
    const online = await backendDisponivel()

    if (!online) {
      const u = mockUsuarios.find(u => u.login === loginStr && u.senha === senha)
      if (!u) return false
      const func = mockFuncionarios.find(f => f.id === u.funcionarioId)
      const userData = { funcionarioId: u.funcionarioId, login: u.login, nivel: u.nivel, nome: func?.nome || loginStr }
      localStorage.setItem('aerocode_token', 'offline-token')
      localStorage.setItem('aerocode_user', JSON.stringify(userData))
      setUsuarioLogado(userData)
      setModoOffline(true)
      setAeronaves(normalizarAeronaves(mockAeronaves))
      setFuncionarios(mockFuncionarios)
      return true
    }

    try {
      const data = await api.login(loginStr, senha)
      localStorage.setItem('aerocode_token', data.token)
      localStorage.setItem('aerocode_user', JSON.stringify(data.usuario))
      setUsuarioLogado(data.usuario)
      await carregarDados()
      return true
    } catch { return false }
  }

  function logout() {
    localStorage.removeItem('aerocode_token')
    localStorage.removeItem('aerocode_user')
    setUsuarioLogado(null)
    setAeronaves([])
    setFuncionarios([])
    setModoOffline(false)
  }

  function pode(acao) {
    const nivel = usuarioLogado?.nivel
    const permissoes = {
      administrador: ['ver','criar','editar','excluir','relatorio'],
      engenheiro:    ['ver','criar','editar','relatorio'],
      operador:      ['ver'],
    }
    return permissoes[nivel]?.includes(acao) ?? false
  }

  function getAeronave(id) { return aeronaves.find(a => a.id === id) }


  async function addAeronave(dados) {
    if (modoOffline) {
      const nova = { ...dados, pecas:[], etapas:[], testes:[] }
      setAeronaves(list => [...list, nova])
      return nova
    }
    const nova = await api.criarAeronave(dados)
    setAeronaves(list => [...list, normalizarAeronaves([nova])[0]])
    return nova
  }

  async function editarAeronave(id, dados) {
    if (modoOffline) {
      setAeronaves(list => list.map(a => a.id !== id ? a : { ...a, ...dados }))
      return
    }
    await api.editarAeronave(id, dados)
    const atualizada = await api.getAeronave(id)
    setAeronaves(list => list.map(a => a.id !== id ? a : normalizarAeronaves([atualizada])[0]))
  }

  async function addPeca(aeronaveId, peca) {
    if (modoOffline) {
      const novaPeca = { id: `P${Date.now()}`, ...peca }
      setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : { ...a, pecas: [...a.pecas, novaPeca] }))
      return
    }
    const novaPeca = await api.addPeca(aeronaveId, peca)
    setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : { ...a, pecas: [...a.pecas, novaPeca] }))
  }

  async function atualizarStatusPeca(aeronaveId, pecaId, novoStatus) {
    if (modoOffline) {
      setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : {
        ...a, pecas: a.pecas.map(p => p.id !== pecaId ? p : { ...p, status: novoStatus })
      }))
      return
    }
    const atualizada = await api.atualizarStatusPeca(aeronaveId, pecaId, novoStatus)
    setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : {
      ...a, pecas: a.pecas.map(p => p.id !== pecaId ? p : atualizada)
    }))
  }

  async function addEtapa(aeronaveId, etapa) {
    if (modoOffline) {
      const novaEtapa = { id: `E${Date.now()}`, status: 'Pendente', responsaveis: [], ...etapa,
        ordem: (aeronaves.find(a=>a.id===aeronaveId)?.etapas.length || 0) + 1 }
      setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : { ...a, etapas: [...a.etapas, novaEtapa] }))
      return
    }
    const novaEtapa = await api.addEtapa(aeronaveId, etapa)
    const normalizada = { ...novaEtapa, responsaveis: novaEtapa.responsaveis || [] }
    setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : { ...a, etapas: [...a.etapas, normalizada] }))
  }

  async function iniciarEtapa(aeronaveId, etapaId) {
    if (modoOffline) {
      setAeronaves(list => list.map(a => {
        if (a.id !== aeronaveId) return a
        const etapa = a.etapas.find(e => e.id === etapaId)
        if (!etapa) return a
        if (etapa.ordem > 1) {
          const anterior = a.etapas.find(e => e.ordem === etapa.ordem - 1)
          if (anterior && anterior.status !== 'Concluída') return a
        }
        return { ...a, etapas: a.etapas.map(e => e.id !== etapaId ? e : { ...e, status: 'Em andamento' }) }
      }))
      return
    }
    const etapaAtualizada = await api.iniciarEtapa(aeronaveId, etapaId)
    const normalizada = { ...etapaAtualizada, responsaveis: etapaAtualizada.responsaveis || [] }
    setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : {
      ...a, etapas: a.etapas.map(e => e.id !== etapaId ? e : normalizada)
    }))
  }

  async function concluirEtapa(aeronaveId, etapaId) {
    if (modoOffline) {
      setAeronaves(list => list.map(a => {
        if (a.id !== aeronaveId) return a
        const novasEtapas = a.etapas.map(e => e.id !== etapaId ? e : { ...e, status: 'Concluída' })
        const todasConcluidas = novasEtapas.every(e => e.status === 'Concluída')
        return { ...a, etapas: novasEtapas, status: todasConcluidas ? 'Concluída' : a.status }
      }))
      return
    }
    const aeronaveAtualizada = await api.concluirEtapa(aeronaveId, etapaId)
    setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : normalizarAeronaves([aeronaveAtualizada])[0]))
  }

  async function addResponsavel(aeronaveId, etapaId, funcId) {
    if (!modoOffline) await api.addResponsavel(aeronaveId, etapaId, funcId)
    setAeronaves(list => list.map(a => {
      if (a.id !== aeronaveId) return a
      return { ...a, etapas: a.etapas.map(e => {
        if (e.id !== etapaId) return e
        const resps = e.responsaveis || []
        if (resps.includes(funcId)) return e
        return { ...e, responsaveis: [...resps, funcId] }
      })}
    }))
  }

  async function removerResponsavel(aeronaveId, etapaId, funcId) {
    if (!modoOffline) await api.removerResponsavel(aeronaveId, etapaId, funcId)
    setAeronaves(list => list.map(a => {
      if (a.id !== aeronaveId) return a
      return { ...a, etapas: a.etapas.map(e => {
        if (e.id !== etapaId) return e
        return { ...e, responsaveis: (e.responsaveis || []).filter(r => r !== funcId) }
      })}
    }))
  }

  async function addTeste(aeronaveId, teste) {
    if (modoOffline) {
      const novoTeste = { id: `T${Date.now()}`, ...teste }
      setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : { ...a, testes: [...a.testes, novoTeste] }))
      return
    }
    const novoTeste = await api.addTeste(aeronaveId, teste)
    setAeronaves(list => list.map(a => a.id !== aeronaveId ? a : { ...a, testes: [...a.testes, novoTeste] }))
  }

  async function addFuncionario(dados) {
    if (modoOffline) {
      const novoFunc = { id: String(funcionarios.length + 1).padStart(2,'0'), ...dados }
      setFuncionarios(list => [...list, novoFunc])
      return novoFunc
    }
    const novo = await api.criarFuncionario(dados)
    setFuncionarios(list => [...list, novo])
    return novo
  }

  async function editarFuncionario(id, dados) {
    if (modoOffline) {
      setFuncionarios(list => list.map(f => f.id !== id ? f : { ...f, ...dados }))
      return
    }
    const atualizado = await api.editarFuncionario(id, dados)
    setFuncionarios(list => list.map(f => f.id !== id ? f : atualizado))
  }

  async function gerarRelatorio(aeronaveId) {
    if (!modoOffline) {
      const data = await api.gerarRelatorio(aeronaveId)
      return data.texto
    }
    const a = aeronaves.find(x => x.id === aeronaveId)
    if (!a) return ''
    const linhas = [
      '='.repeat(60),
      'RELATÓRIO FINAL DE AERONAVE — AEROCODE',
      '='.repeat(60),
      `Aeronave : ${a.id} — ${a.modelo}`,
      `Tipo     : ${a.tipo}`,
      `Cliente  : ${a.cliente}`,
      `Entrega  : ${a.dataEntrega || 'A definir'}`,
      `Status   : ${a.status}`,
      `Capacidade: ${a.capacidade} pax | Alcance: ${a.alcance} km`,
      '',
      '── ETAPAS REALIZADAS ─────────────────────────────────────',
      ...a.etapas.map(e => {
        const resps = (e.responsaveis || []).map(rid => {
          const f = funcionarios.find(f => f.id === rid)
          return f ? f.nome : rid
        }).join(', ')
        return `  [${e.status.padEnd(13)}] ${e.nome} | Prazo: ${e.prazo} | Resp: ${resps || 'Não designado'}`
      }),
      '',
      '── PEÇAS UTILIZADAS ──────────────────────────────────────',
      ...a.pecas.map(p => `  ${p.nome} | ${p.tipo} | Fornecedor: ${p.fornecedor} | Status: ${p.status}`),
      '',
      '── TESTES REALIZADOS ─────────────────────────────────────',
      ...a.testes.map(t => `  [${t.resultado}] ${t.tipo}`),
      '',
      '='.repeat(60),
      `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
      '='.repeat(60),
    ]
    return linhas.join('\n')
  }

  return (
    <Ctx.Provider value={{
      aeronaves, funcionarios, usuarioLogado, loading, modoOffline,
      login, logout, pode,
      addAeronave, editarAeronave, getAeronave,
      addPeca, atualizarStatusPeca,
      addEtapa, iniciarEtapa, concluirEtapa, addResponsavel, removerResponsavel,
      addTeste,
      addFuncionario, editarFuncionario,
      gerarRelatorio,
    }}>
      {children}
    </Ctx.Provider>
  )
}
