(function(root) {
  'use strict';
  function number(v) { return v === null || v === '' || v === 'NA' || v === undefined ? NaN : Number(v); }
  function prepare(row, bundle) {
    const p=bundle.preprocessing, x={...row};
    x.MSSubClass=String(x.MSSubClass);
    if(x.Electrical==='NA'||x.Electrical==='') x.Electrical='Unknown';
    x.TotalArea=number(x.TotalBsmtSF)+number(x['1stFlrSF'])+number(x['2ndFlrSF']);
    x.TotalBath=number(x.FullBath)+.5*number(x.HalfBath)+number(x.BsmtFullBath)+.5*number(x.BsmtHalfBath);
    const missing=p.numeric.map(k=>!Number.isFinite(number(x[k])));
    const v=p.numeric.map((k,i)=>missing[i]?p.median[i]:number(x[k]));
    p.indicators.forEach(i=>v.push(missing[i]?1:0));
    const result=v.map((n,i)=>Math.fround((n-p.mean[i])/p.scale[i]));
    p.categorical.forEach((key,i)=>p.categories[i].forEach(value=>result.push(String(x[key])===String(value)?1:0)));
    return result;
  }
  function predictPrepared(input, name, bundle) {
    const m=bundle.models[name],p=bundle.preprocessing;
    if(!m) throw Error('Неизвестная модель');
    if(m.kind==='constant') return m.price;
    let z;
    if(m.kind==='linear') z=m.coef.reduce((a,w,i)=>a+w*input[i],m.intercept);
    else if(m.kind==='forest') {
      z=0;
      for(const tree of m.trees) {
        let n=0;
        while(tree.left[n]!==-1) n=input[tree.feature[n]]<=tree.threshold[n]?tree.left[n]:tree.right[n];
        z+=tree.value[n];
      }
      z/=m.trees.length;
    } else {
      let a=input;
      m.layers.forEach((layer,index)=>{
        const out=layer.bias.slice();
        for(let i=0;i<a.length;i++) for(let j=0;j<out.length;j++) out[j]+=a[i]*layer.weights[i][j];
        a=out.map(v=>Math.fround(index<m.layers.length-1?Math.max(0,v):v));
      });
      z=a[0];
    }
    const price=Math.max(0,Math.expm1(z*p.targetScale+p.targetMean));
    if(!Number.isFinite(price)) throw Error('Проверьте значения: прогноз вышел за допустимую числовую область.');
    return price;
  }
  function predict(row,name,bundle) {return predictPrepared(prepare(row,bundle),name,bundle);}
  function all(row,bundle) {const x=prepare(row,bundle);return Object.fromEntries(Object.keys(bundle.models).map(n=>[n,predictPrepared(x,n,bundle)]));}
  root.HouseModel={prepare,predict,predictPrepared,all};
  if(typeof module!=='undefined') module.exports=root.HouseModel;
})(globalThis);
