// Dados de conexão com o banco de dados (Supabase)
const SUPABASE_URL = 'https://sdotalwrmjmmmfnaxvky.supabase.co';
const SUPABASE_KEY = 'sb_publishable_M-I-WB8GqD35iLhL3ZW8sg_uym4xo-q';

// Variável global pra controlar se o usuário tá editando ou criando um novo registro
let idEdicao = null;

// Pega os elementos do formulário e de status na tela
const form = document.querySelector('#meuForm');
const statusMsg = document.querySelector('#statusMsg');
const btnSalvar = document.querySelector('#btnSalvar');

// Puxa a lista de produtos atualizada do banco do supabaseeee
async function carregarRegistros() {
    const listaProdutos = document.querySelector('#listaProdutos');
    
    // Garante que o container da lista tá visível e mostra aviso que tá carrregadno
    listaProdutos.style.display = 'block'; 
    statusMsg.textContent = "Carregando produtos...";
    
    try {
        // Faz a requisição no Supabase já trazendo os itens ordenados por nome em ordem alfabética
        const response = await fetch(`${SUPABASE_URL}/rest/v1/produtos?select=*&order=nome.asc`, {
            method: 'GET',
            headers: {
                'apikey': SUPABASE_KEY,
                'Authorization': `Bearer ${SUPABASE_KEY}`
            }
        });

        const dados = await response.json();
        listaProdutos.innerHTML = ''; // Limpa a listagem antiga
        statusMsg.textContent = "";   // Limpa o aviso de carregamento

        // Se o banco tiver vazio, joga a mensagem na tela e para a execução aqui
        // if pra comparar o tamanho do array e o tipo de dado, pra evitar erros caso o retorno seja nulo ou diferente do esperado
        if (dados.length === 0)  {
            listaProdutos.innerHTML = '<p style="text-align:center;">Nenhum produto encontrado.</p>';
            return;
        }

        // Passa de produto em produto criando o HTML dos cards
        dados.forEach(produto => {
            const div = document.createElement('div');
            // Alerta visual: se a quantidade for menor que 5, adiciona a classe de estoque baixo
            div.className = produto.quantidade < 5 ? 'produto-card estoque-baixo' : 'produto-card';

            // Monta a estrutura de exibição e os botões com as ação de clique 
            div.innerHTML = `
                <div class="info">
                    <strong>${produto.nome}</strong><br>
                    <span>Qtd: ${produto.quantidade}</span> | 
                    <span>Preço Un: R$ ${produto.preco_unitario.toFixed(2)}</span><br>
                    <span>Categoria: ${produto.categoria}</span><br>
                    <strong>Total: R$ ${produto.valor_total.toFixed(2)}</strong>
                </div>
                <div class="acoes">
                    <button class="btn-editar" onclick="window.prepararEdicao(${produto.id}, '${produto.nome}', ${produto.quantidade}, ${produto.preco_unitario}, '${produto.categoria}')">Editar</button>
                    <button class="btn-excluir" onclick="window.excluirRegistro(${produto.id})">Excluir</button>
                </div>
            `;
            listaProdutos.appendChild(div);
        });
    } catch (error) {
        console.error("Erro ao carregar:", error);
        statusMsg.textContent = "Erro ao carregar lista.";
    }
}

// Escuta o envio do formulário pra decidir se salva um novo ou edita um existente
form.addEventListener('submit', async (e) => {
    e.preventDefault(); // Trava o recarregamento padrão da página

    // Captura os dados que estão preenchidos nos inputs
    const nome = document.querySelector('#nome').value;
    const quantidade = parseFloat(document.querySelector('#quantidade').value) || 0;
    const preco = parseFloat(document.querySelector('#preco').value) || 0;
    const categoria = document.querySelector('#categoria').value;

    // Regra de negócio: multiplica a quantidade pelo preço unitário pra achar o total
    const valorTotal = quantidade * preco;

    // Se idEdicao tiver preenchido atualiza , se tiver nulo cria um novo
    const url = idEdicao
        ? `${SUPABASE_URL}/rest/v1/produtos?id=eq.${idEdicao}`
        : `${SUPABASE_URL}/rest/v1/produtos`;

    // Define se a requisição será de atualização (PATCH) ou criação (POST)
    const metodo = idEdicao ? 'PATCH' : 'POST';

    statusMsg.textContent = "Processando...";

    try {
        const response = await fetch(url, {
            method: metodo,
            headers: {
                'apikey': SUPABASE_KEY,
                'Authorization': `Bearer ${SUPABASE_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            },
            // Converte os dados do formulário nas colunas certas que o banco espera 
            body: JSON.stringify({
                nome: nome,
                quantidade: quantidade,
                preco_unitario: preco, 
                categoria: categoria,
                valor_total: valorTotal
            })
        });

        // Se deu tudo certo no envio, avisa o usuário, limpa a tela e recarrega a lista
        if (response.ok) {
            statusMsg.textContent = "Salvo com sucesso!";
            window.apagarCampos();
            carregarRegistros(); 
        } else {
            const erro = await response.json();
            statusMsg.textContent = "Erro: " + erro.message;
        }
    } catch (error) {
        statusMsg.textContent = "Erro de conexão.";
    }
});

// Pega os dados do card e joga de volta nos inputs pra permitir a alteração
window.prepararEdicao = function (id, nome, quantidade, preco, categoria) {
    idEdicao = id; // Grava o ID do produto que tá sendo mexido
    document.querySelector('#nome').value = nome;
    document.querySelector('#quantidade').value = quantidade;
    document.querySelector('#preco').value = preco;
    document.querySelector('#categoria').value = categoria;

    // Muda a cor e o texto do botão pra indicar o modo de edicaozinha
    btnSalvar.textContent = "Atualizar Dados";
    btnSalvar.style.backgroundColor = "#ffc107"; 
    window.scrollTo({ top: 0, behavior: 'smooth' }); // Sobe a página suavemente pro formulário
};

// Remove o item do banco com base no ID recebido
window.excluirRegistro = async function (id) {
    // Confirmação de segurança pra evitar cliques acidentais
    if (!confirm("Deseja excluir este produto do estoque?")) return;
    try {
        await fetch(`${SUPABASE_URL}/rest/v1/produtos?id=eq.${id}`, {
            method: 'DELETE',
            headers: { 
                'apikey': SUPABASE_KEY, 
                'Authorization': `Bearer ${SUPABASE_KEY}` 
            }
        });
        carregarRegistros(); // Recarrega os itens pra atualizar a tela
    } catch (e) { 
        alert("Erro ao excluir"); 
    }
};

// Reseta o formulário e volta o estado do botão para o padrão inicial de cadastro
window.apagarCampos = function () {
    form.reset();
    idEdicao = null;
    btnSalvar.textContent = "Calcular e Salvar";
    btnSalvar.style.backgroundColor = "";
    statusMsg.textContent = "";
};