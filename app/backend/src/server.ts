import express from 'express'
import cors from 'cors'
import { authRouter } from './routes/auth'
import { aeronavesRouter } from './routes/aeronaves'
import { funcionariosRouter } from './routes/funcionarios'
import { relatoriosRouter } from './routes/relatorios'
import { metricsMiddleware, metricsRouter } from './middleware/metrics'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())


app.use(metricsMiddleware)

app.use('/api/auth', authRouter)
app.use('/api/aeronaves', aeronavesRouter)
app.use('/api/funcionarios', funcionariosRouter)
app.use('/api/relatorios', relatoriosRouter)
app.use('/api/metrics', metricsRouter)


app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`--> Aerocode backend rodando na porta ${PORT}`)
})

export default app
