import { useState, useEffect, useRef } from 'react'
import styles from './Metricas.module.css'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

const COR = {
  latencia:     '#F59E0B',
  processamento:'#0EA5E9',  
  resposta:     '#10B981',   
  grid:         '#0F2236',
  texto:        '#64748B',
}

const CENARIOS = ['1 usuário', '5 usuários', '10 usuários']
const KEYS     = ['1', '5', '10']

function BarChart({ dados, cor, titulo, unidade = 'ms', max: maxProp }) {
  const max = maxProp || Math.max(...dados.map(d => d.valor), 1) * 1.25

  return (
    <div className={styles.chartWrap}>
      <div className={styles.chartTitulo}>{titulo}</div>
      <svg viewBox="0 0 320 160" className={styles.svg}>
        {/* Linhas de grade */}
        {[0, 0.25, 0.5, 0.75, 1].map(t => {
          const y = 130 - t * 110
          const val = Math.round(max * t)
          return (
            <g key={t}>
              <line x1="40" y1={y} x2="310" y2={y} stroke={COR.grid} strokeWidth="1" />
              <text x="35" y={y + 4} textAnchor="end" fontSize="9" fill={COR.texto}>{val}</text>
            </g>
          )
        })}

        {/* Barras */}
        {dados.map((d, i) => {
          const barW  = 58
          const gap   = 18
          const x     = 50 + i * (barW + gap)
          const h     = Math.max(2, (d.valor / max) * 110)
          const y     = 130 - h

          return (
            <g key={i}>
              {/* Barra com gradiente */}
              <defs>
                <linearGradient id={`grad-${titulo}-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={cor} stopOpacity="1" />
                  <stop offset="100%" stopColor={cor} stopOpacity="0.3" />
                </linearGradient>
              </defs>
              <rect
                x={x} y={y} width={barW} height={h}
                fill={`url(#grad-${titulo}-${i})`}
                rx="3"
              />
              {/* Valor no topo */}
              <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize="11" fill={cor} fontWeight="bold">
                {d.valor}
              </text>
              {/* Label embaixo */}
              <text x={x + barW / 2} y={148} textAnchor="middle" fontSize="10" fill={COR.texto}>
                {d.label}
              </text>
            </g>
          )
        })}

        {/* Unidade */}
        <text x="312" y="138" fontSize="9" fill={COR.texto}>{unidade}</text>
      </svg>
    </div>
  )
}


function LineChart({ series, titulo }) {
  const max = Math.max(...series.flatMap(s => s.dados.map(d => d.valor)), 1) * 1.2
  const xs  = [60, 160, 260]

  function pontos(dados) {
    return dados.map((d, i) => `${xs[i]},${130 - (d.valor / max) * 100}`).join(' ')
  }

  return (
    <div className={styles.chartWrap} style={{ gridColumn: '1 / -1' }}>
      <div className={styles.chartTitulo}>{titulo}</div>
      <div className={styles.legendaWrap}>
        {series.map(s => (
          <div key={s.nome} className={styles.legendaItem}>
            <span className={styles.legendaDot} style={{ background: s.cor }} />
            {s.nome}
          </div>
        ))}
      </div>
      <svg viewBox="0 0 320 160" className={styles.svg}>
        {/* Grade */}
        {[0, 0.25, 0.5, 0.75, 1].map(t => {
          const y   = 130 - t * 100
          const val = Math.round(max * t)
          return (
            <g key={t}>
              <line x1="40" y1={y} x2="300" y2={y} stroke={COR.grid} strokeWidth="1" />
              <text x="35" y={y + 4} textAnchor="end" fontSize="9" fill={COR.texto}>{val}</text>
            </g>
          )
        })}

        {/* Linhas */}
        {series.map(s => (
          <g key={s.nome}>
            <polyline
              points={pontos(s.dados)}
              fill="none" stroke={s.cor} strokeWidth="2"
              strokeLinejoin="round" strokeLinecap="round"
            />
            {s.dados.map((d, i) => (
              <circle key={i} cx={xs[i]} cy={130 - (d.valor / max) * 100} r="4"
                fill={s.cor} stroke="#050C14" strokeWidth="1.5" />
            ))}
          </g>
        ))}

        {/* Labels eixo X */}
        {['1 usr', '5 usr', '10 usr'].map((l, i) => (
          <text key={i} x={xs[i]} y={148} textAnchor="middle" fontSize="10" fill={COR.texto}>{l}</text>
        ))}
        <text x="302" y="138" fontSize="9" fill={COR.texto}>ms</text>
      </svg>
    </div>
  )
}

function TabelaResumo({ dados }) {
  return (
    <div className={styles.tabelaWrap}>
      <div className={styles.chartTitulo}>Tabela Resumo — Médias por Cenário (ms)</div>
      <table className={styles.tabela}>
        <thead>
          <tr>
            <th>Usuários Simultâneos</th>
            <th style={{ color: COR.latencia }}>Latência Média</th>
            <th style={{ color: COR.processamento }}>Tempo de Processamento</th>
            <th style={{ color: COR.resposta }}>Tempo de Resposta</th>
            <th>Nº de Requisições</th>
          </tr>
        </thead>
        <tbody>
          {CENARIOS.map((label, i) => {
            const k = KEYS[i]
            const d = dados[k]
            return (
              <tr key={k}>
                <td className={styles.tdDestaque}>{label}</td>
                <td style={{ color: COR.latencia }}>{d?.avgLatencyMs ?? '—'} ms</td>
                <td style={{ color: COR.processamento }}>{d?.avgProcessingMs ?? '—'} ms</td>
                <td style={{ color: COR.resposta }}>{d?.avgResponseMs ?? '—'} ms</td>
                <td>{d?.count ?? 0}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function Metricas() {
  const [dados, setDados]         = useState(null)
  const [loading, setLoading]     = useState(false)
  const [erro, setErro]           = useState(null)
  const [lastUpdate, setLastUpdate] = useState(null)
  const intervalRef               = useRef(null)

  async function buscarMetricas() {
    setLoading(true)
    setErro(null)
    try {
      const token = localStorage.getItem('aerocode_token')
      const res = await fetch(`${BASE}/metrics`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`Erro ${res.status}`)
      const json = await res.json()
      setDados(json)
      setLastUpdate(new Date())
    } catch (e) {
      setErro('Não foi possível conectar ao backend. Certifique-se de que o servidor está rodando.')
    } finally {
      setLoading(false)
    }
  }

  async function resetarMetricas() {
    if (!confirm('Apagar todos os dados de métricas e começar do zero?')) return
    try {
      const token = localStorage.getItem('aerocode_token')
      await fetch(`${BASE}/metrics/reset`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      setDados(null)
      setLastUpdate(null)
    } catch {
      alert('Erro ao resetar métricas.')
    }
  }

  useEffect(() => {
    buscarMetricas()
    intervalRef.current = setInterval(buscarMetricas, 5000)
    return () => clearInterval(intervalRef.current)
  }, [])

  

  const byUsers = dados?.byUsers || {}

  
  const dadosLatencia = KEYS.map((k, i) => ({
    label: CENARIOS[i].replace(' usuário', ' usr').replace(' usuários', ' usr'),
    valor: byUsers[k]?.avgLatencyMs || 0,
  }))
  const dadosProc = KEYS.map((k, i) => ({
    label: CENARIOS[i].replace(' usuário', ' usr').replace(' usuários', ' usr'),
    valor: byUsers[k]?.avgProcessingMs || 0,
  }))
  const dadosResp = KEYS.map((k, i) => ({
    label: CENARIOS[i].replace(' usuário', ' usr').replace(' usuários', ' usr'),
    valor: byUsers[k]?.avgResponseMs || 0,
  }))

  const maxGlobal = Math.max(
    ...Object.values(byUsers).flatMap(d => [d.avgLatencyMs, d.avgProcessingMs, d.avgResponseMs]),
    1
  ) * 1.3

  const seriesComparativo = [
    { nome: 'Latência',           cor: COR.latencia,      dados: dadosLatencia },
    { nome: 'Processamento',      cor: COR.processamento, dados: dadosProc },
    { nome: 'Tempo de Resposta',  cor: COR.resposta,      dados: dadosResp },
  ]

  const semDados = !dados || dados.total === 0

  return (
    <div className={styles.page}>
      {/* Cabeçalho */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.titulo}>Dashboard de Métricas</h1>
          <p className={styles.subtitulo}>
            Latência · Tempo de Processamento · Tempo de Resposta
            {lastUpdate && (
              <span className={styles.update}>
                &nbsp;· Atualizado às {lastUpdate.toLocaleTimeString('pt-BR')}
              </span>
            )}
          </p>
        </div>
        <div style={{display:'flex',gap:10}}>
          <button className="btn btn-secondary" onClick={resetarMetricas}>🗑 Resetar dados</button>
          <button className="btn btn-primary" onClick={buscarMetricas} disabled={loading}>
            {loading ? 'Carregando...' : '↻ Atualizar'}
          </button>
        </div>
      </div>

      {/* Erro */}
      {erro && (
        <div className={styles.erroBox}>
          <strong>⚠ Backend offline</strong><br />
          {erro}
        </div>
      )}

      {/* Cards de totais */}
      {dados && (
        <div className={styles.statsRow}>
          {[
            { label: 'Total de Requisições', valor: dados.total },
            { label: 'Req. com 1 usuário',   valor: byUsers['1']?.count  || 0 },
            { label: 'Req. com 5 usuários',  valor: byUsers['5']?.count  || 0 },
            { label: 'Req. com 10 usuários', valor: byUsers['10']?.count || 0 },
          ].map(s => (
            <div key={s.label} className={styles.statCard}>
              <div className={styles.statLabel}>{s.label}</div>
              <div className={styles.statValor}>{s.valor}</div>
            </div>
          ))}
        </div>
      )}

      {/* Estado sem dados */}
      {semDados && !erro && (
        <div className={styles.semDados}>
          <div className={styles.semDadosIcone}>📡</div>
          <div className={styles.semDadosTitulo}>Aguardando dados de medição</div>
          <p className={styles.semDadosTexto}>
            Nenhuma requisição foi registrada ainda. Para coletar as métricas, execute o script de teste de carga:
          </p>
          <div className={styles.codeBox}>
            <span className={styles.codeComment}># Instale o k6 (Windows): winget install k6</span>{'\n'}
            <span className={styles.codeComment}># Instale o k6 (Ubuntu):  sudo snap install k6</span>{'\n\n'}
            <span className={styles.codeCmd}>k6 run load-test.js</span>
          </div>
          <p className={styles.semDadosTexto} style={{ marginTop: 8 }}>
            Os gráficos serão preenchidos automaticamente enquanto o teste roda.
          </p>
        </div>
      )}

      {/* Gráficos */}
      {!semDados && (
        <>
          <div className={styles.secaoTitulo}>Métricas Individuais por Cenário</div>
          <div className={styles.chartsGrid}>
            <BarChart
              dados={dadosLatencia}
              cor={COR.latencia}
              titulo="Latência de Rede (ms)"
              max={maxGlobal}
            />
            <BarChart
              dados={dadosProc}
              cor={COR.processamento}
              titulo="Tempo de Processamento (ms)"
              max={maxGlobal}
            />
            <BarChart
              dados={dadosResp}
              cor={COR.resposta}
              titulo="Tempo de Resposta Total (ms)"
              max={maxGlobal}
            />
            <LineChart
              series={seriesComparativo}
              titulo="Comparativo — Evolução por Carga de Usuários"
            />
          </div>

          <div className={styles.secaoTitulo}>Tabela de Dados</div>
          <TabelaResumo dados={byUsers} />

          <div className={styles.metodologiaBox}>
            <div className={styles.metodologiaTitulo}>📋 Metodologia de Medição</div>
            <p>
              As métricas foram coletadas automaticamente pelo middleware de instrumentação
              presente em todas as rotas do servidor Node.js. Para cada requisição HTTP, são registrados:
            </p>
            <ul>
              <li>
                <strong style={{ color: COR.processamento }}>Tempo de processamento:</strong> medido
                com <code>performance.now()</code> dentro do servidor, do momento em que o Express recebe
                a requisição até o instante em que a resposta é preparada. Representa o trabalho
                efetivo realizado pelo servidor (queries ao banco, regras de negócio, serialização).
              </li>
              <li>
                <strong style={{ color: COR.latencia }}>Latência:</strong> estimada como
                <code> (tempo_resposta − tempo_processamento) / 2</code>, assumindo simetria de rede
                (atraso de ida ≈ atraso de volta). Esse método é adequado para redes locais e LAN.
              </li>
              <li>
                <strong style={{ color: COR.resposta }}>Tempo de resposta:</strong> soma total
                percebida pelo cliente, medida do envio da requisição até o recebimento da resposta
                completa. É o indicador mais próximo da experiência real do usuário.
              </li>
            </ul>
            <p>
              Os cenários de carga (1, 5 e 10 usuários simultâneos) foram gerados com o script
              <code> load-test.js</code> usando a ferramenta <strong>k6</strong>, executando sequências
              de requisições reais às rotas <code>/aeronaves</code>, <code>/aeronaves/A001</code> e
              <code>/funcionarios</code> por 30 segundos cada.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
