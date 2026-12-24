import{bS as p,bW as _,e2 as m,bM as f,bK as u,dw as v,dM as e,s as h,bJ as a,dF as n,c5 as b,dt as S,bG as c,dd as i,a as g,br as k}from"./index-DzXwvDPx.js";/**
 * @license @tabler/icons-vue v3.44.0 - MIT
 *
 * This source code is licensed under the MIT license.
 * See the LICENSE file in the root directory of this source tree.
 */var x=p("outline","search-off","SearchOff",[["path",{d:"M5.039 5.062a7 7 0 0 0 9.91 9.89m1.584 -2.434a7 7 0 0 0 -9.038 -9.057",key:"svg-0"}],["path",{d:"M3 3l18 18",key:"svg-1"}]]);const y={class:"section-error",role:"alert","aria-live":"polite"},B={class:"section-error__title"},E={class:"section-error__text"},I=_({__name:"SectionError",props:{error:{}},setup(r){const o=r,{t:s}=m(),t=c(()=>o.error instanceof g&&o.error.status===404),l=c(()=>t.value?s("common.errors.section.missing"):s("common.errors.section.failed"));return(d,M)=>(i(),f("div",y,[(i(),u(v(t.value?e(x):e(h)),{class:"section-error__icon",size:40,stroke:"1.5"})),a("p",B,n(l.value),1),a("p",E,n(e(b)(r.error)),1),S(d.$slots,"actions",{},void 0,!0)]))}}),A=k(I,[["__scopeId","data-v-8a77ab45"]]);export{A as S};
