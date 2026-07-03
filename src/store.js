/*
 * Camada de dados (Store).
 * Hoje: persiste no localStorage do navegador (dados por máquina).
 * Amanhã (v2): a mesma API pública será reimplementada sobre o Supabase,
 * tornando os dados compartilhados na nuvem — a interface não precisará mudar.
 *
 * API pública em window.Store:
 *   - listas fixas: areas, status, complexidade, solicitacoes
 *   - profissionais: list()
 *   - clientes:   list(), get(id), create(obj), update(id, patch), remove(id)
 *   - contratos (escopo contratado): dentro do cliente (cliente.contratos[])
 *   - lancamentos: list(), create(obj), update(id, patch), remove(id)
 *   - agregações para dashboard
 *   - util: parseHoras(str), formatMin(min), exportJSON(), importJSON(str), resetSeed()
 */
(function () {
  'use strict';

  const KEY = 'cev_gestao_v1';

  function uid() {
    return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function nowISO() {
    return new Date().toISOString();
  }

  // ---- Persistência ---------------------------------------------------------
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn('Falha ao ler dados locais, recriando a partir do seed.', e);
    }
    return null;
  }

  function save(db) {
    localStorage.setItem(KEY, JSON.stringify(db));
  }

  function seedDB() {
    const S = window.SEED;
    const clientes = S.CLIENTES.map((cli) => ({
      id: uid(),
      nome: cli.nome,
      ativo: cli.ativo !== false,
      profissionais: cli.profissionais.slice(),
      contatos: cli.contatos.map((k) => Object.assign({ id: uid() }, k)),
      // escopo contratado: uma linha por área contratada
      contratos: [],
      // propostas feitas ao cliente (acompanhamento comercial)
      propostas: [],
      observacoes: '',
      criadoEm: nowISO(),
    }));
    return {
      versao: 1,
      profissionais: S.PROFISSIONAIS.slice(),
      clientes: clientes,
      lancamentos: [],
      projetos: [projetoFromTemplate({ nome: 'Adequação LGPD (exemplo)', clienteNome: 'Exemplo', area: 'Proteção de Dados' })],
    };
  }

  // Cria um projeto a partir do modelo LGPD (ou vazio, se sem template).
  function projetoFromTemplate(meta) {
    meta = meta || {};
    const itens = (window.SEED.LGPD_TEMPLATE || []).map((t) => Object.assign({ id: uid() }, t));
    return {
      id: uid(),
      nome: meta.nome || 'Adequação LGPD',
      clienteId: meta.clienteId || '',
      clienteNome: meta.clienteNome || '',
      area: meta.area || 'Proteção de Dados',
      responsavel: meta.responsavel || '',
      descricao: meta.descricao || '',
      criadoEm: nowISO(),
      itens: meta.vazio ? [] : itens,
    };
  }

  let db = load() || seedDB();
  if (!load()) save(db);
  // Migração v1 -> inclui gestão de projetos com um exemplo LGPD pronto.
  if (!db.projetos) {
    db.projetos = [projetoFromTemplate({ nome: 'Adequação LGPD (exemplo)', clienteNome: 'Exemplo', area: 'Proteção de Dados' })];
    save(db);
  }

  // ---- Utilidades de tempo --------------------------------------------------
  // Formato de entrada: "H,MM"  -> 1,30 = 1h30 (90 min); 0,30 = 30 min; 2 = 2h.
  function parseHoras(str) {
    if (str == null) return 0;
    if (typeof str === 'number') return Math.round(str * 60);
    const s = String(str).trim().replace('.', ',');
    if (!s) return 0;
    const parts = s.split(',');
    const h = parseInt(parts[0], 10) || 0;
    let m = 0;
    if (parts.length > 1 && parts[1] !== '') {
      m = parseInt(parts[1].padEnd(2, '0').slice(0, 2), 10) || 0;
    }
    return h * 60 + m;
  }

  function formatMin(min) {
    min = Math.max(0, Math.round(min || 0));
    const h = Math.floor(min / 60);
    const m = min % 60;
    return h + 'h' + (m > 0 ? ' ' + String(m).padStart(2, '0') + 'm' : '');
  }

  function decimalFromMin(min) {
    return Math.round(((min || 0) / 60) * 100) / 100;
  }

  // ---- Profissionais --------------------------------------------------------
  const profissionais = {
    list: () => db.profissionais.slice(),
    add: (nome) => {
      nome = (nome || '').trim();
      if (nome && db.profissionais.indexOf(nome) === -1) {
        db.profissionais.push(nome);
        db.profissionais.sort((a, b) => a.localeCompare(b, 'pt-BR'));
        save(db);
      }
      return db.profissionais.slice();
    },
  };

  // ---- Clientes -------------------------------------------------------------
  const clientes = {
    list: () => db.clientes.slice(),
    get: (id) => db.clientes.find((x) => x.id === id) || null,
    create: (obj) => {
      const cli = Object.assign(
        {
          id: uid(),
          nome: '',
          ativo: true,
          profissionais: [],
          contatos: [],
          contratos: [],
          propostas: [],
          observacoes: '',
          criadoEm: nowISO(),
        },
        obj
      );
      cli.id = cli.id || uid();
      db.clientes.push(cli);
      save(db);
      return cli;
    },
    update: (id, patch) => {
      const cli = db.clientes.find((x) => x.id === id);
      if (!cli) return null;
      Object.assign(cli, patch);
      save(db);
      return cli;
    },
    remove: (id) => {
      db.clientes = db.clientes.filter((x) => x.id !== id);
      // mantém lançamentos, mas marca o cliente como removido no lançamento? Aqui removemos referência.
      save(db);
    },
  };

  // ---- Lançamentos (timesheet) ---------------------------------------------
  const lancamentos = {
    list: () => db.lancamentos.slice(),
    create: (obj) => {
      const l = Object.assign(
        {
          id: uid(),
          data: nowISO().slice(0, 10),
          profissional: '',
          clienteId: '',
          clienteNome: '',
          area: '',
          solicitacao: '',
          status: 'Para fazer',
          prazo: '',
          descricao: '',
          complexidade: 'Média',
          minutos: 0,
          criadoEm: nowISO(),
        },
        obj
      );
      l.id = l.id || uid();
      db.lancamentos.push(l);
      save(db);
      return l;
    },
    update: (id, patch) => {
      const l = db.lancamentos.find((x) => x.id === id);
      if (!l) return null;
      Object.assign(l, patch);
      save(db);
      return l;
    },
    remove: (id) => {
      db.lancamentos = db.lancamentos.filter((x) => x.id !== id);
      save(db);
    },
  };

  // ---- Projetos (gestão de projetos) ---------------------------------------
  const PROG_PESO = { 'Concluído': 1, 'Parcialmente Atendido': 0.5, 'Em andamento': 0.25, 'Pendente': 0 };

  const projetos = {
    list: () => db.projetos.slice(),
    get: (id) => db.projetos.find((x) => x.id === id) || null,
    create: (obj) => {
      const p = Object.assign(projetoFromTemplate({ vazio: true }), obj || {});
      p.id = p.id || uid();
      if (!p.itens) p.itens = [];
      db.projetos.push(p);
      save(db);
      return p;
    },
    createFromLGPD: (meta) => {
      const p = projetoFromTemplate(meta || {});
      db.projetos.push(p);
      save(db);
      return p;
    },
    update: (id, patch) => {
      const p = db.projetos.find((x) => x.id === id);
      if (!p) return null;
      Object.assign(p, patch);
      save(db);
      return p;
    },
    remove: (id) => {
      db.projetos = db.projetos.filter((x) => x.id !== id);
      save(db);
    },
    addItem: (projId, item) => {
      const p = db.projetos.find((x) => x.id === projId);
      if (!p) return null;
      const novo = Object.assign(
        { id: uid(), dominio: '', controle: '', planoAcao: '', medidas: '', prioridade: 'Média', status: 'Pendente' },
        item || {}
      );
      novo.id = novo.id || uid();
      p.itens.push(novo);
      save(db);
      return novo;
    },
    setItem: (projId, itemId, patch) => {
      const p = db.projetos.find((x) => x.id === projId);
      if (!p) return;
      const it = p.itens.find((x) => x.id === itemId);
      if (it) {
        Object.assign(it, patch);
        save(db);
      }
    },
    delItem: (projId, itemId) => {
      const p = db.projetos.find((x) => x.id === projId);
      if (!p) return;
      p.itens = p.itens.filter((x) => x.id !== itemId);
      save(db);
    },
  };

  function progresso(proj) {
    const itens = (proj && proj.itens) || [];
    const counts = {};
    let soma = 0;
    itens.forEach((i) => {
      counts[i.status] = (counts[i.status] || 0) + 1;
      soma += PROG_PESO[i.status] != null ? PROG_PESO[i.status] : 0;
    });
    const pct = itens.length ? Math.round((soma / itens.length) * 100) : 0;
    return { pct: pct, total: itens.length, counts: counts };
  }

  // ---- Agregações -----------------------------------------------------------
  function groupSum(items, keyFn) {
    const map = new Map();
    items.forEach((it) => {
      const k = keyFn(it) || '—';
      map.set(k, (map.get(k) || 0) + (it.minutos || 0));
    });
    return Array.from(map.entries())
      .map(([k, v]) => ({ label: k, minutos: v }))
      .sort((a, b) => b.minutos - a.minutos);
  }

  function mesLabel(dataISO) {
    // dataISO = 'YYYY-MM-DD' -> 'YYYY-MM'
    return (dataISO || '').slice(0, 7);
  }

  // ---- Backup / restauração -------------------------------------------------
  function exportJSON() {
    return JSON.stringify(db, null, 2);
  }
  function importJSON(str) {
    const parsed = JSON.parse(str);
    if (!parsed || !parsed.clientes) throw new Error('Arquivo inválido');
    db = parsed;
    save(db);
  }
  function resetSeed() {
    db = seedDB();
    save(db);
  }

  window.Store = {
    // enums
    areas: window.SEED.AREAS,
    status: window.SEED.STATUS,
    complexidade: window.SEED.COMPLEXIDADE,
    solicitacoes: window.SEED.SOLICITACOES,
    prioridades: window.SEED.PRIORIDADES,
    projStatus: window.SEED.PROJ_STATUS,
    // entidades
    profissionais,
    clientes,
    lancamentos,
    projetos,
    // agregações
    groupSum,
    mesLabel,
    progresso,
    // util
    parseHoras,
    formatMin,
    decimalFromMin,
    exportJSON,
    importJSON,
    resetSeed,
    uid,
  };
})();
