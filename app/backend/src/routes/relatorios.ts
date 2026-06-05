import { Router } from 'express'
import prisma from '../prisma'
import { requireAuth, requireNivel } from '../middleware/auth'

export const relatoriosRouter = Router()
relatoriosRouter.use(requireAuth)
relatoriosRouter.use(requireNivel('administrador', 'engenheiro'))

relatoriosRouter.get('/:aeronaveId', async (req, res) => {
  const a = await prisma.aeronave.findUnique({
    where: { id: req.params.aeronaveId },
    include: {
      pecas: true,
      testes: true,
      etapas: {
        include: {
          responsaveis: {
            include: { funcionario: { select: { nome: true } } },
          },
        },
        orderBy: { ordem: 'asc' },
      },
    },
  })

  if (!a) { res.status(404).json({ error: 'Aeronave não encontrada' }); return }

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
      const resps = e.responsaveis.map(r => r.funcionario.nome).join(', ') || 'Não designado'
      return `  [${e.status.padEnd(13)}] ${e.nome} | Prazo: ${e.prazo} | Resp: ${resps}`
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

  res.json({ texto: linhas.join('\n') })
})
