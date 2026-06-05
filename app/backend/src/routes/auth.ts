import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import prisma from '../prisma'
import { requireAuth, JWT_SECRET } from '../middleware/auth'

export const authRouter = Router()

authRouter.post('/login', async (req, res) => {
  const { login, senha } = req.body as { login: string; senha: string }
  if (!login || !senha) {
    res.status(400).json({ error: 'Login e senha obrigatórios' })
    return
  }

  const funcionario = await prisma.funcionario.findUnique({ where: { login } })
  if (!funcionario) {
    res.status(401).json({ error: 'Usuário ou senha inválidos' })
    return
  }

  const senhaOk = await bcrypt.compare(senha, funcionario.senhaHash)
  if (!senhaOk) {
    res.status(401).json({ error: 'Usuário ou senha inválidos' })
    return
  }

  const token = jwt.sign(
    { funcionarioId: funcionario.id, login: funcionario.login, nivel: funcionario.nivel },
    JWT_SECRET,
    { expiresIn: '8h' }
  )

  res.json({
    token,
    usuario: {
      funcionarioId: funcionario.id,
      login: funcionario.login,
      nivel: funcionario.nivel,
      nome: funcionario.nome,
    },
  })
})

authRouter.get('/me', requireAuth, async (req, res) => {
  const func = await prisma.funcionario.findUnique({
    where: { id: req.user!.funcionarioId },
    select: { id: true, nome: true, login: true, nivel: true, telefone: true, endereco: true },
  })
  if (!func) {
    res.status(404).json({ error: 'Funcionário não encontrado' })
    return
  }
  res.json(func)
})
