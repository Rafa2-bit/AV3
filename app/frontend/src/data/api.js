const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

function getToken() {
  return localStorage.getItem('aerocode_token')
}

async function request(path, options = {}) {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers })

  if (res.status === 401) {
    localStorage.removeItem('aerocode_token')
    window.location.href = '/'
    return
  }

  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Erro na requisição')
  return data
}

export const api = {
  // Auth
  login: (login, senha) => request('/auth/login', { method: 'POST', body: JSON.stringify({ login, senha }) }),
  me: () => request('/auth/me'),

  // Aeronaves
  getAeronaves: () => request('/aeronaves'),
  getAeronave: (id) => request(`/aeronaves/${id}`),
  criarAeronave: (dados) => request('/aeronaves', { method: 'POST', body: JSON.stringify(dados) }),
  editarAeronave: (id, dados) => request(`/aeronaves/${id}`, { method: 'PUT', body: JSON.stringify(dados) }),
  deletarAeronave: (id) => request(`/aeronaves/${id}`, { method: 'DELETE' }),

  // Peças
  addPeca: (aeronaveId, dados) => request(`/aeronaves/${aeronaveId}/pecas`, { method: 'POST', body: JSON.stringify(dados) }),
  atualizarStatusPeca: (aeronaveId, pecaId, status) => request(`/aeronaves/${aeronaveId}/pecas/${pecaId}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deletarPeca: (aeronaveId, pecaId) => request(`/aeronaves/${aeronaveId}/pecas/${pecaId}`, { method: 'DELETE' }),

  // Etapas
  addEtapa: (aeronaveId, dados) => request(`/aeronaves/${aeronaveId}/etapas`, { method: 'POST', body: JSON.stringify(dados) }),
  iniciarEtapa: (aeronaveId, etapaId) => request(`/aeronaves/${aeronaveId}/etapas/${etapaId}/iniciar`, { method: 'PATCH' }),
  concluirEtapa: (aeronaveId, etapaId) => request(`/aeronaves/${aeronaveId}/etapas/${etapaId}/concluir`, { method: 'PATCH' }),
  addResponsavel: (aeronaveId, etapaId, funcionarioId) => request(`/aeronaves/${aeronaveId}/etapas/${etapaId}/responsaveis`, { method: 'POST', body: JSON.stringify({ funcionarioId }) }),
  removerResponsavel: (aeronaveId, etapaId, funcId) => request(`/aeronaves/${aeronaveId}/etapas/${etapaId}/responsaveis/${funcId}`, { method: 'DELETE' }),

  // Testes
  addTeste: (aeronaveId, dados) => request(`/aeronaves/${aeronaveId}/testes`, { method: 'POST', body: JSON.stringify(dados) }),
  deletarTeste: (aeronaveId, testeId) => request(`/aeronaves/${aeronaveId}/testes/${testeId}`, { method: 'DELETE' }),

  // Funcionários
  getFuncionarios: () => request('/funcionarios'),
  criarFuncionario: (dados) => request('/funcionarios', { method: 'POST', body: JSON.stringify(dados) }),
  editarFuncionario: (id, dados) => request(`/funcionarios/${id}`, { method: 'PUT', body: JSON.stringify(dados) }),

  // Relatórios
  gerarRelatorio: (aeronaveId) => request(`/relatorios/${aeronaveId}`),
}
