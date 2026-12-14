const fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
module.exports=vm.runInNewContext('('+code.slice(code.indexOf('function makeGame'),code.lastIndexOf(');'))+')');
