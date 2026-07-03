/* Interface (Preact + htm, sem build). */
(function () {
  'use strict';

  const { h, render } = preact;
  const { useState, useEffect, useMemo, useRef } = preactHooks;
  const html = htm.bind(h);
  const S = window.Store;

  // ---- Helpers de UI --------------------------------------------------------
  const AREA_COLORS = {
    'Proteção de Dados': '#476fb0',
    'Societário': '#0891b2',
    'Tributário': '#7c3aed',
    'Trabalhista': '#d97706',
    'Cível': '#dc2626',
  };
  const STATUS_STYLE = {
    'Para fazer': 'bg-slate-100 text-slate-700',
    'Fazendo': 'bg-blue-100 text-blue-800',
    'Parado': 'bg-amber-100 text-amber-800',
    'Concluído': 'bg-emerald-100 text-emerald-800',
    'Cancelado': 'bg-slate-200 text-slate-600',
    'Prejudicado': 'bg-rose-100 text-rose-800',
  };
  const PALETTE = ['#476fb0', '#0891b2', '#7c3aed', '#d97706', '#dc2626', '#059669', '#db2777', '#2563eb', '#ca8a04', '#4f46e5'];

  const PROJ_STATUS_STYLE = {
    'Pendente': 'bg-rose-100 text-rose-700',
    'Em andamento': 'bg-blue-100 text-blue-800',
    'Parcialmente Atendido': 'bg-amber-100 text-amber-800',
    'Concluído': 'bg-emerald-100 text-emerald-800',
  };
  const PROJ_STATUS_DOT = {
    'Pendente': '#e11d48',
    'Em andamento': '#2563eb',
    'Parcialmente Atendido': '#d97706',
    'Concluído': '#059669',
  };
  const PRIOR_STYLE = {
    'Alta': 'bg-rose-100 text-rose-700',
    'Média': 'bg-amber-100 text-amber-800',
    'Baixa': 'bg-slate-100 text-slate-600',
  };

  function hoje() {
    return new Date().toISOString().slice(0, 10);
  }
  function fmtData(iso) {
    if (!iso) return '—';
    const p = iso.slice(0, 10).split('-');
    if (p.length !== 3) return iso;
    return p[2] + '/' + p[1] + '/' + p[0];
  }
  function cls() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }

  // ---- Componentes básicos --------------------------------------------------
  function Badge({ children, className }) {
    return html`<span class=${cls('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', className)}>${children}</span>`;
  }

  function Field({ label, children, hint }) {
    return html`
      <label class="block">
        <span class="mb-1 block text-sm font-medium text-slate-700">${label}</span>
        ${children}
        ${hint && html`<span class="mt-1 block text-xs text-slate-400">${hint}</span>`}
      </label>`;
  }

  const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200';

  function Select({ value, onInput, children, className }) {
    return html`<select class=${cls(inputCls, className)} value=${value} onInput=${onInput}>${children}</select>`;
  }

  // Logo oficial: prefere assets/logo.png; cai para assets/logo.svg enquanto o
  // PNG oficial não é adicionado.
  function LogoMark() {
    const [src, setSrc] = useState('assets/logo.png');
    return html`<img
      src=${src}
      alt="Camargo e Vieira"
      class="h-9 w-auto"
      onError=${() => src !== 'assets/logo.svg' && setSrc('assets/logo.svg')} />`;
  }

  // ---- Gráfico (Chart.js) ---------------------------------------------------
  function ChartBox({ type, data, options, height }) {
    const ref = useRef(null);
    const chartRef = useRef(null);
    useEffect(() => {
      if (!ref.current) return;
      if (chartRef.current) chartRef.current.destroy();
      chartRef.current = new Chart(ref.current.getContext('2d'), {
        type: type,
        data: data,
        options: Object.assign(
          { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: type !== 'bar' } } },
          options || {}
        ),
      });
      return () => {
        if (chartRef.current) chartRef.current.destroy();
      };
    }, [type, JSON.stringify(data), JSON.stringify(options)]);
    return html`<div style=${{ height: (height || 260) + 'px' }}><canvas ref=${ref}></canvas></div>`;
  }

  // =========================================================================
  //  DASHBOARD
  // =========================================================================
  function Dashboard() {
    const [filtros, setFiltros] = useState({ profissional: '', clienteId: '', area: '', solicitacao: '', mesDe: '', mesAte: '' });
    const clientes = S.clientes.list();
    const profs = S.profissionais.list();
    const lancs = S.lancamentos.list();

    const filtrados = useMemo(() => {
      return lancs.filter((l) => {
        if (filtros.profissional && l.profissional !== filtros.profissional) return false;
        if (filtros.clienteId && l.clienteId !== filtros.clienteId) return false;
        if (filtros.area && l.area !== filtros.area) return false;
        if (filtros.solicitacao && l.solicitacao !== filtros.solicitacao) return false;
        const mes = S.mesLabel(l.data);
        if (filtros.mesDe && mes < filtros.mesDe) return false;
        if (filtros.mesAte && mes > filtros.mesAte) return false;
        return true;
      });
    }, [lancs, filtros]);

    const totalMin = filtrados.reduce((s, l) => s + (l.minutos || 0), 0);
    const porProf = S.groupSum(filtrados, (l) => l.profissional);
    const porCliente = S.groupSum(filtrados, (l) => l.clienteNome);
    const porArea = S.groupSum(filtrados, (l) => l.area);
    const porMes = S.groupSum(filtrados, (l) => S.mesLabel(l.data)).sort((a, b) => a.label.localeCompare(b.label));

    const set = (k) => (e) => setFiltros(Object.assign({}, filtros, { [k]: e.target.value }));
    const limpar = () => setFiltros({ profissional: '', clienteId: '', area: '', solicitacao: '', mesDe: '', mesAte: '' });

    const cardsTop = [
      { titulo: 'Horas no filtro', valor: S.formatMin(totalMin), sub: S.decimalFromMin(totalMin) + ' h decimais' },
      { titulo: 'Lançamentos', valor: String(filtrados.length), sub: 'atividades' },
      { titulo: 'Clientes atendidos', valor: String(porCliente.length), sub: 'com horas no filtro' },
      { titulo: 'Profissionais', valor: String(porProf.length), sub: 'com horas no filtro' },
    ];

    return html`
      <div class="space-y-6">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          ${cardsTop.map(
            (c) => html`
              <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div class="text-xs font-medium uppercase tracking-wide text-slate-400">${c.titulo}</div>
                <div class="mt-1 text-2xl font-bold text-slate-800">${c.valor}</div>
                <div class="text-xs text-slate-400">${c.sub}</div>
              </div>`
          )}
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div class="mb-3 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-slate-700">Filtros</h3>
            <button onClick=${limpar} class="text-xs font-medium text-brand-600 hover:underline">Limpar</button>
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <${Field} label="Profissional">
              <${Select} value=${filtros.profissional} onInput=${set('profissional')}>
                <option value="">Todos</option>
                ${profs.map((p) => html`<option value=${p}>${p}</option>`)}
              <//>
            <//>
            <${Field} label="Cliente">
              <${Select} value=${filtros.clienteId} onInput=${set('clienteId')}>
                <option value="">Todos</option>
                ${clientes
                  .slice()
                  .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
                  .map((c) => html`<option value=${c.id}>${c.nome}</option>`)}
              <//>
            <//>
            <${Field} label="Área">
              <${Select} value=${filtros.area} onInput=${set('area')}>
                <option value="">Todas</option>
                ${S.areas.map((a) => html`<option value=${a}>${a}</option>`)}
              <//>
            <//>
            <${Field} label="Tipo de solicitação">
              <${Select} value=${filtros.solicitacao} onInput=${set('solicitacao')}>
                <option value="">Todas</option>
                ${S.solicitacoes.map((s) => html`<option value=${s}>${s}</option>`)}
              <//>
            <//>
            <${Field} label="Mês de">
              <input type="month" class=${inputCls} value=${filtros.mesDe} onInput=${set('mesDe')} />
            <//>
            <${Field} label="Mês até">
              <input type="month" class=${inputCls} value=${filtros.mesAte} onInput=${set('mesAte')} />
            <//>
          </div>
        </div>

        ${filtrados.length === 0
          ? html`<div class="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-400">
              Nenhum lançamento no filtro. Registre horas na aba <b>Lançar horas</b> para ver os indicadores.
            </div>`
          : html`
              <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 class="mb-3 text-sm font-semibold text-slate-700">Horas por mês</h3>
                  <${ChartBox}
                    type="bar"
                    data=${{
                      labels: porMes.map((x) => x.label),
                      datasets: [{ label: 'Horas', data: porMes.map((x) => S.decimalFromMin(x.minutos)), backgroundColor: '#476fb0', borderRadius: 6 }],
                    }}
                  />
                </div>
                <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 class="mb-3 text-sm font-semibold text-slate-700">Horas por área</h3>
                  <${ChartBox}
                    type="doughnut"
                    data=${{
                      labels: porArea.map((x) => x.label),
                      datasets: [{ data: porArea.map((x) => S.decimalFromMin(x.minutos)), backgroundColor: porArea.map((x) => AREA_COLORS[x.label] || '#94a3b8') }],
                    }}
                  />
                </div>
                <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 class="mb-3 text-sm font-semibold text-slate-700">Horas por profissional</h3>
                  <${RankBars} rows=${porProf} total=${totalMin} />
                </div>
                <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 class="mb-3 text-sm font-semibold text-slate-700">Horas por cliente (top 10)</h3>
                  <${RankBars} rows=${porCliente.slice(0, 10)} total=${totalMin} />
                </div>
              </div>`}
      </div>`;
  }

  function RankBars({ rows, total }) {
    if (!rows.length) return html`<div class="text-sm text-slate-400">Sem dados.</div>`;
    const max = Math.max.apply(null, rows.map((r) => r.minutos));
    return html`
      <div class="space-y-2">
        ${rows.map(
          (r, i) => html`
            <div>
              <div class="flex items-center justify-between text-xs text-slate-600">
                <span class="truncate pr-2">${r.label}</span>
                <span class="font-medium text-slate-700">${S.formatMin(r.minutos)}</span>
              </div>
              <div class="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div class="h-full rounded-full" style=${{ width: (max ? (r.minutos / max) * 100 : 0) + '%', background: PALETTE[i % PALETTE.length] }}></div>
              </div>
            </div>`
        )}
      </div>`;
  }

  // =========================================================================
  //  CLIENTES
  // =========================================================================
  function Clientes({ onOpen, onNovo }) {
    const [q, setQ] = useState('');
    const [soAtivos, setSoAtivos] = useState(false);
    const clientes = S.clientes.list();

    const filtrados = clientes.filter((c) => {
      if (soAtivos && !c.ativo) return false;
      if (!q) return true;
      const t = q.toLowerCase();
      return c.nome.toLowerCase().includes(t) || c.profissionais.join(' ').toLowerCase().includes(t);
    });

    // agrupa por profissional
    const porProf = {};
    filtrados.forEach((c) => {
      (c.profissionais.length ? c.profissionais : ['(sem responsável)']).forEach((p) => {
        (porProf[p] = porProf[p] || []).push(c);
      });
    });
    const nomes = Object.keys(porProf).sort((a, b) => a.localeCompare(b, 'pt-BR'));

    return html`
      <div class="space-y-5">
        <div class="flex flex-wrap items-center gap-3">
          <input class=${cls(inputCls, 'max-w-xs')} placeholder="Buscar cliente ou profissional…" value=${q} onInput=${(e) => setQ(e.target.value)} />
          <label class="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked=${soAtivos} onChange=${(e) => setSoAtivos(e.target.checked)} /> Somente ativos
          </label>
          <div class="flex-1"></div>
          <button onClick=${onNovo} class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700">+ Novo cliente</button>
        </div>

        ${nomes.length === 0
          ? html`<div class="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-400">Nenhum cliente encontrado.</div>`
          : nomes.map(
              (prof) => html`
                <div>
                  <div class="mb-2 flex items-center gap-2">
                    <div class="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">${iniciais(prof)}</div>
                    <h3 class="text-sm font-semibold text-slate-700">${prof}</h3>
                    <span class="text-xs text-slate-400">${porProf[prof].length} cliente(s)</span>
                  </div>
                  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    ${porProf[prof]
                      .slice()
                      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
                      .map((c) => html`<${ClienteCard} cliente=${c} onOpen=${onOpen} />`)}
                  </div>
                </div>`
            )}
      </div>`;
  }

  function iniciais(nome) {
    return (nome || '?')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');
  }

  function ClienteCard({ cliente, onOpen }) {
    const areas = (cliente.contratos || []).map((k) => k.area);
    const temRecorrente = (cliente.contratos || []).some((k) => k.recorrente);
    return html`
      <button
        onClick=${() => onOpen(cliente.id)}
        class="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-brand-300 hover:shadow-md">
        <div class="flex items-start justify-between">
          <div class="font-semibold text-slate-800 group-hover:text-brand-700">${cliente.nome}</div>
          ${cliente.ativo
            ? html`<${Badge} className="bg-emerald-100 text-emerald-700">Ativo<//>`
            : html`<${Badge} className="bg-slate-200 text-slate-500">Inativo<//>`}
        </div>
        <div class="mt-1 text-xs text-slate-400">${(cliente.contatos || []).length} contato(s)${temRecorrente ? ' · recorrente' : ''}</div>
        ${areas.length
          ? html`<div class="mt-3 flex flex-wrap gap-1">
              ${areas.slice(0, 4).map((a) => html`<${Badge} className="bg-slate-100 text-slate-600" style=${{}}>${a}<//>`)}
            </div>`
          : html`<div class="mt-3 text-xs italic text-slate-300">escopo não definido</div>`}
      </button>`;
  }

  // ---- Modal de cliente (ver/editar) ---------------------------------------
  function ClienteModal({ id, onClose, onChanged }) {
    const PROP_STATUS = ['Enviada', 'Em negociação', 'Aceita', 'Recusada', 'Stand by'];
    const original = id ? S.clientes.get(id) : null;
    const [form, setForm] = useState(() => {
      const base = original
        ? JSON.parse(JSON.stringify(original))
        : { nome: '', ativo: true, profissionais: [], contatos: [], contratos: [], propostas: [], observacoes: '' };
      if (!base.propostas) base.propostas = [];
      return base;
    });
    const profs = S.profissionais.list();
    const setF = (patch) => setForm(Object.assign({}, form, patch));

    function toggleProf(p) {
      const has = form.profissionais.includes(p);
      setF({ profissionais: has ? form.profissionais.filter((x) => x !== p) : form.profissionais.concat(p) });
    }
    function addContato() {
      setF({ contatos: form.contatos.concat({ id: S.uid(), nome: '', telefone: '', email: '', obs: '' }) });
    }
    function setContato(i, patch) {
      const arr = form.contatos.slice();
      arr[i] = Object.assign({}, arr[i], patch);
      setF({ contatos: arr });
    }
    function delContato(i) {
      setF({ contatos: form.contatos.filter((_, idx) => idx !== i) });
    }
    function addContrato() {
      const usadas = form.contratos.map((k) => k.area);
      const livre = S.areas.find((a) => !usadas.includes(a)) || S.areas[0];
      setF({ contratos: form.contratos.concat({ id: S.uid(), area: livre, recorrente: false, escopo: '', vigencia: '' }) });
    }
    function setContrato(i, patch) {
      const arr = form.contratos.slice();
      arr[i] = Object.assign({}, arr[i], patch);
      setF({ contratos: arr });
    }
    function delContrato(i) {
      setF({ contratos: form.contratos.filter((_, idx) => idx !== i) });
    }
    function addProposta() {
      setF({ propostas: form.propostas.concat({ id: S.uid(), data: hoje(), titulo: '', area: '', valor: '', status: 'Enviada', obs: '' }) });
    }
    function setProposta(i, patch) {
      const arr = form.propostas.slice();
      arr[i] = Object.assign({}, arr[i], patch);
      setF({ propostas: arr });
    }
    function delProposta(i) {
      setF({ propostas: form.propostas.filter((_, idx) => idx !== i) });
    }

    function salvar() {
      if (!form.nome.trim()) {
        alert('Informe o nome do cliente.');
        return;
      }
      if (id) S.clientes.update(id, form);
      else S.clientes.create(form);
      onChanged();
      onClose();
    }
    function excluir() {
      if (confirm('Excluir este cliente? Os lançamentos de horas já feitos são preservados.')) {
        S.clientes.remove(id);
        onChanged();
        onClose();
      }
    }

    return html`
      <${Modal} onClose=${onClose} title=${id ? 'Cliente' : 'Novo cliente'} wide=${true}>
        <div class="space-y-5">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <${Field} label="Nome do cliente">
                <input class=${inputCls} value=${form.nome} onInput=${(e) => setF({ nome: e.target.value })} />
              <//>
            </div>
            <${Field} label="Situação">
              <${Select} value=${form.ativo ? '1' : '0'} onInput=${(e) => setF({ ativo: e.target.value === '1' })}>
                <option value="1">Ativo</option>
                <option value="0">Inativo</option>
              <//>
            <//>
          </div>

          <div>
            <span class="mb-1 block text-sm font-medium text-slate-700">Profissionais responsáveis</span>
            <div class="flex flex-wrap gap-2">
              ${profs.map(
                (p) => html`
                  <button
                    onClick=${() => toggleProf(p)}
                    class=${cls(
                      'rounded-full border px-3 py-1 text-xs font-medium transition',
                      form.profissionais.includes(p) ? 'border-brand-500 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-brand-300'
                    )}>
                    ${p}
                  </button>`
              )}
            </div>
          </div>

          <!-- Escopo contratado -->
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div class="mb-2 flex items-center justify-between">
              <div>
                <h4 class="text-sm font-semibold text-slate-700">Escopo contratado</h4>
                <p class="text-xs text-slate-400">Registre o que foi efetivamente contratado por área, para não se perder em e-mails.</p>
              </div>
              <button onClick=${addContrato} class="rounded-lg border border-brand-300 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">+ Área</button>
            </div>
            ${form.contratos.length === 0
              ? html`<div class="py-3 text-center text-xs italic text-slate-400">Nenhuma área contratada registrada.</div>`
              : html`<div class="space-y-3">
                  ${form.contratos.map(
                    (k, i) => html`
                      <div class="rounded-lg border border-slate-200 bg-white p-3">
                        <div class="flex flex-wrap items-center gap-3">
                          <${Select} className="max-w-xs" value=${k.area} onInput=${(e) => setContrato(i, { area: e.target.value })}>
                            ${S.areas.map((a) => html`<option value=${a}>${a}</option>`)}
                          <//>
                          <label class="flex items-center gap-2 text-sm text-slate-600">
                            <input type="checkbox" checked=${k.recorrente} onChange=${(e) => setContrato(i, { recorrente: e.target.checked })} /> Recorrente
                          </label>
                          <input class=${cls(inputCls, 'max-w-[10rem]')} placeholder="Vigência (opc.)" value=${k.vigencia} onInput=${(e) => setContrato(i, { vigencia: e.target.value })} />
                          <div class="flex-1"></div>
                          <button onClick=${() => delContrato(i)} class="text-xs text-rose-500 hover:underline">remover</button>
                        </div>
                        <textarea rows="2" class=${cls(inputCls, 'mt-2')} placeholder="Descrição do escopo contratado nesta área…" value=${k.escopo} onInput=${(e) => setContrato(i, { escopo: e.target.value })}></textarea>
                      </div>`
                  )}
                </div>`}
          </div>

          <!-- Propostas feitas -->
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div class="mb-2 flex items-center justify-between">
              <div>
                <h4 class="text-sm font-semibold text-slate-700">Propostas feitas</h4>
                <p class="text-xs text-slate-400">Acompanhe as propostas apresentadas ao cliente e em que pé estão.</p>
              </div>
              <button onClick=${addProposta} class="rounded-lg border border-brand-300 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">+ Proposta</button>
            </div>
            ${form.propostas.length === 0
              ? html`<div class="py-3 text-center text-xs italic text-slate-400">Nenhuma proposta registrada.</div>`
              : html`<div class="space-y-3">
                  ${form.propostas.map(
                    (pr, i) => html`
                      <div class="rounded-lg border border-slate-200 bg-white p-3">
                        <div class="grid grid-cols-1 gap-2 sm:grid-cols-12">
                          <input class=${cls(inputCls, 'sm:col-span-5')} placeholder="Título / objeto da proposta" value=${pr.titulo} onInput=${(e) => setProposta(i, { titulo: e.target.value })} />
                          <input type="date" class=${cls(inputCls, 'sm:col-span-3')} value=${pr.data} onInput=${(e) => setProposta(i, { data: e.target.value })} />
                          <${Select} className="sm:col-span-4" value=${pr.status} onInput=${(e) => setProposta(i, { status: e.target.value })}>
                            ${PROP_STATUS.map((s) => html`<option value=${s}>${s}</option>`)}
                          <//>
                          <${Select} className="sm:col-span-5" value=${pr.area} onInput=${(e) => setProposta(i, { area: e.target.value })}>
                            <option value="">— área (opcional) —</option>
                            ${S.areas.map((a) => html`<option value=${a}>${a}</option>`)}
                          <//>
                          <input class=${cls(inputCls, 'sm:col-span-4')} placeholder="Valor (opcional)" value=${pr.valor} onInput=${(e) => setProposta(i, { valor: e.target.value })} />
                          <div class="flex items-center sm:col-span-3">
                            <button onClick=${() => delProposta(i)} class="text-xs text-rose-500 hover:underline">remover</button>
                          </div>
                        </div>
                        <textarea rows="2" class=${cls(inputCls, 'mt-2')} placeholder="Observações da proposta (condições, follow-up, etc.)" value=${pr.obs} onInput=${(e) => setProposta(i, { obs: e.target.value })}></textarea>
                      </div>`
                  )}
                </div>`}
          </div>

          <!-- Contatos -->
          <div class="rounded-xl border border-slate-200 p-4">
            <div class="mb-2 flex items-center justify-between">
              <h4 class="text-sm font-semibold text-slate-700">Contatos / pontos focais</h4>
              <button onClick=${addContato} class="rounded-lg border border-brand-300 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">+ Contato</button>
            </div>
            ${form.contatos.length === 0
              ? html`<div class="py-3 text-center text-xs italic text-slate-400">Nenhum contato.</div>`
              : html`<div class="space-y-2">
                  ${form.contatos.map(
                    (ct, i) => html`
                      <div class="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-2 sm:grid-cols-12">
                        <input class=${cls(inputCls, 'sm:col-span-3')} placeholder="Nome" value=${ct.nome} onInput=${(e) => setContato(i, { nome: e.target.value })} />
                        <input class=${cls(inputCls, 'sm:col-span-3')} placeholder="Telefone" value=${ct.telefone} onInput=${(e) => setContato(i, { telefone: e.target.value })} />
                        <input class=${cls(inputCls, 'sm:col-span-3')} placeholder="E-mail" value=${ct.email} onInput=${(e) => setContato(i, { email: e.target.value })} />
                        <input class=${cls(inputCls, 'sm:col-span-2')} placeholder="Cargo/obs." value=${ct.obs} onInput=${(e) => setContato(i, { obs: e.target.value })} />
                        <button onClick=${() => delContato(i)} class="text-xs text-rose-500 hover:underline sm:col-span-1">x</button>
                      </div>`
                  )}
                </div>`}
          </div>

          <${Field} label="Observações gerais">
            <textarea rows="2" class=${inputCls} value=${form.observacoes} onInput=${(e) => setF({ observacoes: e.target.value })}></textarea>
          <//>
        </div>

        <div slot="footer" class="flex items-center justify-between">
          <div>
            ${id && html`<button onClick=${excluir} class="text-sm font-medium text-rose-600 hover:underline">Excluir cliente</button>`}
          </div>
          <div class="flex gap-2">
            <button onClick=${onClose} class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancelar</button>
            <button onClick=${salvar} class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">Salvar</button>
          </div>
        </div>
      <//>`;
  }

  // =========================================================================
  //  LANÇAMENTOS
  // =========================================================================
  function Lancamentos({ onEditar, onNovo, refreshKey }) {
    const [fProf, setFProf] = useState('');
    const [fCliente, setFCliente] = useState('');
    const [fMes, setFMes] = useState('');
    const lancs = S.lancamentos.list().sort((a, b) => (b.data + b.criadoEm).localeCompare(a.data + a.criadoEm));
    const clientes = S.clientes.list();

    const filtrados = lancs.filter((l) => {
      if (fProf && l.profissional !== fProf) return false;
      if (fCliente && l.clienteId !== fCliente) return false;
      if (fMes && S.mesLabel(l.data) !== fMes) return false;
      return true;
    });
    const totalMin = filtrados.reduce((s, l) => s + (l.minutos || 0), 0);

    return html`
      <div class="space-y-4">
        <div class="flex flex-wrap items-end gap-3">
          <${Field} label="Profissional">
            <${Select} className="max-w-[12rem]" value=${fProf} onInput=${(e) => setFProf(e.target.value)}>
              <option value="">Todos</option>
              ${S.profissionais.list().map((p) => html`<option value=${p}>${p}</option>`)}
            <//>
          <//>
          <${Field} label="Cliente">
            <${Select} className="max-w-[12rem]" value=${fCliente} onInput=${(e) => setFCliente(e.target.value)}>
              <option value="">Todos</option>
              ${clientes.slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map((c) => html`<option value=${c.id}>${c.nome}</option>`)}
            <//>
          <//>
          <${Field} label="Mês">
            <input type="month" class=${cls(inputCls, 'max-w-[10rem]')} value=${fMes} onInput=${(e) => setFMes(e.target.value)} />
          <//>
          <div class="flex-1"></div>
          <div class="rounded-lg bg-brand-50 px-4 py-2 text-sm text-brand-800">
            Total: <b>${S.formatMin(totalMin)}</b> · ${filtrados.length} lançamento(s)
          </div>
          <button onClick=${onNovo} class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700">+ Lançar horas</button>
        </div>

        <div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table class="min-w-full divide-y divide-slate-200 text-sm">
            <thead class="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th class="px-3 py-2">Data</th>
                <th class="px-3 py-2">Profissional</th>
                <th class="px-3 py-2">Cliente</th>
                <th class="px-3 py-2">Área</th>
                <th class="px-3 py-2">Solicitação</th>
                <th class="px-3 py-2">Status</th>
                <th class="px-3 py-2 text-right">Tempo</th>
                <th class="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${filtrados.length === 0
                ? html`<tr><td colspan="8" class="px-3 py-10 text-center text-slate-400">Nenhum lançamento. Clique em <b>+ Lançar horas</b>.</td></tr>`
                : filtrados.map(
                    (l) => html`
                      <tr class="hover:bg-slate-50">
                        <td class="whitespace-nowrap px-3 py-2 text-slate-600">${fmtData(l.data)}</td>
                        <td class="px-3 py-2 text-slate-700">${l.profissional || '—'}</td>
                        <td class="px-3 py-2 font-medium text-slate-800">${l.clienteNome || '—'}</td>
                        <td class="px-3 py-2"><span class="inline-block h-2 w-2 rounded-full align-middle" style=${{ background: AREA_COLORS[l.area] || '#cbd5e1' }}></span> <span class="align-middle text-slate-600">${l.area || '—'}</span></td>
                        <td class="px-3 py-2 text-slate-600">${l.solicitacao || '—'}</td>
                        <td class="px-3 py-2"><${Badge} className=${STATUS_STYLE[l.status] || 'bg-slate-100 text-slate-600'}>${l.status}<//></td>
                        <td class="whitespace-nowrap px-3 py-2 text-right font-medium text-slate-700">${S.formatMin(l.minutos)}</td>
                        <td class="px-3 py-2 text-right"><button onClick=${() => onEditar(l.id)} class="text-xs font-medium text-brand-600 hover:underline">editar</button></td>
                      </tr>`
                  )}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function LancamentoModal({ id, onClose, onChanged }) {
    const original = id ? S.lancamentos.list().find((x) => x.id === id) : null;
    const clientes = S.clientes.list().slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const [form, setForm] = useState(
      original
        ? Object.assign({ tempoStr: minToStr(original.minutos) }, original)
        : {
            data: hoje(),
            profissional: S.profissionais.list()[0] || '',
            clienteId: '',
            area: S.areas[0],
            solicitacao: S.solicitacoes[0],
            status: 'Para fazer',
            prazo: '',
            descricao: '',
            complexidade: 'Média',
            tempoStr: '',
          }
    );
    const setF = (patch) => setForm(Object.assign({}, form, patch));

    function minToStr(min) {
      if (!min) return '';
      const h = Math.floor(min / 60);
      const m = min % 60;
      return h + ',' + String(m).padStart(2, '0');
    }

    function salvar() {
      const cli = clientes.find((c) => c.id === form.clienteId);
      if (!cli) {
        alert('Selecione o cliente.');
        return;
      }
      const minutos = S.parseHoras(form.tempoStr);
      const payload = {
        data: form.data,
        profissional: form.profissional,
        clienteId: form.clienteId,
        clienteNome: cli.nome,
        area: form.area,
        solicitacao: form.solicitacao,
        status: form.status,
        prazo: form.prazo,
        descricao: form.descricao,
        complexidade: form.complexidade,
        minutos: minutos,
      };
      if (id) S.lancamentos.update(id, payload);
      else S.lancamentos.create(payload);
      onChanged();
      onClose();
    }
    function excluir() {
      if (confirm('Excluir este lançamento?')) {
        S.lancamentos.remove(id);
        onChanged();
        onClose();
      }
    }

    const minPrev = S.parseHoras(form.tempoStr);

    return html`
      <${Modal} onClose=${onClose} title=${id ? 'Editar lançamento' : 'Lançar horas'} wide=${true}>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <${Field} label="Profissional">
            <${Select} value=${form.profissional} onInput=${(e) => setF({ profissional: e.target.value })}>
              ${S.profissionais.list().map((p) => html`<option value=${p}>${p}</option>`)}
            <//>
          <//>
          <${Field} label="Cliente">
            <${Select} value=${form.clienteId} onInput=${(e) => setF({ clienteId: e.target.value })}>
              <option value="">— selecione —</option>
              ${clientes.map((c) => html`<option value=${c.id}>${c.nome}</option>`)}
            <//>
          <//>
          <${Field} label="Área de atuação">
            <${Select} value=${form.area} onInput=${(e) => setF({ area: e.target.value })}>
              ${S.areas.map((a) => html`<option value=${a}>${a}</option>`)}
            <//>
          <//>
          <${Field} label="Solicitação (o que vai realizar / realizou)">
            <${Select} value=${form.solicitacao} onInput=${(e) => setF({ solicitacao: e.target.value })}>
              ${S.solicitacoes.map((s) => html`<option value=${s}>${s}</option>`)}
            <//>
          <//>
          <${Field} label="Status">
            <${Select} value=${form.status} onInput=${(e) => setF({ status: e.target.value })}>
              ${S.status.map((s) => html`<option value=${s}>${s}</option>`)}
            <//>
          <//>
          <${Field} label="Complexidade">
            <${Select} value=${form.complexidade} onInput=${(e) => setF({ complexidade: e.target.value })}>
              ${S.complexidade.map((s) => html`<option value=${s}>${s}</option>`)}
            <//>
          <//>
          <${Field} label="Data da atividade">
            <input type="date" class=${inputCls} value=${form.data} onInput=${(e) => setF({ data: e.target.value })} />
          <//>
          <${Field} label="Prazo de entrega (ou data de cumprimento)">
            <input type="date" class=${inputCls} value=${form.prazo} onInput=${(e) => setF({ prazo: e.target.value })} />
          <//>
          <div class="sm:col-span-2">
            <${Field} label="Descrição" hint="Breve descrição, com suas palavras.">
              <textarea rows="3" class=${inputCls} value=${form.descricao} onInput=${(e) => setF({ descricao: e.target.value })}></textarea>
            <//>
          </div>
          <${Field} label="Tempo gasto" hint=${'Formato H,MM — ex.: 1,00 = 1h · 1,30 = 1h30 · 0,30 = 30min' + (minPrev ? '  →  ' + S.formatMin(minPrev) : '')}>
            <input class=${inputCls} placeholder="ex.: 1,30" value=${form.tempoStr} onInput=${(e) => setF({ tempoStr: e.target.value })} />
          <//>
        </div>

        <div slot="footer" class="flex items-center justify-between">
          <div>${id && html`<button onClick=${excluir} class="text-sm font-medium text-rose-600 hover:underline">Excluir</button>`}</div>
          <div class="flex gap-2">
            <button onClick=${onClose} class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancelar</button>
            <button onClick=${salvar} class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">Salvar</button>
          </div>
        </div>
      <//>`;
  }

  // =========================================================================
  //  PROJETOS
  // =========================================================================
  function Projetos({ onAbrir, onNovo, onNovoLGPD }) {
    const [q, setQ] = useState('');
    const projetos = S.projetos.list();
    const filtrados = projetos.filter((p) => {
      if (!q) return true;
      const t = q.toLowerCase();
      return (p.nome + ' ' + p.clienteNome + ' ' + p.responsavel).toLowerCase().includes(t);
    });

    return html`
      <div class="space-y-5">
        <div class="flex flex-wrap items-center gap-3">
          <input class=${cls(inputCls, 'max-w-xs')} placeholder="Buscar projeto, cliente ou responsável…" value=${q} onInput=${(e) => setQ(e.target.value)} />
          <div class="flex-1"></div>
          <button onClick=${onNovoLGPD} class="rounded-lg border border-brand-300 bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100">+ Projeto do modelo LGPD</button>
          <button onClick=${onNovo} class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700">+ Novo projeto</button>
        </div>

        ${filtrados.length === 0
          ? html`<div class="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-400">
              Nenhum projeto ainda. Crie um do zero ou use o <b>modelo LGPD</b> pronto.
            </div>`
          : html`<div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              ${filtrados.map((p) => html`<${ProjetoCard} projeto=${p} onAbrir=${onAbrir} />`)}
            </div>`}
      </div>`;
  }

  function ProjetoCard({ projeto, onAbrir }) {
    const prog = S.progresso(projeto);
    return html`
      <button onClick=${() => onAbrir(projeto.id)} class="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-brand-300 hover:shadow-md">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="font-semibold text-slate-800 group-hover:text-brand-700">${projeto.nome}</div>
            <div class="mt-0.5 text-xs text-slate-400">
              ${projeto.clienteNome || 'sem cliente'}${projeto.responsavel ? ' · ' + projeto.responsavel : ''}
            </div>
          </div>
          <span class="shrink-0 text-2xl font-bold text-brand-600">${prog.pct}%</span>
        </div>
        <div class="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div class="h-full rounded-full bg-brand-500" style=${{ width: prog.pct + '%' }}></div>
        </div>
        <div class="mt-3 flex flex-wrap gap-1.5">
          ${S.projStatus.map((st) =>
            prog.counts[st]
              ? html`<span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${PROJ_STATUS_STYLE[st]}">
                  <span class="h-1.5 w-1.5 rounded-full" style=${{ background: PROJ_STATUS_DOT[st] }}></span>${prog.counts[st]}
                </span>`
              : null
          )}
          <span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">${prog.total} itens</span>
        </div>
      </button>`;
  }

  // guarda o item sendo arrastado no Kanban (transiente entre renders)
  let dragItemId = null;

  function ProjetoDetalhe({ id, onVoltar, onChanged, onEditarProjeto }) {
    const projeto = S.projetos.get(id);
    const [modo, setModo] = useState('kanban'); // 'kanban' | 'dominio'
    const [fPrior, setFPrior] = useState('');
    const [fDominio, setFDominio] = useState('');
    const [q, setQ] = useState('');
    const [itemModal, setItemModal] = useState(null); // {itemId} | {novo:true}

    if (!projeto) {
      return html`<div class="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-400">Projeto não encontrado. <button onClick=${onVoltar} class="text-brand-600 underline">Voltar</button></div>`;
    }

    const prog = S.progresso(projeto);
    const dominios = Array.from(new Set(projeto.itens.map((i) => i.dominio)));

    const itens = projeto.itens.filter((i) => {
      if (fPrior && i.prioridade !== fPrior) return false;
      if (fDominio && i.dominio !== fDominio) return false;
      if (q) {
        const t = q.toLowerCase();
        if (!(i.controle + ' ' + i.medidas + ' ' + i.planoAcao + ' ' + i.dominio).toLowerCase().includes(t)) return false;
      }
      return true;
    });

    function mover(itemId, status) {
      S.projetos.setItem(id, itemId, { status: status });
      onChanged();
    }
    function salvarItem(payload, itemId) {
      if (itemId) S.projetos.setItem(id, itemId, payload);
      else S.projetos.addItem(id, payload);
      onChanged();
      setItemModal(null);
    }
    function excluirItem(itemId) {
      S.projetos.delItem(id, itemId);
      onChanged();
      setItemModal(null);
    }

    return html`
      <div class="space-y-5">
        <div class="flex items-start gap-3">
          <button onClick=${onVoltar} class="mt-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-600 hover:bg-slate-50">← Projetos</button>
          <div class="flex-1">
            <h2 class="text-xl font-bold text-slate-800">${projeto.nome}</h2>
            <div class="text-sm text-slate-400">
              ${projeto.clienteNome || 'sem cliente'}${projeto.area ? ' · ' + projeto.area : ''}${projeto.responsavel ? ' · ' + projeto.responsavel : ''}
            </div>
          </div>
          <button onClick=${() => onEditarProjeto(id)} class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Editar projeto</button>
        </div>

        <!-- Resumo -->
        <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div class="flex flex-wrap items-center gap-4">
            <div class="flex items-baseline gap-2">
              <span class="text-3xl font-bold text-brand-600">${prog.pct}%</span>
              <span class="text-sm text-slate-400">concluído · ${prog.total} itens</span>
            </div>
            <div class="min-w-[160px] flex-1">
              <div class="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div class="h-full rounded-full bg-brand-500" style=${{ width: prog.pct + '%' }}></div>
              </div>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${S.projStatus.map((st) => html`<span class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${PROJ_STATUS_STYLE[st]}"><span class="h-1.5 w-1.5 rounded-full" style=${{ background: PROJ_STATUS_DOT[st] }}></span>${st}: ${prog.counts[st] || 0}</span>`)}
            </div>
          </div>
        </div>

        <!-- Barra de ferramentas -->
        <div class="flex flex-wrap items-center gap-3">
          <div class="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
            <button onClick=${() => setModo('kanban')} class=${cls('rounded-md px-3 py-1 text-sm font-medium', modo === 'kanban' ? 'bg-brand-600 text-white' : 'text-slate-600')}>Kanban</button>
            <button onClick=${() => setModo('dominio')} class=${cls('rounded-md px-3 py-1 text-sm font-medium', modo === 'dominio' ? 'bg-brand-600 text-white' : 'text-slate-600')}>Por domínio</button>
          </div>
          <input class=${cls(inputCls, 'max-w-[16rem]')} placeholder="Buscar item…" value=${q} onInput=${(e) => setQ(e.target.value)} />
          <${Select} className="max-w-[10rem]" value=${fPrior} onInput=${(e) => setFPrior(e.target.value)}>
            <option value="">Toda prioridade</option>
            ${S.prioridades.map((p) => html`<option value=${p}>${p}</option>`)}
          <//>
          <${Select} className="max-w-[16rem]" value=${fDominio} onInput=${(e) => setFDominio(e.target.value)}>
            <option value="">Todos os domínios</option>
            ${dominios.map((d) => html`<option value=${d}>${d}</option>`)}
          <//>
          <div class="flex-1"></div>
          <button onClick=${() => setItemModal({ novo: true })} class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">+ Item</button>
        </div>

        ${modo === 'kanban'
          ? html`<${Kanban} itens=${itens} onMover=${mover} onAbrir=${(itemId) => setItemModal({ itemId })} />`
          : html`<${PorDominio} itens=${itens} onMover=${mover} onAbrir=${(itemId) => setItemModal({ itemId })} />`}

        ${itemModal &&
        html`<${ItemModal}
          item=${itemModal.itemId ? projeto.itens.find((x) => x.id === itemModal.itemId) : null}
          dominios=${dominios}
          onClose=${() => setItemModal(null)}
          onSalvar=${salvarItem}
          onExcluir=${excluirItem} />`}
      </div>`;
  }

  function Kanban({ itens, onMover, onAbrir }) {
    return html`
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        ${S.projStatus.map((st) => {
          const col = itens.filter((i) => i.status === st);
          return html`
            <div
              class="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60"
              onDragOver=${(e) => e.preventDefault()}
              onDrop=${() => { if (dragItemId) { onMover(dragItemId, st); dragItemId = null; } }}>
              <div class="flex items-center justify-between border-b border-slate-200 px-3 py-2">
                <span class="flex items-center gap-2 text-sm font-semibold text-slate-700"><span class="h-2 w-2 rounded-full" style=${{ background: PROJ_STATUS_DOT[st] }}></span>${st}</span>
                <span class="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500">${col.length}</span>
              </div>
              <div class="min-h-[80px] space-y-2 p-2">
                ${col.map((i) => html`<${ItemCard} item=${i} onAbrir=${onAbrir} />`)}
              </div>
            </div>`;
        })}
      </div>`;
  }

  function ItemCard({ item, onAbrir }) {
    return html`
      <div
        draggable=${true}
        onDragStart=${() => { dragItemId = item.id; }}
        onClick=${() => onAbrir(item.id)}
        class="cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand-300 hover:shadow active:cursor-grabbing">
        <div class="mb-1 flex items-center justify-between gap-2">
          <span class="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-400" title=${item.dominio}>${item.dominio}</span>
          <span class="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${PRIOR_STYLE[item.prioridade] || 'bg-slate-100 text-slate-500'}">${item.prioridade}</span>
        </div>
        <div class="text-sm font-medium leading-snug text-slate-800">${item.medidas || item.controle}</div>
        ${item.planoAcao && html`<div class="mt-1 line-clamp-2 text-xs text-slate-400">${item.planoAcao}</div>`}
      </div>`;
  }

  function PorDominio({ itens, onMover, onAbrir }) {
    const grupos = {};
    itens.forEach((i) => { (grupos[i.dominio] = grupos[i.dominio] || []).push(i); });
    const nomes = Object.keys(grupos);
    if (!nomes.length) return html`<div class="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-400">Nenhum item no filtro.</div>`;
    return html`
      <div class="space-y-4">
        ${nomes.map((dom) => {
          const g = grupos[dom];
          const prog = S.progresso({ itens: g });
          return html`
            <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div class="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                <h3 class="text-sm font-bold text-slate-700">${dom}</h3>
                <div class="flex items-center gap-2">
                  <div class="hidden h-2 w-24 overflow-hidden rounded-full bg-slate-200 sm:block"><div class="h-full rounded-full bg-brand-500" style=${{ width: prog.pct + '%' }}></div></div>
                  <span class="text-xs font-medium text-slate-500">${prog.pct}%</span>
                </div>
              </div>
              <div class="divide-y divide-slate-100">
                ${g.map(
                  (i) => html`
                    <div class="flex flex-col gap-2 px-4 py-3 hover:bg-slate-50 sm:flex-row sm:items-start">
                      <div class="flex-1 cursor-pointer" onClick=${() => onAbrir(i.id)}>
                        <div class="text-sm font-medium text-slate-800">${i.medidas || i.controle}</div>
                        ${i.controle && i.medidas && html`<div class="mt-0.5 text-xs text-slate-400">${i.controle}</div>`}
                      </div>
                      <span class="shrink-0 self-start rounded-full px-2 py-0.5 text-xs font-medium ${PRIOR_STYLE[i.prioridade] || 'bg-slate-100 text-slate-500'}">${i.prioridade}</span>
                      <${Select} className="sm:w-[13rem]" value=${i.status} onInput=${(e) => onMover(i.id, e.target.value)}>
                        ${S.projStatus.map((st) => html`<option value=${st}>${st}</option>`)}
                      <//>
                    </div>`
                )}
              </div>
            </div>`;
        })}
      </div>`;
  }

  function ItemModal({ item, dominios, onClose, onSalvar, onExcluir }) {
    const [form, setForm] = useState(
      item
        ? Object.assign({}, item)
        : { dominio: (dominios && dominios[0]) || '', controle: '', planoAcao: '', medidas: '', prioridade: 'Média', status: 'Pendente' }
    );
    const setF = (patch) => setForm(Object.assign({}, form, patch));
    function salvar() {
      if (!form.medidas.trim() && !form.controle.trim()) {
        alert('Preencha ao menos o Controle ou a Medida.');
        return;
      }
      onSalvar(
        {
          dominio: form.dominio,
          controle: form.controle,
          planoAcao: form.planoAcao,
          medidas: form.medidas,
          prioridade: form.prioridade,
          status: form.status,
        },
        item ? item.id : null
      );
    }
    return html`
      <${Modal} onClose=${onClose} title=${item ? 'Item do projeto' : 'Novo item'} wide=${true}>
        <div class="space-y-4">
          <${Field} label="Domínio" hint="Agrupa os itens (ex.: A1. ROPA, D. Segurança).">
            <input class=${inputCls} list="dominios-list" value=${form.dominio} onInput=${(e) => setF({ dominio: e.target.value })} />
            <datalist id="dominios-list">${(dominios || []).map((d) => html`<option value=${d}></option>`)}</datalist>
          <//>
          <${Field} label="Controle para adequação">
            <input class=${inputCls} value=${form.controle} onInput=${(e) => setF({ controle: e.target.value })} />
          <//>
          <${Field} label="Plano de ação">
            <input class=${inputCls} value=${form.planoAcao} onInput=${(e) => setF({ planoAcao: e.target.value })} />
          <//>
          <${Field} label="Medida">
            <textarea rows="4" class=${inputCls} value=${form.medidas} onInput=${(e) => setF({ medidas: e.target.value })}></textarea>
          <//>
          <div class="grid grid-cols-2 gap-4">
            <${Field} label="Prioridade">
              <${Select} value=${form.prioridade} onInput=${(e) => setF({ prioridade: e.target.value })}>
                ${S.prioridades.map((p) => html`<option value=${p}>${p}</option>`)}
              <//>
            <//>
            <${Field} label="Status">
              <${Select} value=${form.status} onInput=${(e) => setF({ status: e.target.value })}>
                ${S.projStatus.map((st) => html`<option value=${st}>${st}</option>`)}
              <//>
            <//>
          </div>
        </div>
        <div slot="footer" class="flex items-center justify-between">
          <div>${item && html`<button onClick=${() => onExcluir(item.id)} class="text-sm font-medium text-rose-600 hover:underline">Excluir item</button>`}</div>
          <div class="flex gap-2">
            <button onClick=${onClose} class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancelar</button>
            <button onClick=${salvar} class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">Salvar</button>
          </div>
        </div>
      <//>`;
  }

  function ProjetoModal({ id, lgpd, onClose, onChanged, onAberto }) {
    const original = id ? S.projetos.get(id) : null;
    const clientes = S.clientes.list().slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const [form, setForm] = useState(
      original
        ? { nome: original.nome, clienteId: original.clienteId, area: original.area, responsavel: original.responsavel, descricao: original.descricao, usarLGPD: false }
        : { nome: lgpd ? 'Adequação LGPD' : '', clienteId: '', area: lgpd ? 'Proteção de Dados' : S.areas[0], responsavel: '', descricao: '', usarLGPD: !!lgpd }
    );
    const setF = (patch) => setForm(Object.assign({}, form, patch));
    function salvar() {
      if (!form.nome.trim()) {
        alert('Informe o nome do projeto.');
        return;
      }
      const cli = clientes.find((c) => c.id === form.clienteId);
      const meta = {
        nome: form.nome,
        clienteId: form.clienteId,
        clienteNome: cli ? cli.nome : '',
        area: form.area,
        responsavel: form.responsavel,
        descricao: form.descricao,
      };
      if (id) {
        S.projetos.update(id, meta);
        onChanged();
        onClose();
      } else {
        const p = form.usarLGPD ? S.projetos.createFromLGPD(meta) : S.projetos.create(meta);
        onChanged();
        onClose();
        if (onAberto) onAberto(p.id);
      }
    }
    function excluir() {
      if (confirm('Excluir este projeto e todos os seus itens?')) {
        S.projetos.remove(id);
        onChanged();
        onClose();
        if (onAberto) onAberto(null);
      }
    }
    return html`
      <${Modal} onClose=${onClose} title=${id ? 'Editar projeto' : 'Novo projeto'} wide=${true}>
        <div class="space-y-4">
          <${Field} label="Nome do projeto">
            <input class=${inputCls} value=${form.nome} onInput=${(e) => setF({ nome: e.target.value })} placeholder="ex.: Adequação LGPD — Cliente X" />
          <//>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <${Field} label="Cliente">
              <${Select} value=${form.clienteId} onInput=${(e) => setF({ clienteId: e.target.value })}>
                <option value="">— sem cliente —</option>
                ${clientes.map((c) => html`<option value=${c.id}>${c.nome}</option>`)}
              <//>
            <//>
            <${Field} label="Área de atuação">
              <${Select} value=${form.area} onInput=${(e) => setF({ area: e.target.value })}>
                ${S.areas.map((a) => html`<option value=${a}>${a}</option>`)}
              <//>
            <//>
          </div>
          <${Field} label="Responsável">
            <${Select} value=${form.responsavel} onInput=${(e) => setF({ responsavel: e.target.value })}>
              <option value="">— definir —</option>
              ${S.profissionais.list().map((p) => html`<option value=${p}>${p}</option>`)}
            <//>
          <//>
          <${Field} label="Descrição">
            <textarea rows="2" class=${inputCls} value=${form.descricao} onInput=${(e) => setF({ descricao: e.target.value })}></textarea>
          <//>
          ${!id &&
          html`<label class="flex items-center gap-2 rounded-lg bg-brand-50 p-3 text-sm text-brand-800">
            <input type="checkbox" checked=${form.usarLGPD} onChange=${(e) => setF({ usarLGPD: e.target.checked })} />
            Iniciar com o <b>modelo LGPD</b> pronto (${(window.SEED.LGPD_TEMPLATE || []).length} itens de adequação)
          </label>`}
        </div>
        <div slot="footer" class="flex items-center justify-between">
          <div>${id && html`<button onClick=${excluir} class="text-sm font-medium text-rose-600 hover:underline">Excluir projeto</button>`}</div>
          <div class="flex gap-2">
            <button onClick=${onClose} class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancelar</button>
            <button onClick=${salvar} class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">Salvar</button>
          </div>
        </div>
      <//>`;
  }

  // ---- Modal genérico -------------------------------------------------------
  function Modal({ title, onClose, children, wide }) {
    const footer = [].concat(children).find((c) => c && c.props && c.props.slot === 'footer');
    const body = [].concat(children).filter((c) => !(c && c.props && c.props.slot === 'footer'));
    useEffect(() => {
      const h = (e) => e.key === 'Escape' && onClose();
      window.addEventListener('keydown', h);
      return () => window.removeEventListener('keydown', h);
    }, []);
    return html`
      <div class="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" onClick=${onClose}>
        <div class=${cls('w-full rounded-2xl bg-white shadow-xl', wide ? 'max-w-3xl' : 'max-w-lg')} onClick=${(e) => e.stopPropagation()}>
          <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 class="text-lg font-bold text-slate-800">${title}</h3>
            <button onClick=${onClose} class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">✕</button>
          </div>
          <div class="max-h-[70vh] overflow-y-auto px-5 py-5">${body}</div>
          ${footer && html`<div class="border-t border-slate-100 px-5 py-4">${footer}</div>`}
        </div>
      </div>`;
  }

  // =========================================================================
  //  APP
  // =========================================================================
  function App() {
    const [aba, setAba] = useState('dashboard');
    const [tick, setTick] = useState(0);
    const [modalCliente, setModalCliente] = useState(null); // {id} ou {novo:true}
    const [modalLanc, setModalLanc] = useState(null);
    const [modalProjeto, setModalProjeto] = useState(null); // {id} | {novo:true} | {novoLGPD:true}
    const [projetoAberto, setProjetoAberto] = useState(null); // id do projeto em detalhe
    const refresh = () => setTick((t) => t + 1);

    const abas = [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'clientes', label: 'Clientes' },
      { id: 'projetos', label: 'Projetos' },
      { id: 'lancamentos', label: 'Lançar horas' },
    ];

    function backup() {
      const blob = new Blob([S.exportJSON()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cev-gestao-backup-' + hoje() + '.json';
      a.click();
      URL.revokeObjectURL(url);
    }
    function restore(e) {
      const file = e.target.files[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          S.importJSON(r.result);
          refresh();
          alert('Backup restaurado.');
        } catch (err) {
          alert('Arquivo inválido: ' + err.message);
        }
      };
      r.readAsText(file);
      e.target.value = '';
    }

    return html`
      <div key=${tick}>
        <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div class="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
            <div class="flex items-center gap-3">
              <${LogoMark} />
              <div class="hidden border-l border-slate-200 pl-3 xl:block">
                <div class="text-[11px] font-semibold uppercase leading-tight tracking-wide text-slate-500">Gestão & Timesheet</div>
              </div>
            </div>
            <nav class="ml-4 flex gap-1">
              ${abas.map(
                (t) => html`
                  <button
                    onClick=${() => setAba(t.id)}
                    class=${cls(
                      'rounded-lg px-3 py-1.5 text-sm font-medium transition',
                      aba === t.id ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    )}>
                    ${t.label}
                  </button>`
              )}
            </nav>
            <div class="flex-1"></div>
            <div class="flex items-center gap-2 text-xs">
              <button onClick=${backup} class="rounded-lg border border-slate-300 px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50">Backup</button>
              <label class="cursor-pointer rounded-lg border border-slate-300 px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50">
                Restaurar<input type="file" accept="application/json" class="hidden" onChange=${restore} />
              </label>
            </div>
          </div>
        </header>

        <main class="mx-auto max-w-7xl px-4 py-6">
          ${aba === 'dashboard' && html`<${Dashboard} />`}
          ${aba === 'clientes' && html`<${Clientes} onOpen=${(id) => setModalCliente({ id })} onNovo=${() => setModalCliente({ novo: true })} />`}
          ${aba === 'projetos' &&
          (projetoAberto
            ? html`<${ProjetoDetalhe}
                id=${projetoAberto}
                onVoltar=${() => setProjetoAberto(null)}
                onChanged=${refresh}
                onEditarProjeto=${(pid) => setModalProjeto({ id: pid })} />`
            : html`<${Projetos}
                onAbrir=${(pid) => setProjetoAberto(pid)}
                onNovo=${() => setModalProjeto({ novo: true })}
                onNovoLGPD=${() => setModalProjeto({ novoLGPD: true })} />`)}
          ${aba === 'lancamentos' && html`<${Lancamentos} onEditar=${(id) => setModalLanc({ id })} onNovo=${() => setModalLanc({ novo: true })} />`}
        </main>

        ${modalCliente && html`<${ClienteModal} id=${modalCliente.id} onClose=${() => setModalCliente(null)} onChanged=${refresh} />`}
        ${modalLanc && html`<${LancamentoModal} id=${modalLanc.id} onClose=${() => setModalLanc(null)} onChanged=${refresh} />`}
        ${modalProjeto &&
        html`<${ProjetoModal}
          id=${modalProjeto.id}
          lgpd=${!!modalProjeto.novoLGPD}
          onClose=${() => setModalProjeto(null)}
          onChanged=${refresh}
          onAberto=${(pid) => setProjetoAberto(pid)} />`}

        <footer class="mx-auto max-w-7xl px-4 pb-8 pt-2 text-center text-xs text-slate-400">
          Dados salvos neste navegador (v1). Faça <b>Backup</b> periodicamente. Próxima etapa: nuvem compartilhada (Supabase).
        </footer>
      </div>`;
  }

  render(html`<${App} />`, document.getElementById('app'));
})();
