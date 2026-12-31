'use strict';
const oneTurn = require('./one-turn.cjs');
const assert = require('node:assert/strict');
// 原游戏。按键和 Agent 都走同一个 move 函数。
let x = 1, turn = 1;
function moves() {
  return [{id:1,text:'向左',dx:-1},{id:2,text:'向右',dx:1}]
    .filter(m=> x+m.dx>=0 && x+m.dx<=2);
}
function move(id) {
  const m = moves().find(m=>m.id===id);
  if (!m) return false;
  x+=m.dx;
  turn++;
  return true;
}
// 接口一。只读该玩家看得见的部分。
function read() {
  return {turn,seat:'小鱼',scene:'位置 '+x+'，道路从 0 到 2',
    choices:moves().map(({id,text})=>({id,text}))};
}
// 接口二。游戏核验后执行，并给出实际到达的位置。
function commit(action) {
  if (action.turn!==turn) return {ok:false,reason:'这一手已经过去了'};
  if (!move(action.pick)) return {ok:false,reason:'这一步走不了'};
  return {ok:true,receipt:{turn:action.turn,pick:action.pick,x}};
}
async function demo() {
  console.log('看一眼',read());
  const choose = view => ({turn:view.turn,pick:2}); // 固定选右，没有远程调用。
  const result=await oneTurn({read,choose,commit});
  assert.deepEqual(result,{ok:true,receipt:{turn:1,pick:2,x:2}});
  console.log('走一步',result.receipt);
  const repeated=commit({turn:1,pick:2});
  const illegal=commit({turn:2,pick:2});
  assert.equal(repeated.ok,false);
  assert.equal(illegal.ok,false);
  assert.deepEqual(read().choices,[{id:1,text:'向左'}]);
  assert.equal(turn,2);assert.equal(x,2);
  console.log('重复提交', repeated.reason);
  console.log('继续往右', illegal.reason);
  console.log('再看一眼',read());
}
demo().catch(e=>{console.error(e.message);process.exitCode=1;});
