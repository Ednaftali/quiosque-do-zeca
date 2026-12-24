# Quiosque do Zeca

Adicione no meu git hub
QUIOSQUE DO ZECA

OTIMIZAÇÃO, DESIGN E FUNCIONALIDADES

Quero atualizar o sistema atual do Quiosque do Zeca. Não quero reconstruir o projeto do zero, nem perder funcionalidades, configurações, produtos, pedidos ou dados já existentes.

O objetivo é transformar o sistema em uma ferramenta de atendimento extremamente rápida, intuitiva, organizada e profissional.

PRIORIDADE ABSOLUTA: VELOCIDADE, SIMPLICIDADE E EFICIÊNCIA.

1. IDENTIDADE VISUAL E DESIGN

Utilize as duas fotos do cardápio físico do Quiosque do Zeca como referência visual.

A identidade visual deverá utilizar:

- Preto: cor principal do fundo.
- Amarelo: cor principal dos botões e destaques.
- Branco: textos e informações.
- Vermelho: alertas, indisponibilidade e indicadores importantes.

Requisitos:

- Aparência profissional e comercial.
- Interface moderna, sem excesso de elementos.
- Botões grandes e fáceis de pressionar.
- Textos legíveis.
- Bordas discretas.
- Animações leves.
- Excelente adaptação para celulares Android.

Não utilizar azul, roxo ou cores que não combinem com o cardápio.

2. VELOCIDADE E NAVEGAÇÃO

O sistema atual está demorando muito para responder aos cliques e navegar entre produtos.

Corrigir isso completamente.

Implementar:

- Resposta visual imediata aos cliques.
- Atualização otimista da interface.
- Evitar recarregamentos de páginas.
- Evitar requisições desnecessárias ao banco de dados.
- Carregamento eficiente dos produtos.
- Salvamento sem travar a interface.
- Otimização das consultas e atualizações.
- Evitar animações pesadas.

Eliminar a necessidade de arrastar horizontalmente a tela para encontrar categorias e produtos.

Substituir por:

- Barras de seleção de categorias.
- Listas verticais.
- Grades compactas.
- Botões de seleção.
- Formulários simples.

A navegação deve funcionar sem movimentos desnecessários.

3. SELEÇÃO DE PRODUTOS E PEDIDOS

Reformular a seleção de produtos para funcionar como um formulário rápido.

Exemplo:

PASTÉIS

[Frango R$ 12] [Carne R$ 12]

[Calabresa R$ 12] [Queijo R$ 12]

Ao selecionar um produto, suas opções devem aparecer imediatamente abaixo, sem abrir outra página.

Permitir:

- Selecionar mesa de 1 a 10.
- Selecionar PARA VIAGEM.
- Adicionar vários produtos.
- Alterar quantidades.
- Selecionar adicionais.
- Selecionar acompanhamentos.
- Escrever observações.
- Remover produtos.
- Conferir o total.

Manter o botão PROCESSAR.

Os pedidos processados devem aparecer na aba de pedidos pendentes, com possibilidade de edição mesmo depois de registrados.

Preservar os botões PAGO e DESCARTAR, com suas confirmações e regras originais.

Ao marcar como pago, retirar o pedido da lista ativa, liberar a mesa e enviar os dados para o histórico e estatísticas, sem apagar permanentemente o registro.

4. CORREÇÃO DOS ADICIONAIS DOS PASTÉIS

Este é um dos pontos mais importantes.

Atualmente aparecem adicionais que não deveriam existir nos pastéis.

Remover dos adicionais gerais dos pastéis:

- Camarão.
- Banana.
- Bacalhau.
- Carne seca.
- Outros adicionais especiais não autorizados.

Não confundir adicionais especiais do cardápio com adicionais dos pastéis.

PASTÉIS NORMAIS

Os únicos adicionais gerais permitidos são:

Adicional| Preço
Queijo| R$ 4,00
Catupiry| R$ 4,00
Cheddar| R$ 4,00
Calabresa| R$ 4,00
Salada| R$ 3,00
Milho| R$ 3,00

MINI PASTÉIS

Adicional| Preço
Queijo| R$ 2,00
Catupiry| R$ 2,00
Cheddar| R$ 2,00
Milho| R$ 2,00
Carne| R$ 2,00

Todos os adicionais podem ser acumulados.

Exemplo:
Mini pastel de calabresa + carne + queijo = R$ 10,00.

EDIÇÃO COLETIVA DOS ADICIONAIS

Criar uma área chamada CONFIGURAÇÃO DE ADICIONAIS.

Ela deve possuir duas configurações independentes:

1. Adicionais dos pastéis normais.
2. Adicionais dos mini pastéis.

Nessas configurações, permitir:

- Adicionar novos adicionais.
- Remover adicionais.
- Alterar preços.
- Ativar e desativar adicionais.

A alteração deverá ser aplicada automaticamente a todos os produtos da respectiva categoria.

Não quero editar os adicionais individualmente em cada sabor de pastel.

Não alterar os adicionais especiais de outras categorias sem autorização.

5. CARDÁPIO, CATEGORIAS E DISPONIBILIDADE

Manter a sequência original das categorias e dos produtos conforme as duas fotos do cardápio.

Não reorganizar alfabeticamente.

Manter as categorias na ordem original:

1. Pastéis.
2. Pastéis doces.
3. Mini pastéis.
4. Mini pizzas.
5. Kit festa.
6. Adicionais.
7. Adicionais especiais.
8. Prato feito.
9. Pratos especiais.
10. Porções.
11. Caldos.
12. Fritas.
13. Bebidas.

Preservar também as demais configurações de produtos já existentes.

DISPONIBILIDADE

Manter a aba de disponibilidade.

Cada produto deve possuir:

- Disponível.
- Indisponível.

Quando estiver indisponível:

- Aparecer em vermelho.
- Continuar visível.
- Continuar selecionável.
- Não impedir o processamento do pedido.

CADASTRO DINÂMICO

Manter a possibilidade de cadastrar novos produtos sem alterar o código.

Campos:

- Nome.
- Categoria.
- Área ou tipo.
- Preço.
- Descrição.
- Adicionais.
- Acompanhamentos.
- Disponibilidade.

Permitir criar novas categorias e áreas, como:

- Latinha.
- Garrafa de 600 ml.
- Garrafa de 1 litro.

Adicionar a opção OUTRO nas seleções, permitindo escrever manualmente o nome de um produto sem precisar cadastrá-lo permanentemente.

O produto manual deverá permitir informar seu preço antes de adicioná-lo ao pedido.

6. EDIÇÃO ADMINISTRATIVA SIMPLIFICADA

Reformular todas as áreas administrativas para evitar operações demoradas.

Quero editar diretamente por formulários e barras de seleção.

Permitir:

- Alterar preços.
- Alterar nomes.
- Adicionar produtos.
- Excluir produtos.
- Alterar categorias.
- Alterar áreas.
- Configurar adicionais.
- Configurar acompanhamentos.
- Alterar disponibilidade.

As alterações devem ser salvas rapidamente, sem precisar abrir várias telas.

Sempre preservar o histórico financeiro: alterar o preço atual de um produto não pode modificar o preço dos pedidos antigos.

7. PEDIDOS, ESTATÍSTICAS E HISTÓRICO

Preservar integralmente o funcionamento dos pedidos.

PEDIDOS PENDENTES

Mostrar:

- Mesa ou PARA VIAGEM.
- Produtos.
- Quantidades.
- Adicionais.
- Acompanhamentos.
- Observações.
- Valor total.
- Status PENDENTE.

Permitir editar, adicionar e remover produtos mesmo depois de processar o pedido.

PAGAMENTO

Ao clicar em PAGO:

- Solicitar confirmação.
- Retirar o pedido dos pendentes.
- Liberar a mesa.
- Registrar o atendimento no histórico.
- Atualizar as estatísticas financeiras.

DESCARTAR

Ao clicar em DESCARTAR:

- Solicitar confirmação.
- Retirar o pedido dos pendentes.
- Liberar a mesa.
- Registrar como cancelado.
- Não contabilizar como pagamento.

ESTATÍSTICAS

Mostrar:

- Quantidade total de atendimentos pagos.
- Faturamento total recebido.
- Histórico dos atendimentos.
- Data e horário.
- Mesa.
- Produtos.
- Valor final.

Contar cada atendimento individualmente, mesmo quando a mesma mesa aparecer várias vezes.

Não contabilizar pedidos descartados no faturamento.

8. SISTEMA COMPLETO DE GORJETAS

NÃO SIMPLIFICAR OU REMOVER ESTA FUNCIONALIDADE.

Quero uma aba independente chamada GORJETAS.

Ela deverá possuir dois saldos separados e independentes:

A. GORJETAS A RECEBER

Representa todo o dinheiro das gorjetas que pertence ao garçom, mas ainda está com o dono do quiosque.

Criar:

- Campo para digitar valores manualmente.
- Botão ADICIONAR.
- Saldo total a receber.

Exemplo:
Digito R$ 23,50 e clico em ADICIONAR.

O sistema deverá acrescentar R$ 23,50 ao saldo de gorjetas a receber.

B. GORJETAS JÁ RECEBIDAS

Representa o dinheiro que o dono já entregou ao garçom.

Criar:

- Saldo total recebido.
- Botão RECEBI.

Ao clicar em RECEBI:

1. Permitir informar o valor efetivamente recebido.
2. Subtrair esse valor das gorjetas a receber.
3. Acrescentar o mesmo valor às gorjetas já recebidas.
4. Registrar a operação no histórico.

Exemplo:

Antes:

- A receber: R$ 100,00.
- Já recebidas: R$ 50,00.

O dono entrega R$ 30,00.

Depois:

- A receber: R$ 70,00.
- Já recebidas: R$ 80,00.

C. BOTÕES DE CORREÇÃO

Criar dois controles independentes:

REMOVER DO TOTAL A RECEBER

Permitir digitar um valor para descontar do saldo de gorjetas a receber.

REMOVER DO TOTAL RECEBIDO

Permitir digitar um valor para descontar do saldo de gorjetas já recebidas.

Esses controles são para corrigir lançamentos incorretos.

Não misturar os dois saldos.

D. HISTÓRICO DE GORJETAS

Registrar todas as operações:

- Adição de gorjeta.
- Recebimento de gorjeta.
- Remoção do total a receber.
- Remoção do total recebido.

Mostrar:

- Valor.
- Tipo de operação.
- Data.
- Horário.
- Saldo após a operação.

Permitir consultar o histórico.

E. REGRAS IMPORTANTES

- Utilizar valores com centavos.
- Não permitir valores negativos indevidos.
- Não permitir receber mais do que o saldo disponível a receber.
- Pedir confirmação nas operações de remoção.
- Não apagar o histórico ao corrigir os saldos.
- Manter os dois totais salvos permanentemente.

A aba de gorjetas deve ser independente das estatísticas de faturamento dos pedidos.

9. DESEMPENHO, BANCO DE DADOS E PRESERVAÇÃO DOS DADOS

Garantir que todas as funcionalidades existentes continuem operacionais.

Preservar os dados já cadastrados.

Utilizar armazenamento persistente, preferencialmente Supabase, caso já seja a infraestrutura do projeto.

Garantir:

- Persistência dos pedidos.
- Persistência dos produtos.
- Persistência dos preços.
- Persistência da disponibilidade.
- Persistência das estatísticas.
- Persistência das gorjetas.
- Persistência dos históricos.

Evitar duplicidade de pagamentos.

As operações financeiras devem ser consistentes e não podem ser contabilizadas duas vezes por cliques repetidos.

Não substituir o banco de dados atual sem necessidade.

Não apagar registros para facilitar a atualização.

10. TESTES E RESULTADO FINAL

Antes de considerar a atualização concluída, testar todo o sistema em celular.

Testar especificamente:

1. Navegação entre categorias sem rolagem horizontal.
2. Seleção rápida de produtos.
3. Adicionais corretos dos pastéis normais.
4. Adicionais corretos dos mini pastéis.
5. Alteração coletiva dos adicionais.
6. Cálculos automáticos.
7. Edição de pedidos pendentes.
8. Pagamento e liberação de mesas.
9. Descarte de pedidos.
10. Atualização das estatísticas.
11. Cadastro de novos produtos.
12. Disponibilidade dos produtos.
13. Adição de gorjetas.
14. Transferência de gorjetas para recebidas.
15. Correção independente dos dois saldos.
16. Histórico de gorjetas.
17. Persistência dos dados após fechar e reabrir o sistema.

RESULTADO ESPERADO:

Quero um sistema extremamente rápido, bonito, simples e eficiente, com a identidade visual do Quiosque do Zeca.

Não quero funcionalidades apenas ilustrativas.

Não quero botões sem ação.

Não quero telas desnecessárias.

Não quero perder nenhum dado ou recurso já existente.

Implemente as alterações diretamente no projeto atual e valide o funcionamento real de cada recurso antes de finalizar.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/360f60d2-228c-4a7e-be4e-8c5e05442a10).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
