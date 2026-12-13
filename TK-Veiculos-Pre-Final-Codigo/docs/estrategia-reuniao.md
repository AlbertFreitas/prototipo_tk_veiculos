# Reunião TK Veículos — Alcides Casemiro e Albert Freitas

## Proposta central

“Queremos ajudar a TK a responder cada oportunidade e cumprir cada retorno combinado. Antes de propor uma troca completa de sistema, queremos provar esse resultado na rotina dos vendedores.”

A dor confirmada é **cliente sem resposta ou sem retorno**. A TK está confortável com boa parte da gestão atual. O argumento comercial deve demonstrar execução: acompanhamento próximo, responsáveis, prazos e indicadores verificáveis.

JavaScript não era o limite de qualidade. A nova versão usa React e TypeScript para organizar telas, estados e regras. Qualidade de produção dependerá também de banco, integrações, testes, suporte e infraestrutura.

## Concorrência e posicionamento

O Autoconf já divulga centralização de conversas, distribuição de atendimentos e agente de IA. Não apresentar esses recursos como exclusividades nossas. Também divulga APIs e webhooks: uma hipótese de integração a validar, não uma integração pronta no protótipo.

A diferença a provar é o serviço prestado à TK: encontrar onde o processo falha, configurar responsabilidade e prazos, acompanhar indicadores e corrigir a operação junto com a equipe. Se os recursos já contratados resolverem a dor quando configurados, reconhecer isso e oferecer implantação/otimização onde houver espaço real. A troca integral só deve avançar com benefício demonstrado e cobertura das dependências críticas do sistema atual.

## Roteiro de 10 minutos

| Tempo | Mensagem e demonstração |
| --- | --- |
| 0:00–1:00 | Confirmar a dor: “Quando alguém não recebe resposta, como o dono descobre? Quem assume o retorno?” |
| 1:00–2:00 | Visão geral: fila de risco, espera e retornos vencidos. Informar que os dados são fictícios e o WhatsApp está simulado. |
| 2:00–4:00 | Abrir Mariana, atribuir vendedor, conferir carro, preparar sugestão e simular resposta. Nota interna não conta como resposta ao cliente. |
| 4:00–5:00 | Agendar próximo passo. Abrir Retornos e mostrar pendências. Não prometer disparo automático nesta versão. |
| 5:00–6:00 | Mostrar um carro indisponível e alternativas: contexto para o vendedor responder corretamente. |
| 6:00–7:00 | FIPE: selecionar marca, modelo e ano/combustível; consultar valor, mês e código reais e comparar preço. |
| 7:00–8:00 | Dono: responsáveis e pendências. Mostrar brevemente estoque, consignados, financeiro e vitrine. |
| 8:00–9:00 | Propor piloto delimitado, critérios de sucesso e validação da integração existente. |
| 9:00–10:00 | Combinar mapeamento do fluxo, verificação de acessos e aprovação de escopo/preço do piloto. |

Antes de apresentar, restaure os dados em Conexões. Teste a prévia no celular e a FIPE na conexão do local. Se o provedor estiver indisponível, explique o erro real; não apresente cotação fictícia como consulta ao vivo. Não use conversas ou dados pessoais reais neste ambiente público.

## Piloto sugerido: 14 dias de operação, após integração validada

O prazo começa depois de acessos e integração estarem prontos. Definir um grupo de vendedores e um fluxo de contatos. Levantar uma linha de base comparável, pactuar meta de resposta por horário, exigir responsável e próximo passo, revisar pendências diariamente e avaliar o resultado com o dono.

| Indicador | Como medir |
| --- | --- |
| Resposta no prazo | Novas conversas respondidas dentro da meta, segmentadas pelo horário de atendimento |
| Primeira resposta | Mediana e percentil 90 do tempo entre entrada e resposta; distinguir bot de vendedor |
| Retornos cumpridos | Tarefas executadas no prazo divididas pelas tarefas vencidas no período |
| Contatos sem responsável | Quantidade e idade das oportunidades abertas sem vendedor |
| Visitas e vendas | Agendamentos, comparecimentos e vendas associados à origem, sem atribuir causalidade só por coincidência temporal |

A tela atual mostra pendências e espera demonstrativas. Percentis, taxas históricas e atribuição são instrumentos do piloto de produção ainda não implementados. Critérios de sucesso e limiares precisam ser acordados com a TK. Não há melhoria percentual comprovada nesta etapa.

## Descobertas necessárias

- Contatos por dia, canal e horário; quantidade de vendedores e números de WhatsApp.
- A falha acontece antes da primeira resposta ou depois de enviar preço/fotos? Quem assume a conversa e registra o próximo passo?
- Quais módulos Autoconf estão contratados e usados? Quem configura e acompanha a fila?
- A IA em avaliação tem regras de transferência humana, custo por uso e suporte definidos?
- Quais APIs e eventos o plano libera? Podemos validar documentação e acesso de teste?
- Numa troca, quais funções são indispensáveis: fiscal, RENAVE, financeiro, portais, contratos, estoque e histórico?

## Proposta comercial

O custo de “R$ 2 mil e pouco + R$ 1 mil de IA” foi relatado na conversa; confirmar proposta e contrato. Não é preço de tabela verificado. Não prometer economia nem substituição completa sem conhecer módulos e volume.

Separar implantação/integração, acompanhamento mensal e custos variáveis de mensageria, IA e infraestrutura. Valor fechado depende de acessos e escopo. A estimativa antiga de catálogo/gestão simples não serve automaticamente para uma central integrada.

O piloto deve ter entregáveis, responsáveis, critérios de sucesso, custos e saída definidos. Uma troca futura exige comparar custo total, cobertura funcional e resultado observado. Não prometer receita recuperada sem medir conversões e margem reais.

## Caminho técnico após aprovação

1. Autenticação, permissões, banco compartilhado e auditoria.
2. API oficial WhatsApp: conta autorizada, webhooks assinados, persistência idempotente, status de entrega, falhas e templates aprovados quando exigidos.
3. Tarefas e lembretes no servidor, horários de atendimento, transferência humana e supervisão.
4. Estoque sincronizado com fonte autorizada, atualização e resolução de conflitos.
5. IA com base validada, limites, histórico e transferência humana; medir qualidade antes de automatizar.
6. Migração de ERP somente após inventário de funções, exportação validada, conciliação e plano de transição. Fiscal e financeiro completo são escopos próprios.

## Fontes

Consultadas em dezembro de 2026; confirmar documentação e condições vigentes antes da contratação.

- [Autoconf — Módulo de conversas](https://autoconf.com.br/modulo-de-conversas/).
- [Autoconf — Agente de IA](https://autoconf.com.br/agente-de-ia/).
- [Autoconf — API](https://autoconf.com.br/api/).
- [Parallelum — API FIPE](https://fipe.api.br/docs/comece-aqui).
- [Meta — WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/about-the-platform).
