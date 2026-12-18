const assert = require('node:assert/strict')
const fs = require('node:fs')
process.env.RETAIL_STORE_PATH = require('node:path').resolve('.next/test-'+process.pid+'.json')
process.env.OWNER_TOKEN = 'local-test'
const api = require('./.next/server/pages/api/[...route].js').default
async function request(route, body, owner=false){
  let status=200,result
  await api({method:body?'POST':'GET',headers:{'content-type':'application/json',authorization:owner?'Bearer local-test':''},query:{route:route.split('/')},body},{setHeader(){},status(n){status=n;return this},json(data){result=data}})
  return {status,result}
}
async function test(){
 const page=require('./.next/server/pages/index.js')
 const html=require('react-dom/server').renderToStaticMarkup(require('react').createElement(page.default,page.getServerSideProps().props))
 assert.match(html,/Back to top/)
 assert.equal((html.match(/tag=000000101-20/g)||[]).length,8)
 assert.match(html,/As an Amazon Associate/)
 assert.equal((await request('catalog')).result.products.length,11)
 assert.equal((await request('settings',{})).status,403)
 assert.equal((await request('orders')).status,403)
 assert.equal((await request('orders',null,true)).status,200)
 const order=(await request('orders',{customerName:'Test',address:'123 Sample Street',email:'test@example.org',paymentCurrency:'USDC',items:[{productKey:'house-book',qty:1}]})).result
 assert.ok(order.receipt)
 const path='orders/'+order.id+'/payment-sent'
 assert.equal((await request(path,{})).status,403)
 assert.equal((await request(path,{receipt:order.receipt})).status,400)
 const txHash='0x'+'f'.repeat(64)
 assert.equal((await request(path,{receipt:order.receipt,txHash})).result.status,'under review')
 const confirm={id:order.id,verify:txHash}
 assert.equal((await request('dashboard',confirm)).status,403)
 assert.equal((await request('dashboard',confirm,true)).result.orders[0].status,'paid')
 assert.equal((await request(path,{receipt:order.receipt,txHash})).status,400)
 assert.match(html,/Connect Wallet/)
 console.log('Store smoke tests passed')
}
test().finally(()=>fs.rmSync(process.env.RETAIL_STORE_PATH,{force:true}))
