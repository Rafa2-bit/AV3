import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando seed do banco de dados...')

  
  const funcionarios = [
    { id: '01', nome: 'Ana Lima',       telefone: '(19) 99999-1111', endereco: 'Rua das Acácias, 100 — Campinas/SP',        nivel: 'administrador', login: 'admin', senha: '1234' },
    { id: '02', nome: 'João Oliveira',  telefone: '(19) 99999-2222', endereco: 'Av. Brasil, 200 — Campinas/SP',             nivel: 'engenheiro',    login: 'joao',  senha: '1234' },
    { id: '03', nome: 'Maria Santos',   telefone: '(11) 99999-3333', endereco: 'Rua das Flores, 300 — São Paulo/SP',        nivel: 'operador',      login: 'maria', senha: '1234' },
    { id: '04', nome: 'Carlos Pereira', telefone: '(19) 99999-4444', endereco: 'Rua XV de Novembro, 50 — Campinas/SP',      nivel: 'engenheiro',    login: 'carlos',senha: '1234' },
  ]

  for (const f of funcionarios) {
    const senhaHash = await bcrypt.hash(f.senha, 10)
    await prisma.funcionario.upsert({
      where: { id: f.id },
      update: {},
      create: { id: f.id, nome: f.nome, telefone: f.telefone, endereco: f.endereco, nivel: f.nivel, login: f.login, senhaHash },
    })
  }
  console.log(`  -> ${funcionarios.length} funcionários criados`)


  await prisma.aeronave.upsert({
    where: { id: 'A001' },
    update: {},
    create: { id: 'A001', modelo: 'XPT-1', tipo: 'COMERCIAL', status: 'Em Produção', capacidade: 220, alcance: 5000, cliente: 'Embraer', dataEntrega: '2026-09-15' },
  })

  const etA1 = await prisma.etapa.upsert({ where: { id: 'E001' }, update: {}, create: { id: 'E001', nome: 'Estrutura da Fuselagem', prazo: '10 dias', status: 'Concluída',    ordem: 1, aeronaveId: 'A001' } })
  const etA2 = await prisma.etapa.upsert({ where: { id: 'E002' }, update: {}, create: { id: 'E002', nome: 'Instalação de Motores',  prazo: '15 dias', status: 'Em andamento', ordem: 2, aeronaveId: 'A001' } })
  const etA3 = await prisma.etapa.upsert({ where: { id: 'E003' }, update: {}, create: { id: 'E003', nome: 'Sistemas Elétricos',     prazo: '8 dias',  status: 'Pendente',     ordem: 3, aeronaveId: 'A001' } })
  const etA4 = await prisma.etapa.upsert({ where: { id: 'E004' }, update: {}, create: { id: 'E004', nome: 'Cabine e Interiores',    prazo: '12 dias', status: 'Pendente',     ordem: 4, aeronaveId: 'A001' } })

  for (const [etapaId, funcId] of [
    [etA1.id, '01'], [etA1.id, '02'],
    [etA2.id, '02'], [etA2.id, '04'],
    [etA3.id, '04'],
  ]) {
    await prisma.etapaResponsavel.upsert({ where: { etapaId_funcionarioId: { etapaId, funcionarioId: funcId } }, update: {}, create: { etapaId, funcionarioId: funcId } })
  }

  await prisma.peca.upsert({ where: { id: 'P001' }, update: {}, create: { id: 'P001', nome: 'Asa Principal',  tipo: 'Importada', fornecedor: 'Airbus Parts GmbH', status: 'Pronto para uso', aeronaveId: 'A001' } })
  await prisma.peca.upsert({ where: { id: 'P002' }, update: {}, create: { id: 'P002', nome: 'Motor Turbofan', tipo: 'Nacional',  fornecedor: 'Embraer Propulsão', status: 'Instalado',       aeronaveId: 'A001' } })
  await prisma.peca.upsert({ where: { id: 'P003' }, update: {}, create: { id: 'P003', nome: 'Trem de Pouso',  tipo: 'Importada', fornecedor: 'Safran Landing',    status: 'Em transporte',   aeronaveId: 'A001' } })
  await prisma.teste.upsert({ where: { id: 'T001' }, update: {}, create: { id: 'T001', tipo: 'Elétrico',     resultado: 'Aprovado',  aeronaveId: 'A001' } })
  await prisma.teste.upsert({ where: { id: 'T002' }, update: {}, create: { id: 'T002', tipo: 'Aerodinâmico', resultado: 'Reprovado', aeronaveId: 'A001' } })

  
  await prisma.aeronave.upsert({ where: { id: 'A002' }, update: {}, create: { id: 'A002', modelo: 'ZK-9', tipo: 'MILITAR', status: 'Concluída', capacidade: 4, alcance: 3200, cliente: 'Lockheed Martin', dataEntrega: '2026-04-01' } })
  const etB1 = await prisma.etapa.upsert({ where: { id: 'E005' }, update: {}, create: { id: 'E005', nome: 'Estrutura',  prazo: '20 dias', status: 'Concluída', ordem: 1, aeronaveId: 'A002' } })
  const etB2 = await prisma.etapa.upsert({ where: { id: 'E006' }, update: {}, create: { id: 'E006', nome: 'Aviónica',   prazo: '18 dias', status: 'Concluída', ordem: 2, aeronaveId: 'A002' } })
  const etB3 = await prisma.etapa.upsert({ where: { id: 'E007' }, update: {}, create: { id: 'E007', nome: 'Armamentos', prazo: '10 dias', status: 'Concluída', ordem: 3, aeronaveId: 'A002' } })
  for (const [etapaId, funcId] of [[etB1.id,'02'],[etB2.id,'04'],[etB3.id,'02']]) {
    await prisma.etapaResponsavel.upsert({ where: { etapaId_funcionarioId: { etapaId, funcionarioId: funcId } }, update: {}, create: { etapaId, funcionarioId: funcId } })
  }
  await prisma.peca.upsert({ where: { id: 'P004' }, update: {}, create: { id: 'P004', nome: 'Asa Delta',       tipo: 'Nacional',  fornecedor: 'AeroNac S.A.',     status: 'Pronto para uso', aeronaveId: 'A002' } })
  await prisma.peca.upsert({ where: { id: 'P005' }, update: {}, create: { id: 'P005', nome: 'Radar AN/APG-77', tipo: 'Importada', fornecedor: 'Raytheon Systems', status: 'Pronto para uso', aeronaveId: 'A002' } })
  await prisma.teste.upsert({ where: { id: 'T004' }, update: {}, create: { id: 'T004', tipo: 'Elétrico',     resultado: 'Aprovado', aeronaveId: 'A002' } })
  await prisma.teste.upsert({ where: { id: 'T005' }, update: {}, create: { id: 'T005', tipo: 'Hidráulico',   resultado: 'Aprovado', aeronaveId: 'A002' } })
  await prisma.teste.upsert({ where: { id: 'T006' }, update: {}, create: { id: 'T006', tipo: 'Aerodinâmico', resultado: 'Aprovado', aeronaveId: 'A002' } })

  
  await prisma.aeronave.upsert({ where: { id: 'A003' }, update: {}, create: { id: 'A003', modelo: 'G700-X', tipo: 'EXECUTIVA', status: 'Em Produção', capacidade: 19, alcance: 7500, cliente: 'Gulfstream', dataEntrega: '2026-12-20' } })
  const etC1 = await prisma.etapa.upsert({ where: { id: 'E008' }, update: {}, create: { id: 'E008', nome: 'Fuselagem',       prazo: '14 dias', status: 'Concluída',    ordem: 1, aeronaveId: 'A003' } })
  const etC2 = await prisma.etapa.upsert({ where: { id: 'E009' }, update: {}, create: { id: 'E009', nome: 'Motorização',     prazo: '20 dias', status: 'Em andamento', ordem: 2, aeronaveId: 'A003' } })
  await prisma.etapa.upsert({ where: { id: 'E010' }, update: {}, create: { id: 'E010', nome: 'Interior de Luxo', prazo: '25 dias', status: 'Pendente', ordem: 3, aeronaveId: 'A003' } })
  for (const [etapaId, funcId] of [[etC1.id,'02'],[etC1.id,'04'],[etC2.id,'04']]) {
    await prisma.etapaResponsavel.upsert({ where: { etapaId_funcionarioId: { etapaId, funcionarioId: funcId } }, update: {}, create: { etapaId, funcionarioId: funcId } })
  }
  await prisma.peca.upsert({ where: { id: 'P006' }, update: {}, create: { id: 'P006', nome: 'Motor Rolls-Royce Pearl', tipo: 'Importada', fornecedor: 'Rolls-Royce plc',     status: 'Em transporte', aeronaveId: 'A003' } })
  await prisma.peca.upsert({ where: { id: 'P007' }, update: {}, create: { id: 'P007', nome: 'Interior Premium',       tipo: 'Nacional',  fornecedor: 'LuxAero Interiores', status: 'Em produção',   aeronaveId: 'A003' } })
  await prisma.teste.upsert({ where: { id: 'T007' }, update: {}, create: { id: 'T007', tipo: 'Hidráulico', resultado: 'Aprovado', aeronaveId: 'A003' } })

  
  await prisma.aeronave.upsert({ where: { id: 'A004' }, update: {}, create: { id: 'A004', modelo: 'DXF-22', tipo: 'DEFESA', status: 'Pendente', capacidade: 1, alcance: 2800, cliente: 'Dassault Aviation', dataEntrega: '2027-06-30' } })
  const etD1 = await prisma.etapa.upsert({ where: { id: 'E011' }, update: {}, create: { id: 'E011', nome: 'Projeto Estrutural', prazo: '30 dias', status: 'Em andamento', ordem: 1, aeronaveId: 'A004' } })
  await prisma.etapaResponsavel.upsert({ where: { etapaId_funcionarioId: { etapaId: etD1.id, funcionarioId: '02' } }, update: {}, create: { etapaId: etD1.id, funcionarioId: '02' } })

  console.log(' -> 4 aeronaves com etapas, peças e testes criadas')
  console.log('Seed concluído!')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
