'use strict';
const {readFileSync,realpathSync} = require('node:fs');
const {join,sep} = require('node:path');
const memory = require('./memory.js');
const dir=realpathSync(join(__dirname,'示例'));
function read(rel) {
  const file=realpathSync(join(dir,rel));
  if(!file.startsWith(dir+sep)) throw Error('路径超出示例目录');
  return readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim();
}
console.log('新窗口的小抄',read('00-入口/小抄.md'));
const rows=JSON.parse(read('index.json')).map(({source,tags})=>({source,tags,text:read(source)}));
const found=memory.recall(rows,process.argv.slice(2).join(' ')||'小船');
if (!found.length) console.log('在示例里没有找到。');
for(const f of found) console.log(f.by,'→',f.record.source,'\n'+f.record.text);
