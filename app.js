(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const el = (tag, cls, text) => {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (text !== undefined) item.textContent = text;
    return item;
  };
  const labels = {
    inspect: ['Inspect','Проверка'], compare: ['Compare JSON','Сравнение JSON'],
    local: ['Local only','Локально'], guide: ['Guide','Справка'], close: ['Close','Закрыть'],
    load: ['Load example','Примеры'], clear: ['Clear','Очистить'],
    request: ['Bid request','Запрос'], response: ['Bid response','Ответ'],
    left: ['Original JSON','Исходный JSON'], right: ['Modified JSON','Изменённый JSON'],
    http: ['HTTP status','Статус HTTP'], latency: ['Latency','Время ответа'], auto: ['Auto','Авто'],
    timeout: ['Timeout','Тайм-аут'], empty: ['204 No Content','204 Без тела'],
    export: ['Export report','Скачать отчёт'], format: ['Format JSON','Форматировать JSON'],
    upload: ['Open file','Открыть файл'], copy: ['Copy JSON','Копировать JSON'],
    expand: ['Expand editor','Развернуть редактор'], collapse: ['Exit full screen','Свернуть редактор'],
    run: ['Run inspection','Проверить'], diff: ['Compare JSON','Сравнить JSON'],
    results: ['Inspection results','Результаты проверки'], changes: ['Comparison results','Результаты сравнения'],
    formatName: ['Ad format','Формат'], price: ['Bid price','Ставка'], floor: ['Bid floor','Минимальная ставка'],
    changed: ['Value changed','Значение изменено'], type: ['Type changed','Тип изменён'],
    removed: ['Removed','Удалено'], added: ['Added','Добавлено'], absent: ['Not present','Отсутствует'],
    ok: ['No issues found','Проблем не найдено'], noBid: ['No bid','Отказ от ставки'],
    dirty: ['Inputs changed','Данные изменились'], identical: ['Identical','Совпадают'],
    wait: ['Run the inspection to update the results.', 'Запустите проверку, чтобы обновить результат.'],
    waitDiff: ['Run the comparison to update the results.', 'Запустите сравнение, чтобы обновить результат.'],
    copied: ['JSON copied','JSON скопирован'], downloaded: ['Report downloaded','Отчёт скачан'],
    large: ['The limit is 1 MiB per editor.', 'Лимит на редактор — 1 МиБ.'],
    missing: ['Add a JSON document.', 'Добавьте JSON-документ.'],
    placeholder: ['Paste JSON or drop a file here', 'Вставьте JSON или перетащите файл сюда'],
    responseEmpty: ['Leave empty for a request-only check or HTTP 204', 'Оставьте пустым для проверки запроса или HTTP 204'],
    show: ['Show in editor','Показать в редакторе'],
    limited: ['Showing the first 500 findings.', 'Показаны первые 500 результатов.'],
    helpLocal: ['Your data stays in this tab','Данные остаются в этой вкладке'],
    helpLocalText: ['Processing runs in memory. The app has no analytics, sends no payloads and does not save drafts. Clear the workspace when done. Exported files and the clipboard can contain sensitive data.', 'Обработка идёт в памяти. Приложение не ведёт аналитику, не передаёт документы и не сохраняет черновики. После работы очистите поля. В отчёте и буфере обмена могут быть конфиденциальные данные.'],
    helpInspect: ['Paste one document or both. Auto accepts a request alone. For a no-bid response, choose 204 and leave the response blank. Latency is an optional measured round trip in milliseconds, including network time. Open a finding to jump to its field.', 'Вставьте один или оба документа. Для проверки одного запроса выберите «Авто». Для отказа со статусом 204 оставьте ответ пустым. Время ответа — измеренная задержка в мс с учётом сети. Разверните результат, чтобы перейти к полю.'],
    coverage: ['What is checked','Что проверяется'],
    coverageText: ['Common OpenRTB 2.5/2.6 JSON fields, IDs, formats, seat and advertiser restrictions, deal references, CPM floors and timing. These checks do not certify compliance. Exchange extensions, nested creative content, currency conversion and live auctions are outside their scope.', 'Базовые поля JSON OpenRTB 2.5/2.6, идентификаторы, форматы, фильтры покупателей и доменов, сделки, пороги CPM и время ответа. Проверка частичная. Расширения бирж, содержимое креативов, конвертация валют и реальные торги не проверяются.'],
    helpDiff: ['Object key order is ignored. Arrays are matched by index. Missing fields, nulls and changes of type are distinct. Large integers stay exact. Each input is limited to 1 MiB, 40,000 values and 80 levels.', 'Порядок ключей объекта не важен. Элементы массивов сравниваются по индексу. Пропущенные поля, null и смена типа различаются. Большие целые сохраняют точность. Лимит на документ — 1 МиБ, 40 000 значений и 80 уровней.'],
    spec: ['Open the IAB OpenRTB specification','Открыть спецификацию IAB OpenRTB']
  };

  const paths = {
    shield:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z M8 12l3 3 5-6',
    globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2q-9 10 0 20 9-10 0-20',
    down:'m6 9 6 6 6-6', close:'M6 6l12 12M6 18 18 6',
    book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
    scan:'M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3m0 8v3q0 2-2 2h-3m-8 0H5q-2 0-2-2v-3m2-4h5l2-3 2 6 2-3h3',
    split:'M12 2v20M8 5H4Q2 5 2 7v10q0 2 2 2h4M16 5h4q2 0 2 2v10q0 2-2 2h-4',
    layers:'m12 2 10 5-10 5L2 7Z M2 12l10 5 10-5M2 17l10 5 10-5',
    clear:'m13 9 6-6a1.5 1.5 0 0 1 2 2l-6 6m-2-2 4 4c-3 1-5 5-6 9l-9-9c4-1 7-3 8-7l3 3ZM8 12l4 4m-7 0 2-2',
    request:'M10 5V3h9q2 0 2 2v14q0 2-2 2h-9v-2M2 12h13m-5-5 5 5-5 5',
    response:'M13 3H5Q3 3 3 5v14q0 2 2 2h14q2 0 2-2v-8M11 13 21 3m-7 0h7v7',
    upload:'M4 16v4h16v-4M12 15V3m-5 5 5-5 5 5',
    download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
    copy:'M9 5V3h11q1 0 1 1v12h-3M4 7h11v14H4z',
    braces:'M9 2H7Q5 2 5 5V9Q5 12 2 12Q5 12 5 15V19Q5 22 7 22H9M15 2h2q2 0 2 3v4q0 3 3 3-3 0-3 3v4q0 3-2 3h-2',
    expand:'M14 10l7-7m-6 0h6v6M10 14l-7 7m6 0H3v-6',
    collapse:'M21 3l-7 7m0-6v6h6M3 21l7-7m-6 0h6v6',
    play:'M6 3.5v17a1 1 0 0 0 1.5.9l14-8.5a1 1 0 0 0 0-1.8l-14-8.5A1 1 0 0 0 6 3.5Z',
    list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
    error:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9l6 6M9 15l6-6',
    warning:'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3ZM12 9v5m0 3v.2'
  };
  function icon(key, cls) {
    const i = el('i',cls);
    i.setAttribute('aria-hidden','true');
    i.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[key] + '"/></svg>';
    return i;
  }
  function decorate(root) {
    for (const i of root.querySelectorAll('i[data-icon]')) i.replaceChildren(icon(i.dataset.icon).firstChild);
  }
  decorate(document);
  let lang = navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en';
  const tr = (en,ru) => lang === 'ru' ? ru : en;
  const t = key => tr(...labels[key]);
  const modes = { inspect: { ...Examples.inspect[0] }, compare: { ...Examples.compare[0] } };
  let mode = 'inspect';
  let report;
  let expanded;
  let toastTimer;
  const inspecting = () => mode === 'inspect';
  const sideName = i => t((inspecting() ? ['request','response'] : ['left','right'])[i]);
  function toast(message) {
    clearTimeout(toastTimer);
    const target = $('#toast');
    target.textContent = message;
    target.hidden = false;
    toastTimer = setTimeout(() => { target.hidden = true; }, 3200);
  }
  function buttonLabel(button, text) {
    button.setAttribute('aria-label', text);
    button.title = text;
  }
  function toggleExpand(editor) {
    const expand = !expanded;
    expanded = expand ? editor : null;
    editor.box.classList.toggle('expanded',expand);
    const button = $('[data-label="expand"]',editor.box);
    const label = expand ? 'collapse' : 'expand';
    buttonLabel(button,t(label));
    button.replaceChildren(icon(label));
    for (const item of [$('.top'),$('.tools'),$('.run-row'),$('.results'),...editors.filter(e=>e!==editor).map(e=>e.box)]) {
      item.inert = expand;
    }
    editor.input.focus({preventScroll:true});
  }
  function highlightLine(row, source) {
    const re = /"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?|\b(?:true|false|null)\b/g;
    let last = 0;
    for (const m of source.matchAll(re)) {
      if (m.index > last) row.append(source.slice(last,m.index));
      const token = m[0];
      last = m.index + token.length;
      let cls = 'lit';
      if (token[0] === '"') cls = /^\s*:/.test(source.slice(last)) ? 'key' : 'str';
      else if (/[-\d]/.test(token[0])) cls = 'num';
      row.append(el('span',cls,token));
    }
    if (last < source.length) row.append(source.slice(last));
  }

  function newEditor(index) {
    const box = $('#editor').content.firstElementChild.cloneNode(true);
    $('.editors').append(box);
    $('.kind',box).replaceChildren(icon(index ? 'response':'request'));
    decorate(box);
    const input = $('textarea',box);
    const pre = $('pre',box);
    const numbers = $('.gutter div',box);
    const file = $('input[type=file]',box);
    const key = index ? 'right' : 'left';
    let markers = new Map();
    let revision = 0;
    function sync() {
      pre.style.width = input.clientWidth + 'px';
      pre.style.height = input.clientHeight + 'px';
      pre.scrollTop = input.scrollTop;
      pre.scrollLeft = input.scrollLeft;
      numbers.style.transform = 'translateY(-' + input.scrollTop + 'px)';
    }
    function cursor() {
      const p = JsonTools.location(input.value,input.selectionStart);
      $('.cursor',box).textContent = tr('Ln ','Стр. ') + p.line + tr(', Col ',', Стлб. ') + p.column;
    }
    function paint() {
      const text = input.value;
      const bytes = JsonTools.bytes(text);
      const lines = text.split('\n');
      const plain = bytes > 120000 || lines.length > 2500;
      input.classList.toggle('plain',plain);
      pre.hidden = plain;
      $('.gutter',box).hidden = plain;
      pre.replaceChildren();
      numbers.replaceChildren();
      if (!plain) {
        const colors = document.createDocumentFragment();
        const gutter = document.createDocumentFragment();
        lines.forEach((source, i) => {
          const mark = markers.get(i+1) || '';
          const row = el('span','row ' + mark);
          highlightLine(row,source);
          colors.append(row);
          gutter.append(el('span',mark,i+1));
        });
        pre.append(colors);
        numbers.append(gutter);
      }
      $('.size',box).textContent = 'JSON  ·  ' + bytes.toLocaleString(lang) + tr(' bytes',' байт');
      cursor();
      sync();
    }
    function mark(next) {
      markers = next;
      paint();
    }
    function set(value) {
      revision++;
      input.value = value;
      input.setSelectionRange(0,0);
      input.scrollTop = input.scrollLeft = 0;
      modes[mode][key] = input.value;
      mark(new Map());
    }
    function goto(offset) {
      input.focus({preventScroll:true});
      const {line} = JsonTools.location(input.value,offset);
      const end = input.value.indexOf('\n', offset);
      input.setSelectionRange(offset,Math.min(end < 0 ? input.value.length : end,offset+120));
      input.scrollTop = (line - 1) * parseFloat(getComputedStyle(input).lineHeight) - input.clientHeight / 3;
      input.scrollIntoView({block:'center'});
      sync();
      cursor();
    }
    async function readFile(f) {
      if (!f) return;
      if (f.size > JsonTools.limit) return toast(t('large'));
      const current = ++revision;
      try {
        const content = await f.text();
        if (revision !== current) return;
        dropExample(index);
        set(content);
        invalidate();
      } catch {
        toast(tr('Could not read the file.', 'Не удалось прочитать файл.'));
      }
    }
    const editor = { box, input, set, mark, goto };
    input.addEventListener('paste', () => {
      if (input.selectionStart === 0 && input.selectionEnd === input.value.length) dropExample(index);
    });
    input.addEventListener('input', () => {
      revision++;
      modes[mode][key] = input.value;
      invalidate();
    });
    input.addEventListener('scroll',sync);
    for (const event of ['keyup','click','select','focus']) input.addEventListener(event,cursor);
    new ResizeObserver(sync).observe(input);
    file.addEventListener('change',()=> { readFile(file.files[0]); file.value=''; });
    box.addEventListener('dragover',e=> {e.preventDefault(); box.classList.add('dragging');});
    box.addEventListener('dragleave',()=>box.classList.remove('dragging'));
    box.addEventListener('drop',e=>{
      e.preventDefault();
      box.classList.remove('dragging');
      readFile(e.dataTransfer.files[0]);
    });
    $('[data-label="upload"]',box).onclick = () => file.click();
    $('[data-label="expand"]',box).onclick = () => toggleExpand(editor);
    $('[data-label="copy"]',box).onclick = async () => {
      if (!input.value) return toast(t('missing'));
      try {
        await navigator.clipboard.writeText(input.value);
        toast(t('copied'));
      } catch {
        input.focus();
        input.select();
        toast(tr('Text selected. Use your copy shortcut.', 'Текст выделен. Скопируйте его с клавиатуры.'));
      }
    };
    $('[data-label="format"]',box).onclick = () => {
      if (!input.value.trim()) return toast(t('missing'));
      try {
        const formatted = JsonTools.pretty(JsonTools.parse(input.value));
        if (JsonTools.bytes(formatted) > JsonTools.limit) return toast(t('large'));
        set(formatted);
        if (!modes[mode].dirty) run(false);
      } catch (e) {
        toast(sideName(index) + ' · ' + e.line + ':' + e.column + ' — ' + e[lang]);
        goto(e.at);
      }
    };
    return editor;
  }
  const editors = [newEditor(0), newEditor(1)];
  const status = $('#status'), latency = $('#latency');
  const results = $('.results'), badges = $('.badges'), findings = $('#findings'), summary = $('#summary');

  // Don't mix an uploaded document with the other half of an untouched demo.
  function dropExample(side) {
    if (!inspecting()) return;
    const example = Examples.inspect.find(sample => sample.left === modes.inspect.left &&
      sample.right === modes.inspect.right && sample.status === status.value && sample.latency === latency.value);
    if (!example) return;
    editors[1-side].set('');
    modes.inspect.status = status.value = '';
    modes.inspect.latency = latency.value = '';
    invalidate();
  }

  function updateLanguage() {
    document.documentElement.lang = lang;
    $('#lang').value = lang;
    for (const label of document.querySelectorAll('[data-i]')) label.textContent = t(label.dataset.i);
    for (const button of document.querySelectorAll('[data-label]')) buttonLabel(button,t(button.dataset.label));
    $('.local').title = t('helpLocal');
    $('.local').setAttribute('aria-label',t('helpLocal'));
    $('nav').setAttribute('aria-label',tr('Mode','Режим'));
    $('#run span').textContent = t(inspecting() ? 'run':'diff');
    $('#run kbd').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ ↵' : 'Ctrl ↵';
    $('#heading').replaceChildren(icon('list'), t(inspecting() ? 'results':'changes'));
    editors.forEach(({box,input},i) => {
      $('h2 span',box).textContent = sideName(i);
      input.setAttribute('aria-label',sideName(i));
      input.placeholder = t(i === 1 && inspecting() ? 'responseEmpty':'placeholder');
      for (const btn of box.querySelectorAll('button')) buttonLabel(btn,t(btn.dataset.label) + ' · ' + sideName(i));
    });
    const help = $('#help');
    help.replaceChildren();
    for (const [heading,body] of [['inspect','helpInspect'],['coverage','coverageText'],['compare','helpDiff'],['helpLocal','helpLocalText']]) {
      help.append(el('h3','',t(heading)),el('p','',t(body)));
    }
    const link = el('a','',t('spec'));
    link.href = 'https://github.com/InteractiveAdvertisingBureau/openrtb2.x/blob/main/2.6.md';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    help.append(link);
    const samples = $('#sampleList');
    samples.replaceChildren();
    for (const fixture of Examples[mode]) {
      const button = el('button','',fixture[lang]);
      button.onclick = () => {
        modes[mode] = {...fixture};
        closeExamples();
        renderMode();
        $('#examples').focus();
      };
      samples.append(button);
    }
  }

  function numberLabel(n, key) {
    const forms = {
      error:['error','errors','ошибка','ошибки','ошибок'],
      warning:['warning','warnings','предупреждение','предупреждения','предупреждений'],
      change:['change','changes','изменение','изменения','изменений'],
      bid:['bid','bids','ставка','ставки','ставок'],
      impression:['impression','impressions','показ','показа','показов']
    };
    const plural = new Intl.PluralRules(lang).select(n);
    const index = lang === 'en' ? (n === 1 ? 0 : 1) : ({one:2,few:3,many:4})[plural];
    return n + ' ' + forms[key][index];
  }
  function money(n, cur) {
    if (!Number.isFinite(n) || !/^[A-Z]{3}$/.test(cur)) return '—';
    const value = n.toLocaleString('en-US',{ minimumFractionDigits:2, maximumFractionDigits:12 });
    const amount = n > 0 && (Number(value) === 0 || !Number.isSafeInteger(Math.trunc(n))) ? String(n) : value;
    return (cur === 'USD' ? '$' + amount : amount + ' ' + cur) + ' CPM';
  }
  function badge(text,style='') {
    badges.append(el('span','badge ' + style,text));
  }
  function metrics(stats) {
    const grid = el('div','metrics');
    const metric = (key,value) => {
      const block = el('div','metric');
      const content = el('div','lat-reading');
      content.append(el('strong','',value));
      block.append(el('small','',t(key)),content);
      grid.append(block);
      return content;
    };
    let format = (stats.formats || []).map(k => k[0].toUpperCase()+k.slice(1)).join(' / ');
    if (format && stats.size) format += ' · ' + stats.size;
    if (stats.impressions > 1) format = numberLabel(stats.impressions,'impression');
    metric('formatName',format || '—');
    metric('floor',stats.bids > 1 || stats.impressions > 1 ? '—' : money(stats.floor,stats.floorCurrency));
    let price = stats.noBid ? t('noBid') : money(stats.price,stats.currency);
    if (stats.bids > 1) price = numberLabel(stats.bids,'bid');
    metric('price',price);
    let time = stats.latency ?? '—';
    if (stats.tmax !== null) time += ' / ' + stats.tmax;
    if (time !== '—') time += ' ms';
    const timing = metric('latency',time);
    if (stats.tmax && stats.latency !== null) {
      const bar = el('progress',stats.latency > stats.tmax ? 'exceeded':'');
      bar.max = stats.tmax;
      bar.value = stats.latency;
      bar.setAttribute('aria-label',t('latency'));
      timing.append(bar);
    }
    summary.append(grid);
  }

  function finding(kind, title, path) {
    const details = el('details');
    const row = el('summary');
    const copy = el('div');
    copy.append(el('strong','',title),el('code','',path));
    const mark = ['error','warning'].includes(kind) ? icon(kind,kind) : icon('split','diff-icon');
    row.append(mark,copy,icon('down'));
    const detail = el('div','detail');
    details.append(row,detail);
    findings.append(details);
    return detail;
  }
  function jumpButton(i,offset,label) {
    const button = el('button','link',label);
    button.onclick = () => i === 2 ? latency.focus() : editors[i].goto(offset);
    return button;
  }
  function drawIssues(issues,counts) {
    const marks = [new Map(),new Map()];
    for (const kind of ['error','warning']) {
      if (counts[kind]) badge(numberLabel(counts[kind],kind),kind);
    }
    for (const item of issues) {
      const {level,side,path,title,detail,offset} = item;
      const box = finding(level,title,path);
      const where = side === 2 ? t('latency') : sideName(side);
      box.append(el('p','',detail),jumpButton(side,offset,where + ' · ' + t('show')));
      if (level === 'error' && side < 2) {
        marks[side].set(JsonTools.location(editors[side].input.value,offset).line,'marked');
      }
    }
    editors.forEach((e,i)=>e.mark(marks[i]));
    if (issues.length < counts.error + counts.warning) findings.append(el('p','notice',t('limited')));
  }
  function compare() {
    const errors = [];
    const roots = editors.map(({input},i) => {
      try { return JsonTools.parse(input.value); }
      catch (e) {
        errors.push({level:'error', side:i, path:'$', title:sideName(i), offset:e.at,
          detail:input.value.trim() ? e.line + ':' + e.column + ' — ' + e[lang] : t('missing')});
      }
    });
    if (errors.length) {
      drawIssues(errors,{error:errors.length,warning:0});
      return {errors};
    }
    const {changes,total} = JsonTools.compare(...roots);
    badge(total ? numberLabel(total,'change') : t('identical'),total ? '' : 'ok');
    const marks = [new Map(),new Map()];
    const rows = [];
    for (const change of changes) {
      const row = {path:change.path,kind:change.kind};
      const detail = finding(change.kind,t(change.kind),change.path);
      const values = el('div','values');
      ['left','right'].forEach((side,i)=>{
        const value = change[side];
        const cell = el('div');
        if (value) {
          const text = editors[i].input.value;
          marks[i].set(JsonTools.location(text,value.start).line,'change');
          row[side] = text.slice(value.start,value.end);
          cell.append(jumpButton(i,value.start,sideName(i)),el('pre','',row[side]));
        } else {
          cell.append(el('strong','',sideName(i)),el('pre','',t('absent')));
        }
        values.append(cell);
      });
      detail.append(values);
      rows.push(row);
    }
    editors.forEach((e,i)=>e.mark(marks[i]));
    if (total > changes.length) findings.append(el('p','notice',t('limited')));
    if (!total) findings.append(el('p','notice',tr('The two JSON documents have the same values.', 'Значения в обоих документах совпадают.')));
    return { total, differences:rows };
  }

  function resetResults() {
    badges.replaceChildren();
    summary.replaceChildren();
    findings.replaceChildren();
    report = null;
  }
  function invalidate() {
    modes[mode].dirty = true;
    resetResults();
    editors.forEach(e => e.mark(new Map()));
    $('#export').disabled = true;
    badge(t('dirty'));
    findings.append(el('p','notice',t(inspecting()?'wait':'waitDiff')));
  }
  function run(scroll = true) {
    resetResults();
    modes[mode].dirty = false;
    if (inspecting()) {
      const data = {request:editors[0].input.value, response:editors[1].input.value, status:status.value, latency:latency.value.replace(',','.')};
      const result = Inspector.inspect(data,lang);
      metrics(result.stats);
      drawIssues(result.issues,result.counts);
      if (result.stats.noBid && !result.counts.error) badge(t('noBid'),'ok');
      if (!result.issues.length && !result.stats.noBid) badge(t('ok'),'ok');
      report = {mode, status:data.status || 'auto', ...result};
    } else {
      report = {mode, ...compare()};
    }
    $('#export').disabled = false;
    if (scroll && results.getBoundingClientRect().top > innerHeight - 190) results.scrollIntoView({block:'start'});
  }
  function renderMode() {
    $('#toast').hidden = true;
    const current = modes[mode];
    $('#inspectTab').setAttribute('aria-pressed',String(inspecting()));
    $('#diffTab').setAttribute('aria-pressed',String(!inspecting()));
    $('#transport').hidden = !inspecting();
    status.value = current.status;
    latency.value = current.latency;
    latency.style.width = Math.max(2,current.latency.length) + 'ch';
    updateLanguage();
    editors[0].set(current.left);
    editors[1].set(current.right);
    if (current.dirty) invalidate();
    else run(false);
  }
  const sampleList = $('#sampleList');
  function closeExamples() {
    sampleList.hidden = true;
    $('#examples').setAttribute('aria-expanded','false');
  }
  $('#examples').onclick = () => {
    if (!sampleList.hidden) return closeExamples();
    sampleList.hidden = false;
    $('#examples').setAttribute('aria-expanded','true');
    $('button',sampleList).focus();
  };
  document.addEventListener('click',e=>{ if (!e.target.closest('.samples')) closeExamples(); });
  $('.samples').addEventListener('focusout',e=>{if (!e.currentTarget.contains(e.relatedTarget)) closeExamples();});
  for (const tab of ['inspect','diff']) {
    $('#'+tab+'Tab').onclick = () => {
      mode = tab === 'inspect' ? 'inspect' : 'compare';
      renderMode();
    };
  }
  $('#lang').onchange = e => { lang = e.target.value; renderMode(); };
  status.onchange = () => { modes.inspect.status = status.value; invalidate(); };
  latency.oninput = () => {
    modes.inspect.latency = latency.value;
    latency.style.width = Math.max(2,latency.value.length) + 'ch';
    invalidate();
  };
  $('#run').onclick = () => run();
  $('#clear').onclick = () => {
    modes[mode] = {left:'',right:'',status:'',latency:'',dirty:true};
    renderMode();
    editors[0].input.focus({preventScroll:true});
  };
  $('#guideButton').onclick = () => $('#guide').showModal();
  $('[data-label="close"]').onclick = () => $('#guide').close();
  $('#export').onclick = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report,null,2)], {type:'application/json'});
    const link = el('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'openrtb-' + mode + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),30000);
    toast(t('downloaded'));
  };
  document.addEventListener('keydown', e => {
    if ($('#guide').open) return;
    if (e.key === 'Escape') {
      if (expanded) toggleExpand(expanded);
      else if (!sampleList.hidden) {closeExamples(); $('#examples').focus();}
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (expanded) toggleExpand(expanded);
      run();
    }
  });
  renderMode();
})();
