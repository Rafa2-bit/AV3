import { Router } from 'express'
import prisma from '../prisma'
import { requireAuth, requireNivel } from '../middleware/auth'

export const aeronavesRouter = Router()
aeronavesRouter.use(requireAuth)

async function getAeronaveCompleta(id: string) {
  return prisma.aeronave.findUnique({
    where: { id },
    include: {
      pecas: true,
      testes: true,
      etapas: {
        include: {
          responsaveis: {
            include: {
              funcionario: {
                select: { id: true, nome: true, nivel: true },
              },
            },
          },
        },
        orderBy: { ordem: 'asc' },
      },
    },
  })
}

function normalizar(a: Awaited<ReturnType<typeof getAeronaveCompleta>>) {
  if (!a) return null
  return {
    ...a,
    etapas: a.etapas.map(e => ({
      ...e,
      responsaveis: e.responsaveis.map(r => r.funcionarioId),
      responsaveisDetalhes: e.responsaveis.map(r => r.funcionario),
    })),
  }
}

aeronavesRouter.get('/', async (_req, res) => {
  const lista = await prisma.aeronave.findMany({
    include: {
      pecas: true,
      testes: true,
      etapas: {
        include: { responsaveis: true },
        orderBy: { ordem: 'asc' },
      },
    },
    orderBy: { createdAt: 'asc' },
  })

  const normalizada = lista.map(a => ({
    ...a,
    etapas: a.etapas.map(e => ({
      ...e,
      responsaveis: e.responsaveis.map(r => r.funcionarioId),
    })),
  }))

  res.json(normalizada)
})

aeronavesRouter.get('/:id', async (req, res) => {
  const a = await getAeronaveCompleta(req.params.id)
  if (!a) { res.status(404).json({ error: 'Aeronave não encontrada' }); return }
  res.json(normalizar(a))
})

aeronavesRouter.post('/', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  const { id, modelo, tipo, capacidade, alcance, cliente, dataEntrega, status } = req.body
  if (!id || !modelo || !tipo || !capacidade || !alcance || !cliente) {
    res.status(400).json({ error: 'Campos obrigatórios: id, modelo, tipo, capacidade, alcance, cliente' })
    return
  }

  const existe = await prisma.aeronave.findUnique({ where: { id } })
  if (existe) { res.status(409).json({ error: `ID ${id} já cadastrado` }); return }

  const nova = await prisma.aeronave.create({
    data: { id, modelo, tipo, capacidade: Number(capacidade), alcance: Number(alcance), cliente, dataEntrega, status: status || 'Pendente' },
  })
  res.status(201).json({ ...nova, pecas: [], etapas: [], testes: [] })
})

aeronavesRouter.put('/:id', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  const { modelo, tipo, capacidade, alcance, cliente, dataEntrega, status } = req.body
  const atualizada = await prisma.aeronave.update({
    where: { id: req.params.id },
    data: {
      ...(modelo && { modelo }),
      ...(tipo && { tipo }),
      ...(capacidade && { capacidade: Number(capacidade) }),
      ...(alcance && { alcance: Number(alcance) }),
      ...(cliente && { cliente }),
      ...(dataEntrega !== undefined && { dataEntrega }),
      ...(status && { status }),
    },
  })
  res.json(atualizada)
})

aeronavesRouter.delete('/:id', requireNivel('administrador'), async (req, res) => {
  await prisma.aeronave.delete({ where: { id: req.params.id } })
  res.json({ ok: true })
})

aeronavesRouter.post('/:id/pecas', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  const { nome, tipo, fornecedor, status } = req.body
  if (!nome || !tipo || !fornecedor) {
    res.status(400).json({ error: 'nome, tipo e fornecedor são obrigatórios' })
    return
  }
  const peca = await prisma.peca.create({
    data: { nome, tipo, fornecedor, status: status || 'Em produção', aeronaveId: req.params.id },
  })
  res.status(201).json(peca)
})

aeronavesRouter.patch('/:id/pecas/:pecaId', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  const peca = await prisma.peca.update({
    where: { id: req.params.pecaId },
    data: { status: req.body.status },
  })
  res.json(peca)
})

aeronavesRouter.delete('/:id/pecas/:pecaId', requireNivel('administrador'), async (req, res) => {
  await prisma.peca.delete({ where: { id: req.params.pecaId } })
  res.json({ ok: true })
})

aeronavesRouter.post('/:id/etapas', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  const { nome, prazo } = req.body
  if (!nome || !prazo) {
    res.status(400).json({ error: 'nome e prazo são obrigatórios' })
    return
  }
  const contagem = await prisma.etapa.count({ where: { aeronaveId: req.params.id } })
  const etapa = await prisma.etapa.create({
    data: { nome, prazo, status: 'Pendente', ordem: contagem + 1, aeronaveId: req.params.id },
  })
  res.status(201).json({ ...etapa, responsaveis: [] })
})

aeronavesRouter.patch('/:id/etapas/:etapaId/iniciar', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  const etapa = await prisma.etapa.findUnique({ where: { id: req.params.etapaId } })
  if (!etapa) { res.status(404).json({ error: 'Etapa não encontrada' }); return }

  if (etapa.ordem > 1) {
    const anterior = await prisma.etapa.findFirst({
      where: { aeronaveId: req.params.id, ordem: etapa.ordem - 1 },
    })
    if (anterior && anterior.status !== 'Concluída') {
      res.status(400).json({ error: 'A etapa anterior ainda não foi concluída' })
      return
    }
  }

  const atualizada = await prisma.etapa.update({
    where: { id: req.params.etapaId },
    data: { status: 'Em andamento' },
  })
  res.json(atualizada)
})

aeronavesRouter.patch('/:id/etapas/:etapaId/concluir', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  const etapa = await prisma.etapa.findUnique({ where: { id: req.params.etapaId } })
  if (!etapa || etapa.status !== 'Em andamento') {
    res.status(400).json({ error: 'Etapa precisa estar em andamento para ser concluída' })
    return
  }

  await prisma.etapa.update({ where: { id: req.params.etapaId }, data: { status: 'Concluída' } })

  const todasEtapas = await prisma.etapa.findMany({ where: { aeronaveId: req.params.id } })
  const todasConcluidas = todasEtapas.every(e =>
    e.id === req.params.etapaId ? true : e.status === 'Concluída'
  )
  if (todasConcluidas) {
    await prisma.aeronave.update({ where: { id: req.params.id }, data: { status: 'Concluída' } })
  }

  const completa = await getAeronaveCompleta(req.params.id)
  res.json(normalizar(completa))
})

aeronavesRouter.post('/:id/etapas/:etapaId/responsaveis', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  const { funcionarioId } = req.body
  if (!funcionarioId) { res.status(400).json({ error: 'funcionarioId obrigatório' }); return }

  await prisma.etapaResponsavel.upsert({
    where: { etapaId_funcionarioId: { etapaId: req.params.etapaId, funcionarioId } },
    create: { etapaId: req.params.etapaId, funcionarioId },
    update: {},
  })
  res.json({ ok: true })
})

aeronavesRouter.delete('/:id/etapas/:etapaId/responsaveis/:funcId', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  await prisma.etapaResponsavel.delete({
    where: {
      etapaId_funcionarioId: { etapaId: req.params.etapaId, funcionarioId: req.params.funcId },
    },
  })
  res.json({ ok: true })
})

aeronavesRouter.post('/:id/testes', requireNivel('administrador', 'engenheiro'), async (req, res) => {
  const { tipo, resultado } = req.body
  if (!tipo || !resultado) {
    res.status(400).json({ error: 'tipo e resultado são obrigatórios' })
    return
  }
  const teste = await prisma.teste.create({
    data: { tipo, resultado, aeronaveId: req.params.id },
  })
  res.status(201).json(teste)
})

aeronavesRouter.delete('/:id/testes/:testeId', requireNivel('administrador'), async (req, res) => {
  await prisma.teste.delete({ where: { id: req.params.testeId } })
  res.json({ ok: true })
})
