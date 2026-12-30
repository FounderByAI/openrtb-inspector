const test = require('node:test');
const assert = require('node:assert/strict');
const { parse, pretty, compare, limit } = require('../json.js');
const { inspect } = require('../inspect.js');
const examples = require('../examples.js');

function auction() {
  const request = JSON.parse(examples.inspect[1].left);
  const response = JSON.parse(examples.inspect[1].right);
  const imp = request.imp[0];
  const bid = response.seatbid[0].bid[0];
  function check(fields = {}) {
    return inspect({request:JSON.stringify(request), response:JSON.stringify(response), ...fields});
  }
  return {request, response, imp, bid, check};
}
const titles = result => result.issues.map(i => i.title);

test('synthetic examples match the displayed outcomes', () => {
  const counts = examples.inspect.map(({left,right,status,latency}) => {
    const {counts} = inspect({request:left, response:right, status, latency});
    return [counts.error, counts.warning];
  });
  assert.deepEqual(counts, [[1,1],[0,0],[2,0],[0,0],[0,0]]);
});

test('each document can be inspected independently', () => {
  const {check} = auction();
  assert.deepEqual(check({response:''}).issues, []);
  assert.deepEqual(check({request:''}).issues, []);
  assert.equal(check({response:'',status:'200'}).counts.error,1);
  assert.equal(inspect({}).counts.error,1);
  assert.equal(inspect({request:'[]'}).counts.error,1);
});

test('formatting preserves large integers and safely handles unusual keys', () => {
  const raw = '{"__proto__":42,"x.y":{"integer":9007199254740993},"x":null}';
  assert.ok(pretty(parse(raw)).includes('9007199254740993'));
  const r = compare(parse(raw),parse('{"__proto__":42,"x.y":{"integer":9007199254740992}}'));
  assert.deepEqual(r.changes.map(c=>[c.path,c.kind]),[['$["x.y"].integer','changed'],['$.x','removed']]);
  assert.equal(compare(parse('{"a":1.00,"b":1e-3}'),parse('{"b":0.001,"a":1}')).total,0);
  assert.equal(compare(parse('[1]'),parse('["1"]')).changes[0].kind,'type');
});

test('rejects duplicate or malformed input and bounds resource use', () => {
  for (const raw of ['{"a":1,"\\u0061":2}', '{', '[1,]', 'true 1','+1','01','"abc','NaN','{"b":2,}']) {
    assert.throws(()=>parse(raw),SyntaxError);
  }
  assert.throws(()=>parse('['.repeat(82)+'1'+']'.repeat(82)),/80 levels/);
  assert.throws(()=>parse(' '.repeat(limit+1)),/1 MiB/);
  assert.throws(()=>parse('["x",\n,]'),e=>e.line===2 && e.column===1);
  const many = parse(JSON.stringify(Array(550).fill(1)));
  const diff = compare(parse('[]'),many);
  assert.equal(diff.changes.length,500);
  assert.equal(diff.total,550);
});

test('checks every bid against the right impression independent of order', () => {
  const {request,response,bid,check} = auction();
  request.imp.unshift({id:'another',banner:{w:300,h:250},bidfloor:6});
  assert.equal(check().counts.error,0);
  response.seatbid.push({bid:[{...bid,id:'offer-2',impid:'another'}]});
  const result = check();
  assert.equal(result.issues[0].path,'$.seatbid[1].bid[0].price');
  assert.equal(result.stats.bids,2);
  request.imp[0].id = 'slot-1';
  assert.ok(titles(check()).includes('Duplicate impression ID'));
});

test('identifiers, monetary values and timing', () => {
  const {request,response,bid,check} = auction();
  response.id = 'different';
  bid.impid = 'missing';
  assert.deepEqual(titles(check()),['Request ID mismatch','Unknown impression']);
  response.id = request.id;
  bid.impid = 'slot-1';
  bid.price = 1.5;
  assert.equal(check({latency:120}).counts.error,0);
  assert.equal(check({latency:120.01}).counts.error,1);
  assert.equal(check({latency:'-1'}).counts.error,1);
  bid.price = '1.50';
  assert.equal(check().counts.error,1);
  assert.equal(check({status:'503'}).issues[0].title,'HTTP 503');
});

test('currencies, creative sizes and seat restrictions', () => {
  const {request,response,bid,check} = auction();
  response.cur = 'EUR';
  request.cur = ['USD'];
  request.badv = ['EXAMPLE.ORG'];
  request.wseat = ['other'];
  bid.w = 728;
  bid.h = 90;
  const results = titles(check());
  for (const name of ['Different currencies','Currency not accepted','Blocked advertiser','Seat not allowed','Banner size mismatch']) {
    assert.ok(results.includes(name),name);
  }
});

test('deal pricing and private auctions', () => {
  const {imp,bid,check} = auction();
  imp.pmp = {private_auction:1,deals:[{id:'d1',bidfloor:1.75,at:3}]};
  assert.deepEqual(titles(check()),['Deal required']);
  bid.dealid = 'd2';
  assert.deepEqual(titles(check()),['Unknown deal']);
  bid.dealid = 'd1';
  assert.deepEqual(titles(check()),['Deal price mismatch']);
  bid.price = 1.75;
  assert.equal(check().counts.error,0);
});

test('204 and explicit no-bids are distinct from transport errors', () => {
  const {check,response} = auction();
  assert.equal(check({status:204,response:''}).stats.noBid,true);
  assert.equal(check({status:204}).counts.error,1);
  assert.equal(check({status:0,response:''}).counts.error,1);
  response.nbr = 2;
  assert.equal(check().counts.error,1);
  delete response.seatbid;
  assert.deepEqual(check().issues,[]);
  assert.equal(check().stats.noBid,true);
});

test('skip unsupported media assumptions and validate core format shape', () => {
  const {imp,bid,check} = auction();
  delete imp.banner;
  imp.audio = {mimes:['audio/mpeg']};
  bid.mtype = 3;
  assert.deepEqual(check().issues,[]);
  imp.audio.mimes = [];
  assert.equal(check().counts.error,1);
  delete imp.audio;
  imp.native = {request:'{"assets":[]}'};
  bid.mtype = 4;
  assert.deepEqual(check().issues,[]);
  imp.native.request = 'broken';
  assert.equal(check().counts.error,1);
  const invalid = inspect({request:'{"id":null,"imp":[]}'},'ru');
  assert.equal(invalid.issues[0].title,'Неверное поле');
});
