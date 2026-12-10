const STORAGE_KEY_PROTOCOLOS = 'prefeitura_conecta_protocolos_v1';
const STORAGE_KEY_USUARIO = 'prefeitura_conecta_usuario_v1';

const informativosPrefeitura = [
    {
        categoria: "Informativo • Conexão Cidade",
        titulo: "Manutenção preventiva de iluminação pública em andamento",
        texto: "Equipes técnicas atuam nesta semana na manutenção de postes e luminárias. Acompanhe seu protocolo por aqui ou registre novas ocorrências."
    },
    {
        categoria: "Zeladoria Urbana",
        titulo: "Descarte correto de entulhos e podas de árvores",
        texto: "Evite deixar materiais na calçada fora dos dias previstos. Ao abrir uma solicitação, informe ponto de referência e foto para agilizar a equipe."
    },
    {
        categoria: "Drenagem e Prevenção",
        titulo: "Limpeza de bocas de lobo antes de chuvas fortes",
        texto: "Identificou bueiro obstruído na sua rua? Registre o endereço exato para priorização das equipes de drenagem urbana."
    }
];

const protocolosIniciais = [
    {
        id: "55221452366952",
        servico: "Lâmpada Queimada",
        icone: "fa-lightbulb",
        solicitante: "Samuel Souza",
        dataAbertura: "03/12/2026",
        ultimaAtualizacao: "09/12/2026",
        endereco: "Rua Indio Sepé, 1082, casa - Harmonia",
        regiao: "Centro-Sul",
        coordenadas: "-29.908880, -51.211676",
        obs: "Poste queimado em frente à UBS; equipe acionada.",
        anexos: [],
        status: "Recebida"
    },
    {
        id: "55221452366953",
        servico: "Buraco na Via",
        icone: "fa-road",
        solicitante: "Samuel Souza",
        dataAbertura: "10/11/2026",
        ultimaAtualizacao: "03/12/2026",
        endereco: "Av. Boqueirão, 2450 - Guajuviras",
        regiao: "Nordeste",
        coordenadas: "-29.914210, -51.154890",
        obs: "Cratera grande na altura do número 2450.",
        anexos: [],
        status: "Em execução"
    },
    {
        id: "55221452366954",
        servico: "Limpeza de Entulho",
        icone: "fa-broom",
        solicitante: "Samuel Souza",
        dataAbertura: "06/07/2026",
        ultimaAtualizacao: "07/08/2026",
        endereco: "Rua Canoas, 120 - Mathias Velho",
        regiao: "Noroeste",
        coordenadas: "-29.919540, -51.198320",
        obs: "Descarte irregular de galhos e móveis.",
        anexos: [],
        status: "Concluída"
    }
];

function carregarProtocolos() {
    try {
        const salvo = localStorage.getItem(STORAGE_KEY_PROTOCOLOS);
        if (salvo) return JSON.parse(salvo);
    } catch (e) {
        console.warn('Falha ao ler localStorage:', e);
    }
    return [...protocolosIniciais];
}

function salvarProtocolos() {
    try {
        localStorage.setItem(STORAGE_KEY_PROTOCOLOS, JSON.stringify(protocolosState));
    } catch (e) {
        console.warn('Falha ao salvar localStorage:', e);
    }
}

let indiceInformativoAtual = 0;
let protocolosState = carregarProtocolos();

const tiposProblemaMap = {
    "Iluminação Pública": [
        "Lâmpada Queimada",
        "Poste abalado ou com risco de queda",
        "Fiação rompida ou exposta",
        "Luminária acesa durante o dia"
    ],
    "Viário": [
        "Buraco na Via",
        "Afundamento de asfalto",
        "Falta de sinalização viária",
        "Calçada danificada"
    ],
    "Zeladoria": [
        "Limpeza de Entulho",
        "Roçada de mato alto",
        "Pintura de meio-fio danificada",
        "Manutenção de brinquedos em praça"
    ],
    "Meio Ambiente": [
        "Poda de árvore com risco à rede elétrica",
        "Remoção de árvore caída",
        "Descarte irregular de resíduos verdes"
    ],
    "Drenagem": [
        "Bueiro entupido / Boca de lobo suja",
        "Tampa de bueiro quebrada ou ausente",
        "Alagamento em via pública"
    ]
};

let filtroStatusServidorAtivo = null;
let protocoloEmEdicaoId = null;
let anexosTemporariosForm = [];
let coordenadasTemporariasForm = "-29.908880, -51.211676";

function simularLoginSocial(provedor) {
    mostrarToast(`Acesso via ${provedor} simulado com sucesso!`, 'success');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 600);
}

function simularLoginCredenciais(event) {
    event.preventDefault();
    mostrarToast('Login realizado com sucesso!', 'success');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 600);
}

function simularCadastro(event) {
    event.preventDefault();
    const senha = document.getElementById('cad-senha').value;
    const confirmar = document.getElementById('cad-confirmar-senha').value;
    if (senha !== confirmar) {
        mostrarToast('As senhas não conferem. Verifique antes de continuar.', 'info');
        return;
    }
    const nome = document.getElementById('cad-nome').value.trim();
    const primeiroNome = nome.split(' ')[0] || 'Samuel';
    try {
        localStorage.setItem(STORAGE_KEY_USUARIO, primeiroNome);
    } catch (e) {}
    mostrarToast(`Cadastro de ${nome} concluído com sucesso!`, 'success');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 600);
}

function renderizarInformativo() {
    const tituloEl = document.getElementById('informativo-titulo');
    if (!tituloEl) return;

    const item = informativosPrefeitura[indiceInformativoAtual];
    document.getElementById('informativo-categoria').innerText = item.categoria;
    tituloEl.innerText = item.titulo;
    document.getElementById('informativo-texto').innerText = item.texto;

    const indicadores = document.getElementById('informativo-indicadores');
    if (!indicadores) return;
    indicadores.innerHTML = '';
    informativosPrefeitura.forEach((_, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `informativo-ponto ${idx === indiceInformativoAtual ? 'ativo' : ''}`;
        btn.setAttribute('aria-label', `Informativo ${idx + 1}`);
        btn.onclick = () => {
            indiceInformativoAtual = idx;
            renderizarInformativo();
        };
        indicadores.appendChild(btn);
    });
}

function mudarInformativo(delta) {
    const total = informativosPrefeitura.length;
    indiceInformativoAtual = (indiceInformativoAtual + delta + total) % total;
    renderizarInformativo();
}

function atualizarTiposProblema() {
    const servicoSelect = document.getElementById('nova-servico-principal');
    const tipoSelect = document.getElementById('nova-tipo-problema');
    if (!servicoSelect || !tipoSelect) return;

    tipoSelect.innerHTML = '';
    (tiposProblemaMap[servicoSelect.value] || []).forEach(op => {
        const optEl = document.createElement('option');
        optEl.value = op;
        optEl.innerText = op;
        tipoSelect.appendChild(optEl);
    });
}

function gerarBadgeStatus(status, visao = 'cidadao') {
    let classeCss = 'badge-recebida';
    let icone = 'fa-inbox';

    if (status === 'Recebida') {
        classeCss = 'badge-recebida'; icone = 'fa-inbox';
    } else if (status === 'Em análise') {
        classeCss = 'badge-analise'; icone = 'fa-magnifying-glass';
    } else if (status === 'Em execução') {
        classeCss = 'badge-execucao'; icone = 'fa-person-digging';
    } else if (status === 'Concluída') {
        classeCss = 'badge-concluida'; icone = 'fa-circle-check';
    } else if (status === 'Não procedente') {
        classeCss = (visao === 'servidor') ? 'badge-nao-procedente-admin' : 'badge-nao-procedente-cidadao';
        icone = 'fa-ban';
    }

    return `<span class="badge-status ${classeCss}"><i class="fa-solid ${icone}"></i> ${status}</span>`;
}

function baixarProtocoloPorId(idProtocolo, event) {
    if (event) event.stopPropagation();
    const p = protocolosState.find(item => item.id === idProtocolo);
    if (!p) return;

    const conteudoComprovante = [
        "====================================================",
        "PREFEITURA CONECTA - CONEXÃO CIDADE",
        "COMPROVANTE DE PROTOCOLO DE ZELADORIA URBANA",
        "====================================================",
        `Número do Protocolo : ${p.id}`,
        `Status Atual        : ${p.status}`,
        `Serviço / Problema  : ${p.servico}`,
        `Solicitante         : ${p.solicitante}`,
        `Registrado em       : ${p.dataAbertura}`,
        `Última Atualização  : ${p.ultimaAtualizacao}`,
        `Região/Subprefeitura: ${p.regiao}`,
        `Endereço            : ${p.endereco}`,
        `Ponto no Mapa       : ${p.coordenadas || '-29.908880, -51.211676'}`,
        `Observação          : ${p.obs}`,
        "===================================================="
    ].join("\n");

    const blob = new Blob([conteudoComprovante], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `protocolo-${p.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    mostrarToast(`Download do protocolo ${p.id} concluído.`, 'success');
}

function renderizarProtocolosCidadao() {
    const container = document.getElementById('lista-protocolos-cidadao');
    if (!container) return;
    container.innerHTML = '';

    protocolosState.forEach(p => {
        const row = document.createElement('div');
        row.className = 'protocol-row-card';
        row.onclick = () => abrirDetalhesProtocolo(p.id, 'cidadao');
        row.innerHTML = `
            <div class="protocol-info-cell">
                <div class="service-icon-box">
                    <i class="fa-solid ${p.icone || 'fa-lightbulb'}"></i>
                </div>
                <div>
                    <div class="protocol-meta-label">Protocolo</div>
                    <div class="protocol-id-value">${p.id}</div>
                </div>
            </div>
            <div>
                ${gerarBadgeStatus(p.status, 'cidadao')}
            </div>
            <div>
                <div class="protocol-meta-label">Atualizado em</div>
                <div class="protocol-date-value">${p.ultimaAtualizacao}</div>
            </div>
            <div class="protocol-date-download-cell">
                <div>
                    <div class="protocol-meta-label">Solicitação feita em</div>
                    <div class="protocol-date-value">${p.dataAbertura}</div>
                </div>
                <button type="button" class="btn-download-inline" title="Baixar comprovante do protocolo" aria-label="Baixar comprovante do protocolo ${p.id}" onclick="baixarProtocoloPorId('${p.id}', event)">
                    <i class="fa-solid fa-download"></i>
                </button>
            </div>
        `;
        container.appendChild(row);
    });
}

function atualizarContadoresEDestaquesServidor() {
    const countRecebidaEl = document.getElementById('count-recebida');
    if (!countRecebidaEl) return;

    const contagens = {
        'Recebida': 0,
        'Em análise': 0,
        'Em execução': 0,
        'Concluída': 0
    };
    const contagemRegiao = {};
    const contagemProblema = {};

    protocolosState.forEach(p => {
        if (contagens[p.status] !== undefined) {
            contagens[p.status]++;
        }
        contagemRegiao[p.regiao] = (contagemRegiao[p.regiao] || 0) + 1;
        contagemProblema[p.servico] = (contagemProblema[p.servico] || 0) + 1;
    });

    countRecebidaEl.innerText = contagens['Recebida'];
    document.getElementById('count-analise').innerText = contagens['Em análise'];
    document.getElementById('count-execucao').innerText = contagens['Em execução'];
    document.getElementById('count-concluida').innerText = contagens['Concluída'];

    const maiorRegiao = Object.entries(contagemRegiao).sort((a, b) => b[1] - a[1])[0];
    const maiorProblema = Object.entries(contagemProblema).sort((a, b) => b[1] - a[1])[0];

    document.getElementById('destaque-subprefeitura').innerText = maiorRegiao ? maiorRegiao[0] : 'Centro-Sul';
    document.getElementById('destaque-problema').innerText = maiorProblema ? maiorProblema[0] : 'Lâmpada Queimada';
}

function toggleFiltroStatusServidor(status) {
    filtroStatusServidorAtivo = (filtroStatusServidorAtivo === status) ? null : status;
    document.querySelectorAll('.status-filter-card').forEach(card => {
        card.classList.toggle('selected-filter', card.dataset.status === filtroStatusServidorAtivo);
    });
    renderizarListaServidor();
}

function removerFiltrosServidor() {
    filtroStatusServidorAtivo = null;
    const buscaEl = document.getElementById('filtro-busca-servidor');
    if (buscaEl) buscaEl.value = '';
    document.querySelectorAll('.status-filter-card').forEach(card => card.classList.remove('selected-filter'));
    atualizarPainelServidorCompleto();
    mostrarToast('Filtros removidos.', 'success');
}

function atualizarPainelServidorCompleto() {
    atualizarContadoresEDestaquesServidor();
    renderizarListaServidor();
}

function renderizarListaServidor() {
    const container = document.getElementById('lista-protocolos-servidor');
    if (!container) return;
    container.innerHTML = '';

    const termoBusca = document.getElementById('filtro-busca-servidor').value.toLowerCase().trim();
    const tituloLista = document.getElementById('titulo-lista-servidor');

    tituloLista.innerText = filtroStatusServidorAtivo
        ? `Solicitações • ${filtroStatusServidorAtivo}`
        : 'Solicitações';

    const filtrados = protocolosState.filter(p => {
        const matchStatus = filtroStatusServidorAtivo ? p.status === filtroStatusServidorAtivo : true;
        const matchBusca = !termoBusca ||
            p.id.toLowerCase().includes(termoBusca) ||
            p.servico.toLowerCase().includes(termoBusca) ||
            p.regiao.toLowerCase().includes(termoBusca);
        return matchStatus && matchBusca;
    });

    if (filtrados.length === 0) {
        container.innerHTML = `<div class="empty-filter-state">Nenhuma solicitação encontrada para este filtro.</div>`;
        return;
    }

    filtrados.forEach(p => {
        const row = document.createElement('div');
        row.className = 'protocol-row-card servidor-row';
        row.onclick = () => abrirDetalhesProtocolo(p.id, 'servidor');
        row.innerHTML = `
            <div class="protocol-info-cell">
                <div class="service-icon-box">
                    <i class="fa-solid ${p.icone || 'fa-lightbulb'}"></i>
                </div>
                <div>
                    <div class="protocol-meta-label">Protocolo</div>
                    <div class="protocol-id-value">${p.id}</div>
                </div>
            </div>
            <div>
                <span class="subprefeitura-pill">
                    <i class="fa-solid fa-location-dot"></i> ${p.regiao}
                </span>
            </div>
            <div>
                ${gerarBadgeStatus(p.status, 'servidor')}
            </div>
            <div>
                <div class="protocol-meta-label">Atualizado em</div>
                <div class="protocol-date-value">${p.ultimaAtualizacao}</div>
            </div>
            <div>
                <div class="protocol-meta-label">Solicitação feita em</div>
                <div class="protocol-date-value">${p.dataAbertura}</div>
            </div>
        `;
        container.appendChild(row);
    });
}

function abrirDetalhesProtocolo(idProtocolo, visao = 'cidadao') {
    const p = protocolosState.find(item => item.id === idProtocolo);
    if (!p) return;

    protocoloEmEdicaoId = p.id;
    document.getElementById('modal-protocolo-num').innerText = p.id;
    document.getElementById('modal-servico-titulo').innerText = p.servico;
    document.getElementById('modal-solicitante').innerText = p.solicitante;
    document.getElementById('modal-data').innerText = p.dataAbertura;
    document.getElementById('modal-regiao').innerText = p.regiao;
    document.getElementById('modal-atualizacao').innerText = p.ultimaAtualizacao;
    document.getElementById('modal-endereco').innerText = p.endereco;
    document.getElementById('modal-obs').innerText = p.obs;
    document.getElementById('modal-badge-container').innerHTML = gerarBadgeStatus(p.status, visao);

    const coords = p.coordenadas || "-29.908880, -51.211676";
    document.getElementById('modal-coordenadas').innerText = coords;
    const coordsQuery = coords.replace(/\s+/g, '');
    document.getElementById('modal-link-mapa').href = `https://www.openstreetmap.org/?mlat=${coordsQuery.split(',')[0]}&mlon=${coordsQuery.split(',')[1]}#map=17/${coordsQuery.replace(',', '/')}`;

    const anexosContainer = document.getElementById('modal-anexos-container');
    if (p.anexos && p.anexos.length > 0) {
        anexosContainer.innerHTML = `<div class="anexos-preview-grid">${p.anexos.map((src, idx) => `
            <a href="${src}" target="_blank" rel="noopener noreferrer" class="anexo-thumb-card" title="Abrir foto ${idx + 1}">
                <img src="${src}" alt="Foto anexada ${idx + 1}">
            </a>
        `).join('')}</div>`;
    } else {
        anexosContainer.innerHTML = `<p class="ticket-no-photos">Nenhuma foto foi anexada.</p>`;
    }

    const etapas = [
        { nome: "Recebida", icone: "fa-inbox", classeCor: "step-recebida" },
        { nome: "Em análise", icone: "fa-magnifying-glass", classeCor: "step-analise" },
        { nome: "Em execução", icone: "fa-person-digging", classeCor: "step-execucao" },
        { nome: "Concluída", icone: "fa-circle-check", classeCor: "step-concluida" }
    ];
    let timelineHtml = '';
    const indiceAtual = etapas.findIndex(e => e.nome === p.status);

    etapas.forEach((etapa, idx) => {
        let classePasso = '';
        if (p.status === 'Não procedente') {
            if (idx === 0) classePasso = 'completed';
        } else {
            if (idx < indiceAtual) classePasso = 'completed';
            else if (idx === indiceAtual) classePasso = `active-step ${etapa.classeCor}`;
        }

        timelineHtml += `
            <div class="timeline-step ${classePasso}">
                <div class="timeline-icon">
                    <i class="fa-solid ${etapa.icone}"></i>
                </div>
                <span class="timeline-label">${etapa.nome}</span>
            </div>
        `;
    });
    document.getElementById('modal-timeline').innerHTML = timelineHtml;

    const painelServidor = document.getElementById('painel-acao-servidor');
    if (painelServidor) {
        const paginaAtual = document.body.dataset.page;
        if (paginaAtual === 'servidor') {
            painelServidor.style.display = 'block';
            document.getElementById('select-novo-status').value = p.status;
            verificarMotivoNaoProcedente();
        } else {
            painelServidor.style.display = 'none';
        }
    }

    document.getElementById('modal-detalhe').classList.add('open');
}

function fecharModalDetalhe() {
    const modal = document.getElementById('modal-detalhe');
    if (modal) modal.classList.remove('open');
    protocoloEmEdicaoId = null;
}

function verificarMotivoNaoProcedente() {
    const selectStatus = document.getElementById('select-novo-status');
    const containerMotivo = document.getElementById('container-motivo-nao-procedente');
    if (!selectStatus || !containerMotivo) return;

    containerMotivo.style.display =
        selectStatus.value === 'Não procedente' ? 'block' : 'none';
}

function abrirConfirmacaoStatus() {
    if (!protocoloEmEdicaoId) return;
    const novoStatus = document.getElementById('select-novo-status').value;
    const motivo = document.getElementById('select-motivo').value;
    const texto = novoStatus === 'Não procedente'
        ? `Deseja alterar o status para "Não procedente" com o motivo "${motivo}"?`
        : `Deseja confirmar a alteração do status para "${novoStatus}"?`;

    document.getElementById('texto-confirmacao-status').innerText = texto;
    document.getElementById('modal-confirmar-status').classList.add('open');
}

function fecharConfirmacaoStatus() {
    const modal = document.getElementById('modal-confirmar-status');
    if (modal) modal.classList.remove('open');
}

function executarAlteracaoStatus() {
    if (!protocoloEmEdicaoId) return;
    const novoStatus = document.getElementById('select-novo-status').value;
    const p = protocolosState.find(item => item.id === protocoloEmEdicaoId);
    if (!p) return;

    p.status = novoStatus;
    p.ultimaAtualizacao = new Date().toLocaleDateString('pt-BR');
    salvarProtocolos();

    fecharConfirmacaoStatus();
    fecharModalDetalhe();
    atualizarPainelServidorCompleto();
    renderizarProtocolosCidadao();
    mostrarToast(`Status do protocolo ${p.id} atualizado para "${novoStatus}".`, 'success');
}

function definirCoordenadasForm(coords, mensagem) {
    coordenadasTemporariasForm = coords;
    document.getElementById('form-coordenadas-texto').innerText = coords;
    document.getElementById('form-mapa-preview').style.display = 'block';
    if (mensagem) mostrarToast(mensagem, 'success');
}

function alternarPreviewMapaForm() {
    const box = document.getElementById('form-mapa-preview');
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
}

function ajustarPontoMapaForm(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = Math.max(0.05, Math.min(0.95, (event.clientX - rect.left) / rect.width));
    const relY = Math.max(0.1, Math.min(0.9, (event.clientY - rect.top) / rect.height));

    const svgX = Math.round(relX * 600) - 8;
    const svgY = Math.round(relY * 120) - 24;
    document.getElementById('form-pin-mapa').setAttribute('transform', `translate(${svgX}, ${svgY})`);

    const lat = (-29.905000 - relY * 0.008).toFixed(6);
    const lon = (-51.216000 + relX * 0.009).toFixed(6);
    coordenadasTemporariasForm = `${lat}, ${lon}`;
    document.getElementById('form-coordenadas-texto').innerText = coordenadasTemporariasForm;
}

function processarFotosAnexadas(event) {
    const files = Array.from(event.target.files || []).slice(0, 5);
    anexosTemporariosForm = [];
    const preview = document.getElementById('form-anexos-preview');
    preview.innerHTML = '';

    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = e => {
            anexosTemporariosForm.push(e.target.result);
            const thumb = document.createElement('div');
            thumb.className = 'anexo-thumb-card';
            thumb.innerHTML = `<img src="${e.target.result}" alt="${file.name}">`;
            preview.appendChild(thumb);
        };
        reader.readAsDataURL(file);
    });
}

function abrirModalNovaSolicitacao() {
    const modal = document.getElementById('modal-nova-solicitacao');
    if (!modal) {
        window.location.href = 'index.html?novo=1';
        return;
    }
    atualizarTiposProblema();
    anexosTemporariosForm = [];
    document.getElementById('form-anexos-preview').innerHTML = '';
    document.getElementById('nova-fotos-input').value = '';
    modal.classList.add('open');
}

function fecharModalNovaSolicitacao() {
    const modal = document.getElementById('modal-nova-solicitacao');
    if (modal) modal.classList.remove('open');
}

function registrarNovaSolicitacao() {
    const servicoPrincipal = document.getElementById('nova-servico-principal').value;
    const tipoProblema = document.getElementById('nova-tipo-problema').value;

    let iconeServico = 'fa-lightbulb';
    if (servicoPrincipal.includes('Iluminação')) iconeServico = 'fa-lightbulb';
    else if (servicoPrincipal.includes('Viário')) iconeServico = 'fa-road';
    else if (servicoPrincipal.includes('Zeladoria')) iconeServico = 'fa-broom';
    else if (servicoPrincipal.includes('Meio Ambiente')) iconeServico = 'fa-tree';
    else if (servicoPrincipal.includes('Drenagem')) iconeServico = 'fa-water';

    const logradouro = document.getElementById('nova-logradouro').value;
    const numero = document.getElementById('nova-numero').value;
    const bairro = document.getElementById('nova-bairro').value;
    const cep = document.getElementById('nova-cep').value;
    const regiao = document.getElementById('nova-regiao').value;
    const obs = document.getElementById('nova-obs').value || "Sem observações adicionais.";

    const randomId = Math.floor(10000000000000 + Math.random() * 90000000000000).toString();
    const hojeStr = new Date().toLocaleDateString('pt-BR');

    protocolosState.unshift({
        id: randomId,
        servico: tipoProblema,
        icone: iconeServico,
        solicitante: "Samuel Souza",
        dataAbertura: hojeStr,
        ultimaAtualizacao: hojeStr,
        endereco: `${logradouro}, ${numero} - ${bairro} - CEP ${cep}`,
        regiao: regiao,
        coordenadas: coordenadasTemporariasForm,
        obs: obs,
        anexos: [...anexosTemporariosForm],
        status: "Recebida"
    });

    salvarProtocolos();
    fecharModalNovaSolicitacao();
    renderizarProtocolosCidadao();
    atualizarPainelServidorCompleto();
    mostrarToast(`Solicitação registrada com sucesso! Protocolo: ${randomId}`, 'success');
}

function mostrarToast(mensagem, tipo = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fa-solid ${tipo === 'success' ? 'fa-circle-check' : 'fa-circle-info'}"></i> <span>${mensagem}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 4000);
}

window.onload = () => {
    const paginaAtual = document.body.dataset.page;

    try {
        const nomeSalvo = localStorage.getItem(STORAGE_KEY_USUARIO);
        const tituloBoasVindas = document.querySelector('#cabecalho-boas-vindas h1');
        if (nomeSalvo && tituloBoasVindas) {
            tituloBoasVindas.innerText = `Bom dia, ${nomeSalvo}.`;
        }
    } catch (e) {}

    if (paginaAtual === 'inicio') {
        renderizarInformativo();
        renderizarProtocolosCidadao();
        const params = new URLSearchParams(window.location.search);
        if (params.get('novo') === '1') {
            abrirModalNovaSolicitacao();
            window.history.replaceState({}, document.title, 'index.html');
        }
    } else if (paginaAtual === 'protocolos') {
        renderizarProtocolosCidadao();
    } else if (paginaAtual === 'servidor') {
        atualizarPainelServidorCompleto();
    }
};