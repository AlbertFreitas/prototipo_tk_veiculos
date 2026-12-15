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
- Não há variável obrigatória. As chaves opcionais da Parallelum e do Placa FIPE ficam no servidor. Consulte [FIPE por placa](#fipe-por-placa) e `.env.example`.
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

Em `/#/fipe`, digite ou cole a placa antiga ou Mercosul e pressione Enter ou Consultar FIPE. Se houver várias versões, confirme a correta. A tela reutiliza respostas do mesmo dia enquanto a busca por placa estiver aberta. A opção Por modelo mantém o fluxo manual.

O proxy `GET /api/fipe?plate=ABC1234` usa o [serviço de placas](https://fipe.api.br/blog/conferencia-placa-chassi-api), em fase Alpha, com cota mensal própria. O mês aparece somente quando informado pelo provedor. Para usar um token local, defina FIPE_SUBSCRIPTION_TOKEN em .env.local e reinicie o Vite. Na Vercel, use a variável de servidor. Antes de habilitar um plano pago na prévia pública, restrinja o acesso à função para proteger a franquia da loja.

#### Placa FIPE — ativação futura

**Desativado por padrão.** Mantenha `FIPE_PLACAFIPE_TOKEN` ausente ou vazia. Assim a busca por placa usa somente a Parallelum e a pesquisa por modelo continua disponível. A chave `FIPE_SUBSCRIPTION_TOKEN` pertence à Parallelum e é independente.

Quando a TK decidir contratar, confira os [planos](https://placafipe.com.br/solucoes/planos-api) e o acesso ao [serviço de placa com valor FIPE](https://doc.placafipe.com.br/api/getplacafipe.html). Cada tentativa no segundo serviço pode consumir uma consulta do plano.

1. **Ativar localmente.** Acrescente `FIPE_PLACAFIPE_TOKEN` ao arquivo `.env.local` ao lado de `package.json`, com a chave do Placa FIPE após o sinal de igual. Encerre o processo do Vite e execute `npm run dev` novamente. Mantenha a chave fora do Git, sem prefixo `VITE_`.
2. **Validar.** Rode `npm test` para conferir o fluxo com respostas simuladas, sem gastar consultas. Para validar a integração real, abra `/#/fipe` numa nova aba e consulte uma placa conhecida sem resultado na Parallelum. Confira a fonte “Placa FIPE”, a versão, o combustível, o ano e o valor. Uma placa pode ficar sem cotação nas duas bases.
3. **Ativar na Vercel.** Depois de restringir o acesso à consulta paga, configure a mesma variável nas configurações do projeto, somente no ambiente desejado. Faça um novo deploy da versão com a integração. A configuração local é independente da Vercel.
4. **Desativar.** Remova a variável do Placa FIPE em cada ambiente ativo. Reinicie o processo local e refaça o deploy nos ambientes alterados. A desativação no sistema não cancela a assinatura no fornecedor.

O servidor chama `POST https://api.placafipe.com.br/getplacafipe` apenas quando há chave e a Parallelum fica sem cotação, atinge o limite ou falha. Uma cotação válida ou uma placa rejeitada como inválida encerra a busca na primeira etapa. O código 22 do Placa FIPE gera aviso de combustível divergente. O código 4862 exige verificar a cota ou a autorização da chave. Consulte os [códigos do fornecedor](https://doc.placafipe.com.br/api/codigos.html).
