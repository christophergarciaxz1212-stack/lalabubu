(() => {
  const C = window.CONFIG, M = window.MIDIA || { fotos: [], destaques: [] };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const el = (tag, props = {}, ...filhos) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...filhos); return n;
  };
  const url = src => src.split("/").map(encodeURIComponent).join("/");
  const entre = (a, b) => a + Math.random() * (b - a);

  $$("[data-para]").forEach(n => n.textContent = C.para);
  $$("[data-de]").forEach(n => n.textContent = C.de);

  /* música opcional */
  const musica = C.musica ? new Audio(url(C.musica)) : null;
  if (musica) {
    musica.loop = true;
    $("#som").hidden = false;
    $("#som").onclick = () => musica.paused ? musica.play().catch(() => {}) : musica.pause();
  }

  /* capa: a claquete bate e o filme começa */
  $("#claquete").onclick = e => {
    e.currentTarget.classList.add("bate");
    musica?.play().catch(() => {});
    setTimeout(() => {
      document.body.classList.replace("fechado", "aberto");
      scrollTo(0, 0);
      observar();
    }, 700);
  };

  /* os blocos só entram depois que a capa sai */
  function observar() {
    const olho = new IntersectionObserver(entradas => entradas.forEach(x => {
      if (x.isIntersecting) { x.target.classList.add("vis"); olho.unobserve(x.target); }
    }), { threshold: .08 });
    $$(".bloco").forEach(b => olho.observe(b));
  }

  /* contador */
  const inicio = /^\d{4}-\d{2}-\d{2}$/.test(C.desde) ? new Date(C.desde + "T00:00:00") : null;
  if (inicio && inicio < Date.now()) {
    $("#contador").textContent = `${Math.floor((Date.now() - inicio) / 864e5)} dias escolhendo você`;
    $("#contador").hidden = false;
  }

  /* projetor: uma foto por vez, troca só por opacidade */
  const fotos = M.fotos.filter(f => f.tipo === "foto");
  const tela = $("#tela"), rolo = $("#rolo");
  let atual = 0, tocando = true, visivel = false, relogio = 0;
  const quadros = fotos.map((foto, i) => {
    const q = el("img", { src: url(foto.src), alt: C.legendas[foto.nome] ?? "foto de vocês", decoding: "async", draggable: false });
    q.style.objectPosition = C.foco?.[foto.nome] ?? "50% 50%";
    tela.append(q);
    const mini = el("button", { ariaLabel: `Cena ${i + 1}`, onclick: () => mostrar(i) },
      el("img", { src: q.src, alt: "", draggable: false }));
    mini.firstChild.style.objectPosition = q.style.objectPosition;
    rolo.append(mini);
    return q;
  });
  function mostrar(i) {
    if (!fotos.length) return;
    atual = (i + fotos.length) % fotos.length;
    quadros.forEach((q, k) => q.classList.toggle("no-ar", k === atual));
    [...rolo.children].forEach((m, k) => m.setAttribute("aria-current", k === atual));
    const m = rolo.children[atual];
    rolo.scrollTo({ left: m.offsetLeft - rolo.clientWidth / 2 + m.clientWidth / 2, behavior: "smooth" });
    $("#legenda").textContent = C.legendas[fotos[atual].nome] ?? "nós dois";
    agendar();
  }
  function agendar() {
    clearTimeout(relogio);
    if (tocando && visivel) relogio = setTimeout(() => mostrar(atual + 1), 4200);
  }
  let x0 = null;
  tela.onpointerdown = e => { x0 = e.clientX; clearTimeout(relogio); tela.classList.add("cor"); };
  tela.onpointerup = e => {
    tela.classList.remove("cor");
    const dx = e.clientX - (x0 ?? e.clientX);
    x0 = null;
    Math.abs(dx) > 45 ? mostrar(atual + (dx < 0 ? 1 : -1)) : agendar();
  };
  tela.onpointercancel = () => { tela.classList.remove("cor"); x0 = null; agendar(); };
  tela.oncontextmenu = e => e.preventDefault();
  $("#antes").onclick = () => mostrar(atual - 1);
  $("#depois").onclick = () => mostrar(atual + 1);
  $("#play").onclick = e => { tocando = !tocando; e.currentTarget.textContent = tocando ? "pausar" : "rodar"; agendar(); };
  new IntersectionObserver(([x]) => { visivel = x.isIntersecting; agendar(); }, { threshold: .4 }).observe(tela);
  mostrar(0);

  /* tv: todos os vídeos, um player só */
  const videos = [...M.fotos, ...M.destaques.flatMap(g => g.itens)].filter(f => f.tipo === "video");
  const tv = $("#video");
  function sintonizar(i, tocar) {
    const v = videos[i];
    tv.poster = url(`midia/capas/${v.nome.replace(/\.\w+$/, "")}.jpg`);
    tv.src = url(v.src);
    $$("#canais button").forEach((b, k) => b.setAttribute("aria-pressed", k === i));
    if (tocar) tv.play().catch(() => {});
  }
  if (videos.length) {
    if (videos.length > 1)
      $("#canais").append(...videos.map((_, i) => el("button", { textContent: i + 1, onclick: () => sintonizar(i, true) })));
    sintonizar(0, false);
  } else $("#bloco-tv").hidden = true;
  tv.onplay = () => musica?.pause();
  new IntersectionObserver(([x]) => { if (!x.isIntersecting) tv.pause(); }).observe(tv);

  /* destaques em tiras de filme (rolagem nativa) */
  M.destaques.forEach(g => {
    const itens = g.itens.map(f => f.tipo === "video"
      ? el("video", { src: url(f.src) + "#t=0.5", controls: true, playsInline: true, preload: "metadata" })
      : el("img", { src: url(f.src), alt: "", loading: "lazy", decoding: "async" }));
    $("#fitas").append(el("p", { className: "nota", textContent: g.nome }), el("div", {}, ...itens));
    $("#bloco-fitas").hidden = false;
  });

  /* abra quando */
  const modal = $("#modal");
  $("#cartas").append(...C.cartas.map(([quando, texto]) => {
    const b = el("button", { textContent: quando });
    b.onclick = () => {
      b.classList.add("lida");
      modal.querySelector("h4").textContent = `Abra quando ${quando}`;
      modal.querySelector("p").textContent = `${texto} — ${C.de}`;
      modal.showModal();
    };
    return b;
  }));
  modal.querySelector("button").onclick = () => modal.close();
  modal.onclick = e => { if (e.target === modal) modal.close(); };

  /* vídeo secreto: toca com a música já no toque do botão */
  const secreto = $("#secreto"), filme = $("#video-secreto");
  $("#abrir-secreto").onclick = () => {
    musica?.pause();
    tv.pause();
    secreto.showModal();
    filme.currentTime = 0;
    filme.play().catch(() => {});
  };
  secreto.querySelector("button").onclick = () => secreto.close();
  secreto.addEventListener("close", () => filme.pause());

  /* raspadinha: o canvas só trabalha enquanto o dedo raspa */
  $("#premio").textContent = C.raspadinha;
  const tinta = $("#tinta"), g = tinta.getContext("2d");
  let pintada = false, anterior = null;
  function pintar() {
    if (pintada || !tinta.clientWidth) return;
    pintada = true;
    tinta.width = tinta.clientWidth; tinta.height = tinta.clientHeight;
    g.fillStyle = "#8d8d8d"; g.fillRect(0, 0, tinta.width, tinta.height);
    g.fillStyle = "#111"; g.font = "italic 600 28px 'Cormorant Garamond', serif"; g.textAlign = "center";
    g.fillText("passe o dedo aqui", tinta.width / 2, tinta.height / 2);
    g.globalCompositeOperation = "destination-out";
    g.lineWidth = 36; g.lineCap = g.lineJoin = "round";
  }
  new IntersectionObserver(([x], olho) => { if (x.isIntersecting) { pintar(); olho.disconnect(); } }).observe(tinta);
  const ponto = e => {
    const r = tinta.getBoundingClientRect();
    return [(e.clientX - r.x) * tinta.width / r.width, (e.clientY - r.y) * tinta.height / r.height];
  };
  function riscar(e) {
    const agora = ponto(e);
    g.beginPath(); g.moveTo(...anterior); g.lineTo(...agora); g.stroke();
    anterior = agora;
  }
  function revelar() {
    if (tinta.classList.contains("some")) return;
    tinta.classList.add("some");
    chuva(30);
  }
  tinta.onpointerdown = e => { pintar(); tinta.setPointerCapture(e.pointerId); anterior = ponto(e); riscar(e); };
  tinta.onpointermove = e => { if (anterior) riscar(e); };
  tinta.onpointerup = tinta.onpointercancel = () => {
    if (!anterior) return;
    anterior = null;
    const d = g.getImageData(0, 0, tinta.width, tinta.height).data;
    let livres = 0, total = 0;
    for (let i = 3; i < d.length; i += 64) { total++; if (d[i] === 0) livres++; }
    if (livres / total > .45) revelar();
  };
  $("#revelar").onclick = revelar;

  /* confete de papel: poucos elementos, uma vez só, depois somem */
  function chuva(n) {
    const cores = ["#f4f1ea", "#b3121f", "#8d8d8d", "#d9d4ca"];
    for (let i = 0; i < n; i++) {
      const p = el("i", { className: "papelzinho" });
      p.style.cssText = `left:${entre(0, 100)}vw;background:${cores[i % 4]};animation-delay:${entre(0, .6)}s;--dx:${entre(-60, 60)}px;--g:${entre(-540, 540)}deg`;
      p.onanimationend = () => p.remove();
      document.body.append(p);
    }
  }

  /* a pergunta: o "não" foge */
  const sim = $("#sim"), nao = $("#nao");
  let fugas = 0;
  $("#pergunta").textContent = C.pergunta;
  function fugir(e) {
    e.preventDefault();
    fugas++;
    nao.style.transform = `translate(${entre(-90, 40)}px, ${entre(-50, 50)}px) scale(${Math.max(.55, 1 - fugas * .07)})`;
    sim.style.transform = `scale(${Math.min(1.7, 1 + fugas * .12)})`;
    nao.textContent = ["não", "tem certeza?", "ei!", "nem pensar", "desiste"][Math.min(fugas, 4)];
  }
  nao.onpointerdown = fugir;
  nao.onpointerenter = e => { if (e.pointerType === "mouse") fugir(e); };
  nao.onclick = e => { if (e.detail === 0) fugir(e); };
  sim.onclick = () => {
    nao.hidden = true;
    sim.textContent = "eu sabia! ♡";
    chuva(60);
  };
})();
