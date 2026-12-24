import{bW as h,e2 as V,dp as S,bK as C,ew as a,bJ as s,bR as n,dM as o,dF as i,bP as d,bM as x,ds as k,F as w,bs as T,dq as c,dd as b,br as U}from"./index-DzXwvDPx.js";import{P as B}from"./PageHeader-De65LEBO.js";import{S as r}from"./Spoiler-BN_Rq2NF.js";import{C as F}from"./CodeBlock-CZGmbrm3.js";import{V as O}from"./VChip-1ZFTgAEP.js";import"./SectionHeader-CNWxa9kA.js";import"./VSkeletonLoader-BjpPz0T0.js";import"./IconCopy-DCdn8_PS.js";const z={class:"ds-page"},I={class:"ds-section"},M={class:"mb-3"},N={class:"ds-stack"},P={class:"ds-section"},D={class:"mb-3"},E={class:"ds-card"},H={class:"ds-tag"},$={class:"ds-controls"},j={class:"ds-spec"},q={class:"ds-section"},A={class:"mb-3"},J={class:"ds-stack"},K={class:"ds-section"},L={class:"mb-3"},Q={class:"ds-card"},R={class:"ds-row"},W={class:"ds-controls"},G={class:"ds-section"},X={class:"mb-3"},Y={class:"ds-card"},Z={class:"ds-row"},ss={class:"ds-controls"},es={class:"ds-row"},ts={class:"ds-controls"},os={class:"ds-section"},is={class:"mb-3"},ls=`<script setup lang="ts">
import { ref } from 'vue'
import Spoiler from '@/components/Spoiler.vue'

const open = ref(false)
<\/script>

<template>
  <!-- Title + content, default theme -->
  <Spoiler v-model="open" title="Technical details">
    Hidden content goes here.
  </Spoiler>

  <!-- Minimal theme — borderless uppercase label -->
  <Spoiler title="Quoted history" variant="minimal">
    <p>Older messages…</p>
  </Spoiler>

  <!-- Custom title + trailing actions -->
  <Spoiler variant="card">
    <template #title>Attachments</template>
    <template #actions>
      <VChip size="x-small">3</VChip>
    </template>
    <p>Files…</p>
  </Spoiler>

  <!-- Custom header colours: resting (color) + hover (active-color) -->
  <Spoiler
    variant="minimal"
    title="Danger zone"
    color="var(--text-faint)"
    active-color="var(--error)"
  >
    <p>Irreversible actions…</p>
  </Spoiler>
</template>`,as=h({__name:"SpoilerView",setup(ns){const{t:e}=V(),p=c(!1),m=c(!0),u=c(!1),_=c(!1),v=["default","minimal","card"],g=S(Object.fromEntries(v.map(f=>[f,!1])));return(f,t)=>(b(),C(T,null,{default:a(()=>[s("div",z,[n(B,{title:o(e)("design-system.page.spoiler.title"),description:o(e)("design-system.page.spoiler.description"),"back-to":"/design-system"},null,8,["title","description"]),s("section",I,[s("h6",M,i(o(e)("design-system.section.spoiler.basic")),1),s("div",N,[n(r,{modelValue:p.value,"onUpdate:modelValue":t[0]||(t[0]=l=>p.value=l),title:o(e)("design-system.section.spoiler.sample.title")},{default:a(()=>[d(i(o(e)("design-system.section.spoiler.sample.body")),1)]),_:1},8,["modelValue","title"]),n(r,{modelValue:m.value,"onUpdate:modelValue":t[1]||(t[1]=l=>m.value=l),title:o(e)("design-system.section.spoiler.sample.openTitle")},{default:a(()=>[d(i(o(e)("design-system.section.spoiler.sample.body")),1)]),_:1},8,["modelValue","title"])])]),s("section",P,[s("h6",D,i(o(e)("design-system.section.spoiler.variants")),1),s("div",E,[(b(),x(w,null,k(v,l=>s("div",{key:l,class:"ds-row"},[s("span",H,i(l),1),s("div",$,[n(r,{modelValue:g[l],"onUpdate:modelValue":y=>g[l]=y,variant:l,title:o(e)(`design-system.section.spoiler.variantSample.${l}`)},{default:a(()=>[d(i(o(e)("design-system.section.spoiler.sample.body")),1)]),_:1},8,["modelValue","onUpdate:modelValue","variant","title"])]),s("span",j,'variant="'+i(l)+'"',1)])),64))])]),s("section",q,[s("h6",A,i(o(e)("design-system.section.spoiler.slots")),1),s("div",J,[n(r,{variant:"card"},{title:a(()=>[d(i(o(e)("design-system.section.spoiler.sample.attachments")),1)]),actions:a(()=>[n(O,{size:"x-small",variant:"tonal"},{default:a(()=>[...t[4]||(t[4]=[d("3",-1)])]),_:1})]),default:a(()=>[d(" "+i(o(e)("design-system.section.spoiler.sample.body")),1)]),_:1})])]),s("section",K,[s("h6",L,i(o(e)("design-system.section.spoiler.states")),1),s("div",Q,[s("div",R,[t[5]||(t[5]=s("span",{class:"ds-tag"},"disabled",-1)),s("div",W,[n(r,{modelValue:u.value,"onUpdate:modelValue":t[2]||(t[2]=l=>u.value=l),disabled:"",title:o(e)("design-system.section.spoiler.sample.disabledTitle")},{default:a(()=>[d(i(o(e)("design-system.section.spoiler.sample.body")),1)]),_:1},8,["modelValue","title"])]),t[6]||(t[6]=s("span",{class:"ds-spec"},"disabled",-1))])])]),s("section",G,[s("h6",X,i(o(e)("design-system.section.spoiler.colors")),1),s("div",Y,[s("div",Z,[t[7]||(t[7]=s("span",{class:"ds-tag"},"accent",-1)),s("div",ss,[n(r,{modelValue:_.value,"onUpdate:modelValue":t[3]||(t[3]=l=>_.value=l),variant:"minimal",color:"var(--text-faint)","active-color":"var(--accent)",title:o(e)("design-system.section.spoiler.sample.colorTitle")},{default:a(()=>[d(i(o(e)("design-system.section.spoiler.sample.body")),1)]),_:1},8,["modelValue","title"])]),t[8]||(t[8]=s("span",{class:"ds-spec"},"color / active-color",-1))]),s("div",es,[t[9]||(t[9]=s("span",{class:"ds-tag"},"error",-1)),s("div",ts,[n(r,{variant:"minimal",color:"var(--text-faint)","active-color":"var(--error)",title:o(e)("design-system.section.spoiler.sample.dangerTitle")},{default:a(()=>[d(i(o(e)("design-system.section.spoiler.sample.body")),1)]),_:1},8,["title"])]),t[10]||(t[10]=s("span",{class:"ds-spec"},'active-color="var(--error)"',-1))])])]),s("section",os,[s("h6",is,i(o(e)("design-system.section.spoiler.usage")),1),n(F,{code:ls,lang:"vue"})])])]),_:1}))}}),gs=U(as,[["__scopeId","data-v-dbb4df64"]]);export{gs as default};
