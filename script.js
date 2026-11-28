// 1. Captura dos elementos do DOM
const form = document.getElementById('form-tarefa');
const selectTipo = document.getElementById('tipo-repeticao');
const inputQtd = document.getElementById('input-quantidade');
const inputTexto = document.getElementById('input-tarefa');
const lista = document.getElementById('lista-tarefas');
const contador = document.getElementById('contador-tarefas');
const mensagemErro = document.getElementById('mensagem-erro');

// 2. Estado da aplicação (com compatibilidade para tarefas antigas salvas)
let tarefas = (JSON.parse(localStorage.getItem('minhas_tarefas')) || []).map(t => ({
    ...t,
    total: t.total || t.quantidade || 1,
    restantes: t.restantes !== undefined ? t.restantes : (t.concluida ? 0 : (t.quantidade || 1))
}));

function salvarDados() {
    localStorage.setItem('minhas_tarefas', JSON.stringify(tarefas));
}

// 3. Alterna entre "1 vez" e "Várias vezes"
selectTipo.addEventListener('change', () => {
    limparErros();
    if (selectTipo.value === 'varias') {
        inputQtd.classList.remove('oculto');
        inputQtd.focus();
    } else {
        inputQtd.classList.add('oculto');
        inputQtd.value = '';
        inputTexto.focus();
    }
});

// 4. Trava o quadrado numérico: apenas números de 1 a 999
inputQtd.addEventListener('input', () => {
    limparErros();
    let valor = inputQtd.value.replace(/\D/g, '');
    if (valor !== '' && parseInt(valor, 10) > 999) {
        valor = '999';
    }
    inputQtd.value = valor;
});

inputQtd.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        inputTexto.focus();
    }
});

// 5. Trava o quadrado de escrita: bloqueia números em tempo real
inputTexto.addEventListener('input', () => {
    limparErros();
    inputTexto.value = inputTexto.value.replace(/[0-9]/g, '');
});

// 6. Validação completa antes de salvar
function validarEntrada() {
    const modoVarias = selectTipo.value === 'varias';
    const qtd = parseInt(inputQtd.value, 10);
    const texto = inputTexto.value.trim();

    if (modoVarias) {
        if (isNaN(qtd) || qtd < 2 || qtd > 999) {
            return {
                campo: inputQtd,
                msg: 'Digite uma quantidade válida entre 2 e 999 repetições.'
            };
        }
    }

    if (texto.length < 3) {
        return {
            campo: inputTexto,
            msg: 'Escreva a tarefa (mínimo de 3 letras).'
        };
    }

    if (texto.length > 90) {
        return {
            campo: inputTexto,
            msg: 'Texto muito longo! Resuma em até 90 caracteres.'
        };
    }

    const apenasLetras = (texto.match(/[a-zA-ZÀ-ÿ]/g) || []).length;
    if (apenasLetras < 3) {
        return {
            campo: inputTexto,
            msg: 'A tarefa precisa ter palavras válidas, não apenas símbolos.'
        };
    }

    const temVogal = /[aeiouáéíóúâêîôûãõàüAEIOUÁÉÍÓÚÂÊÎÔÛÃÕÀÜ]/.test(texto);
    const consoantesSeguidas = /[bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ]{5,}/.test(texto);
    const repetidos = /(.)\1{3,}/i.test(texto);

    if (!temVogal || consoantesSeguidas || repetidos) {
        return {
            campo: inputTexto,
            msg: 'Escreva uma tarefa real (evite letras aleatórias como "asdfg").'
        };
    }

    return null;
}

function mostrarErro(campo, msg) {
    mensagemErro.textContent = msg;
    campo.classList.remove('campo-erro');
    void campo.offsetWidth;
    campo.classList.add('campo-erro');
    campo.focus();
}

function limparErros() {
    mensagemErro.textContent = '';
    inputQtd.classList.remove('campo-erro');
    inputTexto.classList.remove('campo-erro');
}

// 7. Contador de tarefas pendentes no topo
function atualizarContador() {
    const pendentes = tarefas.filter(t => !t.concluida).length;
    if (tarefas.length === 0) {
        contador.textContent = '0 pendentes';
    } else if (pendentes === 0) {
        contador.textContent = 'Tudo feito! ✔';
    } else {
        contador.textContent = `${pendentes} ${pendentes === 1 ? 'pendente' : 'pendentes'}`;
    }
}

// 8. Renderização da lista
function renderizarTarefas(idPulsando = null) {
    lista.innerHTML = '';
    atualizarContador();

    if (tarefas.length === 0) {
        lista.innerHTML = '<div class="vazio">Folha em branco... anote sua primeira tarefa acima!</div>';
        return;
    }

    tarefas.forEach(tarefa => {
        const li = document.createElement('li');
        if (tarefa.concluida) {
            li.classList.add('concluida');
        }

        const divConteudo = document.createElement('div');
        divConteudo.classList.add('tarefa-conteudo');
        divConteudo.addEventListener('click', () => alternarOuDecrementarTarefa(tarefa.id));

        const checkbox = document.createElement('div');
        checkbox.classList.add('checkbox-custom');
        divConteudo.appendChild(checkbox);

        // Exibe o carimbo com a contagem regressiva se for tarefa de múltiplas repetições
        if (tarefa.total > 1) {
            const badge = document.createElement('span');
            badge.classList.add('badge-qtd');
            if (tarefa.id === idPulsando) {
                badge.classList.add('pulso');
            }
            badge.textContent = tarefa.concluida ? `0/${tarefa.total}x` : `${tarefa.restantes}x`;
            badge.title = `Faltam ${tarefa.restantes} de ${tarefa.total} repetições`;
            divConteudo.appendChild(badge);
        }

        const span = document.createElement('span');
        span.classList.add('texto-tarefa');
        span.textContent = tarefa.texto;
        divConteudo.appendChild(span);

        const btnRemover = document.createElement('button');
        btnRemover.innerHTML = '✕';
        btnRemover.title = 'Riscar e apagar tarefa';
        btnRemover.classList.add('btn-remover');
        btnRemover.addEventListener('click', () => removerTarefa(tarefa.id, li));

        li.appendChild(divConteudo);
        li.appendChild(btnRemover);
        lista.appendChild(li);
    });
}

// 9. Lógica principal: risca direto se for 1x, ou decrementa até zerar se for > 1x
function alternarOuDecrementarTarefa(id) {
    let idParaPulsar = null;

    tarefas = tarefas.map(tarefa => {
        if (tarefa.id !== id) return tarefa;

        // Caso 1: Tarefa única (1 vez) -> alterna riscado / não riscado direto
        if (tarefa.total === 1) {
            const novoEstado = !tarefa.concluida;
            return {
                ...tarefa,
                concluida: novoEstado,
                restantes: novoEstado ? 0 : 1
            };
        }

        // Caso 2: Tarefa de várias repetições já concluída -> clique restaura a contagem
        if (tarefa.concluida) {
            return {
                ...tarefa,
                concluida: false,
                restantes: tarefa.total
            };
        }

        // Caso 3: Tarefa de várias repetições em andamento -> subtrai 1
        const novasRestantes = tarefa.restantes - 1;
        idParaPulsar = tarefa.id;

        if (novasRestantes <= 0) {
            // Chegou a zero! Marca como feita e risca
            return {
                ...tarefa,
                restantes: 0,
                concluida: true
            };
        }

        return {
            ...tarefa,
            restantes: novasRestantes
        };
    });

    salvarDados();
    renderizarTarefas(idParaPulsar);
}

function adicionarTarefa(quantidade, texto) {
    const novaTarefa = {
        id: Date.now(),
        total: quantidade,
        restantes: quantidade,
        texto: texto.trim(),
        concluida: false
    };

    tarefas.unshift(novaTarefa);
    salvarDados();
    renderizarTarefas();
}

function removerTarefa(id, elementoLi) {
    elementoLi.classList.add('excluindo');
    setTimeout(() => {
        tarefas = tarefas.filter(tarefa => tarefa.id !== id);
        salvarDados();
        renderizarTarefas();
    }, 450);
}

// 10. Envio do formulário
form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const erro = validarEntrada();

    if (erro) {
        mostrarErro(erro.campo, erro.msg);
        return;
    }

    const quantidade = selectTipo.value === 'varias' ? parseInt(inputQtd.value, 10) : 1;
    adicionarTarefa(quantidade, inputTexto.value);

    limparErros();
    inputQtd.value = '';
    inputTexto.value = '';
    selectTipo.value = 'unica';
    inputQtd.classList.add('oculto');
    inputTexto.focus();
});

renderizarTarefas();