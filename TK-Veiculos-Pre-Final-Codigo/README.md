# TK Veículos — Central de atendimento v2

Protótipo responsivo em React e TypeScript, com a identidade preta, branca e vermelha da TK. A demonstração prioriza o problema identificado na loja: clientes sem resposta ou sem retorno.

## Executar

Node.js 22.12+ ou 24. Na pasta `TK-Veiculos-Pre-Final-Codigo`:

```sh
npm ci
npm run dev
```

Abra http://localhost:4190. O servidor de desenvolvimento inclui o proxy FIPE. Não abra `index.html` diretamente.

```sh
npm test
npm run build
```

`npm run preview` serve o frontend compilado; a função `/api/fipe` exige `npm run dev` ou uma implantação Vercel. O build produz `dist/`.

## Publicar na Vercel

- **Root Directory:** `TK-Veiculos-Pre-Final-Codigo`.
- **Framework:** Vite. **Build:** `npm run build`. **Output:** `dist`.
- `api/fipe.js` é uma função serverless: publique o projeto, não apenas os arquivos de `dist`.
- Não há variável obrigatória. As chaves opcionais da Parallelum, Placa & FIPE e do provedor legado ficam no servidor. Consulte [FIPE por placa](#fipe-por-placa) e `.env.example`.
- As rotas usam hash, por exemplo `/#/atendimento`; não exigem rewrite SPA.
- Use a branch de revisão para conferir no celular antes de incorporar à principal. Confirme no painel Vercel se o Preview está acessível ao destinatário.

## O que demonstrar

| Área | Fluxo funcional |
| --- | --- |
| Visão geral | Mensagens sem resposta, espera, retornos vencidos, responsáveis e etapas |
| Atendimento | Fila priorizada, busca, atribuição, contexto do carro, sugestão por regras, resposta simulada, notas, histórico, conclusão e reabertura |
| Retornos | Próxima ação com prazo, vencidos, reagendamento, conclusão e CSV |
| Estoque | Cadastro, edição, até três fotos, despesas, venda, reversão e publicação na vitrine |
| Financeiro | Vendas por período, resultado estimado, capital próprio, despesas e acerto de consignados |
| FIPE | Marca, modelo, ano/combustível, valor real, código e mês de referência; comparação de preço |
| Vitrine | Catálogo, filtros, favoritos, ficha e link dos vendedores |
| Conexões | Situação das integrações, meta de resposta, exportação e restauração da demonstração |

O contato da vitrine continua em https://tk-veiculos.vercel.app/. Configuração em `src/domain/seed.ts` (`SELLERS_URL`). Fotos ilustrativas; créditos em `CREDITS.md`.

## Integrações e limites

**FIPE é uma consulta real.** O proxy consulta a API independente Parallelum, não uma API oficial da Fundação FIPE. Há validação dos caminhos, timeout, cache e tratamento de indisponibilidade/limite. Não há cotação fictícia em caso de erro. O plano gratuito documentado oferece 500 requisições/dia; limites e termos podem mudar. Documentação: https://fipe.api.br/docs/comece-aqui. A cotação é referência, não avaliação definitiva de um veículo específico.

**WhatsApp é uma simulação local.** Não há envio, recebimento, automação em segundo plano ou IA conectada. Sugestões são geradas por regras usando o estoque demonstrativo. O exemplo de modelo fora da janela de 24 horas não é um template aprovado pela Meta. A demonstração bloqueia resposta livre fora dessa janela e respeita a preferência de não receber mensagens; a integração real precisará cumprir as regras vigentes da plataforma.

**Autoconf não está integrado.** Validar com o fornecedor credenciais, plano, campos, acesso e contrato. Não há substituição de NF-e, RENAVE, conciliação, financiamento ou contabilidade nesta entrega.

Clientes, veículos, valores e proprietários são fictícios. Alterações usam `localStorage` (`tk-central-v2`), com atualização entre abas do mesmo navegador. Outro aparelho ou domínio terá seus próprios dados. O estado anterior `tk-veiculos-preview-v1`, quando presente, é importado sem apagar a cópia antiga.

Não há login, permissões reais, banco compartilhado ou proteção dos dados internos no servidor. A ficha pública esconde campos privados visualmente, mas o estado demonstrativo está no cliente. Use somente dados fictícios. Exportar JSON gera uma cópia para consulta; não há importação por arquivo. Fotos são reduzidas antes de salvar, ainda sujeitas ao limite de armazenamento local.

## Regras de negócio

- A espera conta desde a primeira mensagem ainda sem resposta. Nova mensagem do cliente e nota interna não reiniciam essa espera.
- Resposta exige responsável e não conclui automaticamente uma tarefa de retorno. Ao concluir com “Venda concluída”, confirme valor e data para vender a unidade vinculada, atualizar o financeiro e retirar o anúncio em uma única gravação. Os demais motivos apenas encerram a conversa.
- Reverter uma venda vinculada reabre o atendimento encerrado por aquela venda. Se o consignado já recebeu o acerto, registre responsável e motivo e escolha entre manter o pagamento para a revenda ou confirmar a devolução integral já recebida. Apenas a devolução libera nova obrigação. A ficha guarda o histórico dos ajustes.
- Prioridade considera atraso de resposta, retorno vencido, falta de responsável e espera. Meta configurável em Conexões.
- Origem (próprio/consignado), canal (varejo/repasse) e situação são separados. Um consignado pode estar em negociação.
- Vendidos, em preparação e não publicados ficam fora da vitrine. Reservados e em negociação aparecem identificados.
- Resultado por veículo = venda − aquisição ou valor do consignante − despesas vinculadas. Acertar o consignado não desconta novamente.
- Despesas gerais entram pela data; despesas do carro entram com a venda. Capital próprio exclui consignados. Últimos 90 dias incluem hoje e os 89 anteriores.
- Resultado estimado antes de impostos, sem representar saldo bancário, contas a receber ou contabilidade completa.

## Organização

- `src/domain/`: tipos, dados fictícios, regras e testes.
- `src/store.tsx`: persistência local e navegação.
- `src/pages/` e `src/components/`: telas e componentes React.
- `src/styles.css`: identidade visual e adaptação para celular.
- `api/fipe.js`: proxy Vercel e Vite local.
- `public/assets/`: imagens do frontend.
- `legacy/`: implementação anterior e testes preservados como referência; não é a aplicação executada.
- `docs/estrategia-reuniao.md`: posicionamento, roteiro de 10 minutos e proposta de piloto.

Para produção: autenticação, permissões, banco compartilhado, API oficial WhatsApp, webhooks assinados, filas de processamento, monitoramento e integração de estoque validada. O protótipo demonstra experiência e regras; não substitui esse escopo.

### FIPE por placa

Em `/#/fipe`, digite ou cole a placa antiga ou Mercosul e pressione Enter ou Consultar FIPE. Um único botão percorre as fontes; se houver várias versões, confirme a correta. Respostas bem-sucedidas ficam no `localStorage` deste navegador até o fim do dia, evitando novas consultas para a mesma placa. A opção Por modelo continua disponível como alternativa manual.

A ordem é: cache local, [Parallelum](https://fipe.api.br/docs/comece-aqui), [Placa & FIPE](https://placaefipe.com.br/docs), Placa FIPE legado (somente com ativação explícita) e, por fim, consulta manual por modelo. Erro, indisponibilidade, limite ou ausência de cotação avança para a próxima fonte; placa inválida encerra a busca. A resposta enviada à tela contém apenas dados FIPE, sem localização, chassi, Renavam ou dados de cobrança.

#### Placa & FIPE — crédito de teste

A API documenta R$ 0,90 de crédito inicial (10 consultas básicas de R$ 0,09), sem cartão. Não é uma API gratuita ilimitada. A chave `pf_test_` retorna dados de exemplo e não deve ser usada para validar veículos reais; para isso, gere uma chave `pf_live_` no painel. Cadastre a conta em [Criar conta](https://placaefipe.com.br/criar-conta) e guarde a chave somente no servidor. Use uma chave exclusiva para o protótipo, configure o limite de gasto da chave em R$ 0,90 no painel e não adicione saldo. A consulta básica não pede dados sensíveis do veículo.

1. **Localmente:** defina `PLACAEFIPE_API_KEY` com a chave `pf_live_` em `.env.local`, ao lado de `package.json`, e reinicie `npm run dev`. Uma chave `pf_test_` é reconhecida e bloqueada para evitar que dados de exemplo apareçam como consulta real. Nunca use prefixo `VITE_` nem envie a chave ao navegador.
2. **Na interface:** abra `/#/fipe` e consulte `PTZ9I21`. Se Parallelum não retornar cotação, a aplicação tenta Placa & FIPE e mostra a fonte, versão, combustível, ano, valor e referência. A primeira tentativa bem-sucedida pode consumir uma das dez consultas; o cache local evita repeti-la no mesmo navegador e dia.
3. **Testes automatizados:** `npm test` usa respostas simuladas e não consome crédito. A chamada real da placa Audi requer a chave da conta e precisa ser feita pelo operador após configurá-la.
4. **Vercel:** não configure a chave em Preview ou produção pública sem restringir o acesso ao endpoint, pois esta demonstração não possui autenticação. Configure apenas no ambiente controlado e faça novo deploy.
5. **Desativar:** remova `PLACAEFIPE_API_KEY` e reinicie o Vite ou faça novo deploy. Não coloque crédito na conta se a intenção for usar somente as dez consultas iniciais.

PuxarPlaca não foi incluído: a documentação pública encontrada descreve webhooks de leads e atualização FIPE, mas não documenta um endpoint de busca de placa verificável. O código permanece sem chamadas a esse serviço até haver endpoint e formato de resposta validados.

#### Placa FIPE — provedor legado futuro

Permanece desativado mesmo se existir `FIPE_PLACAFIPE_TOKEN`. Para ativá-lo deliberadamente no futuro, configure também `FIPE_PLACAFIPE_ENABLED=true`; cada chamada pode consumir a cota/assinatura do provedor. A chave `FIPE_SUBSCRIPTION_TOKEN` é independente e pertence à Parallelum. Consulte os [planos Placa FIPE](https://placafipe.com.br/solucoes/planos-api) e a [documentação da API](https://doc.placafipe.com.br/api/getplacafipe.html) antes de habilitar.
