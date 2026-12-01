/*
 * Chat web da Maga's Store.
 * Fala só com POST {API}/api/chat — contrato em http://localhost:3000/docs e em frontend/README.md.
 * Servido pela própria API (mesma origem), então o caminho é relativo. Para apontar para outra API,
 * abra a página com ?api=http://outro-host:3000
 *
 * Segurança: tudo o que vem do agente entra na página como texto (textContent), nunca como HTML.
 */
(() => {
  "use strict";

  const API = (new URLSearchParams(location.search).get("api") || "").replace(/\/$/, "");
  const LIMITE_MENSAGEM = 2000; // a API aceita mensagens de até 2000 caracteres
  const LIMITE_HISTORICO = 30; // a API aceita até 30 mensagens no histórico
  const LIMITE_CONTEUDO = 4000; // cada mensagem do histórico tem até 4000 caracteres
  const LIMITE_ANEXO = 5 * 1024 * 1024; // ~5 MB
  const TIPOS_ANEXO = {
    "image/jpeg": "imagem",
    "image/png": "imagem",
    "image/webp": "imagem",
    "application/pdf": "pdf",
  };
  const EXTENSOES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };

  // As 6 perguntas de teste da oficina (PROJETO.md, seção 7).
  const SUGESTOES = [
    "Qual o prazo para trocar uma peça?",
    "Tem a camisa azul da Diesel no M com símbolo preto?",
    "E no G?",
    "Qual o status do pedido 123?",
    "O pedido 125 já foi pago?",
    "Vocês vendem pizza?",
  ];

  const NOMES_FONTE = {
    "faq/trocas.md": "Política de trocas",
    "faq/reclamacoes.md": "Reclamações",
    "faq/horarios.md": "Horários de atendimento",
    "api/estoque": "Estoque da loja",
  };

  // ------------------------------------------------------------ estado
  const estado = {
    historico: [], // [{papel, conteudo}] — só texto; anexos entram como resumo
    anexo: null, // {tipo, nome, mime, base64, previa, tamanho}
    enviando: false,
    ancora: null, // ao tentar de novo, a resposta entra no lugar do erro (não no fim da conversa)
  };

  // ------------------------------------------------------------ elementos
  const $ = (id) => document.getElementById(id);
  const el = {
    app: $("app"),
    conversa: $("conversa"),
    mensagens: $("mensagens"),
    sugestoes: $("sugestoes"),
    atalhos: $("atalhos"),
    form: $("compositor"),
    texto: $("texto"),
    enviar: $("enviar"),
    anexar: $("anexar"),
    arquivo: $("arquivo"),
    previa: $("anexo-previa"),
    aviso: $("aviso-erro"),
    contador: $("contador"),
    demo: $("modo-demo"),
    nova: $("nova-conversa"),
    orb: $("orb"),
  };

  function criar(tag, classe, texto) {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto; // sempre texto puro: nada vindo do agente vira HTML
    return n;
  }

  // Ícones fixos, escritos aqui (nunca vindos da API).
  const SVG = "http://www.w3.org/2000/svg";
  const ICONES = {
    arquivo: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5"],
    fone: ["M4 14v-2a8 8 0 0 1 16 0v2", "M4 14h3v5H5a1 1 0 0 1-1-1z", "M20 14h-3v5h2a1 1 0 0 0 1-1z"],
    ok: ["M5 12.5l4.5 4.5L19 7.5"],
    alerta: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18", "M12 8v5", "M12 16.5v.01"],
    obra: ["M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"],
    repetir: ["M3 12a9 9 0 0 1 15.5-6.2L21 8", "M21 3v5h-5", "M21 12a9 9 0 0 1-15.5 6.2L3 16", "M3 21v-5h5"],
    fechar: ["M6 6l12 12", "M18 6L6 18"],
  };
  function icone(nome, tamanho = 18, traco = 1.8) {
    const s = document.createElementNS(SVG, "svg");
    s.setAttribute("width", tamanho);
    s.setAttribute("height", tamanho);
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    for (const d of ICONES[nome]) {
      const p = document.createElementNS(SVG, "path");
      p.setAttribute("d", d);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", "currentColor");
      p.setAttribute("stroke-width", traco);
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("stroke-linejoin", "round");
      s.append(p);
    }
    return s;
  }

  function tamanhoLegivel(bytes) {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  // ------------------------------------------------------------ modo demo (preferência local)
  function lerPreferencia() {
    try {
      return localStorage.getItem("magas-modo-demo") === "1";
    } catch {
      return false;
    }
  }
  function salvarPreferencia(v) {
    try {
      localStorage.setItem("magas-modo-demo", v ? "1" : "0");
    } catch {
      /* sem armazenamento: só não lembra a escolha */
    }
  }
  function aplicarModoDemo(ligado) {
    el.demo.setAttribute("aria-checked", String(ligado));
    document.body.classList.toggle("modo-demo", ligado);
  }

  // ------------------------------------------------------------ renderização
  function inserir(linha) {
    if (estado.ancora && estado.ancora.parentNode === el.mensagens) el.mensagens.insertBefore(linha, estado.ancora);
    else el.mensagens.append(linha);
  }

  function rolarParaFim() {
    requestAnimationFrame(() => el.conversa.scrollTo({ top: el.conversa.scrollHeight, behavior: "smooth" }));
  }

  function iniciarConversa() {
    if (el.app.classList.contains("iniciada")) return;
    el.app.classList.add("iniciada");
    el.atalhos.hidden = false;
  }

  function nomeFonte(f) {
    if (NOMES_FONTE[f]) return NOMES_FONTE[f];
    const pedido = /^api\/pedidos\/(\d+)$/.exec(f);
    if (pedido) return `Pedido ${pedido[1]}`;
    if (f.startsWith("api/estoque")) return "Estoque da loja";
    if (f.startsWith("faq/")) return f.slice(4).replace(/\.md$/, "").replace(/[-_]/g, " ");
    return f;
  }

  function blocoArquivo(classe, nome, detalhe) {
    const caixa = criar("div", classe);
    const ic = criar("span", "icone-arquivo");
    ic.append(icone("arquivo"));
    const txt = criar("span", "nome-arquivo");
    txt.append(criar("strong", null, nome), criar("span", null, detalhe));
    caixa.append(ic, txt);
    return caixa;
  }

  function mostrarCliente(texto, anexo) {
    iniciarConversa();
    const linha = criar("div", "linha cliente");
    if (anexo && anexo.tipo === "imagem" && anexo.previa) {
      const img = criar("img", "foto-enviada");
      img.src = anexo.previa;
      img.alt = `Foto enviada: ${anexo.nome}`;
      linha.append(img);
    } else if (anexo) {
      linha.append(blocoArquivo("arquivo-enviado", anexo.nome, "Boleto em PDF"));
    }
    if (texto) linha.append(criar("p", "balao-cliente", texto));
    el.mensagens.append(linha);
    rolarParaFim();
  }

  function cartao(classe, nomeIcone, titulo, detalhe) {
    const c = criar("div", `cartao ${classe}`);
    const ic = criar("span", "icone");
    ic.append(icone(nomeIcone, 18, nomeIcone === "ok" ? 2.4 : 1.8));
    const txt = criar("span");
    txt.append(criar("strong", null, titulo), criar("span", null, detalhe));
    c.append(ic, txt);
    return c;
  }

  function linhaAgente(classeExtra) {
    const linha = criar("div", `linha agente${classeExtra ? ` ${classeExtra}` : ""}`);
    linha.append(criar("span", "avatar"));
    const corpo = criar("div", "corpo-agente");
    linha.append(corpo);
    return { linha, corpo };
  }

  function mostrarAgente({ resposta, fontes = [], rota }, opcoes = {}) {
    const info = rota === "nao_implementado";
    const erro = !info && (rota === "indisponivel" || opcoes.erro);
    const { linha, corpo } = linhaAgente(info ? "estado-info" : erro ? "estado-erro" : "");

    const balao = criar("div", "balao-agente");
    if (info || erro) {
      const rotulo = criar("span", "rotulo");
      rotulo.append(icone(info ? "obra" : "alerta", 14, 2), document.createTextNode(info ? "Em construção" : opcoes.rotulo || "Assistente fora do ar"));
      balao.append(rotulo);
    }
    balao.append(document.createTextNode(resposta));
    if (opcoes.tentarDeNovo) {
      const b = criar("button", "botao-tentar");
      b.type = "button";
      b.append(icone("repetir", 15, 2), document.createTextNode("Tentar de novo"));
      b.addEventListener("click", () => {
        if (estado.enviando) return;
        estado.ancora = linha.nextSibling;
        linha.remove();
        processar(opcoes.envio); // reenvia a mensagem que falhou, mesmo que outras tenham vindo depois
      });
      balao.append(document.createElement("br"), b);
    }
    corpo.append(balao);

    if (rota === "humano") corpo.append(cartao("cartao-humano", "fone", "Encaminhado a um atendente", "A resposta vai chegar por aqui."));
    if (rota === "boleto") corpo.append(cartao("cartao-boleto", "ok", "Leitura de boleto", opcoes.arquivo || "Veja o resultado na resposta acima."));

    const rodape = criar("div", "rodape-msg");
    for (const f of fontes) {
      const fonte = criar("span", "fonte", "Fonte: ");
      fonte.append(criar("b", null, nomeFonte(f)), document.createTextNode(" "), criar("code", null, `· ${f}`));
      rodape.append(fonte);
    }
    if (rota) rodape.append(criar("span", "selo-rota", erro || info ? `status: ${rota}` : `rota: ${rota}`));
    if (rodape.childElementCount) corpo.append(rodape);

    inserir(linha);
    if (!estado.ancora) rolarParaFim();
  }

  function mostrarDigitando() {
    const { linha, corpo } = linhaAgente("digitando");
    linha.setAttribute("role", "status");
    const balao = criar("div", "balao-agente");
    const pontos = criar("span", "pontos");
    pontos.setAttribute("aria-hidden", "true");
    pontos.append(criar("span"), criar("span"), criar("span"));
    balao.append(pontos, document.createTextNode("digitando…"));
    corpo.append(balao);
    inserir(linha);
    if (!estado.ancora) rolarParaFim();
    return linha;
  }

  function botaoPergunta(classe, texto) {
    const b = criar("button", classe, texto);
    b.type = "button";
    b.addEventListener("click", () => {
      if (estado.enviando) return;
      el.texto.value = texto;
      atualizarCompositor();
      enviar();
    });
    return b;
  }

  function mostrarSugestoes() {
    for (const s of SUGESTOES) {
      el.sugestoes.append(botaoPergunta("sugestao", s));
      el.atalhos.append(botaoPergunta("atalho", s));
    }
  }

  // ------------------------------------------------------------ compositor
  function avisar(msg) {
    el.aviso.textContent = msg || "";
    el.aviso.hidden = !msg;
  }

  function atualizarCompositor() {
    const t = el.texto;
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight, 160)}px`;
    t.style.overflowY = t.scrollHeight > 160 ? "auto" : "hidden";
    const n = t.value.length;
    el.contador.textContent = `${n}/${LIMITE_MENSAGEM}`;
    el.contador.classList.toggle("perto-do-limite", n >= 1800);
    const temConteudo = t.value.trim().length > 0 || !!estado.anexo;
    el.enviar.disabled = !temConteudo || estado.enviando;
    for (const b of [...el.sugestoes.children, ...el.atalhos.children]) b.disabled = estado.enviando;
  }

  function limparAnexo() {
    estado.anexo = null;
    el.previa.replaceChildren();
    el.previa.hidden = true;
    el.arquivo.value = "";
    atualizarCompositor();
  }

  function lerArquivo(arquivo) {
    return new Promise((ok, falha) => {
      const leitor = new FileReader();
      leitor.onload = () => ok(String(leitor.result));
      leitor.onerror = () => falha(leitor.error);
      leitor.readAsDataURL(arquivo);
    });
  }

  async function escolherArquivo(arquivo) {
    avisar("");
    if (!arquivo) return;
    el.arquivo.value = "";
    const extensao = (arquivo.name.split(".").pop() || "").toLowerCase();
    const mime = TIPOS_ANEXO[arquivo.type] ? arquivo.type : EXTENSOES[extensao];
    const tipo = TIPOS_ANEXO[mime];
    if (!tipo) {
      avisar(`"${arquivo.name}" não é aceito. Envie uma foto (JPG, PNG ou WEBP) ou um boleto em PDF.`);
      return;
    }
    if (arquivo.size > LIMITE_ANEXO) {
      avisar(`"${arquivo.name}" tem ${tamanhoLegivel(arquivo.size)}. O limite é 5 MB.`);
      return;
    }
    let dataUrl;
    try {
      dataUrl = await lerArquivo(arquivo);
    } catch {
      avisar("Não consegui ler o arquivo. Tente outro.");
      return;
    }
    estado.anexo = {
      tipo,
      nome: arquivo.name.slice(0, 200),
      mime,
      base64: dataUrl.slice(dataUrl.indexOf(",") + 1),
      previa: tipo === "imagem" ? dataUrl : null,
      tamanho: arquivo.size,
    };

    el.previa.replaceChildren();
    if (tipo === "imagem") {
      const img = criar("img");
      img.src = dataUrl;
      img.alt = "Prévia da foto anexada";
      el.previa.append(img);
    } else {
      const ic = criar("span", "icone-arquivo");
      ic.append(icone("arquivo"));
      el.previa.append(ic);
    }
    const txt = criar("span", "nome-arquivo");
    txt.append(
      criar("strong", null, estado.anexo.nome),
      criar("span", null, `${tipo === "pdf" ? "Boleto em PDF" : "Foto da peça"} · ${tamanhoLegivel(arquivo.size)}`),
    );
    const remover = criar("button", "remover");
    remover.type = "button";
    remover.setAttribute("aria-label", "Remover anexo");
    remover.append(icone("fechar", 16, 2));
    remover.addEventListener("click", () => {
      limparAnexo();
      el.anexar.focus();
    });
    el.previa.append(txt, remover);
    el.previa.hidden = false;
    atualizarCompositor();
    el.texto.focus();
  }

  // ------------------------------------------------------------ envio
  function resumoAnexo(anexo) {
    return anexo.tipo === "imagem" ? `[foto enviada: ${anexo.nome}]` : `[boleto enviado: ${anexo.nome}]`;
  }

  async function chamarApi(envio) {
    const corpo = {
      mensagem: envio.mensagem,
      historico: estado.historico.slice(-LIMITE_HISTORICO),
    };
    if (envio.anexo) {
      const { tipo, nome, mime, base64 } = envio.anexo;
      corpo.anexo = { tipo, nome, mime, base64 }; // o anexo vai só na mensagem atual
    }

    let resp;
    try {
      resp = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
    } catch {
      return { ok: false, tentarDeNovo: true, rotulo: "Sem conexão", resposta: "Não foi possível conectar. Tente de novo." };
    }

    const json = await resp.json().catch(() => null);
    if (resp.ok && json && typeof json.resposta === "string") {
      return { ok: true, ...json };
    }
    // 502/503: a API já devolve uma resposta pronta para exibir (rota "indisponivel").
    if (json && typeof json.resposta === "string") {
      return { ok: false, tentarDeNovo: true, resposta: json.resposta, rota: json.rota };
    }
    if (resp.status === 413) return { ok: false, rotulo: "Arquivo grande demais", resposta: "O arquivo é grande demais. O limite é 5 MB." };
    if (resp.status === 400) return { ok: false, rotulo: "Mensagem não enviada", resposta: "Não consegui entender essa mensagem. Pode reformular?" };
    return { ok: false, tentarDeNovo: true, resposta: "Tive um problema para responder agora. Pode tentar de novo?" };
  }

  async function processar(envio) {
    estado.enviando = true;
    atualizarCompositor();
    window.MagasOrb?.pensar(true);
    const digitando = mostrarDigitando();

    const r = await chamarApi(envio);
    digitando.remove();
    window.MagasOrb?.pensar(false);

    if (r.ok) {
      const textoCliente = [envio.anexo ? resumoAnexo(envio.anexo) : "", envio.mensagem].filter(Boolean).join(" ");
      estado.historico.push(
        { papel: "usuario", conteudo: textoCliente.slice(0, LIMITE_CONTEUDO) },
        { papel: "assistente", conteudo: r.resposta.slice(0, LIMITE_CONTEUDO) },
      );
      estado.historico = estado.historico.slice(-LIMITE_HISTORICO);
      mostrarAgente(
        { resposta: r.resposta, fontes: Array.isArray(r.fontes) ? r.fontes : [], rota: r.rota },
        { arquivo: envio.anexo && envio.anexo.tipo === "pdf" ? envio.anexo.nome : "" },
      );
    } else {
      mostrarAgente({ resposta: r.resposta, fontes: [], rota: r.rota }, { erro: true, tentarDeNovo: r.tentarDeNovo, rotulo: r.rotulo, envio });
    }

    estado.enviando = false;
    estado.ancora = null;
    atualizarCompositor();
    el.texto.focus();
  }

  function enviar() {
    if (estado.enviando) return;
    const mensagem = el.texto.value.trim().slice(0, LIMITE_MENSAGEM);
    const anexo = estado.anexo;
    if (!mensagem && !anexo) return;
    avisar("");
    estado.ancora = null;

    mostrarCliente(mensagem, anexo);
    el.texto.value = "";
    limparAnexo();
    processar({ mensagem, anexo });
  }

  function novaConversa() {
    if (estado.enviando) return;
    estado.historico = [];
    el.mensagens.replaceChildren();
    el.app.classList.remove("iniciada");
    el.atalhos.hidden = true;
    limparAnexo();
    avisar("");
    el.texto.value = "";
    atualizarCompositor();
    el.texto.focus();
  }

  // ------------------------------------------------------------ eventos
  el.form.addEventListener("submit", (e) => {
    e.preventDefault();
    enviar();
  });
  el.texto.addEventListener("input", atualizarCompositor);
  el.texto.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      enviar();
    }
  });
  el.anexar.addEventListener("click", () => el.arquivo.click());
  el.arquivo.addEventListener("change", () => escolherArquivo(el.arquivo.files[0]));
  el.demo.addEventListener("click", () => {
    const ligado = el.demo.getAttribute("aria-checked") !== "true";
    salvarPreferencia(ligado);
    aplicarModoDemo(ligado);
  });
  el.nova.addEventListener("click", novaConversa);

  // ------------------------------------------------------------ início
  window.MagasOrb?.iniciar(el.orb);
  aplicarModoDemo(lerPreferencia());
  mostrarSugestoes();
  atualizarCompositor();
  el.texto.focus();
})();
