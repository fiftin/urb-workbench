import{bW as f,e2 as g,bK as _,ew as i,bJ as e,bR as s,dM as o,dF as r,aS as p,bP as m,aU as v,bn as w,bs as b,dq as u,dd as y,br as k}from"./index-DzXwvDPx.js";import{P as x}from"./PageHeader-De65LEBO.js";import{_ as c}from"./MarkdownRenderer.vue_vue_type_script_setup_true_lang-DDBaOAT0.js";import"./document.css_vue_type_style_index_0_src_true_lang-D9tMwg4U.js";import"./SectionHeader-CNWxa9kA.js";import"./VSkeletonLoader-BjpPz0T0.js";import"./CodeBlock-CZGmbrm3.js";import"./IconCopy-DCdn8_PS.js";import"./useClipboard-BqOLrh2V.js";import"./purify.es-DxCUJf2h.js";import"./ImageLightbox-C7E1LUfg.js";import"./IconDownload-CaUCQqNp.js";import"./IconExternalLink-CmbaVYQR.js";import"./file-icon-SwbVTRDj.js";import"./IconMarkdown-Cvy76MaE.js";import"./IconLayoutGrid-DLSt4Saz.js";import"./IconListCheck-CDbhJEJH.js";import"./IconWorldSearch-D4Ct9whr.js";import"./IconTrash-BCHLXTlz.js";import"./ActionMenu-XPlWe5rB.js";import"./IconDotsVertical-7jc7g6kI.js";import"./ConfirmDialog-BpRAjK05.js";const V={class:"ds-page"},S={class:"ds-section"},B={class:"mb-3"},M={class:"ds-card"},P={class:"ds-row"},R={class:"ds-controls"},T={class:"ds-section"},C={class:"mb-3"},D={class:"live-grid"},A={class:"live-pane"},I={class:"live-pane"},K={class:"preview-box"},L={class:"ds-section"},F={class:"mb-3"},N={class:"preview-box"},U={class:"ds-section"},W={class:"mb-3"},q={class:"preview-box preview-box--narrow"},E=`# First-level heading

A regular paragraph with **bold text**, *italic* and \`inline code\`.

## Unordered list

- Develop and maintain backend services in Python
- Design REST APIs and integrate with external systems
- Review code, take part in architectural decisions
- Nested item:
  - Sub-item A
  - Sub-item B

## Ordered list

1. Write tests
2. Run CI
3. Ship to production

## Requirements

### Must have

- 3+ years of experience with Python 3.10+
- FastAPI / SQLAlchemy / PostgreSQL
- Understanding of asyncio and the event loop

### Nice to have

- Experience with queues (Celery, RabbitMQ, Redis)
- Knowledge of Docker and Kubernetes

## Code block

\`\`\`python
async def list_vacancies(status: str, limit: int = 50) -> list[Vacancy]:
    async with session_scope() as s:
        result = await s.execute(
            select(Vacancy).where(Vacancy.status == status).limit(limit)
        )
        return list(result.scalars())
\`\`\`

## Table

| Engine | Bundle (gzip) | Raw HTML by default | Notes |
|---|---:|:---:|---|
| markdown-it | 52.7 KB | off | plugin rules, GFM tables |
| marked | 12.5 KB | on | smallest, narrow extension model |
| unified | 36.8 KB | pipeline choice | full AST, largest ecosystem |

## Quote

> We are looking for a specialist ready to work in a fast-changing environment
> and not afraid of technical challenges.

## Task list

- [x] Migrate the renderer to markdown-it
- [ ] Wire syntax highlighting into body code blocks

---

Small text at the end of the paragraph with ~~a struck-out phrase~~, an [external link](https://example.com)
that opens in a new tab, and raw HTML like <b>this</b> which the parser escapes instead of rendering.`,h=`Requirements:
- 2+ years of experience as a Python Backend Developer
- Knowledge of Django or FastAPI
- Understanding of SOLID principles and clean code
- Experience with relational databases (PostgreSQL preferred)

What we offer:
- Remote work, 5/2 schedule
- Health insurance from the first month
- Corporate training and conferences at the company's expense
- Choice of equipment (Mac/Linux)

We offer interesting tasks, honest feedback and no bureaucracy.`,Q=f({__name:"MarkdownView",setup(H){const n=u(!1),d=u(h),{t:a}=g();return(z,t)=>(y(),_(b,null,{default:i(()=>[e("div",V,[s(x,{title:o(a)("design-system.page.markdown.title"),description:o(a)("design-system.page.markdown.description"),"back-to":"/design-system"},null,8,["title","description"]),e("section",S,[e("h6",B,r(o(a)("design-system.section.markdown.props")),1),e("div",M,[e("div",P,[t[4]||(t[4]=e("span",{class:"ds-tag"},"compact",-1)),e("div",R,[s(v,{modelValue:n.value,"onUpdate:modelValue":t[0]||(t[0]=l=>n.value=l),mandatory:"",divided:"",density:"compact"},{default:i(()=>[s(p,{value:!1},{default:i(()=>[...t[2]||(t[2]=[m("false",-1)])]),_:1}),s(p,{value:!0},{default:i(()=>[...t[3]||(t[3]=[m("true",-1)])]),_:1})]),_:1},8,["modelValue"])]),t[5]||(t[5]=e("span",{class:"ds-spec"},"reduces font-size and spacing",-1))])])]),e("section",T,[e("h6",C,r(o(a)("design-system.section.markdown.liveEditor")),1),e("div",D,[e("div",A,[t[6]||(t[6]=e("span",{class:"ds-tag mb-2"},"Markdown",-1)),s(w,{modelValue:d.value,"onUpdate:modelValue":t[1]||(t[1]=l=>d.value=l),variant:"outlined",density:"compact",rows:"14","hide-details":"",style:{"font-family":"var(--font-mono)","font-size":"12px"}},null,8,["modelValue"])]),e("div",I,[t[7]||(t[7]=e("span",{class:"ds-tag mb-2"},"Result",-1)),e("div",K,[s(c,{text:d.value,compact:n.value},null,8,["text","compact"])])])])]),e("section",L,[e("h6",F,r(o(a)("design-system.section.markdown.fullDemo")),1),e("div",N,[s(c,{text:E,compact:n.value},null,8,["compact"])])]),e("section",U,[e("h6",W,r(o(a)("design-system.section.markdown.jobContent")),1),e("div",q,[s(c,{text:h,compact:n.value},null,8,["compact"])])])])]),_:1}))}}),he=k(Q,[["__scopeId","data-v-03a7cacf"]]);export{he as default};
