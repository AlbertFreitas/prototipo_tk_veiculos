# TK Veículos — pré-final 0.9

Protótipo funcional responsivo para avaliação. Identidade em preto, branco e vermelho, com a logo fornecida. Código HTML, CSS e JavaScript, sem dependências de execução.

## As três áreas

- **Dono / Financeiro** (`/#/financeiro`): resultado operacional, vendas, capital próprio em estoque, acertos de consignados, despesas e exportação de vendas.
- **Operação** (`/#/operacao`): busca, filtros, cadastro e edição, até três fotos por veículo, despesas, situação, reserva, confirmação e reversão de venda, histórico e exportação CSV.
- **Vitrine** (`/#/vitrine`): catálogo com filtros, favoritos, ficha do carro e encaminhamento para a página dos vendedores.

O contato abre **https://tk-veiculos.vercel.app/**. A negociação acontece no WhatsApp, a partir dessa página. O protótipo não envia mensagens nem registra uma negociação em CRM.

## Testar localmente

Com Node.js instalado, abra o terminal nesta pasta:

```sh
npm run dev
```

Abra `http://localhost:4187`. Para gerar a versão estática e verificar os cálculos:

```sh
npm run build
npm test
```

Não abra o HTML diretamente pelo gerenciador de arquivos: o projeto utiliza módulos JavaScript e precisa de um servidor HTTP.

## Publicar a prévia na Vercel

1. Extraia o ZIP e coloque o conteúdo desta pasta em um repositório Git.
2. Importe esse repositório como um projeto na Vercel.
3. Se o código estiver em uma subpasta, selecione a pasta que contém `package.json` como Root Directory.
4. Use Framework Preset **Other**, Build Command **npm run build** e Output Directory **dist**. O arquivo `vercel.json` já declara essas configurações.
5. Publique e abra o endereço gerado no celular. Não há variáveis de ambiente obrigatórias.

Use um projeto de prévia separado da página atual dos vendedores. O endereço `https://tk-veiculos.vercel.app/` continua sendo o destino dos botões de contato. Para alterá-lo, edite `CONTACT_URL` em `data.js`.

## Dados e limites desta etapa

Os 14 veículos, valores, vendas e proprietários iniciais são fictícios. As fotos são ilustrativas, com créditos em `CREDITS.md` e dentro da aplicação.

As alterações são salvas no `localStorage` do navegador. As três áreas refletem o mesmo estado nesse navegador; abas do mesmo endereço também recebem atualizações. Outro aparelho ou outro domínio terá sua própria demonstração. Publicar na Vercel não cria um banco compartilhado.

Não há autenticação, permissões reais ou servidor de dados. A navegação entre dono, operação e vitrine fica disponível para avaliar as três experiências. Embora a ficha pública não exiba custos e proprietários, os dados demonstrativos existem no código do cliente. Não use informações reais nesta versão.

O ícone de ferramentas nas áreas internas permite exportar um JSON ou restaurar a demonstração. A exportação JSON é uma cópia para consulta; esta versão não inclui importação. O armazenamento do navegador é limitado; fotos enviadas são reduzidas antes de salvar.

## Regras do protótipo

- **Origem**: próprio ou consignado.
- **Canal**: varejo ou repasse.
- **Situação**: disponível, em negociação, reservado, em preparação ou vendido. Assim, um consignado pode estar em negociação sem perder sua identificação de origem.
- Somente veículos publicados e fora de preparação/vendido aparecem na vitrine. Reservados e em negociação aparecem identificados.
- Novos cadastros começam em preparação. Na ficha, altere para disponível para exibir na vitrine quando a publicação estiver marcada.
- Uma venda usa o valor e a data confirmados, sai da vitrine e entra no resultado do período.
- O resultado por carro é venda menos custo de aquisição (próprio) ou valor combinado ao proprietário (consignado), menos todas as despesas vinculadas ao veículo.
- Despesas do veículo são reconhecidas no resultado quando ele é vendido. Despesas gerais são descontadas pela data no período selecionado, uma única vez.
- O capital em estoque soma aquisição e preparação dos veículos próprios ativos; não inclui o valor dos consignados.
- Acertar o consignado baixa o saldo devido, sem descontá-lo novamente do resultado. É um registro demonstrativo, sem movimentação bancária.
- Resultado estimado antes de impostos. Não é saldo bancário nem contabilidade completa. Não inclui parcelamento, contas a receber, conciliação ou cálculo tributário.

## Organização do código

| Arquivo | Responsabilidade |
| --- | --- |
| `app.js` | Telas, formulários, navegação e interações |
| `data.js` | Dados demonstrativos, estados e cálculos |
| `styles.css` | Identidade visual e adaptação para celular |
| `icons.js` | Ícones SVG locais |
| `assets/` | Logo e fotografias |
| `server.mjs` | Servidor local de desenvolvimento |
| `build.mjs` | Geração dos arquivos estáticos em `dist/` |
| `vercel.json` | Configuração de publicação |
| `tests/domain.test.mjs` | Testes das regras financeiras |

As fontes DM Sans e Manrope são solicitadas ao Google Fonts, com fontes do sistema como alternativa. As imagens ficam no próprio projeto.

## Validação da pré-final

Verificados os cálculos de consignação, capital próprio e despesas; cadastro com foto; mudança de situação; persistência após recarregar; remoção do vendido da vitrine; acerto; filtros; favoritos; exportação CSV; formulários móveis; ausência de erros JavaScript. Layout inspecionado em desktop e larguras móveis de 390 e 360 px.

Antes do uso operacional real, a próxima etapa é implementar autenticação e perfis no servidor, banco compartilhado, armazenamento de fotos e uma API pública que entregue somente dados da vitrine. Esta entrega é a pré-final para revisão visual e funcional; a finalização depende do retorno sobre a experiência.
