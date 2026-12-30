/* Focused OpenRTB 2.x checks. No traffic, exchange rules or network access. */
const Inspector = (() => {
  'use strict';
  const json = typeof module === 'undefined' ? JsonTools : require('./json.js');
  const media = ['banner', 'video', 'audio', 'native'];
  const get = (node, key) => node?.members?.get(key);
  const val = (node, key) => get(node, key)?.value;
  const isText = n => n?.kind === 'string' && n.value.trim() !== '';
  const isMoney = n => n?.kind === 'number' && Number.isFinite(n.value) && n.value >= 0;
  const isPositiveInt = n => Number.isSafeInteger(n.value) && n.value > 0;
  const currency = code => typeof code === 'string' && /^[A-Z]{3}$/.test(code);
  const list = node => node?.kind === 'array' ? [...node.members.values()] : [];
  const strings = node => list(node).filter(isText).map(n => n.value);

  function inspect({ request = '', response = '', status = '', latency = '' }, lang = 'en') {
    const t = (en, ru) => lang === 'ru' ? ru : en;
    const issues = [];
    const counts = { error: 0, warning: 0 };
    const stats = { impressions: 0, bids: 0, latency: null, tmax: null, noBid: false };
    const impressions = new Map();
    const dealsByImp = new Map();

    function issue(level, side, node, path, title, detail) {
      counts[level]++;
      if (issues.length < 500) issues.push({ level, side, path, title, detail, offset: node?.start ?? 0 });
    }
    function checkField(parent, field, base, test, expected, required = false, side = 0) {
      const n = get(parent, field);
      if (!n && !required) return true;
      if (n && test(n)) return true;
      const title = n ? t('Invalid field', 'Неверное поле') : t('Missing required field', 'Нет обязательного поля');
      issue('error', side, n || parent, json.pathFor(base, field), title,
        t('Expected ', 'Ожидается ') + expected + '.');
      return false;
    }
    const nonempty = t('a non-empty string', 'непустая строка');
    const positive = t('a positive integer', 'целое число больше нуля');
    const object = n => n.kind === 'object';
    const objects = n => n.kind === 'array' && n.members.size > 0;
    const stringList = n => objects(n) && list(n).every(isText);
    const many = t('a non-empty array', 'непустой массив');
    const manyStrings = t('an array of non-empty strings', 'массив непустых строк');
    const iso = t('a three-letter currency code such as USD', 'трёхбуквенный код валюты, например USD');
    function record(n, path, side) {
      if (object(n)) return true;
      issue('error', side, n, path, t('Expected an object', 'Ожидался объект'),
        t('Use a JSON object enclosed in braces.', 'Нужен JSON-объект в фигурных скобках.'));
      return false;
    }
    function document(text, side) {
      if (!text.trim()) return null;
      try {
        const node = json.parse(text);
        return record(node, '$', side) ? node : null;
      } catch (e) {
        issue('error', side, { start: e.at }, '$', t('Invalid JSON', 'Ошибка JSON'),
          t('Line ', 'Строка ') + e.line + ', ' + t('column ', 'столбец ') + e.column + '. ' + e[lang]);
        return null;
      }
    }

    const req = document(request, 0);
    const res = document(response, 1);
    const http = status === '' ? null : Number(status);
    if (!request.trim() && !response.trim() && http !== 204) {
      issue('error', 0, null, '$', t('Add JSON to inspect', 'Добавьте JSON'),
        t('Paste a request, a response, or both.', 'Вставьте запрос, ответ или оба документа.'));
    }
    function floorFields(node, path) {
      checkField(node, 'bidfloor', path, isMoney, t('a non-negative CPM', 'неотрицательная цена CPM'));
      checkField(node, 'bidfloorcur', path, n => currency(n.value), iso);
    }
    function inspectImp(imp, i) {
      const path = '$.imp[' + i + ']';
      if (!record(imp, path, 0)) return;
      const id = val(imp, 'id');
      if (checkField(imp, 'id', path, isText, nonempty, true)) {
        if (impressions.has(id)) {
          issue('error', 0, get(imp, 'id'), path + '.id', t('Duplicate impression ID', 'Повтор ID показа'),
            t('Each impression needs its own ID.', 'У каждого показа должен быть свой ID.'));
        } else impressions.set(id, imp);
      }
      floorFields(imp, path);
      if (!media.some(key => get(imp, key))) {
        issue('error', 0, imp, path, t('Missing ad format', 'Не указан формат'),
          t('Include at least one of banner, video, audio or native.', 'Добавьте хотя бы один формат: banner, video, audio или native.'));
      }
      for (const key of media) {
        const section = get(imp, key);
        if (!section || !record(section, path + '.' + key, 0)) continue;
        const part = path + '.' + key;
        if (key === 'video' || key === 'audio') {
          checkField(section, 'mimes', part, stringList, manyStrings, true);
          for (const field of ['minduration', 'maxduration']) {
            checkField(section, field, part, n => Number.isSafeInteger(n.value) && n.value >= 0,
              t('a non-negative integer', 'целое неотрицательное число'));
          }
          if (typeof val(section,'minduration') === 'number' && typeof val(section,'maxduration') === 'number'
            && val(section, 'minduration') > val(section, 'maxduration')) {
            issue('error', 0, section, part, t('Reversed duration range', 'Неверный диапазон длительности'),
              t('minduration exceeds maxduration.', 'minduration больше maxduration.'));
          }
        }
        if (key === 'native' && checkField(section, 'request', part, isText, nonempty, true)) {
          try {
            if (!object(json.parse(val(section, 'request')))) throw new Error();
          } catch {
            issue('error', 0, get(section, 'request'), part + '.request', t('Invalid Native request', 'Некорректный запрос Native'),
              t('Use a string containing a JSON object.', 'В строке должен быть JSON-объект.'));
          }
        }
        if (key === 'banner' || key === 'video') {
          for (const dim of ['w', 'h']) checkField(section, dim, part, isPositiveInt, positive);
        }
        if (key === 'banner') {
          if (!get(section, 'format') && !(val(section, 'w') && val(section, 'h'))) {
            issue('warning', 0, section, part, t('Banner size unspecified', 'Не указан размер баннера'),
              t('Supply w and h or a list of supported formats.', 'Укажите w и h или список размеров format.'));
          }
          checkField(section, 'format', part, objects, many);
          list(get(section, 'format')).forEach((size, k) => {
            const sizePath = part + '.format[' + k + ']';
            if (!record(size, sizePath, 0)) return;
            const relative = ['wratio', 'hratio', 'wmin'].some(f => get(size, f));
            for (const f of relative ? ['wratio', 'hratio', 'wmin'] : ['w', 'h']) {
              checkField(size, f, sizePath, isPositiveInt, positive, true);
            }
          });
        }
      }
      const pmp = get(imp, 'pmp');
      if (pmp && record(pmp, path + '.pmp', 0)) {
        const deals = new Map();
        dealsByImp.set(imp, deals);
        checkField(pmp, 'private_auction', path + '.pmp', n => [0,1].includes(n.value), '0 / 1');
        if (val(pmp,'private_auction') === 1 && !get(pmp,'deals')) {
          issue('error', 0, pmp, path + '.pmp.deals', t('Missing deals','Нет сделок'),
            t('A private auction needs at least one deal.', 'Для закрытого аукциона нужна хотя бы одна сделка.'));
        }
        checkField(pmp, 'deals', path + '.pmp', objects, many);
        list(get(pmp, 'deals')).forEach((deal, k) => {
          const base = path + '.pmp.deals[' + k + ']';
          if (record(deal, base, 0)) {
            if (checkField(deal, 'id', base, isText, nonempty, true)) {
              const dealId = val(deal,'id');
              if (deals.has(dealId)) issue('error',0,deal,base + '.id',t('Duplicate deal ID','Повтор ID сделки'),
                t('Deal IDs must be unique within an impression.', 'У каждой сделки показа должен быть свой ID.'));
              deals.set(dealId, deal);
            }
            floorFields(deal, base);
          }
        });
      }
    }

    if (req) {
      checkField(req, 'id', '$', isText, nonempty, true);
      checkField(req, 'imp', '$', objects, many, true);
      checkField(req, 'cur', '$', n => objects(n) && list(n).every(c => currency(c.value)), t('an array of currency codes', 'массив кодов валют'));
      checkField(req, 'at', '$', n => isPositiveInt(n) && (n.value <= 2 || n.value >= 500), t('1, 2 or an exchange code ≥ 500', '1, 2 или код площадки ≥ 500'));
      for (const field of ['test', 'allimps']) checkField(req, field, '$', n => [0,1].includes(n.value), '0 / 1');
      for (const field of ['wseat','bseat','badv','bcat']) checkField(req, field, '$', n => n.kind === 'array' && list(n).every(isText), manyStrings);
      if (get(req, 'wseat') && get(req, 'bseat')) {
        issue('error', 0, get(req,'bseat'), '$.bseat', t('Conflicting seat filters', 'Конфликт списков покупателей'),
          t('Use either wseat or bseat in one request.', 'В запросе используют только один список: wseat или bseat.'));
      }
      const inventories = ['site','app','dooh'].filter(k => get(req,k));
      for (const key of inventories) record(get(req,key), '$.' + key, 0);
      if (inventories.length > 1) issue('error', 0, req, '$', t('Multiple inventory contexts', 'Несколько типов инвентаря'),
        t('Choose one of site, app or dooh.', 'Выберите один объект: site, app или dooh.'));
      if (checkField(req, 'tmax', '$', isPositiveInt, positive)) stats.tmax = val(req,'tmax') ?? null;
      const imps = list(get(req,'imp'));
      stats.impressions = imps.length;
      imps.forEach(inspectImp);
      if (imps.length === 1) {
        const imp = imps[0];
        stats.formats = media.filter(k => get(imp,k));
        const first = get(imp,stats.formats[0]);
        const size = get(get(first,'format'),0) || first;
        const w = val(size,'w'), h = val(size,'h');
        if (Number.isSafeInteger(w) && Number.isSafeInteger(h)) stats.size = w + '×' + h;
        if (isMoney(get(imp,'bidfloor')) || !get(imp,'bidfloor')) {
          stats.floor = val(imp,'bidfloor') ?? 0;
          stats.floorCurrency = val(imp,'bidfloorcur') ?? 'USD';
        }
      }
    }

    if (String(latency).trim()) {
      if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(String(latency).trim()) || !Number.isFinite(Number(latency))) {
        issue('error', 2, null, 'latency', t('Invalid latency', 'Неверное время ответа'),
          t('Enter a non-negative number of milliseconds.', 'Укажите число миллисекунд от нуля.'));
      } else {
        stats.latency = Number(latency);
        if (stats.tmax !== null && stats.latency > stats.tmax) {
          issue('error', 0, get(req,'tmax'), '$.tmax', t('Response arrived late', 'Ответ опоздал'),
            t('Time over the request limit', 'Превышение лимита запроса') + ' — ' + Number((stats.latency - stats.tmax).toFixed(3)) + ' ms.');
        }
      }
    }
    if (http === 204) {
      if (response.trim()) issue('error',1,res,'$',t('HTTP 204 with a body','HTTP 204 с телом ответа'),
        t('An HTTP 204 no-bid response must be empty.', 'При отказе со статусом 204 тело должно быть пустым.'));
      else stats.noBid = true;
    } else if (http !== 200 && http !== null) {
      issue('error', 1, res, 'HTTP', http ? 'HTTP ' + http : t('Request timed out','Время ожидания истекло'),
        t('No usable bid response was received. Check the transport status first.', 'Аукцион не получил пригодный ответ. Проверьте статус доставки.'));
    } else if (http === 200 && !response.trim()) {
      issue('error',1,null,'$',t('Empty HTTP 200 response','Пустой ответ HTTP 200'),
        t('Supply the response body or choose Auto to inspect only the request.', 'Добавьте ответ или выберите «Авто» для проверки одного запроса.'));
    }

    const cur = get(res,'cur') ? val(res,'cur') : 'USD';
    const allowed = new Set(strings(get(req,'cur')));
    const seatsAllowed = new Set(strings(get(req,'wseat')));
    const seatsBlocked = new Set(strings(get(req,'bseat')));
    const domains = new Set(strings(get(req,'badv')).map(s => s.toLowerCase()));
    const blockedCategories = new Set(strings(get(req,'bcat')));

    function inspectBid(bid, path) {
      if (!record(bid, path, 1)) return;
      const flag = (level, field, title, detail) => issue(level,1,get(bid,field) || bid,path + '.' + field,title,detail);
      checkField(bid, 'id', path, isText, nonempty, true, 1);
      const hasRef = checkField(bid, 'impid', path, isText, nonempty, true, 1);
      const goodPrice = checkField(bid, 'price', path, n => isMoney(n) && n.value > 0, t('a positive CPM price','цена CPM больше нуля'), true, 1);
      checkField(bid, 'dealid', path, isText, nonempty, false, 1);
      checkField(bid, 'mtype', path, n => [1,2,3,4].includes(n.value), '1–4', false, 1);
      for (const dim of ['w','h']) checkField(bid,dim,path,isPositiveInt,positive,false,1);
      if (!get(bid,'adomain') || (get(bid,'adomain').kind === 'array' && !get(bid,'adomain').members.size)) {
        flag('warning','adomain',t('Missing advertiser domain','Нет домена рекламодателя'),
          t('Some exchanges require adomain for advertiser filtering. Add the advertiser’s domain as an array of strings.', 'Некоторые биржи используют adomain для фильтрации. Укажите домен рекламодателя в массиве строк.'));
      } else if (checkField(bid,'adomain',path,stringList,manyStrings,true,1) && strings(get(bid,'adomain')).some(s => domains.has(s.toLowerCase()))) {
        flag('error','adomain',t('Blocked advertiser','Рекламодатель заблокирован'),t('The domain appears in badv.', 'Домен указан в badv.'));
      }
      if (strings(get(bid,'cat')).some(c => blockedCategories.has(c))) {
        flag('error','cat',t('Blocked category','Категория заблокирована'),t('A creative category appears in bcat.', 'Категория креатива указана в bcat.'));
      }
      stats.bids++;
      if (goodPrice && stats.bids === 1) {
        stats.price = val(bid,'price');
        stats.currency = cur;
      }
      if (!req || !hasRef) return;
      const imp = impressions.get(val(bid,'impid'));
      if (!imp) {
        flag('error','impid',t('Unknown impression','Показ не найден'),
          t('This impid does not match any imp[].id in the request.', 'В запросе нет imp[].id с таким значением impid.'));
        return;
      }
      const mtype = val(bid,'mtype');
      if (media[mtype - 1] && !get(imp,media[mtype - 1])) {
        flag('error','mtype',t('Ad format mismatch','Формат не совпадает'),t('The impression does not offer this creative type.', 'У показа нет такого формата креатива.'));
      }
      const banner = get(imp,'banner');
      if (banner && (mtype === 1 || (!mtype && media.filter(k => get(imp,k)).length === 1)) && val(bid,'w') && val(bid,'h')) {
        const sizes = get(banner,'format') ? list(get(banner,'format')) : [banner];
        if (sizes.length && sizes.every(s => val(s,'w') && val(s,'h')) && !sizes.some(s => val(bid,'w') === val(s,'w') && val(bid,'h') === val(s,'h'))) {
          flag('error','w',t('Banner size mismatch','Размер баннера не совпадает'),t('The bid dimensions are outside the offered fixed sizes.', 'Такого размера нет в списке фиксированных размеров показа.'));
        }
      }
      const pmp = get(imp,'pmp');
      let terms = imp;
      if (get(bid,'dealid')) {
        const deal = dealsByImp.get(imp)?.get(val(bid,'dealid'));
        if (!deal) {
          flag('error','dealid',t('Unknown deal','Сделка не найдена'),t('The deal is not listed for this impression.', 'У этого показа нет указанной сделки.'));
          return;
        }
        terms = deal;
      } else if (val(pmp,'private_auction') === 1) {
        flag('error','dealid',t('Deal required','Не указана сделка'),t('This auction is limited to the specified deals.', 'Аукцион ограничен сделками из запроса.'));
        return;
      }
      const floor = val(terms,'bidfloor') ?? 0;
      const unit = val(terms,'bidfloorcur') ?? 'USD';
      if (stats.impressions === 1 && stats.bids === 1 && typeof floor === 'number') {
        stats.floor = floor;
        stats.floorCurrency = unit;
      }
      if (!goodPrice || !Number.isFinite(floor) || !currency(unit) || !currency(cur)) return;
      if (unit !== cur && floor > 0) {
        flag('warning','price',t('Different currencies','Валюты различаются'),
          t('Compare the price and floor after currency conversion. No exchange rate was applied.', 'Сравните цену и порог после пересчёта валют. Курс не применялся.'));
      } else if (val(terms,'at') === 3 && floor !== val(bid,'price')) {
        flag('error','price',t('Deal price mismatch','Цена сделки не совпадает'),t('The bid must match the fixed deal price.', 'Для сделки указана фиксированная цена.'));
      } else if (floor > val(bid,'price')) {
        flag('error','price',t('Bid below floor','Ставка ниже минимума'),
          t('The bid of ', 'Ставка ') + val(bid,'price') + ' ' + cur + t(' CPM is below the minimum of ', ' CPM ниже порога ') + floor + ' ' + unit + ' CPM.');
      }
    }

    if (res && (http === 200 || http === null)) {
      if (checkField(res,'id','$',isText,nonempty,true,1) && isText(get(req,'id')) && val(req,'id') !== val(res,'id')) {
        issue('error',1,get(res,'id'),'$.id',t('Request ID mismatch','ID запроса не совпадает'),
          t('The response id must equal the original request id.', 'ID ответа должен совпадать с ID исходного запроса.'));
      }
      if (checkField(res,'cur','$',n => currency(n.value),iso,false,1) && allowed.size && !allowed.has(cur)) {
        issue('error',1,get(res,'cur') || res,'$.cur',t('Currency not accepted','Валюта не поддерживается'),
          t('The response currency is outside request.cur. When omitted, response.cur defaults to USD.', 'Валюта не входит в список cur запроса. По умолчанию ответ использует USD.'));
      }
      const seats = get(res,'seatbid');
      const reason = get(res,'nbr');
      if (reason) checkField(res,'nbr','$',n=>Number.isSafeInteger(n.value) && n.value >= 0,t('a non-negative integer','целое неотрицательное число'),false,1);
      if (!seats || (seats.kind === 'array' && seats.members.size === 0)) {
        stats.noBid = true;
        if (!reason) issue('warning',1,res,'$.nbr',t('Missing no-bid reason','Нет причины отказа'),
          t('For an explicit no-bid, provide nbr or use an empty HTTP 204 response.', 'Чтобы обозначить отказ, передайте nbr или пустой ответ HTTP 204.'));
      } else if (checkField(res,'seatbid','$',objects,many,true,1)) {
        if (reason) issue('error',1,reason,'$.nbr',t('Bids and no-bid reason','Ставка вместе с отказом'),
          t('Use nbr only when declining the auction.', 'Указывайте nbr только при отказе от торгов.'));
        list(seats).forEach((seat, i) => {
          const path = '$.seatbid[' + i + ']';
          if (!record(seat,path,1)) return;
          const name = val(seat,'seat');
          checkField(seat,'seat',path,isText,nonempty,false,1);
          if (name && (seatsBlocked.has(name) || (seatsAllowed.size && !seatsAllowed.has(name)))) {
            issue('error',1,seat,path + '.seat',t('Seat not allowed','Покупатель не допущен'),t('Check wseat and bseat in the request.', 'Проверьте wseat и bseat в запросе.'));
          }
          checkField(seat,'bid',path,objects,many,true,1);
          list(get(seat,'bid')).forEach((bid,k) => inspectBid(bid,path + '.bid[' + k + ']'));
        });
      }
    }
    issues.sort((a,b) => Number(a.level === 'warning') - Number(b.level === 'warning'));
    return { issues, counts, stats };
  }
  return { inspect };
})();
if (typeof module !== 'undefined') module.exports = Inspector;
