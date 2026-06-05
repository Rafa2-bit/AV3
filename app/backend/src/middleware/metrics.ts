import { Request, Response, NextFunction, Router } from 'express'

interface MetricEntry {
  timestamp:      number
  route:          string
  method:         string
  statusCode:     number
  latencyMs:      number
  processingMs:   number
  responseMs:     number
  concurrentUsers: number  
}

const metricsLog: MetricEntry[] = []
let activeRequests = 0


export function metricsMiddleware(req: Request, res: Response, next: NextFunction) {
  const startTotal = performance.now()
  activeRequests++

  const cenarioHeader = req.headers['x-cenario']
  const cenario = cenarioHeader ? parseInt(String(cenarioHeader), 10) : activeRequests

  const originalJson = res.json.bind(res)
  const originalSend = res.send.bind(res)
  const originalEnd  = res.end.bind(res)

  const processingStart = performance.now()

  function record() {
    const endTime      = performance.now()
    const processingMs = Math.round(endTime - processingStart)
    const responseMs   = Math.round(endTime - startTotal)
    const latencyMs    = Math.max(0, Math.round((responseMs - processingMs) / 2))

    metricsLog.push({
      timestamp:       Date.now(),
      route:           req.route?.path ?? req.path,
      method:          req.method,
      statusCode:      res.statusCode,
      latencyMs,
      processingMs,
      responseMs,
      concurrentUsers: cenario,
    })

    if (metricsLog.length > 2000) metricsLog.shift()
    activeRequests = Math.max(0, activeRequests - 1)
  }

  function addHeaders(processingMs: number) {
    if (!res.headersSent) {
      res.setHeader('X-Processing-Ms', String(processingMs))
      res.setHeader('Access-Control-Expose-Headers', 'X-Processing-Ms')
    }
  }

  res.json = (...args: Parameters<typeof originalJson>) => {
    const proc = Math.round(performance.now() - processingStart)
    addHeaders(proc)
    record()
    return originalJson(...args)
  }
  res.send = (...args: Parameters<typeof originalSend>) => {
    const proc = Math.round(performance.now() - processingStart)
    addHeaders(proc)
    record()
    return originalSend(...args)
  }
  res.end = ((...args: any[]) => {
    record()
    return originalEnd(...args)
  }) as typeof res.end

  next()
}


export const metricsRouter = Router()

metricsRouter.get('/', (_req, res) => {

  const buckets: Record<string, MetricEntry[]> = { '1': [], '5': [], '10': [] }

  metricsLog.forEach(m => {
    if      (m.concurrentUsers <= 1)  buckets['1'].push(m)
    else if (m.concurrentUsers <= 5)  buckets['5'].push(m)
    else                              buckets['10'].push(m)
  })

  const avg = (arr: number[]) =>
    arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : 0

  const summarize = (entries: MetricEntry[]) => ({
    count:           entries.length,
    avgLatencyMs:    avg(entries.map(e => e.latencyMs)),
    avgProcessingMs: avg(entries.map(e => e.processingMs)),
    avgResponseMs:   avg(entries.map(e => e.responseMs)),
    minResponseMs:   entries.length ? Math.min(...entries.map(e => e.responseMs)) : 0,
    maxResponseMs:   entries.length ? Math.max(...entries.map(e => e.responseMs)) : 0,
  })

  res.json({
    total:   metricsLog.length,
    byUsers: {
      '1':  summarize(buckets['1']),
      '5':  summarize(buckets['5']),
      '10': summarize(buckets['10']),
    },
    recent: metricsLog.slice(-50),
  })
})

metricsRouter.get('/raw', (_req, res) => {
  res.json(metricsLog)
})

metricsRouter.delete('/reset', (_req, res) => {
  metricsLog.length = 0
  activeRequests    = 0
  res.json({ ok: true, message: 'Métricas resetadas' })
})