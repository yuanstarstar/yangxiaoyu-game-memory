'use strict';
// 交给自己的游戏进程调用。一个调用只处理一手，不打开网络，不替玩家做决定。
// read 在本席读取，commit 必须由游戏再次核对手次并原子地执行。
module.exports = async function oneTurn({read, choose, commit, timeout=15000}) {
  if (!Number.isInteger(timeout) || timeout<1 || timeout>600000) throw Error('等待时间无效');
  const {turn,seat,scene,choices} = await read();
  if (!Number.isSafeInteger(turn) || turn<1 || typeof seat !== 'string' ||
      typeof scene !== 'string' || !Array.isArray(choices) ||
      choices.some(c=>!Number.isSafeInteger(c.id) || c.id<1 || typeof c.text!=='string') ||
      new Set(choices.map(c=>c.id)).size!==choices.length) throw Error('局面格式不对');
  if (!choices.length) return {ok:false,reason:'无可选动作'};
  // 新对象只传允许的字段。实际接入时，scene 和 text 须来自本席已经可见的内容。
  const list=choices.map(({id,text})=>({id,text}));
  const allowed=new Set(list.map(c=>c.id));
  const ctrl=new AbortController();
  let timer, proposal;
  try {
    const timedOut=new Promise(resolve=>{timer=setTimeout(()=>{resolve(null);ctrl.abort();},timeout);});
    proposal=await Promise.race([timedOut,choose({turn,seat,scene,choices:list},ctrl.signal)]);
  } finally { clearTimeout(timer); }
  if (!proposal || proposal.turn!==turn || !allowed.has(proposal.pick))
    return {ok:false,reason:'未收到本手有效编号'};
  // commit 才能改变游戏。收不到回执时，不自动重试。
  const reply=await commit({turn,pick:proposal.pick});
  if (reply?.ok!==true || reply.receipt?.turn!==turn || reply.receipt?.pick!==proposal.pick)
    return {ok:false,reason:'未确认，请回到游戏核对'};
  return reply;
};
