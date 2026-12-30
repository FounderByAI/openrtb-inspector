/* Invented, inert fixtures. All sample domains are reserved for examples. */
const Examples = (() => {
  const request = `{
  "id": "auction-42",
  "imp": [{
    "id": "slot-1",
    "bidfloor": 1.5,
    "banner": {
      "w": 300,
      "h": 250
    }
  }],
  "site": { "domain": "example.com" },
  "tmax": 120
}`;
  const response = `{
  "id": "auction-42",
  "seatbid": [{
    "seat": "alpha",
    "bid": [{
      "price": 1.2,
      "impid": "slot-1",
      "id": "offer-1",
      "crid": "creative-77"
    }]
  }]
}`;
  const valid = response.replace('1.2', '1.8').replace('"crid"', '"adomain": ["example.org"],\n      "crid"');
  const example = (en, ru, left, right, status = '200', latency = '85') =>
    ({ en, ru, left, right, status, latency });

  const otherRequest = {
    id: 'auction-84',
    imp: [
      { id: 'v1', video: { mimes: ['video/mp4'], w: 640, h: 360, protocols: [2,3], minduration: 5, maxduration: 30 }, bidfloor: 2 },
      { id: 'b2', banner: { format: [{ w: 320, h: 50 }] }, bidfloor: 0.75 }
    ],
    app: { id: 'sample-app' },
    tmax: 180
  };
  const otherResponse = {
    id: otherRequest.id, seatbid: [{ seat: 'beta', bid: [
      { id: 'bid-1', impid: 'v1', price: 2.4, mtype: 2, adomain: ['example.com'] },
      { id: 'bid-2', impid: 'b2', price: 0.9, mtype: 1, w: 320, h: 50, adomain: ['example.org'] }
    ] }]
  };
  const inspect = [
    example('Bid below floor', 'Ставка ниже минимума', request, response),
    example('Valid banner bid', 'Баннер без ошибок', request, valid),
    example('Late response and wrong ID', 'Опоздание и неверный ID', request, valid.replace('slot-1','slot-8'), '200', '164'),
    example('No bid · HTTP 204', 'Отказ от ставки · HTTP 204', request, '', '204', '23'),
    example('Video and banner · two bids', 'Видео и баннер · две ставки', JSON.stringify(otherRequest,null,2), JSON.stringify(otherResponse,null,2), '200', '43')
  ];
  const compare = [
    example('Changed auction terms', 'Изменение условий аукциона', request,
      request.replace('1.5','2.1').replace('"tmax": 120','"tmax": 90,\n  "cur": ["USD"]')),
    example('Types and missing fields', 'Типы и пропущенные поля',
      '{\n  "id": "test",\n  "tag": null,\n  "ext": { "group": 9007199254740993 },\n  "test": 1\n}',
      '{\n  "id": "test",\n  "ext": { "group": 9007199254740992 },\n  "test": "1"\n}')
  ];
  return { inspect, compare };
})();
if (typeof module !== 'undefined') module.exports = Examples;
