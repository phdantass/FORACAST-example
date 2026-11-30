# FORACAST-example

Painel executivo de forecast de faturamento para 2026 e 2027. A tela inicial usa valores **fictícios para teste**; importe sua planilha para visualizar os dados operacionais.

## Usar o painel

Abra `index.html` em um navegador moderno. O painel oferece filtros por ano e frente, indicadores consolidados, comparação mensal de carteira/firmado/realizado, SLA (realizado ÷ firmado) e impressão/salvamento em PDF pelo diálogo de impressão do navegador.

Selecione **Atualizar agora** para importar um arquivo `.xlsx`, `.xls` ou `.xlsm`. A leitura acontece no navegador; a primeira aba do arquivo deve ter uma linha de cabeçalho com estas colunas:

| Coluna | Cabeçalhos aceitos |
| --- | --- |
| Data | `Data`, `Mês`, `Month`, `Date`, `Período` |
| Frente | `Frente`, `Categoria`, `Segmento`, `Category` |
| Carteira | `Carteira`, `Pedidos abertos`, `Pipeline` |
| Firmado | `Firmado`, `Comprometido`, `Committed` |
| Realizado | `Realizado`, `Efetivado`, `Realized` |

As datas devem ser datas do Excel ou estar no formato `AAAA-MM`, `AAAA-MM-DD`, `DD/MM/AAAA` ou `MM/AAAA`. As frentes reconhecidas são Revenda, Integração, Cliente Estratégico e Serviços. Linhas fora de 2026–2027 ou com frentes desconhecidas são ignoradas; linhas repetidas para o mesmo mês e frente são somadas. O leitor de Excel e as fontes tipográficas são carregados de CDNs, então é necessária conexão à internet para essas funções.
