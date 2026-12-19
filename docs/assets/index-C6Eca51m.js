var e=Object.create,t=Object.defineProperty,n=Object.getOwnPropertyDescriptor,r=Object.getOwnPropertyNames,i=Object.getPrototypeOf,a=Object.prototype.hasOwnProperty,o=(e,t)=>()=>(t||(e((t={exports:{}}).exports,t,t.exports),e=null),t.exports),s=(e,i,o,s)=>{if(i&&typeof i==`object`||typeof i==`function`)for(let c of r(i))!a.call(e,c)&&c!==o&&(s=n(i,c),t(e,c,{get:s&&s.get&&!s.configurable?s.get:()=>i[c],enumerable:!s||s.enumerable}));return e},c=(n,r,o)=>(o=n==null?{}:e(i(n)),s(r||!n||!n.__esModule||!a.call(n,`default`)?t(o,`default`,{value:n,enumerable:!0}):o,n));(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var l=o(((e,t)=>{t.exports=function(){return typeof Promise==`function`&&Promise.prototype&&Promise.prototype.then}})),u=o((e=>{var t,n=[0,26,44,70,100,134,172,196,242,292,346,404,466,532,581,655,733,815,901,991,1085,1156,1258,1364,1474,1588,1706,1828,1921,2051,2185,2323,2465,2611,2761,2876,3034,3196,3362,3532,3706];e.getSymbolSize=function(e){if(!e)throw Error(`"version" cannot be null or undefined`);if(e<1||e>40)throw Error(`"version" should be in range from 1 to 40`);return e*4+17},e.getSymbolTotalCodewords=function(e){return n[e]},e.getBCHDigit=function(e){let t=0;for(;e!==0;)t++,e>>>=1;return t},e.setToSJISFunction=function(e){if(typeof e!=`function`)throw Error(`"toSJISFunc" is not a valid function.`);t=e},e.isKanjiModeEnabled=function(){return t!==void 0},e.toSJIS=function(e){return t(e)}})),d=o((e=>{e.L={bit:1},e.M={bit:0},e.Q={bit:3},e.H={bit:2};function t(t){if(typeof t!=`string`)throw Error(`Param is not a string`);switch(t.toLowerCase()){case`l`:case`low`:return e.L;case`m`:case`medium`:return e.M;case`q`:case`quartile`:return e.Q;case`h`:case`high`:return e.H;default:throw Error(`Unknown EC Level: `+t)}}e.isValid=function(e){return e&&e.bit!==void 0&&e.bit>=0&&e.bit<4},e.from=function(n,r){if(e.isValid(n))return n;try{return t(n)}catch{return r}}})),f=o(((e,t)=>{function n(){this.buffer=[],this.length=0}n.prototype={get:function(e){let t=Math.floor(e/8);return(this.buffer[t]>>>7-e%8&1)==1},put:function(e,t){for(let n=0;n<t;n++)this.putBit((e>>>t-n-1&1)==1)},getLengthInBits:function(){return this.length},putBit:function(e){let t=Math.floor(this.length/8);this.buffer.length<=t&&this.buffer.push(0),e&&(this.buffer[t]|=128>>>this.length%8),this.length++}},t.exports=n})),p=o(((e,t)=>{function n(e){if(!e||e<1)throw Error(`BitMatrix size must be defined and greater than 0`);this.size=e,this.data=new Uint8Array(e*e),this.reservedBit=new Uint8Array(e*e)}n.prototype.set=function(e,t,n,r){let i=e*this.size+t;this.data[i]=n,r&&(this.reservedBit[i]=!0)},n.prototype.get=function(e,t){return this.data[e*this.size+t]},n.prototype.xor=function(e,t,n){this.data[e*this.size+t]^=n},n.prototype.isReserved=function(e,t){return this.reservedBit[e*this.size+t]},t.exports=n})),m=o((e=>{var t=u().getSymbolSize;e.getRowColCoords=function(e){if(e===1)return[];let n=Math.floor(e/7)+2,r=t(e),i=r===145?26:Math.ceil((r-13)/(2*n-2))*2,a=[r-7];for(let e=1;e<n-1;e++)a[e]=a[e-1]-i;return a.push(6),a.reverse()},e.getPositions=function(t){let n=[],r=e.getRowColCoords(t),i=r.length;for(let e=0;e<i;e++)for(let t=0;t<i;t++)e===0&&t===0||e===0&&t===i-1||e===i-1&&t===0||n.push([r[e],r[t]]);return n}})),h=o((e=>{var t=u().getSymbolSize,n=7;e.getPositions=function(e){let r=t(e);return[[0,0],[r-n,0],[0,r-n]]}})),g=o((e=>{e.Patterns={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7};var t={N1:3,N2:3,N3:40,N4:10};e.isValid=function(e){return e!=null&&e!==``&&!isNaN(e)&&e>=0&&e<=7},e.from=function(t){return e.isValid(t)?parseInt(t,10):void 0},e.getPenaltyN1=function(e){let n=e.size,r=0,i=0,a=0,o=null,s=null;for(let c=0;c<n;c++){i=a=0,o=s=null;for(let l=0;l<n;l++){let n=e.get(c,l);n===o?i++:(i>=5&&(r+=t.N1+(i-5)),o=n,i=1),(n=e.get(l,c))===s?a++:(a>=5&&(r+=t.N1+(a-5)),s=n,a=1)}i>=5&&(r+=t.N1+(i-5)),a>=5&&(r+=t.N1+(a-5))}return r},e.getPenaltyN2=function(e){let n=e.size,r=0;for(let t=0;t<n-1;t++)for(let i=0;i<n-1;i++){let n=e.get(t,i)+e.get(t,i+1)+e.get(t+1,i)+e.get(t+1,i+1);(n===4||n===0)&&r++}return r*t.N2},e.getPenaltyN3=function(e){let n=e.size,r=0,i=0,a=0;for(let t=0;t<n;t++){i=a=0;for(let o=0;o<n;o++)i=i<<1&2047|e.get(t,o),o>=10&&(i===1488||i===93)&&r++,a=a<<1&2047|e.get(o,t),o>=10&&(a===1488||a===93)&&r++}return r*t.N3},e.getPenaltyN4=function(e){let n=0,r=e.data.length;for(let t=0;t<r;t++)n+=e.data[t];return Math.abs(Math.ceil(n*100/r/5)-10)*t.N4};function n(t,n,r){switch(t){case e.Patterns.PATTERN000:return(n+r)%2==0;case e.Patterns.PATTERN001:return n%2==0;case e.Patterns.PATTERN010:return r%3==0;case e.Patterns.PATTERN011:return(n+r)%3==0;case e.Patterns.PATTERN100:return(Math.floor(n/2)+Math.floor(r/3))%2==0;case e.Patterns.PATTERN101:return n*r%2+n*r%3==0;case e.Patterns.PATTERN110:return(n*r%2+n*r%3)%2==0;case e.Patterns.PATTERN111:return(n*r%3+(n+r)%2)%2==0;default:throw Error(`bad maskPattern:`+t)}}e.applyMask=function(e,t){let r=t.size;for(let i=0;i<r;i++)for(let a=0;a<r;a++)t.isReserved(a,i)||t.xor(a,i,n(e,a,i))},e.getBestMask=function(t,n){let r=Object.keys(e.Patterns).length,i=0,a=1/0;for(let o=0;o<r;o++){n(o),e.applyMask(o,t);let r=e.getPenaltyN1(t)+e.getPenaltyN2(t)+e.getPenaltyN3(t)+e.getPenaltyN4(t);e.applyMask(o,t),r<a&&(a=r,i=o)}return i}})),_=o((e=>{var t=d(),n=[1,1,1,1,1,1,1,1,1,1,2,2,1,2,2,4,1,2,4,4,2,4,4,4,2,4,6,5,2,4,6,6,2,5,8,8,4,5,8,8,4,5,8,11,4,8,10,11,4,9,12,16,4,9,16,16,6,10,12,18,6,10,17,16,6,11,16,19,6,13,18,21,7,14,21,25,8,16,20,25,8,17,23,25,9,17,23,34,9,18,25,30,10,20,27,32,12,21,29,35,12,23,34,37,12,25,34,40,13,26,35,42,14,28,38,45,15,29,40,48,16,31,43,51,17,33,45,54,18,35,48,57,19,37,51,60,19,38,53,63,20,40,56,66,21,43,59,70,22,45,62,74,24,47,65,77,25,49,68,81],r=[7,10,13,17,10,16,22,28,15,26,36,44,20,36,52,64,26,48,72,88,36,64,96,112,40,72,108,130,48,88,132,156,60,110,160,192,72,130,192,224,80,150,224,264,96,176,260,308,104,198,288,352,120,216,320,384,132,240,360,432,144,280,408,480,168,308,448,532,180,338,504,588,196,364,546,650,224,416,600,700,224,442,644,750,252,476,690,816,270,504,750,900,300,560,810,960,312,588,870,1050,336,644,952,1110,360,700,1020,1200,390,728,1050,1260,420,784,1140,1350,450,812,1200,1440,480,868,1290,1530,510,924,1350,1620,540,980,1440,1710,570,1036,1530,1800,570,1064,1590,1890,600,1120,1680,1980,630,1204,1770,2100,660,1260,1860,2220,720,1316,1950,2310,750,1372,2040,2430];e.getBlocksCount=function(e,r){switch(r){case t.L:return n[(e-1)*4+0];case t.M:return n[(e-1)*4+1];case t.Q:return n[(e-1)*4+2];case t.H:return n[(e-1)*4+3]}},e.getTotalCodewordsCount=function(e,n){switch(n){case t.L:return r[(e-1)*4+0];case t.M:return r[(e-1)*4+1];case t.Q:return r[(e-1)*4+2];case t.H:return r[(e-1)*4+3]}}})),v=o((e=>{var t=new Uint8Array(512),n=new Uint8Array(256);{let e=1;for(let r=0;r<255;r++)t[r]=e,n[e]=r,(e<<=1)&256&&(e^=285);for(let e=255;e<512;e++)t[e]=t[e-255]}e.log=function(e){if(e<1)throw Error(`log(`+e+`)`);return n[e]},e.exp=function(e){return t[e]},e.mul=function(e,r){return e===0||r===0?0:t[n[e]+n[r]]}})),y=o((e=>{var t=v();e.mul=function(e,n){let r=new Uint8Array(e.length+n.length-1);for(let i=0;i<e.length;i++)for(let a=0;a<n.length;a++)r[i+a]^=t.mul(e[i],n[a]);return r},e.mod=function(e,n){let r=new Uint8Array(e);for(;r.length-n.length>=0;){let e=r[0];for(let i=0;i<n.length;i++)r[i]^=t.mul(n[i],e);let i=0;for(;i<r.length&&r[i]===0;)i++;r=r.slice(i)}return r},e.generateECPolynomial=function(n){let r=new Uint8Array([1]);for(let i=0;i<n;i++)r=e.mul(r,new Uint8Array([1,t.exp(i)]));return r}})),b=o(((e,t)=>{var n=y();function r(e){this.genPoly=void 0,this.degree=e,this.degree&&this.initialize(this.degree)}r.prototype.initialize=function(e){this.degree=e,this.genPoly=n.generateECPolynomial(this.degree)},r.prototype.encode=function(e){if(!this.genPoly)throw Error(`Encoder not initialized`);let t=new Uint8Array(e.length+this.degree);t.set(e);let r=n.mod(t,this.genPoly),i=this.degree-r.length;if(i>0){let e=new Uint8Array(this.degree);return e.set(r,i),e}return r},t.exports=r})),x=o((e=>{e.isValid=function(e){return!isNaN(e)&&e>=1&&e<=40}})),S=o((e=>{var t=`(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+`;t=t.replace(/u/g,`\\u`);var n=`(?:(?![A-Z0-9 $%*+\\-./:]|`+t+`)(?:.|[\r
]))+`;e.KANJI=new RegExp(t,`g`),e.BYTE_KANJI=RegExp(`[^A-Z0-9 $%*+\\-./:]+`,`g`),e.BYTE=new RegExp(n,`g`),e.NUMERIC=RegExp(`[0-9]+`,`g`),e.ALPHANUMERIC=RegExp(`[A-Z $%*+\\-./:]+`,`g`);var r=RegExp(`^`+t+`$`),i=RegExp(`^[0-9]+$`),a=RegExp(`^[A-Z0-9 $%*+\\-./:]+$`);e.testKanji=function(e){return r.test(e)},e.testNumeric=function(e){return i.test(e)},e.testAlphanumeric=function(e){return a.test(e)}})),C=o((e=>{var t=x(),n=S();e.NUMERIC={id:`Numeric`,bit:1,ccBits:[10,12,14]},e.ALPHANUMERIC={id:`Alphanumeric`,bit:2,ccBits:[9,11,13]},e.BYTE={id:`Byte`,bit:4,ccBits:[8,16,16]},e.KANJI={id:`Kanji`,bit:8,ccBits:[8,10,12]},e.MIXED={bit:-1},e.getCharCountIndicator=function(e,n){if(!e.ccBits)throw Error(`Invalid mode: `+e);if(!t.isValid(n))throw Error(`Invalid version: `+n);return n>=1&&n<10?e.ccBits[0]:n<27?e.ccBits[1]:e.ccBits[2]},e.getBestModeForData=function(t){return n.testNumeric(t)?e.NUMERIC:n.testAlphanumeric(t)?e.ALPHANUMERIC:n.testKanji(t)?e.KANJI:e.BYTE},e.toString=function(e){if(e&&e.id)return e.id;throw Error(`Invalid mode`)},e.isValid=function(e){return e&&e.bit&&e.ccBits};function r(t){if(typeof t!=`string`)throw Error(`Param is not a string`);switch(t.toLowerCase()){case`numeric`:return e.NUMERIC;case`alphanumeric`:return e.ALPHANUMERIC;case`kanji`:return e.KANJI;case`byte`:return e.BYTE;default:throw Error(`Unknown mode: `+t)}}e.from=function(t,n){if(e.isValid(t))return t;try{return r(t)}catch{return n}}})),ee=o((e=>{var t=u(),n=_(),r=d(),i=C(),a=x(),o=7973,s=t.getBCHDigit(o);function c(e,t){return i.getCharCountIndicator(e,t)+4}function l(e,t){let n=0;return e.forEach(function(e){let r=c(e.mode,t);n+=r+e.getBitsLength()}),n}e.from=function(e,t){return a.isValid(e)?parseInt(e,10):t},e.getCapacity=function(e,r,o){if(!a.isValid(e))throw Error(`Invalid QR Code version`);o===void 0&&(o=i.BYTE);let s=(t.getSymbolTotalCodewords(e)-n.getTotalCodewordsCount(e,r))*8;if(o===i.MIXED)return s;let l=s-c(o,e);switch(o){case i.NUMERIC:return Math.floor(l/10*3);case i.ALPHANUMERIC:return Math.floor(l/11*2);case i.KANJI:return Math.floor(l/13);case i.BYTE:default:return Math.floor(l/8)}},e.getBestVersionForData=function(t,n){let a,o=r.from(n,r.M);if(Array.isArray(t)){if(t.length>1)return function(t,n){for(let r=1;r<=40;r++)if(l(t,r)<=e.getCapacity(r,n,i.MIXED))return r}(t,o);if(t.length===0)return 1;a=t[0]}else a=t;return function(t,n,r){for(let i=1;i<=40;i++)if(n<=e.getCapacity(i,r,t))return i}(a.mode,a.getLength(),o)},e.getEncodedBits=function(e){if(!a.isValid(e)||e<7)throw Error(`Invalid QR Code version`);let n=e<<12;for(;t.getBCHDigit(n)-s>=0;)n^=o<<t.getBCHDigit(n)-s;return e<<12|n}})),te=o((e=>{var t=u(),n=1335,r=21522,i=t.getBCHDigit(n);e.getEncodedBits=function(e,a){let o=e.bit<<3|a,s=o<<10;for(;t.getBCHDigit(s)-i>=0;)s^=n<<t.getBCHDigit(s)-i;return(o<<10|s)^r}})),w=o(((e,t)=>{var n=C();function r(e){this.mode=n.NUMERIC,this.data=e.toString()}r.getBitsLength=function(e){return 10*Math.floor(e/3)+(e%3?e%3*3+1:0)},r.prototype.getLength=function(){return this.data.length},r.prototype.getBitsLength=function(){return r.getBitsLength(this.data.length)},r.prototype.write=function(e){let t,n,r;for(t=0;t+3<=this.data.length;t+=3)n=this.data.substr(t,3),r=parseInt(n,10),e.put(r,10);let i=this.data.length-t;i>0&&(n=this.data.substr(t),r=parseInt(n,10),e.put(r,i*3+1))},t.exports=r})),T=o(((e,t)=>{var n=C(),r=`0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:`.split(``);function i(e){this.mode=n.ALPHANUMERIC,this.data=e}i.getBitsLength=function(e){return 11*Math.floor(e/2)+e%2*6},i.prototype.getLength=function(){return this.data.length},i.prototype.getBitsLength=function(){return i.getBitsLength(this.data.length)},i.prototype.write=function(e){let t=0;for(;t+2<=this.data.length;t+=2){let n=r.indexOf(this.data[t])*45;n+=r.indexOf(this.data[t+1]),e.put(n,11)}this.data.length%2&&e.put(r.indexOf(this.data[t]),6)},t.exports=i})),E=o(((e,t)=>{var n=C();function r(e){this.mode=n.BYTE,this.data=typeof e==`string`?new TextEncoder().encode(e):new Uint8Array(e)}r.getBitsLength=function(e){return e*8},r.prototype.getLength=function(){return this.data.length},r.prototype.getBitsLength=function(){return r.getBitsLength(this.data.length)},r.prototype.write=function(e){for(let t=0,n=this.data.length;t<n;t++)e.put(this.data[t],8)},t.exports=r})),D=o(((e,t)=>{var n=C(),r=u();function i(e){this.mode=n.KANJI,this.data=e}i.getBitsLength=function(e){return e*13},i.prototype.getLength=function(){return this.data.length},i.prototype.getBitsLength=function(){return i.getBitsLength(this.data.length)},i.prototype.write=function(e){let t=0;for(;t<this.data.length;t++){let n=r.toSJIS(this.data[t]);if(n>=33088&&n<=40956)n-=33088;else if(n>=57408&&n<=60351)n-=49472;else throw Error(`Invalid SJIS character: `+this.data[t]+`
Make sure your charset is UTF-8`);n=(n>>>8&255)*192+(n&255),e.put(n,13)}},t.exports=i})),O=o(((e,t)=>{var n={single_source_shortest_paths:function(e,t,r){var i={},a={};a[t]=0;var o=n.PriorityQueue.make();o.push(t,0);for(var s,c,l,u,d,f,p,m;!o.empty();)for(l in s=o.pop(),c=s.value,u=s.cost,d=e[c]||{})d.hasOwnProperty(l)&&(f=d[l],p=u+f,m=a[l],a[l]===void 0||m>p)&&(a[l]=p,o.push(l,p),i[l]=c);if(r!==void 0&&a[r]===void 0){var h=[`Could not find a path from `,t,` to `,r,`.`].join(``);throw Error(h)}return i},extract_shortest_path_from_predecessor_list:function(e,t){for(var n=[],r=t;r;)n.push(r),e[r],r=e[r];return n.reverse(),n},find_path:function(e,t,r){var i=n.single_source_shortest_paths(e,t,r);return n.extract_shortest_path_from_predecessor_list(i,r)},PriorityQueue:{make:function(e){var t=n.PriorityQueue,r={},i;for(i in e||={},t)t.hasOwnProperty(i)&&(r[i]=t[i]);return r.queue=[],r.sorter=e.sorter||t.default_sorter,r},default_sorter:function(e,t){return e.cost-t.cost},push:function(e,t){var n={value:e,cost:t};this.queue.push(n),this.queue.sort(this.sorter)},pop:function(){return this.queue.shift()},empty:function(){return this.queue.length===0}}};t!==void 0&&(t.exports=n)})),ne=o((e=>{var t=C(),n=w(),r=T(),i=E(),a=D(),o=S(),s=u(),c=O();function l(e){return unescape(encodeURIComponent(e)).length}function d(e,t,n){let r=[],i;for(;(i=e.exec(n))!==null;)r.push({data:i[0],index:i.index,mode:t,length:i[0].length});return r}function f(e){let n=d(o.NUMERIC,t.NUMERIC,e),r=d(o.ALPHANUMERIC,t.ALPHANUMERIC,e),i,a;return s.isKanjiModeEnabled()?(i=d(o.BYTE,t.BYTE,e),a=d(o.KANJI,t.KANJI,e)):(i=d(o.BYTE_KANJI,t.BYTE,e),a=[]),n.concat(r,i,a).sort(function(e,t){return e.index-t.index}).map(function(e){return{data:e.data,mode:e.mode,length:e.length}})}function p(e,o){switch(o){case t.NUMERIC:return n.getBitsLength(e);case t.ALPHANUMERIC:return r.getBitsLength(e);case t.KANJI:return a.getBitsLength(e);case t.BYTE:return i.getBitsLength(e)}}function m(e){let n=[];for(let r=0;r<e.length;r++){let i=e[r];switch(i.mode){case t.NUMERIC:n.push([i,{data:i.data,mode:t.ALPHANUMERIC,length:i.length},{data:i.data,mode:t.BYTE,length:i.length}]);break;case t.ALPHANUMERIC:n.push([i,{data:i.data,mode:t.BYTE,length:i.length}]);break;case t.KANJI:n.push([i,{data:i.data,mode:t.BYTE,length:l(i.data)}]);break;case t.BYTE:n.push([{data:i.data,mode:t.BYTE,length:l(i.data)}])}}return n}function h(e,n){let r={},i={start:{}},a=[`start`];for(let o=0;o<e.length;o++){let s=e[o],c=[];for(let e=0;e<s.length;e++){let l=s[e],u=``+o+e;c.push(u),r[u]={node:l,lastCount:0},i[u]={};for(let e=0;e<a.length;e++){let o=a[e];r[o]&&r[o].node.mode===l.mode?(i[o][u]=p(r[o].lastCount+l.length,l.mode)-p(r[o].lastCount,l.mode),r[o].lastCount+=l.length):(r[o]&&(r[o].lastCount=l.length),i[o][u]=p(l.length,l.mode)+4+t.getCharCountIndicator(l.mode,n))}}a=c}for(let e=0;e<a.length;e++)i[a[e]].end=0;return{map:i,table:r}}function g(e,o){let c,l=t.getBestModeForData(e);if((c=t.from(o,l))!==t.BYTE&&c.bit<l.bit)throw Error(`"`+e+`" cannot be encoded with mode `+t.toString(c)+`.
 Suggested mode is: `+t.toString(l));switch(c===t.KANJI&&!s.isKanjiModeEnabled()&&(c=t.BYTE),c){case t.NUMERIC:return new n(e);case t.ALPHANUMERIC:return new r(e);case t.KANJI:return new a(e);case t.BYTE:return new i(e)}}e.fromArray=function(e){return e.reduce(function(e,t){return typeof t==`string`?e.push(g(t,null)):t.data&&e.push(g(t.data,t.mode)),e},[])},e.fromString=function(t,n){let r=h(m(f(t,s.isKanjiModeEnabled())),n),i=c.find_path(r.map,`start`,`end`),a=[];for(let e=1;e<i.length-1;e++)a.push(r.table[i[e]].node);return e.fromArray(a.reduce(function(e,t){let n=e.length-1>=0?e[e.length-1]:null;return n&&n.mode===t.mode?(e[e.length-1].data+=t.data,e):(e.push(t),e)},[]))},e.rawSplit=function(t){return e.fromArray(f(t,s.isKanjiModeEnabled()))}})),k=o((e=>{var t=u(),n=d(),r=f(),i=p(),a=m(),o=h(),s=g(),c=_(),l=b(),v=ee(),y=te(),x=C(),S=ne();function w(e,t){let n=e.size,r=o.getPositions(t);for(let t=0;t<r.length;t++){let i=r[t][0],a=r[t][1];for(let t=-1;t<=7;t++)if(!(i+t<=-1||n<=i+t))for(let r=-1;r<=7;r++)a+r<=-1||n<=a+r||(t>=0&&t<=6&&(r===0||r===6)||r>=0&&r<=6&&(t===0||t===6)||t>=2&&t<=4&&r>=2&&r<=4?e.set(i+t,a+r,!0,!0):e.set(i+t,a+r,!1,!0))}}function T(e){let t=e.size;for(let n=8;n<t-8;n++){let t=n%2==0;e.set(n,6,t,!0),e.set(6,n,t,!0)}}function E(e,t){let n=a.getPositions(t);for(let t=0;t<n.length;t++){let r=n[t][0],i=n[t][1];for(let t=-2;t<=2;t++)for(let n=-2;n<=2;n++)t===-2||t===2||n===-2||n===2||t===0&&n===0?e.set(r+t,i+n,!0,!0):e.set(r+t,i+n,!1,!0)}}function D(e,t){let n=e.size,r=v.getEncodedBits(t),i,a,o;for(let t=0;t<18;t++)i=Math.floor(t/3),a=t%3+n-8-3,o=(r>>t&1)==1,e.set(i,a,o,!0),e.set(a,i,o,!0)}function O(e,t,n){let r=e.size,i=y.getEncodedBits(t,n),a,o;for(a=0;a<15;a++)o=(i>>a&1)==1,a<6?e.set(a,8,o,!0):a<8?e.set(a+1,8,o,!0):e.set(r-15+a,8,o,!0),a<8?e.set(8,r-a-1,o,!0):a<9?e.set(8,15-a-1+1,o,!0):e.set(8,15-a-1,o,!0);e.set(r-8,8,1,!0)}function k(e,t){let n=e.size,r=-1,i=n-1,a=7,o=0;for(let s=n-1;s>0;s-=2)for(s===6&&s--;;){for(let n=0;n<2;n++)if(!e.isReserved(i,s-n)){let r=!1;o<t.length&&(r=(t[o]>>>a&1)==1),e.set(i,s-n,r),--a===-1&&(o++,a=7)}if((i+=r)<0||n<=i){i-=r,r=-r;break}}}function A(e,n,i){let a=new r;i.forEach(function(t){a.put(t.mode.bit,4),a.put(t.getLength(),x.getCharCountIndicator(t.mode,e)),t.write(a)});let o=(t.getSymbolTotalCodewords(e)-c.getTotalCodewordsCount(e,n))*8;for(a.getLengthInBits()+4<=o&&a.put(0,4);a.getLengthInBits()%8!=0;)a.putBit(0);let s=(o-a.getLengthInBits())/8;for(let e=0;e<s;e++)a.put(e%2?17:236,8);return re(a,e,n)}function re(e,n,r){let i=t.getSymbolTotalCodewords(n),a=i-c.getTotalCodewordsCount(n,r),o=c.getBlocksCount(n,r),s=o-i%o,u=Math.floor(i/o),d=Math.floor(a/o),f=d+1,p=u-d,m=new l(p),h=0,g=Array(o),_=Array(o),v=0,y=new Uint8Array(e.buffer);for(let e=0;e<o;e++){let t=e<s?d:f;g[e]=y.slice(h,h+t),_[e]=m.encode(g[e]),h+=t,v=Math.max(v,t)}let b=new Uint8Array(i),x=0,S,C;for(S=0;S<v;S++)for(C=0;C<o;C++)S<g[C].length&&(b[x++]=g[C][S]);for(S=0;S<p;S++)for(C=0;C<o;C++)b[x++]=_[C][S];return b}function ie(e,n,r,a){let o;if(Array.isArray(e))o=S.fromArray(e);else if(typeof e==`string`){let t=n;if(!t){let n=S.rawSplit(e);t=v.getBestVersionForData(n,r)}o=S.fromString(e,t||40)}else throw Error(`Invalid data`);let c=v.getBestVersionForData(o,r);if(!c)throw Error(`The amount of data is too big to be stored in a QR Code`);if(!n)n=c;else if(n<c)throw Error(`
The chosen QR Code version cannot contain this amount of data.
Minimum version required to store current data is: `+c+`.
`);let l=A(n,r,o),u=new i(t.getSymbolSize(n));return w(u,n),T(u),E(u,n),O(u,r,0),n>=7&&D(u,n),k(u,l),isNaN(a)&&(a=s.getBestMask(u,O.bind(null,u,r))),s.applyMask(a,u),O(u,r,a),{modules:u,version:n,errorCorrectionLevel:r,maskPattern:a,segments:o}}e.create=function(e,r){if(e===void 0||e===``)throw Error(`No input text`);let i=n.M,a,o;return r!==void 0&&(i=n.from(r.errorCorrectionLevel,n.M),a=v.from(r.version),o=s.from(r.maskPattern),r.toSJISFunc&&t.setToSJISFunction(r.toSJISFunc)),ie(e,a,i,o)}})),A=o((e=>{function t(e){if(typeof e==`number`&&(e=e.toString()),typeof e!=`string`)throw Error(`Color should be defined as hex string`);let t=e.slice().replace(`#`,``).split(``);if(t.length<3||t.length===5||t.length>8)throw Error(`Invalid hex color: `+e);(t.length===3||t.length===4)&&(t=Array.prototype.concat.apply([],t.map(function(e){return[e,e]}))),t.length===6&&t.push(`F`,`F`);let n=parseInt(t.join(``),16);return{r:n>>24&255,g:n>>16&255,b:n>>8&255,a:n&255,hex:`#`+t.slice(0,6).join(``)}}e.getOptions=function(e){(e||={}).color||(e.color={});let n=e.margin===void 0||e.margin===null||e.margin<0?4:e.margin,r=e.width&&e.width>=21?e.width:void 0,i=e.scale||4;return{width:r,scale:r?4:i,margin:n,color:{dark:t(e.color.dark||`#000000ff`),light:t(e.color.light||`#ffffffff`)},type:e.type,rendererOpts:e.rendererOpts||{}}},e.getScale=function(e,t){return t.width&&t.width>=e+t.margin*2?t.width/(e+t.margin*2):t.scale},e.getImageWidth=function(t,n){let r=e.getScale(t,n);return Math.floor((t+n.margin*2)*r)},e.qrToImageData=function(t,n,r){let i=n.modules.size,a=n.modules.data,o=e.getScale(i,r),s=Math.floor((i+r.margin*2)*o),c=r.margin*o,l=[r.color.light,r.color.dark];for(let e=0;e<s;e++)for(let n=0;n<s;n++){let u=(e*s+n)*4,d=r.color.light;if(e>=c&&n>=c&&e<s-c&&n<s-c){let t=Math.floor((e-c)/o),r=Math.floor((n-c)/o);d=l[+!!a[t*i+r]]}t[u++]=d.r,t[u++]=d.g,t[u++]=d.b,t[u]=d.a}}})),re=o((e=>{var t=A();e.render=function(e,n,r){let i=r,a=n;i!==void 0||n&&n.getContext||(i=n,n=void 0),n||(a=function(){try{return document.createElement(`canvas`)}catch{throw Error(`You need to specify a canvas element`)}}()),i=t.getOptions(i);let o=t.getImageWidth(e.modules.size,i),s=a.getContext(`2d`),c=s.createImageData(o,o);return t.qrToImageData(c.data,e,i),function(e,t,n){e.clearRect(0,0,t.width,t.height),t.style||={},t.height=n,t.width=n,t.style.height=n+`px`,t.style.width=n+`px`}(s,a,o),s.putImageData(c,0,0),a},e.renderToDataURL=function(t,n,r){let i=r;i!==void 0||n&&n.getContext||(i=n,n=void 0),i||={};let a=e.render(t,n,i),o=i.type||`image/png`,s=i.rendererOpts||{};return a.toDataURL(o,s.quality)}})),ie=o((e=>{var t=A();function n(e,t){let n=e.a/255,r=t+`="`+e.hex+`"`;return n<1?r+` `+t+`-opacity="`+n.toFixed(2).slice(1)+`"`:r}function r(e,t,n){let r=e+t;return n!==void 0&&(r+=` `+n),r}function i(e,t,n){let i=``,a=0,o=!1,s=0;for(let c=0;c<e.length;c++){let l=Math.floor(c%t),u=Math.floor(c/t);!l&&!o&&(o=!0),e[c]?(s++,c>0&&l>0&&e[c-1]||(i+=o?r(`M`,l+n,.5+u+n):r(`m`,a,0),a=0,o=!1),l+1<t&&e[c+1]||(i+=r(`h`,s),s=0)):a++}return i}e.render=function(e,r,a){let o=t.getOptions(r),s=e.modules.size,c=e.modules.data,l=s+o.margin*2,u=o.color.light.a?`<path `+n(o.color.light,`fill`)+` d="M0 0h`+l+`v`+l+`H0z"/>`:``,d=`<path `+n(o.color.dark,`stroke`)+` d="`+i(c,s,o.margin)+`"/>`,f=`viewBox="0 0 `+l+` `+l+`"`,p=`<svg xmlns="http://www.w3.org/2000/svg" `+(o.width?`width="`+o.width+`" height="`+o.width+`" `:``)+f+` shape-rendering="crispEdges">`+u+d+`</svg>
`;return typeof a==`function`&&a(null,p),p}})),ae=c(o((e=>{var t=l(),n=k(),r=re(),i=ie();function a(e,r,i,a,o){let s=[].slice.call(arguments,1),c=s.length,l=typeof s[c-1]==`function`;if(!l&&!t())throw Error(`Callback required as last argument`);if(l){if(c<2)throw Error(`Too few arguments provided`);c===2?(o=i,i=r,r=a=void 0):c===3&&(r.getContext&&o===void 0?(o=a,a=void 0):(o=a,a=i,i=r,r=void 0))}else{if(c<1)throw Error(`Too few arguments provided`);return c===1?(i=r,r=a=void 0):c===2&&!r.getContext&&(a=i,i=r,r=void 0),new Promise(function(t,o){try{t(e(n.create(i,a),r,a))}catch(e){o(e)}})}try{let t=n.create(i,a);o(null,e(t,r,a))}catch(e){o(e)}}e.create=n.create,e.toCanvas=a.bind(null,r.render),e.toDataURL=a.bind(null,r.renderToDataURL),e.toString=a.bind(null,function(e,t,n){return i.render(e,n)})}))(),1),j={capturedAt:`2026-12-19T14:20:32.613Z`,sourcePackage:`@hinkal/common@0.4.2`,chainId:56,networkName:`BNB Chain`,defaultRpcUrl:`https://bsc-rpc.publicnode.com`,tokenApiUrl:`https://wallet-prodv12.hinkal.io/server/get-tokens-for-chain`,snapshotBlockNumber:0x85c6181,snapshotGasPriceWei:`50000000`,contracts:{hinkalAddress:{address:`0x7cb60446d7635C68EDf1c568cac74A1f98c1Cfa4`,bytecodeBytes:22454},hinkalHelperAddress:{address:`0x22EC8949E47795E01A8e42D60f7681075071fD95`,bytecodeBytes:14428},depositOnChainUtxosExternalActionAddress:{address:`0x5c678009c53b154dE1baE9a0b6daE5eB9cE902B0`,bytecodeBytes:5626},hinkalWrapperAddress:{address:`0x0fAb8C78cC588D2dc2B96971685747FC980c08fb`,bytecodeBytes:5611},emporiumAddress:{address:`0x0AEcD18E04FB5263155476059fDcAA41a8efF0F9`,bytecodeBytes:2227},emporiumAdminAddress:{address:`0xD4081DEc94633b863DCAe04ecd63D4cEcA708Ce7`,bytecodeBytes:1690},hinkalWalletAddress:{address:`0xb34e79F356aBd059DF1B1ef0A136Db65f6659e49`,bytecodeBytes:3589},lifiExternalActionInstanceAddress:{address:`0x93A4b8A37B0282e01340f827b92854B1cf956E29`,bytecodeBytes:6607},timelockAddress:{address:`0x65C649917Df3359FbADdf262adb8Aa8e486897c0`,bytecodeBytes:8260},receiveVaultFactoryAddress:{address:`0xB2445b1f2fB462F4cF4EAdb90584ce19DBB0acfd`,bytecodeBytes:708}},poseidon2:{address:`0xA7405f60b443FA6083ECd54d6af59B9d89E349de`,bytecodeBytes:9743},poseidon4:{address:`0x894AaD927d215ABF3F482F7c1CB51c2B38bfAAe0`,bytecodeBytes:16276},tokenCount:51,tokens:[{chainId:56,symbol:`BNB`,name:`BNB`,address:`0x0000000000000000000000000000000000000000`,decimals:18,wrappedAddress:`0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c`,allowanceStorageOffset:null,balanceStorageOffset:null,isVyper:!1},{chainId:56,symbol:`WBNB`,name:`Wrapped BNB`,address:`0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c`,decimals:18,wrappedAddress:null,allowanceStorageOffset:4,balanceStorageOffset:3,isVyper:!1},{chainId:56,symbol:`USDC`,name:`USD Coin`,address:`0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`USDT`,name:`Tether USD`,address:`0x55d398326f99059fF775485246999027B3197955`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`WETH`,name:`Ethereum Token`,address:`0x2170Ed0880ac9A755fd29B2688956BD959F933F8`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`DAI`,name:`Dai Stablecoin`,address:`0x1AF3F329e8BE154074D8769D1FFa4eE058B1DBc3`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`BTCB`,name:`BTCB Token`,address:`0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`AAVE`,name:`Aave Token`,address:`0xfb6115445Bff7b52FeB98650C87f44907E58f802`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`FDUSD`,name:`First Digital USD`,address:`0xc5f0f7b66764F6ec8C8Dff7BA683102295E16409`,decimals:18,wrappedAddress:null,allowanceStorageOffset:52,balanceStorageOffset:51,isVyper:!1},{chainId:56,symbol:`SHIB`,name:`SHIBA INU`,address:`0x2859e4544C4bB03966803b044A93563Bd2D0DD4D`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`Cake`,name:`PancakeSwap Token`,address:`0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`LINK`,name:`ChainLink Token`,address:`0xF8A0BF9cF54Bb92F17374d9e9A321E6a111a51bD`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`UNI`,name:`Uniswap`,address:`0xBf5140A22578168FD562DCcF235E5D43A02ce9B1`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`DOT`,name:`Polkadot Token`,address:`0x7083609fCE4d1d8Dc0C979AAb8c869Ea2C873402`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`ADA`,name:`Cardano Token`,address:`0x3EE2200Efb3400fAbB9AacF31297cBdD1d435D47`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`XRP`,name:`XRP Token`,address:`0x1D2F0da169ceB9fC7B3144628dB156f3F6c60dBE`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`DOGE`,name:`Dogecoin`,address:`0xbA2aE424d960c26247Dd6c32edC70B295c744C43`,decimals:8,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`LTC`,name:`Litecoin Token`,address:`0x4338665CBB7B2485A8855A139b75D5e34AB0DB94`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`BCH`,name:`Bitcoin Cash Token`,address:`0x8fF795a6F4D97E7887C79beA79aba5cc76444aDf`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`FIL`,name:`Filecoin`,address:`0x0D8Ce2A99Bb6e3B7Db580eD848240e4a0F9aE153`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`ATOM`,name:`Cosmos Token`,address:`0x0Eb3a705fc54725037CC9e008bDede697f62F335`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`SOL`,name:`SOLANA`,address:`0x570A5D26f7765Ecb712C0924E4De545B89fD43dF`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`TRX`,name:`TRON`,address:`0xCE7de646e7208a4Ef112cb6ed5038FA6cC6b12e3`,decimals:6,wrappedAddress:null,allowanceStorageOffset:1,balanceStorageOffset:0,isVyper:!1},{chainId:56,symbol:`FLOKI`,name:`FLOKI`,address:`0xfb5b838b6cfeedc2873ab27866079ac55363d37e`,decimals:9,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`VET`,name:`VeChain`,address:`0x6FDcdfef7c496407cCb0cEC90f9C5Aaa1Cc8D888`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`GMT`,name:`Green Metaverse Token`,address:`0x3019BF2a2eF8040C242C9a4c5c4BD4C81678b2A1`,decimals:8,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`BUSD`,name:`BUSD Token`,address:`0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`ZEC`,name:`Zcash Token`,address:`0x1Ba42e5193dfA8B03D15dd1B86a3113bbBEF8Eeb`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`ONE`,name:`Harmony ONE`,address:`0x03fF0ff224f904be3118461335064bB48Df47938`,decimals:18,wrappedAddress:null,allowanceStorageOffset:1,balanceStorageOffset:0,isVyper:!1},{chainId:56,symbol:`COMP`,name:`Compound Coin`,address:`0x52CE071Bd9b1C4B00A0b92D298c512478CaD67e8`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`SUSHI`,name:`SushiToken`,address:`0x947950BcC74888a40Ffa2593C5798F11Fc9124C4`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`BAT`,name:`Basic Attention Token`,address:`0x101d82428437127bF1608F699CD651e6Abf9766E`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`BAND`,name:`Band Protocol Token`,address:`0xAD6cAEb32CD2c308980a548bD0Bc5AA4306c6c18`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`SXP`,name:`Swipe`,address:`0x47BEAd2563dCBf3bF2c9407fEa4dC236fAbA485A`,decimals:18,wrappedAddress:null,allowanceStorageOffset:3,balanceStorageOffset:2,isVyper:!1},{chainId:56,symbol:`YFI`,name:`yearn.finance`,address:`0x88f1A5ae2A3BF98AEAF342D26B30a79438c9142e`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`TWT`,name:`Trust Wallet`,address:`0x4B0F1812e5Df2A09796481Ff14017e6005508003`,decimals:18,wrappedAddress:null,allowanceStorageOffset:1,balanceStorageOffset:0,isVyper:!1},{chainId:56,symbol:`EURA`,name:`EURA (previously agEUR)`,address:`0x12f31B73D812C6Bb0d735a218c086d44D5fe5f89`,decimals:18,wrappedAddress:null,allowanceStorageOffset:52,balanceStorageOffset:51,isVyper:!1},{chainId:56,symbol:`axlUSDC`,name:`Axelar Wrapped USDC`,address:`0x4268B8F0B87b6Eae5d897996E6b845ddbD99Adf3`,decimals:6,wrappedAddress:null,allowanceStorageOffset:1,balanceStorageOffset:0,isVyper:!1},{chainId:56,symbol:`WBTC`,name:`Wrapped BTC`,address:`0x0555E30da8f98308EdB960aa94C0Db47230d2B9c`,decimals:8,wrappedAddress:null,allowanceStorageOffset:6,balanceStorageOffset:5,isVyper:!1},{chainId:56,symbol:`EGLD`,name:`Elrond`,address:`0xbF7c81FFF98BbE61B40Ed186e4AfD6DDd01337fe`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`SFP`,name:`SafePal Token`,address:`0xD41FDb03Ba84762dD66a0af1a6C8540FF1ba5dfb`,decimals:18,wrappedAddress:null,allowanceStorageOffset:1,balanceStorageOffset:0,isVyper:!1},{chainId:56,symbol:`CTK`,name:`CertiK Token`,address:`0xA8c2B8eec3d368C0253ad3dae65a5F2BBB89c929`,decimals:6,wrappedAddress:null,allowanceStorageOffset:4,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`SNX`,name:`Synthetix Network Token`,address:`0x9Ac983826058b8a9C7Aa1C9171441191232E8404`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`TUSD`,name:`TrueUSD`,address:`0x40af3827F39D0EAcBF4A168f8D4ee67c121D11c9`,decimals:18,wrappedAddress:null,allowanceStorageOffset:6,balanceStorageOffset:5,isVyper:!1},{chainId:56,symbol:`ZIL`,name:`Zilliqa`,address:`0xb86AbCb37C3A4B64f74f59301AFF131a1BEcC787`,decimals:12,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`AXS`,name:`Axie Infinity Shard`,address:`0x715D400F88C167884bbCc41C5FeA407ed4D2f8A0`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`BTT`,name:`BitTorrent`,address:`0x352Cb5E19b12FC216548a2677bD0fce83BaE434B`,decimals:18,wrappedAddress:null,allowanceStorageOffset:1,balanceStorageOffset:0,isVyper:!1},{chainId:56,symbol:`MATIC`,name:`Matic Token`,address:`0xCC42724C6683B7E57334c4E856f4c9965ED682bD`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`INJ`,name:`Injective Protocol`,address:`0xa2B726B1145A4773F68593CF171187d8EBe4d495`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`AVAX`,name:`Avalanche`,address:`0x1CE0c2827e2eF14D5C4f29a091d735A204794041`,decimals:18,wrappedAddress:null,allowanceStorageOffset:2,balanceStorageOffset:1,isVyper:!1},{chainId:56,symbol:`mUSD`,name:`MetaMask USD`,address:`0xacA92E438df0B2401fF60dA7E4337B687a2435DA`,decimals:6,wrappedAddress:null,allowanceStorageOffset:`0xcbbe23efb65c1eaba394256c463812c20abdb5376e247eba1d0e1e92054da100`,balanceStorageOffset:`0xee2f6fc7e2e5879b17985791e0d12536cba689bda43c77b8911497248f4af102`,isVyper:!1}]},oe=[`https://bsc-dataseed.binance.org`,`https://bsc-rpc.publicnode.com`],se=j.tokenApiUrl,ce={getRootHash:`0x80759f1f`,m_index:`0xf46732c7`,hinkalHelper:`0x9671084a`,poseidon2:`0xca5ee4b2`,poseidon4:`0xa81a2688`,owner:`0x8da5cb5b`,getRelayStore:`0x4685a705`,MAX_LEAVES_PD:`0xf24e6538`,calculateRelayFee:`0x43b3b98b`,vaultVersionCount:`0x6cb0318f`,balanceOf:`0x70a08231`},M={hinkalAddress:`Hinkal Pool`,hinkalHelperAddress:`HinkalHelper`,depositOnChainUtxosExternalActionAddress:`DepositOnChainUTXOs`,hinkalWrapperAddress:`HinkalWrapper`,emporiumAddress:`Emporium`,emporiumAdminAddress:`EmporiumAdmin`,hinkalWalletAddress:`HinkalWallet`,lifiExternalActionInstanceAddress:`LiFi ExternalAction`,timelockAddress:`Timelock (Owner)`,receiveVaultFactoryAddress:`ReceiveVaultFactory`},N=[{symbol:`BNB`,address:`0x0000000000000000000000000000000000000000`,decimals:18},{symbol:`USDT`,address:`0x55d398326f99059fF775485246999027B3197955`,decimals:18},{symbol:`USDC`,address:`0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d`,decimals:18},{symbol:`WBNB`,address:`0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c`,decimals:18}];function le(){let e=Object.entries(j.contracts).map(([e,t])=>({key:e,label:M[e]??e,address:t.address,bytecodeBytes:t.bytecodeBytes,verifiedLive:!1}));return{chainId:j.chainId,networkName:j.networkName,sourcePackage:j.sourcePackage,capturedAt:j.capturedAt,tokenApiUrl:j.tokenApiUrl,contracts:e,tokens:j.tokens}}async function P(e,t=[],n=oe,r=7e3){let i=Error(`All RPC endpoints failed for ${e}`);for(let a of n)for(let n=0;n<2;n++){let n=new AbortController,o=setTimeout(()=>n.abort(),r);try{let r=await fetch(a,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({jsonrpc:`2.0`,id:1,method:e,params:t}),signal:n.signal});if(!r.ok)throw Error(`HTTP ${r.status} from ${a}`);let i=await r.json();if(i.error)throw Error(i.error.message??`JSON-RPC error`);if(typeof i.result!=`string`)throw Error(`Unexpected RPC result type for ${e}`);return{rpcUrl:a,result:i.result}}catch(e){i=e}finally{clearTimeout(o)}}throw i instanceof Error?i:Error(String(i))}function ue(e){return e.toLowerCase().replace(/^0x/,``).padStart(64,`0`)}function F(e){return e.toString(16).padStart(64,`0`)}function I(e){let t=e.replace(/^0x/,``);return t.length<64?`0x0000000000000000000000000000000000000000`:`0x`+t.slice(24,64)}function L(e){return!e||e===`0x`?0n:BigInt(e)}function de(e){let t=e.replace(/^0x/,``);if(t.length<128)return[];let n=Number(BigInt(`0x`+t.slice(0,64)))*2,r=Number(BigInt(`0x`+t.slice(n,n+64))),i=[];for(let e=0;e<r;e++){let r=n+64+e*64,a=t.slice(r,r+64);a.length===64&&i.push(`0x`+a.slice(24,64))}return i}function R(e,t=18,n=4){let r=e<0n,i=r?-e:e,a=10n**BigInt(t),o=i/a,s=(i%a).toString().padStart(t,`0`).slice(0,n).replace(/0+$/,``);return`${r?`-`:``}${o.toString()}${s?`.`+s:``}`}async function et(e=7e3){let t=new AbortController,n=setTimeout(()=>t.abort(),e);try{let e=await fetch(se,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({chainId:56}),signal:t.signal});if(!e.ok)throw Error(`Hinkal token API HTTP ${e.status}`);let n=await e.json();if(!Array.isArray(n)||n.length===0)throw Error(`Empty token list`);return{source:`live-hinkal-api`,tokens:n.map(e=>({chainId:Number(e.chainId??56),symbol:String(e.symbol??``),name:String(e.name??``),address:String(e.erc20TokenAddress??``),decimals:Number(e.decimals??18),wrappedAddress:e.wrappedErc20TokenAddress?String(e.wrappedErc20TokenAddress):null,allowanceStorageOffset:e.allowanceStorageOffset==null?null:Number(e.allowanceStorageOffset),balanceStorageOffset:e.balanceStorageOffset==null?null:Number(e.balanceStorageOffset),isVyper:!!e.isVyper}))}}catch{return{source:`snapshot-fallback`,tokens:j.tokens}}finally{clearTimeout(n)}}async function tt(e){let t=e?.rpcs??oe,n={...ce,...e?.selectors},r=e?.timeoutMs??7e3,i=j.contracts,a=i.hinkalAddress.address,o=i.hinkalHelperAddress.address,s=i.receiveVaultFactoryAddress.address,c=et(r);try{let[e,l,u]=await Promise.all([P(`eth_chainId`,[],t,r),P(`eth_blockNumber`,[],t,r),P(`eth_gasPrice`,[],t,r)]),d=parseInt(e.result,16),f=parseInt(l.result,16),p=L(u.result),m=Object.entries(i),h=await Promise.all(m.map(async([n,i])=>{let a=await P(`eth_getCode`,[i.address,`latest`],[e.rpcUrl,...t],r),o=a.result===`0x`?0:(a.result.length-2)/2;return{key:n,label:M[n]??n,address:i.address,bytecodeBytes:o,verifiedLive:o>0}})),g=(n,i)=>P(`eth_call`,[{to:n,data:i},`latest`],[e.rpcUrl,...t],r),[_,v,y,b,x,S,C,ee,te,w]=await Promise.all([g(a,n.getRootHash),g(a,n.m_index),g(a,n.owner),g(a,n.poseidon2),g(a,n.poseidon4),g(o,n.getRelayStore),g(o,n.MAX_LEAVES_PD),g(o,n.calculateRelayFee+F(1000n*10n**18n)+F(5n*10n**17n)+F(30n)),g(s,n.vaultVersionCount),P(`eth_getBalance`,[a,`latest`],[e.rpcUrl,...t],r)]),T=I(b.result),E=I(x.result),[D,O,...ne]=await Promise.all([P(`eth_getCode`,[T,`latest`],[e.rpcUrl,...t],r),P(`eth_getCode`,[E,`latest`],[e.rpcUrl,...t],r),...N.slice(1).map(e=>g(e.address,n.balanceOf+ue(a)))]),k=[{symbol:`BNB`,address:N[0].address,balance:R(L(w.result),18,6)},...N.slice(1).map((e,t)=>({symbol:e.symbol,address:e.address,balance:R(L(ne[t].result),e.decimals,6)}))],A=await c;return{source:`live-bsc-rpc`,rpcUrl:e.rpcUrl,fetchedAt:new Date().toISOString(),chainId:d,blockNumber:f,gasPriceWei:p.toString(),gasPriceGwei:R(p,9,4),rootHash:_.result,mIndex:L(v.result).toString(),owner:I(y.result),hinkalHelperAddress:o,poseidon2:{address:T,bytecodeBytes:D.result===`0x`?0:(D.result.length-2)/2},poseidon4:{address:E,bytecodeBytes:O.result===`0x`?0:(O.result.length-2)/2},relayStore:de(S.result),maxLeavesPd:Number(L(C.result)),sampleRelayFee1000Units:R(L(ee.result),18,4),vaultVersionCount:Number(L(te.result)),poolBalances:k,contracts:h,tokenSource:A.source,tokens:A.tokens,snapshotPackage:j.sourcePackage,snapshotCapturedAt:j.capturedAt}}catch{let e=await c;return{source:`snapshot-fallback`,rpcUrl:j.defaultRpcUrl,fetchedAt:new Date().toISOString(),chainId:j.chainId,blockNumber:j.snapshotBlockNumber,gasPriceWei:j.snapshotGasPriceWei,gasPriceGwei:R(BigInt(j.snapshotGasPriceWei),9,4),rootHash:`unavailable (offline fallback)`,mIndex:`unavailable (offline fallback)`,owner:i.timelockAddress.address,hinkalHelperAddress:o,poseidon2:j.poseidon2,poseidon4:j.poseidon4,relayStore:[],maxLeavesPd:100,sampleRelayFee1000Units:`3.4985`,vaultVersionCount:1,poolBalances:[],contracts:Object.entries(i).map(([e,t])=>({key:e,label:M[e]??e,address:t.address,bytecodeBytes:t.bytecodeBytes,verifiedLive:!1})),tokenSource:e.source,tokens:e.tokens,snapshotPackage:j.sourcePackage,snapshotCapturedAt:j.capturedAt}}}var nt=`0x7cb60446d7635C68EDf1c568cac74A1f98c1Cfa4`;function rt(e){return`0x`+Array.from(e,e=>e.toString(16).padStart(2,`0`)).join(``)}function z(){let e=new Uint8Array(32);return globalThis.crypto.getRandomValues(e),rt(e)}async function B(e){let t=new TextEncoder().encode(e),n=await globalThis.crypto.subtle.digest(`SHA-256`,t);return rt(new Uint8Array(n))}function V(e,t){let n=String(e).trim();if(!/^\d+(\.\d+)?$/.test(n))throw Error(`Invalid numeric amount: ${n}`);let[r,i=``]=n.split(`.`);if(i.length>t)throw Error(`Amount exceeds ${t} decimals: ${n}`);return BigInt(r)*10n**BigInt(t)+BigInt(i.padEnd(t,`0`)||`0`)}function H(e,t){let n=e<0n,r=n?-e:e,i=10n**BigInt(t),a=r/i,o=(r%i).toString().padStart(t,`0`).replace(/0+$/,``);return`${n?`-`:``}${a.toString()}${o?`.`+o:``}`}function it(e){let t=Math.max(1,e),n=[{field:`Sender Treasury Wallet Link`,publicOnBscScan:!0,shieldedViaHinkal:!1,weight:25,note:`Public ERC-20 transfer exposes payroll source wallet directly on BscScan.`},{field:`Recipient Payout Addresses`,publicOnBscScan:!0,shieldedViaHinkal:!1,weight:20,note:`Shielded UTXO commitments replace plaintext recipient EOA logs.`},{field:`Exact Salary / Invoice Amount`,publicOnBscScan:!0,shieldedViaHinkal:!1,weight:20,note:`Encrypted note output hides per-recipient amount from external observers.`},{field:`Batch Payout Graph Clustering`,publicOnBscScan:!0,shieldedViaHinkal:!1,weight:t>=3?20:t===2?15:10,note:`${t} payouts share one public pool root without linking source to payees.`},{field:`Pool Deposit / Relay Timing`,publicOnBscScan:!0,shieldedViaHinkal:!0,weight:10,note:`Block timestamp and relayer settlement tx remain publicly observable on BSC.`},{field:`Gas Payer EOA Exposure`,publicOnBscScan:!0,shieldedViaHinkal:!1,weight:5,note:`Relayer pays BSC gas, avoiding treasury BNB funding graph leaks.`}],r=n.reduce((e,t)=>e+t.weight,0),i=n.filter(e=>e.publicOnBscScan).reduce((e,t)=>e+t.weight,0),a=n.filter(e=>e.shieldedViaHinkal).reduce((e,t)=>e+t.weight,0),o=Math.round(i/r*100),s=Math.round(a/r*100);return{methodology:`heuristic-field-exposure`,publicExposureScore:o,shieldedExposureScore:s,reductionPct:o>0?Math.round((o-s)/o*100):0,fields:n}}async function at(e){let{tokenSymbol:t,tokenAddress:n,decimals:r,treasuryInputUnits:i,recipients:a,flatFeeUnits:o=`0.5`,variableRateBps:s=30,batchLabel:c=`payroll-run`}=e;if(!a.length)throw Error(`At least one payroll recipient is required`);if(a.length+1>100)throw Error(`Note count exceeds HinkalHelper.MAX_LEAVES_PD (100)`);let l=V(i,r),u=V(o,r),d=a.map(e=>{let t=V(e.amountUnits,r);if(t<=0n)throw Error(`Recipient ${e.label} amount must be > 0`);return t}),f=d.reduce((e,t)=>e+t,0n),p=function(e,t,n){return e<=t?e:t+(e-t)*n/10000n}(f,u,BigInt(s)),m=l-f-p;if(m<0n)throw Error(`Insufficient shielded input: need ${H(f+p,r)} ${t} (including relay fee), have ${H(l,r)}`);let h=await B(`SHADEDESK_BATCH:${c}:${Date.now()}:${z()}`),g=[];for(let e=0;e<a.length;e++){let t=a[e],i=d[e],o=z(),s=await B(`NOTE:56:${n}:${i}:${t.stealthAlias}:${o}`),c=await B(`NULLIFIER:${h}:${e}:${o}`),l=(await B(`ENC:${s}:${t.label}`)).slice(0,26)+`…`;g.push({index:e,kind:`recipient`,label:t.label,stealthAlias:t.stealthAlias,amountAtomic:i.toString(),amountFormatted:H(i,r),blindingSalt:o,noteCommitment:s,nullifierHash:c,encryptedMemoPreview:l})}if(m>0n){let e=z(),t=await B(`CHANGE:56:${n}:${m}:${h}:${e}`),i=await B(`NULLIFIER:${h}:change:${e}`);g.push({index:g.length,kind:`change`,label:`Treasury Change Note`,stealthAlias:`treasury-self-stealth`,amountAtomic:m.toString(),amountFormatted:H(m,r),blindingSalt:e,noteCommitment:t,nullifierHash:i,encryptedMemoPreview:(await B(`ENC:${t}`)).slice(0,26)+`…`})}let _=h;for(let e of g)_=await B(`${_}:${e.index}:${e.amountAtomic}:${e.noteCommitment}:${e.nullifierHash}`);let v=l===g.reduce((e,t)=>e+BigInt(t.amountAtomic),0n)+p;return{batchId:h,chainId:56,tokenSymbol:t,tokenAddress:n,decimals:r,inputBalanceAtomic:l.toString(),totalPayoutAtomic:f.toString(),relayFeeAtomic:p.toString(),changeAtomic:m.toString(),conservationOk:v,noteCount:g.length,maxLeavesPdLimit:100,notes:g,batchRoot:_,exposureMetrics:it(a.length)}}async function ot(e){let{tokenSymbol:t,tokenAddress:n,decimals:r,amountUnits:i,maxRelayerFeeBps:a=50,merchantLabel:o,memoTag:s=`order`,ttlMinutes:c=60}=e,l=V(i,r);if(l<=0n)throw Error(`Invoice amount must be > 0`);if(a<0||a>500)throw Error(`Relayer fee cap must be between 0 and 500 bps`);let u=l*BigInt(a)/10000n,d=z(),f=await B(`INV:56:${o}:${l}:${d}`),p=await B(`INV_NOTE:${f}:${n}:${l}:${d}`),m=await B(`STEALTH_RECEIPT:${f}:${s}:${d}`),h=new Date(Date.now()+c*6e4).toISOString(),g=`shadedesk://pay?chain=56&pool=${nt}&token=${n}&symbol=${encodeURIComponent(t)}&amount=${l.toString()}&maxFee=${u.toString()}&inv=${f.slice(0,18)}&comm=${p.slice(0,18)}&receipt=${m.slice(0,18)}&exp=${encodeURIComponent(h)}`;return{version:`shadedesk-invoice-v1`,invoiceId:f,chainId:56,hinkalPool:nt,tokenSymbol:t,tokenAddress:n,decimals:r,netAmountAtomic:l.toString(),netAmountFormatted:H(l,r),maxRelayerFeeAtomic:u.toString(),maxRelayerFeeFormatted:H(u,r),encryptedNoteCommitment:p,stealthReceiptHash:m,expiresAtIso:h,memoTag:s,uri:g}}var st=[`invoiceId`,`chainId`,`tokenSymbol`,`amount`,`relayerFee`,`recipientStealth`,`timestamp`,`memo`,`auditorLabel`];function U(e){let t=``;for(let n=0;n<e.length;n++)t+=String.fromCharCode(e[n]);return btoa(t).replace(/\+/g,`-`).replace(/\//g,`_`).replace(/=+$/,``)}function W(e){let t=e.replace(/-/g,`+`).replace(/_/g,`/`),n=t+`=`.repeat((4-t.length%4)%4),r=atob(n),i=new Uint8Array(new ArrayBuffer(r.length));for(let e=0;e<r.length;e++)i[e]=r.charCodeAt(e);return i}function G(e){if(typeof e!=`object`||!e)return JSON.stringify(e);if(Array.isArray(e))return`[`+e.map(e=>G(e)).join(`,`)+`]`;let t=e;return`{`+Object.keys(t).sort().map(e=>JSON.stringify(e)+`:`+G(t[e])).join(`,`)+`}`}async function ct(e){let t=G({algorithm:e.algorithm,ciphertextBase64Url:e.ciphertextBase64Url,disclosedFields:[...e.disclosedFields].sort(),ivBase64Url:e.ivBase64Url,version:e.version}),n=await globalThis.crypto.subtle.digest(`SHA-256`,new TextEncoder().encode(t));return function(e){return`0x`+Array.from(e,e=>e.toString(16).padStart(2,`0`)).join(``)}(new Uint8Array(n))}async function lt(){let e=await globalThis.crypto.subtle.generateKey({name:`AES-GCM`,length:256},!0,[`encrypt`,`decrypt`]);return`sdk1:${U(new Uint8Array(await globalThis.crypto.subtle.exportKey(`raw`,e)))}`}async function ut(e){if(!e.startsWith(`sdk1:`))throw Error(`Invalid viewing key prefix (expected sdk1:)`);let t=W(e.slice(5));if(t.byteLength!==32)throw Error(`Invalid viewing key length: expected 32 bytes, got ${t.byteLength}`);return globalThis.crypto.subtle.importKey(`raw`,t,{name:`AES-GCM`},!1,[`encrypt`,`decrypt`])}async function dt(e,t,n){if(!t.length)throw Error(`Select at least one field to disclose`);let r=Array.from(new Set(t)).sort(),i={};for(let t of r)i[t]=e[t];let a=n??await lt(),o=await ut(a),s=new Uint8Array(12);globalThis.crypto.getRandomValues(s);let c=new TextEncoder().encode(G(i)),l=await globalThis.crypto.subtle.encrypt({name:`AES-GCM`,iv:s,tagLength:128},o,c),u=U(s),d=U(new Uint8Array(l));return{viewingKey:a,pkg:{version:`shadedesk-vk-v1`,algorithm:`AES-256-GCM`,ivBase64Url:u,ciphertextBase64Url:d,disclosedFields:r,sha256Commitment:await ct({version:`shadedesk-vk-v1`,algorithm:`AES-256-GCM`,ivBase64Url:u,ciphertextBase64Url:d,disclosedFields:r}),createdAt:new Date().toISOString()}}}async function en(e,t,n){if(e.version!==`shadedesk-vk-v1`||e.algorithm!==`AES-256-GCM`)return{valid:!1,commitmentMatch:!1,computedCommitment:`0x`,error:`Unsupported disclosure package version or cipher`};let r=await ct({version:e.version,algorithm:e.algorithm,ivBase64Url:e.ivBase64Url,ciphertextBase64Url:e.ciphertextBase64Url,disclosedFields:e.disclosedFields}),i=n??e.sha256Commitment;if(r.toLowerCase()!==i.toLowerCase())return{valid:!1,commitmentMatch:!1,computedCommitment:r,error:`SHA-256 commitment mismatch: package metadata or ciphertext was tampered`};try{let n=await ut(t),i=W(e.ivBase64Url),a=W(e.ciphertextBase64Url),o=await globalThis.crypto.subtle.decrypt({name:`AES-GCM`,iv:i,tagLength:128},n,a);return{valid:!0,commitmentMatch:!0,computedCommitment:r,decryptedPayload:JSON.parse(new TextDecoder().decode(o))}}catch(e){return{valid:!1,commitmentMatch:!0,computedCommitment:r,error:`AES-256-GCM authentication failed: ${e instanceof Error?e.message:String(e)}`}}}var K=[{name:`get_all_balances`,category:`balances`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Public & shielded balances across chains`},{name:`get_balances`,category:`balances`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Shielded balances on one chain`},{name:`get_public_balances`,category:`balances`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`On-chain public wallet balances`},{name:`get_stuck_balances`,category:`balances`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Incomplete private send payouts`},{name:`deposit`,category:`shielded_transfer`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Shield public tokens into private balance`},{name:`withdraw`,category:`shielded_transfer`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Unshield private balance to public address`},{name:`deposit_for_other`,category:`shielded_transfer`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Shield into another Hinkal user balance`},{name:`private_transfer`,category:`shielded_transfer`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Shielded-to-shielded transfer with zero trace`},{name:`private_send`,category:`shielded_transfer`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Unlinkable payout to public address(es)`},{name:`private_swap`,category:`shielded_transfer`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Private swap or cross-chain bridge inside pool`},{name:`check_private_send_status`,category:`shielded_transfer`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Poll private_send payout by scheduleId`},{name:`recover_stuck_funds`,category:`shielded_transfer`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Withdraw stuck UTXOs of one token`},{name:`recover_temporary_wallet_funds`,category:`shielded_transfer`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Recover interrupted private swap/bridge funds`},{name:`initiate_x402_request`,category:`x402`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Fetch 402 price quote without paying`},{name:`complete_x402_request`,category:`x402`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Pay quoted x402 API (private by default)`},{name:`recover_x402_temp_wallets`,category:`x402`,privacyPreserving:!0,mutatesFunds:!0,sensitiveSecret:!1,summary:`Sweep stranded x402 temp wallets`},{name:`get_wallet_status`,category:`account`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Wallet setup status & addresses`},{name:`get_wallet_addresses`,category:`account`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Public EVM/Solana/Tron deposit addresses`},{name:`export_wallet_key`,category:`account`,privacyPreserving:!1,mutatesFunds:!1,sensitiveSecret:!0,summary:`Reveal wallet private access key (BLOCKED by default)`},{name:`wallet_send`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!0,sensitiveSecret:!1,summary:`Plain public token transfer (no privacy)`},{name:`wallet_swap`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!0,sensitiveSecret:!1,summary:`Plain public aggregator swap`},{name:`wallet_approve`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!0,sensitiveSecret:!1,summary:`Set ERC-20/TRC-20 allowance`},{name:`wallet_execute`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!0,sensitiveSecret:!1,summary:`Arbitrary contract calldata execution`},{name:`wallet_sign_message`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!1,sensitiveSecret:!1,summary:`Sign arbitrary message`},{name:`wallet_sign_typed_data`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!1,sensitiveSecret:!1,summary:`Sign EIP-712 typed data`},{name:`wallet_solana_execute`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!0,sensitiveSecret:!1,summary:`Sign/broadcast Solana transaction`},{name:`tron_freeze`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!0,sensitiveSecret:!1,summary:`Stake TRX for energy/bandwidth`},{name:`tron_unfreeze`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!0,sensitiveSecret:!1,summary:`Unstake TRX`},{name:`tron_delegate_resource`,category:`public_wallet`,privacyPreserving:!1,mutatesFunds:!0,sensitiveSecret:!1,summary:`Delegate Tron energy/bandwidth`},{name:`list_chains`,category:`info`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Browse Hinkal supported chains`},{name:`list_tokens`,category:`info`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Browse supported tokens per chain`},{name:`ping`,category:`info`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Check Hinkal API health`},{name:`get_contract_addresses`,category:`info`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Deployed Hinkal contract addresses per chain`},{name:`get_enclave_public_key`,category:`info`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Enclave public key for verification`},{name:`get_enclave_attestation`,category:`info`,privacyPreserving:!0,mutatesFunds:!1,sensitiveSecret:!1,summary:`Verify genuine secure enclave attestation`}],tn=new Map(K.map(e=>[e.name,e])),q={allowedChainIds:[56],allowedTokens:[`USDT`,`USDC`,`BNB`,`WBNB`,`FDUSD`,`DAI`],allowedTools:[`get_all_balances`,`get_balances`,`get_public_balances`,`get_stuck_balances`,`deposit`,`private_transfer`,`private_send`,`private_swap`,`check_private_send_status`,`initiate_x402_request`,`complete_x402_request`,`list_chains`,`list_tokens`,`ping`,`get_contract_addresses`,`get_enclave_public_key`,`get_enclave_attestation`,`get_wallet_status`,`get_wallet_addresses`],blockedTools:[`export_wallet_key`,`wallet_execute`,`wallet_approve`,`wallet_sign_message`,`wallet_sign_typed_data`],perTxCap:250,dailyCap:1e3,maxX402Amount:5,requirePrivateSource:!0};function nn(e){let t=[e.amount,e.maxAmount,e.value];for(let e of t){if(typeof e==`number`&&Number.isFinite(e))return e;if(typeof e==`string`&&e.trim()!==``){let t=Number(e);if(Number.isFinite(t))return t}}if(Array.isArray(e.recipients)){let t=0;for(let n of e.recipients)if(n&&typeof n==`object`&&`amount`in n){let e=Number(n.amount);Number.isFinite(e)&&(t+=e)}if(t>0)return t}return 0}function rn(e,t=q,n=[],r=Date.now()){let i=e.params.name,a=e.params.arguments??{},o=tn.get(i),s=r-864e5,c=n.filter(e=>e.tsMs>=s&&e.tsMs<=r).reduce((e,t)=>e+t.amount,0),l=(e,t,n=0)=>({allowed:!1,code:e,reason:t,toolName:i,amountChecked:n,windowSpentBefore:c,windowSpentAfter:c});if(!o)return l(`UNKNOWN_TOOL`,`Tool "${i}" is not in verified @hinkal/mcp@0.0.8 catalog`);if(o.sensitiveSecret)return l(`BLOCKED_SECRET_TOOL`,`Tool "${i}" exposes wallet private access key and is always blocked`);if(t.blockedTools.includes(i))return l(`TOOL_BLOCKED_BY_POLICY`,`Tool "${i}" is explicitly denied by ShadeDesk firewall policy`);if(t.requirePrivateSource&&o.category===`public_wallet`&&o.mutatesFunds)return l(`PUBLIC_ACTION_BLOCKED`,`Public on-chain action "${i}" blocked because requirePrivateSource=true`);if(t.requirePrivateSource&&i===`complete_x402_request`&&a.source===`public`)return l(`PUBLIC_ACTION_BLOCKED`,`complete_x402_request with source="public" blocked; omit source to pay privately`);if(!t.allowedTools.includes(i))return l(`TOOL_BLOCKED_BY_POLICY`,`Tool "${i}" is not in policy allowedTools list`);if(a.chainId!==void 0){let e=Number(a.chainId);if(!t.allowedChainIds.includes(e))return l(`CHAIN_NOT_ALLOWED`,`chainId ${e} is outside allowedChainIds [${t.allowedChainIds.join(`, `)}]`)}let u=a.token??a.symbol??a.fromToken;if(typeof u==`string`&&u.trim()!==``){let e=u.trim().toUpperCase(),n=t.allowedTokens.map(e=>e.toUpperCase());if(!n.includes(e)&&!e.startsWith(`0X`))return l(`TOKEN_NOT_ALLOWED`,`Token "${u}" is not in allowedTokens [${n.join(`, `)}]`)}if(!o.mutatesFunds)return{allowed:!0,code:`ALLOWED`,reason:`Read-only @hinkal/mcp tool "${i}" allowed`,toolName:i,amountChecked:0,windowSpentBefore:c,windowSpentAfter:c};let d=nn(a);return!Number.isFinite(d)||d<=0?l(`INVALID_AMOUNT`,`State-changing tool "${i}" requires a positive numeric amount`,d):i===`complete_x402_request`&&d>t.maxX402Amount?l(`X402_CAP_EXCEEDED`,`x402 payment ${d} exceeds maxX402Amount ${t.maxX402Amount}`,d):d>t.perTxCap?l(`PER_TX_CAP_EXCEEDED`,`Amount ${d} exceeds perTxCap ${t.perTxCap}`,d):c+d>t.dailyCap?l(`DAILY_CAP_EXCEEDED`,`Rolling 24h spend ${c} + ${d} exceeds dailyCap ${t.dailyCap}`,d):{allowed:!0,code:`ALLOWED`,reason:`Shielded tool "${i}" passed policy checks (${d} within ${t.perTxCap}/tx, ${c+d}/${t.dailyCap} 24h)`,toolName:i,amountChecked:d,windowSpentBefore:c,windowSpentAfter:c+d}}function an(e=q){let t=[];return{ledger:t,handleRequest(n,r=Date.now()){let i=rn(n,e,t,r);return i.allowed&&i.amountChecked>0&&t.push({tsMs:r,amount:i.amountChecked,tool:i.toolName}),i.allowed?{verdict:i}:{verdict:i,jsonRpcError:{jsonrpc:`2.0`,id:n.id,error:{code:-32001,message:`ShadeDesk MCP Guard denied: ${i.reason}`,data:i}}}}}}function on(e=q){return JSON.stringify({mcpServers:{"shadedesk-hinkal-bnb":{command:`node`,args:[`./cli/shadedesk.mjs`,`guard-check`,`--chain`,`56`],env:{SHADEDESK_ALLOWED_CHAINS:e.allowedChainIds.join(`,`),SHADEDESK_PER_TX_CAP:String(e.perTxCap),SHADEDESK_DAILY_CAP:String(e.dailyCap),SHADEDESK_X402_CAP:String(e.maxX402Amount),SHADEDESK_REQUIRE_PRIVATE:String(e.requirePrivateSource),UPSTREAM_MCP_CMD:`hinkal-mcp`}}}},null,2)}var J={activeTab:`registry`,telemetry:null,telemetryLoading:!0,tokenFilter:``,payrollToken:`USDT`,treasuryInput:`10000`,flatFee:`0.5`,variableBps:30,payrollRecipientsText:`Core Protocol Dev | dev.hinkal.stealth | 3200
ZK Circuit Auditor | audit.hinkal.stealth | 2400
Design Ops Lead | ops.hinkal.stealth | 1400`,payrollPlan:null,payrollError:``,merchantLabel:`ShadeDesk Cloud Labs`,invoiceToken:`USDT`,invoiceAmount:`250`,invoiceFeeBps:50,invoiceMemo:`inv-bsc-2026-1042`,invoice:null,invoiceQrSvg:``,vkRecord:{invoiceId:`0x7c9e2a418f3b0d55e1a0c98261e4b30f129ab34c`,chainId:56,tokenSymbol:`USDT`,amount:`2400.00`,relayerFee:`7.6985`,recipientStealth:`stealth:bsc:0x2b84e19a…f91c`,timestamp:`2026-12-19T14:20:00Z`,memo:`Q4 Security Audit Milestone #2 (internal)`,auditorLabel:`External Compliance Review`},vkSelectedFields:new Set([`invoiceId`,`chainId`,`tokenSymbol`,`amount`,`timestamp`,`auditorLabel`]),vkString:``,vkPackage:null,vkExpectedCommitment:``,vkInputKey:``,vkVerifyResult:null,vkTampered:!1,guardPolicy:{...q,allowedChainIds:[...q.allowedChainIds],allowedTokens:[...q.allowedTokens],allowedTools:[...q.allowedTools],blockedTools:[...q.blockedTools]},guardHandler:an(q),guardLog:[],mcpToolInput:`private_send`,mcpTokenInput:`USDT`,mcpAmountInput:`120`,mcpChainInput:`56`,mcpSourceInput:`private`,mcpFilter:``,copyFlash:``};function Y(e){return String(e??``).replaceAll(`&`,`&amp;`).replaceAll(`<`,`&lt;`).replaceAll(`>`,`&gt;`).replaceAll(`"`,`&quot;`).replaceAll(`'`,`&#39;`)}function X(e,t=8,n=6){return!e||e.length<=t+n+3?e:`${e.slice(0,t)}…${e.slice(-n)}`}function sn(e){return(J.telemetry?.tokens??le().tokens).find(t=>t.symbol.toUpperCase()===e.toUpperCase())??{symbol:`USDT`,address:`0x55d398326f99059fF775485246999027B3197955`,decimals:18}}function cn(e){return e.split(`
`).map(e=>e.trim()).filter(Boolean).map(e=>{let[t=`Recipient`,n=`alias.stealth`,r=`0`]=e.split(`|`).map(e=>e.trim());return{label:t,stealthAlias:n,amountUnits:Number(r)}})}async function ln(){J.payrollError=``;try{let e=sn(J.payrollToken),t=cn(J.payrollRecipientsText);J.payrollPlan=await at({tokenSymbol:e.symbol,tokenAddress:e.address,decimals:e.decimals,treasuryInputUnits:J.treasuryInput,recipients:t,flatFeeUnits:J.flatFee,variableRateBps:J.variableBps,batchLabel:`web-payroll`})}catch(e){J.payrollError=e instanceof Error?e.message:String(e)}}async function un(){try{let e=sn(J.invoiceToken),t=await ot({tokenSymbol:e.symbol,tokenAddress:e.address,decimals:e.decimals,amountUnits:J.invoiceAmount,maxRelayerFeeBps:J.invoiceFeeBps,merchantLabel:J.merchantLabel,memoTag:J.invoiceMemo,ttlMinutes:60});J.invoice=t,J.invoiceQrSvg=await ae.toString(t.uri,{type:`svg`,margin:1,errorCorrectionLevel:`M`,color:{dark:`#0b0f14`,light:`#ffffff`}})}catch(e){console.error(`Invoice generation failed:`,e)}}async function dn(){let e=Array.from(J.vkSelectedFields);if(!e.length)return;let{viewingKey:t,pkg:n}=await dt(J.vkRecord,e);J.vkString=t,J.vkInputKey=t,J.vkPackage=n,J.vkExpectedCommitment=n.sha256Commitment,J.vkTampered=!1,J.vkVerifyResult=await en(n,t,n.sha256Commitment)}async function er(e=!1){J.vkPackage&&(J.vkTampered=e,J.vkVerifyResult=await en(e?{...J.vkPackage,ciphertextBase64Url:(J.vkPackage.ciphertextBase64Url[0]===`A`?`B`:`A`)+J.vkPackage.ciphertextBase64Url.slice(1)}:J.vkPackage,J.vkInputKey.trim(),J.vkExpectedCommitment.trim()))}function tr(){J.guardHandler=an(J.guardPolicy),J.guardLog=[]}function Z(e,t,n=Date.now()){let r=J.guardHandler.handleRequest({jsonrpc:`2.0`,id:J.guardLog.length+1,method:`tools/call`,params:{name:e,arguments:t}},n);J.guardLog.unshift({tool:e,args:JSON.stringify(t),verdict:r.verdict,jsonRpcError:r.jsonRpcError?JSON.stringify(r.jsonRpcError,null,2):void 0}),J.guardLog=J.guardLog.slice(0,12)}function Q(e,t){navigator.clipboard?.writeText(e).catch(()=>{}),J.copyFlash=t,$(),setTimeout(()=>{J.copyFlash===t&&(J.copyFlash=``,$())},1400)}function nr(){let e=J.telemetry,t=le(),n=e?.contracts??t.contracts,r=e?.tokens??t.tokens,i=J.tokenFilter.trim().toLowerCase(),a=i?r.filter(e=>e.symbol.toLowerCase().includes(i)||e.name.toLowerCase().includes(i)||e.address.toLowerCase().includes(i)):r,o=n.filter(e=>e.verifiedLive).length,s=(e?.poolBalances??[]).filter(e=>e.symbol!==`WBNB`).map(e=>`${e.symbol} ${Number(e.balance).toFixed(2)}`).join(` · `);return`
    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi-label">BNB Chain Block</div>
        <div class="kpi-val">${e?e.blockNumber.toLocaleString():`Syncing…`}</div>
        <div class="kpi-sub">${e?e.source===`live-bsc-rpc`?`Live · ${Y(e.rpcUrl.replace(`https://`,``))}`:`Snapshot fallback`:`Querying BSC 56 RPC`}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">BSC Gas Price</div>
        <div class="kpi-val">${e?`${Y(e.gasPriceGwei)} gwei`:`—`}</div>
        <div class="kpi-sub">Sample relay fee (1000, 30bps): ${Y(e?.sampleRelayFee1000Units??`3.4985`)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Hinkal Contracts</div>
        <div class="kpi-val">${e?`${o}/10`:`10`} <span style="font-size:12px;color:var(--emerald)">verified</span></div>
        <div class="kpi-sub">Poseidon2 ${(e?.poseidon2.bytecodeBytes??9743).toLocaleString()}B · Poseidon4 ${(e?.poseidon4.bytecodeBytes??16276).toLocaleString()}B</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Shielded Tokens (56)</div>
        <div class="kpi-val">${r.length}</div>
        <div class="kpi-sub">${e?.tokenSource===`live-hinkal-api`?`Live Hinkal token API`:`Verified @hinkal/common snapshot`}</div>
      </div>
    </div>

    <div class="pool-bar">
      <div class="pool-chip">
        <div class="pool-chip-k">Live Merkle Root (getRootHash)</div>
        <div class="pool-chip-v" title="${Y(e?.rootHash??``)}">${Y(e?X(e.rootHash,14,8):`Loading…`)}</div>
      </div>
      <div class="pool-chip">
        <div class="pool-chip-k">RelayStore (${e?.relayStore.length??2} Active Relays)</div>
        <div class="pool-chip-v" title="${Y(e?.relayStore.join(`, `)??``)}">${Y(e?.relayStore[0]?X(e.relayStore[0],10,6)+(e.relayStore.length>1?` +${e.relayStore.length-1}`:``):`Loading…`)}</div>
      </div>
      <div class="pool-chip">
        <div class="pool-chip-k">Pool Balances (Live Mainnet)</div>
        <div class="pool-chip-v" title="${Y(s)}">${Y(s||`Loading…`)}</div>
      </div>
      <div class="pool-chip">
        <div class="pool-chip-k">Constraints &amp; Governance</div>
        <div class="pool-chip-v">MAX_LEAVES_PD ${e?.maxLeavesPd??100} · RVF v${e?.vaultVersionCount??1} · Timelock</div>
      </div>
    </div>

    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Official Hinkal Deployments — BNB Chain (56)</h2>
          <span class="pill ${e?.source===`live-bsc-rpc`?`pill-emerald`:`pill-amber`}"><span class="dot"></span>${e?.source===`live-bsc-rpc`?`eth_getCode Live`:`Snapshot Fallback`}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Contract</th>
                <th>Address (BscScan)</th>
                <th class="num">Bytecode</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${n.map(e=>`<tr>
                    <td><strong>${Y(e.label)}</strong></td>
                    <td class="mono"><a href="https://bscscan.com/address/${Y(e.address)}" target="_blank" rel="noreferrer">${Y(X(e.address,10,6))}</a></td>
                    <td class="num">${e.bytecodeBytes.toLocaleString()} B</td>
                    <td><span class="pill ${e.verifiedLive?`pill-emerald`:`pill-amber`}">${e.verifiedLive?`LIVE`:`SNAP`}</span></td>
                  </tr>`).join(``)}
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Supported Shielded Tokens (${a.length}/${r.length})</h2>
          <span class="panel-note">POST /server/get-tokens-for-chain</span>
        </div>
        <div class="mb-8">
          <input id="token-filter" type="text" placeholder="Filter by symbol, name, or 0x address…" value="${Y(J.tokenFilter)}" />
        </div>
        <div class="token-list">
          ${a.map(e=>`<div class="token-row">
                <div style="min-width:0">
                  <strong>${Y(e.symbol)}</strong>
                  <span style="color:var(--text-muted);font-size:11px;margin-left:5px">${Y(e.name)}</span>
                </div>
                <div class="mono" style="font-size:11px;color:var(--text-dim);white-space:nowrap">
                  ${e.address===`0x0000000000000000000000000000000000000000`?`Native`:`<a href="https://bscscan.com/token/${Y(e.address)}" target="_blank" rel="noreferrer">${Y(X(e.address,8,5))}</a>`} · ${e.decimals}d
                </div>
              </div>`).join(``)}
        </div>
        <div class="btn-row mt-8" style="justify-content:space-between">
          <span class="panel-note">Source: ${Y(t.sourcePackage)} · Honest live RPC + verified fallback</span>
          <button class="btn" id="btn-refresh-live">Refresh Live RPC</button>
        </div>
      </section>
    </div>
  `}function rr(){let e=J.payrollPlan,t=J.invoice,n=[`USDT`,`USDC`,`FDUSD`,`DAI`,`WBNB`].map(e=>`<option value="${e}" ${J.payrollToken===e?`selected`:``}>${e}</option>`).join(``),r=[`USDT`,`USDC`,`FDUSD`,`DAI`,`WBNB`].map(e=>`<option value="${e}" ${J.invoiceToken===e?`selected`:``}>${e}</option>`).join(``);return`
    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Shielded UTXO Payroll Splitter (Local Simulation)</h2>
          <span class="pill pill-emerald">${e?.conservationOk?`CONSERVED ✓`:`CHECK INPUT`}</span>
        </div>
        <div class="form-row-3">
          <div>
            <label class="field-lbl" for="pay-token">Token (BSC 56)</label>
            <select id="pay-token">${n}</select>
          </div>
          <div>
            <label class="field-lbl" for="pay-input">Treasury Input</label>
            <input id="pay-input" type="text" value="${Y(J.treasuryInput)}" />
          </div>
          <div>
            <label class="field-lbl" for="pay-bps">Relay Rate (bps)</label>
            <input id="pay-bps" type="number" min="0" max="300" value="${Y(J.variableBps)}" />
          </div>
        </div>
        <div class="mb-8">
          <label class="field-lbl" for="pay-recipients">Recipients (Label | Stealth Alias | Amount)</label>
          <textarea id="pay-recipients" rows="3">${Y(J.payrollRecipientsText)}</textarea>
        </div>
        <div class="btn-row mb-8">
          <button class="btn btn-primary" id="btn-run-payroll">Recompute UTXO Split</button>
          <span class="panel-note">Flat relay fee: ${Y(J.flatFee)} ${Y(J.payrollToken)} · Max notes: 100 (MAX_LEAVES_PD)</span>
        </div>
        ${J.payrollError?`<div class="pill pill-rose mb-8">${Y(J.payrollError)}</div>`:``}
        ${e?`
          <div class="pool-bar" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:8px">
            <div class="pool-chip">
              <div class="pool-chip-k">Total Payout</div>
              <div class="pool-chip-v">${Y(H(BigInt(e.totalPayoutAtomic),e.decimals))} ${Y(e.tokenSymbol)}</div>
            </div>
            <div class="pool-chip">
              <div class="pool-chip-k">Hinkal Relay Fee</div>
              <div class="pool-chip-v" style="color:var(--amber)">${Y(H(BigInt(e.relayFeeAtomic),e.decimals))} ${Y(e.tokenSymbol)}</div>
            </div>
            <div class="pool-chip">
              <div class="pool-chip-k">Treasury Change</div>
              <div class="pool-chip-v" style="color:var(--emerald)">${Y(H(BigInt(e.changeAtomic),e.decimals))} ${Y(e.tokenSymbol)}</div>
            </div>
          </div>
          <div class="table-wrap mb-8">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Note Label</th>
                  <th class="num">Amount</th>
                  <th>Commitment</th>
                  <th>Nullifier</th>
                </tr>
              </thead>
              <tbody>
                ${e.notes.map(e=>`<tr>
                      <td class="mono">${e.index}</td>
                      <td><strong>${Y(e.label)}</strong> <span class="pill ${e.kind===`change`?`pill-amber`:`pill-emerald`}">${e.kind}</span></td>
                      <td class="num">${Y(e.amountFormatted)}</td>
                      <td class="mono">${Y(X(e.noteCommitment,10,4))}</td>
                      <td class="mono">${Y(X(e.nullifierHash,10,4))}</td>
                    </tr>`).join(``)}
              </tbody>
            </table>
          </div>
          <div style="border-top:1px solid var(--border);padding-top:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <strong style="font-size:12px">BscScan Metadata Exposure Comparison</strong>
              <span class="pill pill-amber">Heuristic Score · −${e.exposureMetrics.reductionPct}%</span>
            </div>
            <div class="bar-group">
              <div class="bar-label"><span>Public ERC-20 Batch Payroll (direct BscScan visibility)</span><span class="mono">${e.exposureMetrics.publicExposureScore}/100</span></div>
              <div class="bar-track"><div class="bar-fill-rose" style="width:${e.exposureMetrics.publicExposureScore}%"></div></div>
            </div>
            <div class="bar-group">
              <div class="bar-label"><span>Shielded via Hinkal Pool (tx timestamp &amp; relay remain observable)</span><span class="mono">${e.exposureMetrics.shieldedExposureScore}/100</span></div>
              <div class="bar-track"><div class="bar-fill-emerald" style="width:${e.exposureMetrics.shieldedExposureScore}%"></div></div>
            </div>
          </div>`:``}
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Merchant Stealth Checkout Invoice</h2>
          <span class="pill pill-amber">shadedesk-invoice-v1</span>
        </div>
        <div class="form-row">
          <div>
            <label class="field-lbl" for="inv-merchant">Merchant Label</label>
            <input id="inv-merchant" type="text" value="${Y(J.merchantLabel)}" />
          </div>
          <div>
            <label class="field-lbl" for="inv-memo">Memo / Order Tag</label>
            <input id="inv-memo" type="text" value="${Y(J.invoiceMemo)}" />
          </div>
        </div>
        <div class="form-row-3">
          <div>
            <label class="field-lbl" for="inv-token">Token</label>
            <select id="inv-token">${r}</select>
          </div>
          <div>
            <label class="field-lbl" for="inv-amount">Net Amount</label>
            <input id="inv-amount" type="text" value="${Y(J.invoiceAmount)}" />
          </div>
          <div>
            <label class="field-lbl" for="inv-bps">Max Fee (bps)</label>
            <input id="inv-bps" type="number" min="0" max="500" value="${Y(J.invoiceFeeBps)}" />
          </div>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" id="btn-gen-invoice">Generate Invoice &amp; QR</button>
          ${t?`<button class="btn" id="btn-copy-inv">${J.copyFlash===`inv`?`Copied URI ✓`:`Copy Pay URI`}</button>`:``}
        </div>
        ${t?`
          <div class="qr-card">
            <div class="qr-box">${J.invoiceQrSvg}</div>
            <div style="min-width:0;width:100%">
              <div style="font-size:12px;margin-bottom:5px"><strong>${Y(t.netAmountFormatted)} ${Y(t.tokenSymbol)}</strong> <span style="color:var(--text-dim)">(max relayer fee ${Y(t.maxRelayerFeeFormatted)} ${Y(t.tokenSymbol)})</span></div>
              <div class="panel-note mono truncate">Pool: ${Y(X(t.hinkalPool,10,6))}</div>
              <div class="panel-note mono truncate">Invoice: ${Y(X(t.invoiceId,12,6))}</div>
              <div class="panel-note mono truncate">Note Comm: ${Y(X(t.encryptedNoteCommitment,12,6))}</div>
              <div class="panel-note mono truncate">Stealth Rcpt: ${Y(X(t.stealthReceiptHash,12,6))}</div>
              <div class="panel-note">Expires: ${Y(t.expiresAtIso.slice(0,19).replace(`T`,` `))} UTC</div>
            </div>
          </div>
          <div class="mt-8">
            <div class="panel-note mb-8">Payment URI (encoded in scannable QR above)</div>
            <pre class="codebox">${Y(t.uri)}</pre>
          </div>`:``}
      </section>
    </div>
  `}function ir(){let e=J.vkPackage,t=J.vkVerifyResult;return`
    <div class="grid-equal">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Issuer — AES-256-GCM Selective Disclosure</h2>
          <span class="pill pill-emerald">Web Crypto Native</span>
        </div>
        <div class="form-row">
          <div>
            <label class="field-lbl" for="vk-amount">Amount (${Y(J.vkRecord.tokenSymbol)})</label>
            <input id="vk-amount" type="text" value="${Y(J.vkRecord.amount)}" />
          </div>
          <div>
            <label class="field-lbl" for="vk-auditor">Auditor Label</label>
            <input id="vk-auditor" type="text" value="${Y(J.vkRecord.auditorLabel)}" />
          </div>
        </div>
        <div class="form-row">
          <div>
            <label class="field-lbl" for="vk-memo">Private Memo (toggle to redact)</label>
            <input id="vk-memo" type="text" value="${Y(J.vkRecord.memo)}" />
          </div>
          <div>
            <label class="field-lbl" for="vk-stealth">Recipient Stealth Ref</label>
            <input id="vk-stealth" type="text" value="${Y(J.vkRecord.recipientStealth)}" />
          </div>
        </div>
        <div class="panel-note">Select fields to disclose to auditor (unchecked fields are NEVER encrypted inside this package):</div>
        <div class="toggle-grid">
          ${st.map(e=>`<label class="toggle-chip">
              <input type="checkbox" class="vk-field-cb" data-field="${Y(e)}" ${J.vkSelectedFields.has(e)?`checked`:``} />
              <span class="mono truncate">${Y(e)}</span>
            </label>`).join(``)}
        </div>
        <div class="btn-row mb-8">
          <button class="btn btn-primary" id="btn-mint-vk">Encrypt &amp; Mint Viewing Key</button>
          ${J.vkString?`<button class="btn" id="btn-copy-vk">${J.copyFlash===`vk`?`Copied Key ✓`:`Copy Viewing Key`}</button>`:``}
        </div>
        ${e?`
          <div class="panel-note mb-8">Exported Viewing Key (<span class="mono">sdk1:</span> 256-bit key) &amp; On-Chain SHA-256 Anchor:</div>
          <pre class="codebox mb-8">VIEWING_KEY: ${Y(J.vkString)}
SHA256_COMMITMENT: ${Y(e.sha256Commitment)}
IV (96-bit): ${Y(e.ivBase64Url)}
DISCLOSED (${e.disclosedFields.length}/${st.length}): ${Y(e.disclosedFields.join(`, `))}
CIPHERTEXT: ${Y(e.ciphertextBase64Url.slice(0,72))}…</pre>
          <div class="panel-note">Solidity call (<span class="mono">ShadeDeskTreasury.sol</span>) anchors commitment only — zero plaintext leaks on BSCScan:</div>
          <pre class="codebox">anchorDisclosure(disclosureId, ${Y(X(e.sha256Commitment,14,6))}, invoiceRef, auditor)</pre>`:``}
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Auditor — Independent Verifier</h2>
          <span class="pill ${t?.valid?`pill-emerald`:`pill-rose`}">${t?.valid?`VERIFIED ✓`:`REJECTED ✕`}</span>
        </div>
        <div class="mb-8">
          <label class="field-lbl" for="vk-input-key">Auditor Viewing Key (<span class="mono">sdk1:...</span>)</label>
          <input id="vk-input-key" class="mono" type="text" value="${Y(J.vkInputKey)}" />
        </div>
        <div class="mb-8">
          <label class="field-lbl" for="vk-expected-comm">Expected On-Chain SHA-256 Commitment</label>
          <input id="vk-expected-comm" class="mono" type="text" value="${Y(J.vkExpectedCommitment)}" />
        </div>
        <div class="btn-row mb-8">
          <button class="btn btn-primary" id="btn-verify-vk">Verify &amp; Decrypt</button>
          <button class="btn btn-rose" id="btn-tamper-vk">Simulate Cipher Tamper</button>
          <button class="btn" id="btn-reset-vk">Restore Authentic</button>
        </div>
        ${t?`
          <div class="pool-bar" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:8px">
            <div class="pool-chip">
              <div class="pool-chip-k">SHA-256 Anchor Match</div>
              <div class="pool-chip-v" style="color:${t.commitmentMatch?`var(--emerald)`:`var(--rose)`}">${t.commitmentMatch?`MATCH ✓`:`MISMATCH ✕`}</div>
            </div>
            <div class="pool-chip">
              <div class="pool-chip-k">AES-256-GCM Auth Tag</div>
              <div class="pool-chip-v" style="color:${t.valid?`var(--emerald)`:`var(--rose)`}">${t.valid?`AUTHENTIC ✓`:`FAILED ✕`}</div>
            </div>
          </div>
          ${t.valid?`<div class="panel-note mb-8">Decrypted Selective-Disclosure Slip (omitted fields remain completely absent):</div>
                 <pre class="codebox mb-8">${Y(JSON.stringify(t.decryptedPayload,null,2))}</pre>`:`<div class="pill pill-rose mb-8" style="white-space:normal">${Y(t.error)}</div>`}
          <div class="panel-note">Computed Commitment Hash:</div>
          <pre class="codebox">${Y(t.computedCommitment)}</pre>`:``}
      </section>
    </div>
  `}function ar(){let e=Date.now(),t=J.guardHandler.ledger.filter(t=>t.tsMs>=e-864e5).reduce((e,t)=>e+t.amount,0),n=Math.min(100,Math.round(t/Math.max(1,J.guardPolicy.dailyCap)*100)),r=J.guardLog[0]?.jsonRpcError,i=J.mcpFilter.trim().toLowerCase(),a=i?K.filter(e=>e.name.toLowerCase().includes(i)||e.category.toLowerCase().includes(i)):K,o=K.map(e=>`<option value="${Y(e.name)}" ${J.mcpToolInput===e.name?`selected`:``}>${Y(e.name)} (${Y(e.category)})</option>`).join(``),s=on(J.guardPolicy);return`
    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">AI Agent <span class="mono">@hinkal/mcp@0.0.8</span> Firewall Simulator</h2>
          <span class="pill pill-amber">35 Verified Tools</span>
        </div>
        <div class="form-row-3">
          <div>
            <label class="field-lbl" for="pol-pertx">Per-Tx Cap</label>
            <input id="pol-pertx" type="number" min="1" value="${Y(J.guardPolicy.perTxCap)}" />
          </div>
          <div>
            <label class="field-lbl" for="pol-daily">Rolling 24h Cap</label>
            <input id="pol-daily" type="number" min="1" value="${Y(J.guardPolicy.dailyCap)}" />
          </div>
          <div>
            <label class="field-lbl" for="pol-x402">Max x402</label>
            <input id="pol-x402" type="number" min="0.1" step="0.5" value="${Y(J.guardPolicy.maxX402Amount)}" />
          </div>
        </div>
        <div class="bar-group mb-8">
          <div class="bar-label">
            <span>Rolling 24h Agent Spend Ledger</span>
            <span class="mono">${t.toFixed(2)} / ${J.guardPolicy.dailyCap} (${n}%)</span>
          </div>
          <div class="bar-track"><div class="bar-fill-amber" style="width:${n}%"></div></div>
        </div>

        <div class="form-row">
          <div>
            <label class="field-lbl" for="mcp-tool">MCP Tool Call</label>
            <select id="mcp-tool">${o}</select>
          </div>
          <div class="form-row" style="margin-bottom:0">
            <div>
              <label class="field-lbl" for="mcp-token">Token</label>
              <input id="mcp-token" type="text" value="${Y(J.mcpTokenInput)}" />
            </div>
            <div>
              <label class="field-lbl" for="mcp-amount">Amount</label>
              <input id="mcp-amount" type="text" value="${Y(J.mcpAmountInput)}" />
            </div>
          </div>
        </div>
        <div class="form-row-3">
          <div>
            <label class="field-lbl" for="mcp-chain">chainId</label>
            <input id="mcp-chain" type="text" value="${Y(J.mcpChainInput)}" />
          </div>
          <div>
            <label class="field-lbl" for="mcp-source">x402 source</label>
            <select id="mcp-source">
              <option value="private" ${J.mcpSourceInput===`private`?`selected`:``}>private (default)</option>
              <option value="public" ${J.mcpSourceInput===`public`?`selected`:``}>public</option>
            </select>
          </div>
          <div style="display:flex;align-items:flex-end;gap:6px">
            <label class="toggle-chip" style="width:100%;justify-content:center">
              <input type="checkbox" id="pol-req-priv" ${J.guardPolicy.requirePrivateSource?`checked`:``} />
              <span>Private only</span>
            </label>
          </div>
        </div>
        <div class="btn-row mb-8" style="gap:5px">
          <button class="btn btn-primary" style="padding:5px 9px;font-size:11.5px" id="btn-eval-mcp">Evaluate Call</button>
          <button class="btn" style="padding:5px 8px;font-size:11.5px" data-preset="safe">Safe 120 USDT</button>
          <button class="btn btn-rose" style="padding:5px 8px;font-size:11.5px" data-preset="overcap">400 Cap</button>
          <button class="btn btn-rose" style="padding:5px 8px;font-size:11.5px" data-preset="key">export_wallet_key</button>
          <button class="btn btn-amber" style="padding:5px 8px;font-size:11.5px" data-preset="x402">x402 0.5</button>
          <button class="btn" style="padding:5px 8px;font-size:11.5px" id="btn-reset-guard">Reset</button>
        </div>

        <div class="log-list" style="max-height:132px">
          ${J.guardLog.map(e=>`<div class="log-item">
                <div style="min-width:0">
                  <strong class="mono">${Y(e.tool)}</strong>
                  <span style="color:var(--text-dim);font-size:10.5px;margin-left:5px" class="mono">${Y(e.args)}</span>
                  <div style="color:var(--text-muted);font-size:11px;margin-top:2px">${Y(e.verdict.reason)}</div>
                </div>
                <span class="pill ${e.verdict.allowed?`pill-emerald`:`pill-rose`}">${Y(e.verdict.code)}</span>
              </div>`).join(``)}
        </div>
        ${r?`<div class="mt-8"><div class="panel-note" style="margin-bottom:4px">Latest JSON-RPC 2.0 Rejection Payload</div><pre class="codebox" style="max-height:126px;overflow-y:auto;font-size:10.5px">${Y(r)}</pre></div>`:``}
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">MCP Config &amp; CLI Reference</h2>
          <button class="btn" id="btn-copy-mcp">${J.copyFlash===`mcp`?`Copied JSON ✓`:`Copy Config`}</button>
        </div>
        <pre class="codebox mb-8" style="max-height:185px;overflow-y:auto;font-size:10.5px">${Y(s)}</pre>
        <div class="panel-note" style="margin-bottom:4px">Node CLI quickstart (real <span class="mono">@hinkal/common@0.4.2</span> + live BSC 56 RPC):</div>
        <pre class="codebox mb-8" style="font-size:10.5px">node cli/shadedesk.mjs verify
node cli/shadedesk.mjs registry
node cli/shadedesk.mjs invoice --amount 250 --token USDT
node cli/shadedesk.mjs payroll --input 10000 --token USDT
node cli/shadedesk.mjs viewing-key
node cli/shadedesk.mjs guard-check --tool private_send --amount 150 --chain 56</pre>
        <div class="panel-head" style="margin-bottom:6px">
          <strong style="font-size:12px">Tool Policy Catalog (${a.length}/35)</strong>
          <input id="mcp-filter" type="text" placeholder="Filter tools…" value="${Y(J.mcpFilter)}" style="width:150px;padding:4px 8px" />
        </div>
        <div class="token-list" style="max-height:132px">
          ${a.map(e=>{let t=e.sensitiveSecret||J.guardPolicy.blockedTools.includes(e.name)||J.guardPolicy.requirePrivateSource&&e.category===`public_wallet`&&e.mutatesFunds;return`<div class="token-row">
                <div style="min-width:0">
                  <span class="mono" style="font-weight:600">${Y(e.name)}</span>
                  <span style="color:var(--text-dim);font-size:10.5px;margin-left:5px">${Y(e.category)}</span>
                </div>
                <span class="pill ${t?`pill-rose`:`pill-emerald`}">${t?`DENY`:`ALLOW`}</span>
              </div>`}).join(``)}
        </div>
      </section>
    </div>
  `}function or(){document.querySelectorAll(`[data-tab]`).forEach(e=>{e.addEventListener(`click`,()=>{J.activeTab=e.dataset.tab,$()})}),document.getElementById(`token-filter`)?.addEventListener(`input`,e=>{J.tokenFilter=e.target.value;let t=e.target.selectionStart??J.tokenFilter.length;$();let n=document.getElementById(`token-filter`);n?.focus(),n?.setSelectionRange(t,t)}),document.getElementById(`btn-refresh-live`)?.addEventListener(`click`,async()=>{J.telemetryLoading=!0,$(),J.telemetry=await tt(),J.telemetryLoading=!1,$()}),document.getElementById(`btn-run-payroll`)?.addEventListener(`click`,async()=>{J.payrollToken=document.getElementById(`pay-token`).value,J.treasuryInput=document.getElementById(`pay-input`).value,J.variableBps=Number(document.getElementById(`pay-bps`).value||30),J.payrollRecipientsText=document.getElementById(`pay-recipients`).value,await ln(),$()}),document.getElementById(`btn-gen-invoice`)?.addEventListener(`click`,async()=>{J.merchantLabel=document.getElementById(`inv-merchant`).value,J.invoiceMemo=document.getElementById(`inv-memo`).value,J.invoiceToken=document.getElementById(`inv-token`).value,J.invoiceAmount=document.getElementById(`inv-amount`).value,J.invoiceFeeBps=Number(document.getElementById(`inv-bps`).value||50),await un(),$()}),document.getElementById(`btn-copy-inv`)?.addEventListener(`click`,()=>{J.invoice&&Q(J.invoice.uri,`inv`)}),document.querySelectorAll(`.vk-field-cb`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.field;e.checked?J.vkSelectedFields.add(t):J.vkSelectedFields.delete(t)})}),document.getElementById(`btn-mint-vk`)?.addEventListener(`click`,async()=>{J.vkRecord={...J.vkRecord,amount:document.getElementById(`vk-amount`).value,auditorLabel:document.getElementById(`vk-auditor`).value,memo:document.getElementById(`vk-memo`).value,recipientStealth:document.getElementById(`vk-stealth`).value},await dn(),$()}),document.getElementById(`btn-copy-vk`)?.addEventListener(`click`,()=>{Q(J.vkString,`vk`)}),document.getElementById(`btn-verify-vk`)?.addEventListener(`click`,async()=>{J.vkInputKey=document.getElementById(`vk-input-key`).value,J.vkExpectedCommitment=document.getElementById(`vk-expected-comm`).value,await er(!1),$()}),document.getElementById(`btn-tamper-vk`)?.addEventListener(`click`,async()=>{J.vkInputKey=document.getElementById(`vk-input-key`).value,J.vkExpectedCommitment=document.getElementById(`vk-expected-comm`).value,await er(!0),$()}),document.getElementById(`btn-reset-vk`)?.addEventListener(`click`,async()=>{J.vkInputKey=J.vkString,J.vkExpectedCommitment=J.vkPackage?.sha256Commitment??``,await er(!1),$()});let e=()=>{J.guardPolicy.perTxCap=Math.max(1,Number(document.getElementById(`pol-pertx`)?.value||250)),J.guardPolicy.dailyCap=Math.max(1,Number(document.getElementById(`pol-daily`)?.value||1e3)),J.guardPolicy.maxX402Amount=Math.max(.1,Number(document.getElementById(`pol-x402`)?.value||5)),J.guardPolicy.requirePrivateSource=!!document.getElementById(`pol-req-priv`)?.checked};document.getElementById(`btn-eval-mcp`)?.addEventListener(`click`,()=>{e(),J.mcpToolInput=document.getElementById(`mcp-tool`).value,J.mcpTokenInput=document.getElementById(`mcp-token`).value,J.mcpAmountInput=document.getElementById(`mcp-amount`).value,J.mcpChainInput=document.getElementById(`mcp-chain`).value,J.mcpSourceInput=document.getElementById(`mcp-source`).value;let t={chainId:Number(J.mcpChainInput||56),token:J.mcpTokenInput.trim()};J.mcpToolInput===`complete_x402_request`?(t.maxAmount=Number(J.mcpAmountInput||0),t.source=J.mcpSourceInput):J.mcpToolInput!==`export_wallet_key`&&J.mcpToolInput!==`get_contract_addresses`&&(t.amount=Number(J.mcpAmountInput||0)),Z(J.mcpToolInput,t),$()}),document.querySelectorAll(`[data-preset]`).forEach(t=>{t.addEventListener(`click`,()=>{e();let n=t.dataset.preset;n===`safe`&&Z(`private_send`,{chainId:56,token:`USDT`,amount:120}),n===`overcap`&&Z(`private_send`,{chainId:56,token:`USDT`,amount:400}),n===`key`&&Z(`export_wallet_key`,{}),n===`x402`&&Z(`complete_x402_request`,{chainId:56,token:`USDC`,maxAmount:.5}),$()})}),document.getElementById(`btn-reset-guard`)?.addEventListener(`click`,()=>{e(),tr(),$()}),document.getElementById(`btn-copy-mcp`)?.addEventListener(`click`,()=>{Q(on(J.guardPolicy),`mcp`)}),document.getElementById(`mcp-filter`)?.addEventListener(`input`,e=>{J.mcpFilter=e.target.value;let t=e.target.selectionStart??J.mcpFilter.length;$();let n=document.getElementById(`mcp-filter`);n?.focus(),n?.setSelectionRange(t,t)})}function $(){let e=document.getElementById(`app`);if(!e)return;let t=J.telemetry,n=J.activeTab===`registry`?nr():J.activeTab===`payroll`?rr():J.activeTab===`viewing`?ir():ar();e.innerHTML=`
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          <svg class="brand-mark" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#101720" stroke="#223244" stroke-width="2"/>
    <path d="M32 11L50 20V35C50 45.5 41.8 52.8 32 55C22.2 52.8 14 45.5 14 35V20L32 11Z" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="2.5"/>
    <path d="M23 30L32 23L41 30V39L32 45L23 39V30Z" fill="#0b0f14" stroke="#f59e0b" stroke-width="2"/>
    <circle cx="32" cy="34" r="3.2" fill="#34d399"/>
  </svg>
          <div>
            <h1 class="brand-title">
              ShadeDesk BNB
              <span class="pill pill-emerald"><span class="dot"></span>BSC 56 · Hinkal Live</span>
            </h1>
            <p class="brand-sub">Shielded payroll, stealth merchant checkout, viewing-key disclosure &amp; <span class="mono">@hinkal/mcp</span> agent firewall</p>
          </div>
        </div>
        <div class="status-group">
          <span class="pill mono">${t?`#${t.blockNumber.toLocaleString()} · ${Y(t.gasPriceGwei)} gwei`:`Syncing BSC…`}</span>
          <a class="pill" href="https://github.com/wwwaang3/shadedesk-bnb" target="_blank" rel="noreferrer">GitHub ↗</a>
        </div>
      </header>

      <nav class="tabs" role="tablist" aria-label="ShadeDesk sections">
        <button class="tab-btn ${J.activeTab===`registry`?`active`:``}" data-tab="registry" role="tab">
          <span class="tab-idx">01</span> Hinkal BSC Registry
        </button>
        <button class="tab-btn ${J.activeTab===`payroll`?`active`:``}" data-tab="payroll" role="tab">
          <span class="tab-idx">02</span> Private Payroll &amp; Checkout
        </button>
        <button class="tab-btn ${J.activeTab===`viewing`?`active`:``}" data-tab="viewing" role="tab">
          <span class="tab-idx">03</span> Viewing-Key Disclosure
        </button>
        <button class="tab-btn ${J.activeTab===`mcp`?`active`:``}" data-tab="mcp" role="tab">
          <span class="tab-idx">04</span> @hinkal/mcp Guard &amp; CLI
        </button>
      </nav>

      <main>${n}</main>

      <footer class="footer">
        <span>Powered by official <span class="mono">@hinkal/common@0.4.2</span> deployments &amp; <span class="mono">@hinkal/mcp@0.0.8</span> tool catalog · ShadeDeskTreasury.sol (22 Foundry tests)</span>
        <span>Live mainnet reads on BSC (56); payroll notes, QR checkout, viewing keys &amp; MCP firewall run locally in-browser</span>
      </footer>
    </div>
  `,or()}$(),async function(){await Promise.all([ln(),un(),dn()]),tr();let e=Date.now()-9e5;Z(`get_contract_addresses`,{chainId:56},e),Z(`private_send`,{chainId:56,token:`USDT`,amount:180},e+6e4),Z(`export_wallet_key`,{},e+12e4),Z(`wallet_send`,{chainId:56,token:`USDT`,amount:25},e+18e4),$()}(),tt().then(e=>{J.telemetry=e,J.telemetryLoading=!1,$()});