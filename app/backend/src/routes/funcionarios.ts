import { Router } from 'express'
import bcrypt from 'bcryptjs'
import prisma from '../prisma'
import { requireAuth, requireNivel } from '../middleware/auth'

export const funcionariosRouter = Router()
funcionariosRouter.use(requireAuth)

funcionariosRouter.get('/', async (_req, res) => {
  const lista = await prisma.funcionario.findMany({
    select: {
      id: true, nome: true, telefone: true,
      endereco: true, nivel: true, login: true,
    },
    orderBy: { nome: 'asc' },
  })
  res.json(lista)
})

funcionariosRouter.get('/:id', async (req, res) => {
  const func = await prisma.funcionario.findUnique({
    where: { id: req.params.id },
    select: {
      id: true, nome: true, telefone: true,
      endereco: true, nivel: true, login: true,
    },
  })
  if (!func) { res.status(404).json({ error: 'Não encontrado' }); return }
  res.json(func)
})

funcionariosRouter.post('/', requireNivel('administrador'), async (req, res) => {
  const { nome, telefone, endereco, nivel, login, senha } = req.body
  if (!nome || !login || !senha || !nivel) {
    res.status(400).json({ error: 'Campos obrigatórios: nome, login, senha, nivel' })
    return
  }

  const existe = await prisma.funcionario.findUnique({ where: { login } })
  if (existe) { res.status(409).json({ error: 'Login já cadastrado' }); return }

  const senhaHash = await bcrypt.hash(senha, 10)
  const novo = await prisma.funcionario.create({
    data: { nome, telefone: telefone || '', endereco: endereco || '', nivel, login, senhaHash },
    select: { id: true, nome: true, telefone: true, endereco: true, nivel: true, login: true },
  })
  res.status(201).json(novo)
})

funcionariosRouter.put('/:id', async (req, res) => {
  const { nome, telefone, endereco, nivel, login, senha } = req.body
  const user = req.user!

  if (user.nivel !== 'administrador' && user.funcionarioId !== req.params.id) {
    res.status(403).json({ error: 'Sem permissão' })
    return
  }

  const updateData: Record<string, unknown> = {}
  if (nome)      updateData.nome = nome
  if (telefone)  updateData.telefone = telefone
  if (endereco)  updateData.endereco = endereco
  if (senha)     updateData.senhaHash = await bcrypt.hash(senha, 10)

  if (user.nivel === 'administrador') {
    if (nivel) updateData.nivel = nivel
    if (login) updateData.login = login
  }

  const atualizado = await prisma.funcionario.update({
    where: { id: req.params.id },
    data: updateData,
    select: { id: true, nome: true, telefone: true, endereco: true, nivel: true, login: true },
  })
  res.json(atualizado)
})
