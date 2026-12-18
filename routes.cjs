process.env.RETAIL_STORE_PATH=require('path').resolve('.next/routes-test.json')
const p=require('./.next/server/pages/[...shop].js'),assert=require('node:assert/strict')
const paths=['showroom','search','wishlist','customize','creators','account','tracking','admin',...['kids','garments','books','prints','bullion'].map(k=>'collections/'+k),...require('./config.json').products.map(x=>'products/'+x.key)]
for(const path of paths){
 const {props}=p.getServerSideProps({params:{shop:path.split('/')}})
 const html=require('react-dom/server').renderToStaticMarkup(require('react').createElement(p.default,props))
 assert.ok(html.includes('CHRISHÉLLE')&&html.includes('Back to top'),path)
 if(path==='showroom')assert.equal(html.split('class="frame"').length,7)
}
console.log(paths.length,'routes rendered')
