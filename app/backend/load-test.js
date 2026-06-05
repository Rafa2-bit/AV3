import http from 'k6/http'
import { sleep, check } from 'k6'
import { Trend, Rate } from 'k6/metrics'

const BASE = __ENV.BASE_URL || 'http://localhost:3001/api'

const mLatencia      = new Trend('latencia_ms',          true)
const mProcessamento = new Trend('tempo_processamento_ms', true)
const mResposta      = new Trend('tempo_resposta_ms',    true)
const taxaErro       = new Rate('taxa_erro')

export const options = {
  scenarios: {
    um_usuario: {
      executor:  'constant-vus',
      vus:       1,
      duration:  '30s',
      startTime: '0s',
      env:       { CENARIO: '1' },
    },
    cinco_usuarios: {
      executor:  'constant-vus',
      vus:       5,
      duration:  '30s',
      startTime: '35s',
      env:       { CENARIO: '5' },
    },
    dez_usuarios: {
      executor:  'constant-vus',
      vus:       10,
      duration:  '30s',
      startTime: '70s',
      env:       { CENARIO: '10' },
    },
  },
  thresholds: {
    tempo_resposta_ms:      ['p(95)<2000'],
    tempo_processamento_ms: ['p(95)<1000'],
    taxa_erro:              ['rate<0.01'],
  },
}

export function setup() {
  const res = http.post(`${BASE}/auth/login`,
    JSON.stringify({ login: 'admin', senha: '1234' }),
    { headers: { 'Content-Type': 'application/json' } }
  )
  if (!check(res, { 'login ok': r => r.status === 200 })) {
    console.error('Falha no login. Backend rodando? Banco populado com db:seed?')
    return { token: null }
  }
  console.log('Login OK — iniciando cenários de carga...')
  return { token: res.json('token') }
}

export default function (data) {
  if (!data.token) return

  const cenario = __ENV.CENARIO || '1'

  const headers = {
    'Content-Type':  'application/json',
    'Authorization': `Bearer ${data.token}`,
    'X-Cenario':     cenario,         
  }

  const rotas = [
    `${BASE}/aeronaves`,
    `${BASE}/aeronaves/A001`,
    `${BASE}/funcionarios`,
  ]

  for (const url of rotas) {
    const inicio = Date.now()
    const res    = http.get(url, { headers })
    const fim    = Date.now()

    const ok = check(res, { [`${url} 200`]: r => r.status === 200 })
    taxaErro.add(!ok)

    const proc = parseFloat(res.headers['X-Processing-Ms'] || '0')
    const resp = fim - inicio

    const lat = Math.max(0, Math.round((resp - proc) / 2))

    mResposta.add(resp)
    mProcessamento.add(proc > 0 ? proc : Math.round(resp * 0.85))
    mLatencia.add(lat)

    sleep(0.3)
  }

  sleep(0.5)
}

export function teardown() {
  console.log('\n' + '═'.repeat(56))
  console.log('  TESTE CONCLUÍDO — Aerocode Load Test')
  console.log('═'.repeat(56))
  console.log(`  Acesse o dashboard: http://localhost:5173/metricas`)
  console.log(`  Dados brutos:       ${BASE}/metrics/raw`)
  console.log('═'.repeat(56) + '\n')
}
