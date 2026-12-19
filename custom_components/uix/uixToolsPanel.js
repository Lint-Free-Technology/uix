var Ki=Object.defineProperty,Yi=Object.defineProperties;var qi=Object.getOwnPropertyDescriptors;var de=Object.getOwnPropertySymbols;var Wi=Object.prototype.hasOwnProperty,Qi=Object.prototype.propertyIsEnumerable;var kt=(e,t,i)=>t in e?Ki(e,t,{enumerable:!0,configurable:!0,writable:!0,value:i}):e[t]=i,C=(e,t)=>{for(var i in t||(t={}))Wi.call(t,i)&&kt(e,i,t[i]);if(de)for(var i of de(t))Qi.call(t,i)&&kt(e,i,t[i]);return e},D=(e,t)=>Yi(e,qi(t));var L=(e,t,i)=>kt(e,typeof t!="symbol"?t+"":t,i);/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */var Fi,zi,Ri,Di,Ui,Bi;const ft=globalThis,Pt=ft.ShadowRoot&&(ft.ShadyCSS===void 0||ft.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Mt=Symbol(),fe=new WeakMap;let _e=class{constructor(t,i,s){if(this._$cssResult$=!0,s!==Mt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=i}get styleSheet(){let t=this.o;const i=this.t;if(Pt&&t===void 0){const s=i!==void 0&&i.length===1;s&&(t=fe.get(i)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&fe.set(i,t))}return t}toString(){return this.cssText}};const Gi=e=>new _e(typeof e=="string"?e:e+"",void 0,Mt),_t=(e,...t)=>{const i=e.length===1?e[0]:t.reduce((s,r,n)=>s+(a=>{if(a._$cssResult$===!0)return a.cssText;if(typeof a=="number")return a;throw Error("Value passed to 'css' function must be a 'css' function result: "+a+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+e[n+1],e[0]);return new _e(i,e,Mt)},Xi=(e,t)=>{if(Pt)e.adoptedStyleSheets=t.map(i=>i instanceof CSSStyleSheet?i:i.styleSheet);else for(const i of t){const s=document.createElement("style"),r=ft.litNonce;r!==void 0&&s.setAttribute("nonce",r),s.textContent=i.cssText,e.appendChild(s)}},pe=Pt?e=>e:e=>e instanceof CSSStyleSheet?(t=>{let i="";for(const s of t.cssRules)i+=s.cssText;return Gi(i)})(e):e;/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const{is:Ji,defineProperty:Zi,getOwnPropertyDescriptor:ts,getOwnPropertyNames:es,getOwnPropertySymbols:is,getPrototypeOf:ss}=Object,U=globalThis,ge=U.trustedTypes,rs=ge?ge.emptyScript:"",Ft=U.reactiveElementPolyfillSupport,it=(e,t)=>e,pt={toAttribute(e,t){switch(t){case Boolean:e=e?rs:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let i=e;switch(t){case Boolean:i=e!==null;break;case Number:i=e===null?null:Number(e);break;case Object:case Array:try{i=JSON.parse(e)}catch(s){i=null}}return i}},zt=(e,t)=>!Ji(e,t),me={attribute:!0,type:String,converter:pt,reflect:!1,useDefault:!1,hasChanged:zt};(Fi=Symbol.metadata)!=null||(Symbol.metadata=Symbol("metadata")),(zi=U.litPropertyMetadata)!=null||(U.litPropertyMetadata=new WeakMap);let G=class extends HTMLElement{static addInitializer(t){var i;this._$Ei(),((i=this.l)!=null?i:this.l=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,i=me){if(i.state&&(i.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((i=Object.create(i)).wrapped=!0),this.elementProperties.set(t,i),!i.noAccessor){const s=Symbol(),r=this.getPropertyDescriptor(t,s,i);r!==void 0&&Zi(this.prototype,t,r)}}static getPropertyDescriptor(t,i,s){var a;const{get:r,set:n}=(a=ts(this.prototype,t))!=null?a:{get(){return this[i]},set(o){this[i]=o}};return{get:r,set(o){const l=r==null?void 0:r.call(this);n==null||n.call(this,o),this.requestUpdate(t,l,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){var i;return(i=this.elementProperties.get(t))!=null?i:me}static _$Ei(){if(this.hasOwnProperty(it("elementProperties")))return;const t=ss(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(it("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(it("properties"))){const i=this.properties,s=[...es(i),...is(i)];for(const r of s)this.createProperty(r,i[r])}const t=this[Symbol.metadata];if(t!==null){const i=litPropertyMetadata.get(t);if(i!==void 0)for(const[s,r]of i)this.elementProperties.set(s,r)}this._$Eh=new Map;for(const[i,s]of this.elementProperties){const r=this._$Eu(i,s);r!==void 0&&this._$Eh.set(r,i)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){const i=[];if(Array.isArray(t)){const s=new Set(t.flat(1/0).reverse());for(const r of s)i.unshift(pe(r))}else t!==void 0&&i.push(pe(t));return i}static _$Eu(t,i){const s=i.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){var t;this._$ES=new Promise(i=>this.enableUpdating=i),this._$AL=new Map,this._$E_(),this.requestUpdate(),(t=this.constructor.l)==null||t.forEach(i=>i(this))}addController(t){var i,s;((i=this._$EO)!=null?i:this._$EO=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&((s=t.hostConnected)==null||s.call(t))}removeController(t){var i;(i=this._$EO)==null||i.delete(t)}_$E_(){const t=new Map,i=this.constructor.elementProperties;for(const s of i.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){var i;const t=(i=this.shadowRoot)!=null?i:this.attachShadow(this.constructor.shadowRootOptions);return Xi(t,this.constructor.elementStyles),t}connectedCallback(){var t,i;(t=this.renderRoot)!=null||(this.renderRoot=this.createRenderRoot()),this.enableUpdating(!0),(i=this._$EO)==null||i.forEach(s=>{var r;return(r=s.hostConnected)==null?void 0:r.call(s)})}enableUpdating(t){}disconnectedCallback(){var t;(t=this._$EO)==null||t.forEach(i=>{var s;return(s=i.hostDisconnected)==null?void 0:s.call(i)})}attributeChangedCallback(t,i,s){this._$AK(t,s)}_$ET(t,i){var n;const s=this.constructor.elementProperties.get(t),r=this.constructor._$Eu(t,s);if(r!==void 0&&s.reflect===!0){const a=(((n=s.converter)==null?void 0:n.toAttribute)!==void 0?s.converter:pt).toAttribute(i,s.type);this._$Em=t,a==null?this.removeAttribute(r):this.setAttribute(r,a),this._$Em=null}}_$AK(t,i){var n,a,o;const s=this.constructor,r=s._$Eh.get(t);if(r!==void 0&&this._$Em!==r){const l=s.getPropertyOptions(r),h=typeof l.converter=="function"?{fromAttribute:l.converter}:((n=l.converter)==null?void 0:n.fromAttribute)!==void 0?l.converter:pt;this._$Em=r;const c=h.fromAttribute(i,l.type);this[r]=(o=c!=null?c:(a=this._$Ej)==null?void 0:a.get(r))!=null?o:c,this._$Em=null}}requestUpdate(t,i,s,r=!1,n){var a,o;if(t!==void 0){const l=this.constructor;if(r===!1&&(n=this[t]),s!=null||(s=l.getPropertyOptions(t)),!(((a=s.hasChanged)!=null?a:zt)(n,i)||s.useDefault&&s.reflect&&n===((o=this._$Ej)==null?void 0:o.get(t))&&!this.hasAttribute(l._$Eu(t,s))))return;this.C(t,i,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,i,{useDefault:s,reflect:r,wrapped:n},a){var o,l,h;s&&!((o=this._$Ej)!=null?o:this._$Ej=new Map).has(t)&&(this._$Ej.set(t,(l=a!=null?a:i)!=null?l:this[t]),n!==!0||a!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(i=void 0),this._$AL.set(t,i)),r===!0&&this._$Em!==t&&((h=this._$Eq)!=null?h:this._$Eq=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(i){Promise.reject(i)}const t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){var s,r;if(!this.isUpdatePending)return;if(!this.hasUpdated){if((s=this.renderRoot)!=null||(this.renderRoot=this.createRenderRoot()),this._$Ep){for(const[a,o]of this._$Ep)this[a]=o;this._$Ep=void 0}const n=this.constructor.elementProperties;if(n.size>0)for(const[a,o]of n){const{wrapped:l}=o,h=this[a];l!==!0||this._$AL.has(a)||h===void 0||this.C(a,void 0,o,h)}}let t=!1;const i=this._$AL;try{t=this.shouldUpdate(i),t?(this.willUpdate(i),(r=this._$EO)==null||r.forEach(n=>{var a;return(a=n.hostUpdate)==null?void 0:a.call(n)}),this.update(i)):this._$EM()}catch(n){throw t=!1,this._$EM(),n}t&&this._$AE(i)}willUpdate(t){}_$AE(t){var i;(i=this._$EO)==null||i.forEach(s=>{var r;return(r=s.hostUpdated)==null?void 0:r.call(s)}),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&(this._$Eq=this._$Eq.forEach(i=>this._$ET(i,this[i]))),this._$EM()}updated(t){}firstUpdated(t){}};G.elementStyles=[],G.shadowRootOptions={mode:"open"},G[it("elementProperties")]=new Map,G[it("finalized")]=new Map,Ft==null||Ft({ReactiveElement:G}),((Ri=U.reactiveElementVersions)!=null?Ri:U.reactiveElementVersions=[]).push("2.1.2");/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const st=globalThis,ye=e=>e,gt=st.trustedTypes,ve=gt?gt.createPolicy("lit-html",{createHTML:e=>e}):void 0,be="$lit$",B=`lit$${Math.random().toFixed(9).slice(2)}$`,Se="?"+B,ns=`<${Se}>`,j=document,rt=()=>j.createComment(""),nt=e=>e===null||typeof e!="object"&&typeof e!="function",Rt=Array.isArray,as=e=>Rt(e)||typeof(e==null?void 0:e[Symbol.iterator])=="function",Dt=`[ 	
\f\r]`,at=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,$e=/-->/g,we=/>/g,K=RegExp(`>|${Dt}(?:([^\\s"'>=/]+)(${Dt}*=${Dt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Ee=/'/g,Ae=/"/g,Ce=/^(?:script|style|textarea|title)$/i,os=e=>(t,...i)=>({_$litType$:e,strings:t,values:i}),T=os(1),F=Symbol.for("lit-noChange"),$=Symbol.for("lit-nothing"),xe=new WeakMap,Y=j.createTreeWalker(j,129);function Ie(e,t){if(!Rt(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return ve!==void 0?ve.createHTML(t):t}const ls=(e,t)=>{const i=e.length-1,s=[];let r,n=t===2?"<svg>":t===3?"<math>":"",a=at;for(let o=0;o<i;o++){const l=e[o];let h,c,u=-1,d=0;for(;d<l.length&&(a.lastIndex=d,c=a.exec(l),c!==null);)d=a.lastIndex,a===at?c[1]==="!--"?a=$e:c[1]!==void 0?a=we:c[2]!==void 0?(Ce.test(c[2])&&(r=RegExp("</"+c[2],"g")),a=K):c[3]!==void 0&&(a=K):a===K?c[0]===">"?(a=r!=null?r:at,u=-1):c[1]===void 0?u=-2:(u=a.lastIndex-c[2].length,h=c[1],a=c[3]===void 0?K:c[3]==='"'?Ae:Ee):a===Ae||a===Ee?a=K:a===$e||a===we?a=at:(a=K,r=void 0);const f=a===K&&e[o+1].startsWith("/>")?" ":"";n+=a===at?l+ns:u>=0?(s.push(h),l.slice(0,u)+be+l.slice(u)+B+f):l+B+(u===-2?o:f)}return[Ie(e,n+(e[i]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]};class dt{constructor({strings:t,_$litType$:i},s){let r;this.parts=[];let n=0,a=0;const o=t.length-1,l=this.parts,[h,c]=ls(t,i);if(this.el=dt.createElement(h,s),Y.currentNode=this.el.content,i===2||i===3){const u=this.el.content.firstChild;u.replaceWith(...u.childNodes)}for(;(r=Y.nextNode())!==null&&l.length<o;){if(r.nodeType===1){if(r.hasAttributes())for(const u of r.getAttributeNames())if(u.endsWith(be)){const d=c[a++],f=r.getAttribute(u).split(B),y=/([.?@])?(.*)/.exec(d);l.push({type:1,index:n,name:y[2],strings:f,ctor:y[1]==="."?cs:y[1]==="?"?us:y[1]==="@"?ds:yt}),r.removeAttribute(u)}else u.startsWith(B)&&(l.push({type:6,index:n}),r.removeAttribute(u));if(Ce.test(r.tagName)){const u=r.textContent.split(B),d=u.length-1;if(d>0){r.textContent=gt?gt.emptyScript:"";for(let f=0;f<d;f++)r.append(u[f],rt()),Y.nextNode(),l.push({type:2,index:++n});r.append(u[d],rt())}}}else if(r.nodeType===8)if(r.data===Se)l.push({type:2,index:n});else{let u=-1;for(;(u=r.data.indexOf(B,u+1))!==-1;)l.push({type:7,index:n}),u+=B.length-1}n++}}static createElement(t,i){const s=j.createElement("template");return s.innerHTML=t,s}}function X(e,t,i=e,s){var a,o,l;if(t===F)return t;let r=s!==void 0?(a=i._$Co)==null?void 0:a[s]:i._$Cl;const n=nt(t)?void 0:t._$litDirective$;return(r==null?void 0:r.constructor)!==n&&((o=r==null?void 0:r._$AO)==null||o.call(r,!1),n===void 0?r=void 0:(r=new n(e),r._$AT(e,i,s)),s!==void 0?((l=i._$Co)!=null?l:i._$Co=[])[s]=r:i._$Cl=r),r!==void 0&&(t=X(e,r._$AS(e,t.values),r,s)),t}class hs{constructor(t,i){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=i}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){var h;const{el:{content:i},parts:s}=this._$AD,r=((h=t==null?void 0:t.creationScope)!=null?h:j).importNode(i,!0);Y.currentNode=r;let n=Y.nextNode(),a=0,o=0,l=s[0];for(;l!==void 0;){if(a===l.index){let c;l.type===2?c=new mt(n,n.nextSibling,this,t):l.type===1?c=new l.ctor(n,l.name,l.strings,this,t):l.type===6&&(c=new fs(n,this,t)),this._$AV.push(c),l=s[++o]}a!==(l==null?void 0:l.index)&&(n=Y.nextNode(),a++)}return Y.currentNode=j,r}p(t){let i=0;for(const s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,i),i+=s.strings.length-2):s._$AI(t[i])),i++}}let mt=class Vi{get _$AU(){var t,i;return(i=(t=this._$AM)==null?void 0:t._$AU)!=null?i:this._$Cv}constructor(t,i,s,r){var n;this.type=2,this._$AH=$,this._$AN=void 0,this._$AA=t,this._$AB=i,this._$AM=s,this.options=r,this._$Cv=(n=r==null?void 0:r.isConnected)!=null?n:!0}get parentNode(){let t=this._$AA.parentNode;const i=this._$AM;return i!==void 0&&(t==null?void 0:t.nodeType)===11&&(t=i.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,i=this){t=X(this,t,i),nt(t)?t===$||t==null||t===""?(this._$AH!==$&&this._$AR(),this._$AH=$):t!==this._$AH&&t!==F&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):as(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==$&&nt(this._$AH)?this._$AA.nextSibling.data=t:this.T(j.createTextNode(t)),this._$AH=t}$(t){var n;const{values:i,_$litType$:s}=t,r=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=dt.createElement(Ie(s.h,s.h[0]),this.options)),s);if(((n=this._$AH)==null?void 0:n._$AD)===r)this._$AH.p(i);else{const a=new hs(r,this),o=a.u(this.options);a.p(i),this.T(o),this._$AH=a}}_$AC(t){let i=xe.get(t.strings);return i===void 0&&xe.set(t.strings,i=new dt(t)),i}k(t){Rt(this._$AH)||(this._$AH=[],this._$AR());const i=this._$AH;let s,r=0;for(const n of t)r===i.length?i.push(s=new Vi(this.O(rt()),this.O(rt()),this,this.options)):s=i[r],s._$AI(n),r++;r<i.length&&(this._$AR(s&&s._$AB.nextSibling,r),i.length=r)}_$AR(t=this._$AA.nextSibling,i){var s;for((s=this._$AP)==null?void 0:s.call(this,!1,!0,i);t!==this._$AB;){const r=ye(t).nextSibling;ye(t).remove(),t=r}}setConnected(t){var i;this._$AM===void 0&&(this._$Cv=t,(i=this._$AP)==null||i.call(this,t))}};class yt{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,i,s,r,n){this.type=1,this._$AH=$,this._$AN=void 0,this.element=t,this.name=i,this._$AM=r,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=$}_$AI(t,i=this,s,r){const n=this.strings;let a=!1;if(n===void 0)t=X(this,t,i,0),a=!nt(t)||t!==this._$AH&&t!==F,a&&(this._$AH=t);else{const o=t;let l,h;for(t=n[0],l=0;l<n.length-1;l++)h=X(this,o[s+l],i,l),h===F&&(h=this._$AH[l]),a||(a=!nt(h)||h!==this._$AH[l]),h===$?t=$:t!==$&&(t+=(h!=null?h:"")+n[l+1]),this._$AH[l]=h}a&&!r&&this.j(t)}j(t){t===$?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t!=null?t:"")}}class cs extends yt{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===$?void 0:t}}let us=class extends yt{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==$)}},ds=class extends yt{constructor(t,i,s,r,n){super(t,i,s,r,n),this.type=5}_$AI(t,i=this){var a;if((t=(a=X(this,t,i,0))!=null?a:$)===F)return;const s=this._$AH,r=t===$&&s!==$||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,n=t!==$&&(s===$||r);r&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){var i,s;typeof this._$AH=="function"?this._$AH.call((s=(i=this.options)==null?void 0:i.host)!=null?s:this.element,t):this._$AH.handleEvent(t)}};class fs{constructor(t,i,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=i,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){X(this,t)}}const _s={I:mt},Ut=st.litHtmlPolyfillSupport;Ut==null||Ut(dt,mt),((Di=st.litHtmlVersions)!=null?Di:st.litHtmlVersions=[]).push("3.3.2");const ps=(e,t,i)=>{var n,a;const s=(n=i==null?void 0:i.renderBefore)!=null?n:t;let r=s._$litPart$;if(r===void 0){const o=(a=i==null?void 0:i.renderBefore)!=null?a:null;s._$litPart$=r=new mt(t.insertBefore(rt(),o),o,void 0,i!=null?i:{})}return r._$AI(e),r};/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const q=globalThis;let V=class extends G{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){var i,s;const t=super.createRenderRoot();return(s=(i=this.renderOptions).renderBefore)!=null||(i.renderBefore=t.firstChild),t}update(t){const i=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=ps(i,this.renderRoot,this.renderOptions)}connectedCallback(){var t;super.connectedCallback(),(t=this._$Do)==null||t.setConnected(!0)}disconnectedCallback(){var t;super.disconnectedCallback(),(t=this._$Do)==null||t.setConnected(!1)}render(){return F}};V._$litElement$=!0,V.finalized=!0,(Ui=q.litElementHydrateSupport)==null||Ui.call(q,{LitElement:V});const Bt=q.litElementPolyfillSupport;Bt==null||Bt({LitElement:V}),((Bi=q.litElementVersions)!=null?Bi:q.litElementVersions=[]).push("4.2.2");/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */let gs=class extends Event{constructor(t,i,s,r){super("context-request",{bubbles:!0,composed:!0}),this.context=t,this.contextTarget=i,this.callback=s,this.subscribe=r!=null?r:!1}};/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function Va(e){return e}/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */let Te=class{constructor(t,i,s,r){var n;if(this.subscribe=!1,this.provided=!1,this.value=void 0,this.t=(a,o)=>{this.unsubscribe&&(this.unsubscribe!==o&&(this.provided=!1,this.unsubscribe()),this.subscribe||this.unsubscribe()),this.value=a,this.host.requestUpdate(),this.provided&&!this.subscribe||(this.provided=!0,this.callback&&this.callback(a,o)),this.unsubscribe=o},this.host=t,i.context!==void 0){const a=i;this.context=a.context,this.callback=a.callback,this.subscribe=(n=a.subscribe)!=null?n:!1}else this.context=i,this.callback=s,this.subscribe=r!=null?r:!1;this.host.addController(this)}hostConnected(){this.dispatchRequest()}hostDisconnected(){this.unsubscribe&&(this.unsubscribe(),this.unsubscribe=void 0)}dispatchRequest(){this.host.dispatchEvent(new gs(this.context,this.host,this.t,this.subscribe))}};/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function k({context:e,subscribe:t}){return(i,s)=>{typeof s=="object"?s.addInitializer(function(){new Te(this,{context:e,callback:r=>{i.set.call(this,r)},subscribe:t})}):i.constructor.addInitializer(r=>{new Te(r,{context:e,callback:n=>{r[s]=n},subscribe:t})})}}/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const Vt=e=>(t,i)=>{i!==void 0?i.addInitializer(()=>{customElements.define(e,t)}):customElements.define(e,t)};/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const ms={attribute:!0,type:String,converter:pt,reflect:!1,hasChanged:zt},ys=(e=ms,t,i)=>{const{kind:s,metadata:r}=i;let n=globalThis.litPropertyMetadata.get(r);if(n===void 0&&globalThis.litPropertyMetadata.set(r,n=new Map),s==="setter"&&((e=Object.create(e)).wrapped=!0),n.set(i.name,e),s==="accessor"){const{name:a}=i;return{set(o){const l=t.get.call(this);t.set.call(this,o),this.requestUpdate(a,l,e,!0,o)},init(o){return o!==void 0&&this.C(a,void 0,e,o),o}}}if(s==="setter"){const{name:a}=i;return function(o){const l=this[a];t.call(this,o),this.requestUpdate(a,l,e,!0,o)}}throw Error("Unsupported decorator location: "+s)};function x(e){return(t,i)=>typeof i=="object"?ys(e,t,i):((s,r,n)=>{const a=r.hasOwnProperty(n);return r.constructor.createProperty(n,s),a?Object.getOwnPropertyDescriptor(r,n):void 0})(e,t,i)}/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function S(e){return x(D(C({},e),{state:!0,attribute:!1}))}/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const vs=(e,t,i)=>(i.configurable=!0,i.enumerable=!0,Reflect.decorate&&typeof t!="object"&&Object.defineProperty(e,t,i),i);/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function bs(e,t){return(i,s,r)=>{const n=a=>{var o,l;return(l=(o=a.renderRoot)==null?void 0:o.querySelector(e))!=null?l:null};return vs(i,s,{get(){return n(this)}})}}var Ss="M4 7V21H18V23H4C2.9 23 2 22.1 2 21V7H4M20 3C21.1 3 22 3.9 22 5V17C22 18.1 21.1 19 20 19H8C6.9 19 6 18.1 6 17V5C6 3.9 6.9 3 8 3H11.18C11.6 1.84 12.7 1 14 1C15.3 1 16.4 1.84 16.82 3H20M14 3C13.45 3 13 3.45 13 4C13 4.55 13.45 5 14 5C14.55 5 15 4.55 15 4C15 3.45 14.55 3 14 3M10 7V5H8V17H20V5H18V7M15 15H10V13H15M18 11H10V9H18V11Z",$s="M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z",ws="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z",Es="M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z";const As=36e5,Oe=Symbol.for("constructDateFrom");function Le(e,t){return typeof e=="function"?e(t):e&&typeof e=="object"&&Oe in e?e[Oe](t):e instanceof Date?new e.constructor(t):new Date(t)}function Cs(e,t){return Le(e,e)}function xs(e,t,i){return Le(e,+Cs(e)+t)}function Is(e,t,i){return xs(e,t*As)}function Ts(e,t){if(e.length!==t.length)return!1;for(let i=0;i<e.length;i++)if(!Object.is(e[i],t[i]))return!1;return!0}function Os(e,t=Ts){let i=null;function s(...r){if(i&&Object.is(i.lastThis,this)&&t(r,i.lastArgs))return i.lastResult;const n=e.apply(this,r);return i={lastResult:n,lastArgs:r,lastThis:this},n}return s.clear=function(){i=null},s}const Ls="states",Ne="hassRegistries",Ht="hassInternationalization",Ns="hassApi",ks="hassConfig",ke="hassFormatters",Pe=_t`
  :host {
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body);
    -webkit-font-smoothing: var(--ha-font-smoothing);
    -moz-osx-font-smoothing: var(--ha-moz-osx-font-smoothing);
    font-size: var(--ha-font-size-m);
    font-weight: var(--ha-font-weight-normal);
    line-height: var(--ha-line-height-normal);
  }

  h1 {
    font-family: var(--ha-font-family-heading);
    -webkit-font-smoothing: var(--ha-font-smoothing);
    -moz-osx-font-smoothing: var(--ha-moz-osx-font-smoothing);
    font-size: var(--ha-font-size-2xl);
    font-weight: var(--ha-font-weight-normal);
    line-height: var(--ha-line-height-condensed);
  }

  a { color: var(--primary-color); }
  .secondary { color: var(--secondary-text-color); }
`,Me=e=>{var t;return(t=e.name)==null?void 0:t.trim()},Fe=e=>{var t;return(t=e.name_by_user||e.name)==null?void 0:t.trim()},J=e=>e.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),ze=async(e,t)=>{var i,s;if((i=navigator.clipboard)!=null&&i.writeText)try{await navigator.clipboard.writeText(e);return}catch(l){}let r=document.activeElement;for(;(s=r==null?void 0:r.shadowRoot)!=null&&s.activeElement;)r=r.shadowRoot.activeElement;const n=t||(r==null?void 0:r.getRootNode())||document.body,a=n.nodeType===Node.DOCUMENT_NODE?document.body:n,o=document.createElement("textarea");o.value=e,o.setAttribute("readonly",""),o.style.position="fixed",o.style.top="0",o.style.left="0",o.style.opacity="0",a.appendChild(o);try{if(o.select(),!document.execCommand("copy"))throw new Error("Copy to clipboard failed")}finally{o.remove(),r==null||r.focus()}},Re=(e,t,i)=>{const s=(t==null?void 0:t.time_zone)==="local"||i==null?void 0:i.time_zone;let r;return(t==null?void 0:t.time_format)==="12"&&(r=!0),(t==null?void 0:t.time_format)==="24"&&(r=!1),new Intl.DateTimeFormat(t==null?void 0:t.language,{year:"numeric",month:"long",day:"numeric",hour:"numeric",minute:"2-digit",second:"2-digit",timeZone:s,hour12:r}).format(e)},jt=(e,t,i)=>e.dispatchEvent(new CustomEvent(t,{detail:i,bubbles:!0,composed:!0})),De=(e,t)=>jt(e,"hass-notification",t),Ps=(e,t)=>window.alert(t.text),Ms={title:"States",description1:"Set the current state representation of an entity within Home Assistant.",description2:"If the entity belongs to a device, there will be no actual communication with that device.",entity:"Entity",state:"State",attributes:"Attributes",state_attributes:"State attributes (YAML, optional)",set_state:"Set state",current_entities:"Current entity states",filter_entities:"Filter entities",filter_states:"Filter states",filter_attributes:"Filter attributes",no_entities:"No entities",more_info:"More information",alert_entity_field:"Entity is a mandatory field",last_updated:"Last updated",last_changed:"Last changed",copy_id:"Copy ID to clipboard"},g=(e,t)=>{const i=e.localize(t);if(i&&i!==t)return i;const s="ui.panel.config.tools.tabs.states.";return t.startsWith(s)&&Ms[t.slice(s.length)]||t};function ot(e,t,i,s){var r=arguments.length,n=r<3?t:s===null?s=Object.getOwnPropertyDescriptor(t,i):s,a;if(typeof Reflect=="object"&&typeof Reflect.decorate=="function")n=Reflect.decorate(e,t,i,s);else for(var o=e.length-1;o>=0;o--)(a=e[o])&&(n=(r<3?a(n):r>3?a(t,i,n):a(t,i))||n);return r>3&&n&&Object.defineProperty(t,i,n),n}typeof SuppressedError=="function"&&SuppressedError;/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const vt={ATTRIBUTE:1,CHILD:2},Kt=e=>(...t)=>({_$litDirective$:e,values:t});let Yt=class{constructor(t){}get _$AU(){return this._$AM._$AU}_$AT(t,i,s){this._$Ct=t,this._$AM=i,this._$Ci=s}_$AS(t,i){return this.update(t,i)}update(t,i){return this.render(...i)}};/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const{I:Fs}=_s,Ue=e=>e,zs=e=>e.strings===void 0,Be=()=>document.createComment(""),lt=(e,t,i)=>{var n;const s=e._$AA.parentNode,r=t===void 0?e._$AB:t._$AA;if(i===void 0){const a=s.insertBefore(Be(),r),o=s.insertBefore(Be(),r);i=new Fs(a,o,e,e.options)}else{const a=i._$AB.nextSibling,o=i._$AM,l=o!==e;if(l){let h;(n=i._$AQ)==null||n.call(i,e),i._$AM=e,i._$AP!==void 0&&(h=e._$AU)!==o._$AU&&i._$AP(h)}if(a!==r||l){let h=i._$AA;for(;h!==a;){const c=Ue(h).nextSibling;Ue(s).insertBefore(h,r),h=c}}}return i},W=(e,t,i=e)=>(e._$AI(t,i),e),Rs={},Ds=(e,t=Rs)=>e._$AH=t,Us=e=>e._$AH,qt=e=>{e._$AR(),e._$AA.remove()};/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const ht=(e,t)=>{var s;const i=e._$AN;if(i===void 0)return!1;for(const r of i)(s=r._$AO)==null||s.call(r,t,!1),ht(r,t);return!0},bt=e=>{let t,i;do{if((t=e._$AM)===void 0)break;i=t._$AN,i.delete(e),e=t}while((i==null?void 0:i.size)===0)},Ve=e=>{for(let t;t=e._$AM;e=t){let i=t._$AN;if(i===void 0)t._$AN=i=new Set;else if(i.has(e))break;i.add(e),Hs(t)}};function Bs(e){this._$AN!==void 0?(bt(this),this._$AM=e,Ve(this)):this._$AM=e}function Vs(e,t=!1,i=0){const s=this._$AH,r=this._$AN;if(r!==void 0&&r.size!==0)if(t)if(Array.isArray(s))for(let n=i;n<s.length;n++)ht(s[n],!1),bt(s[n]);else s!=null&&(ht(s,!1),bt(s));else ht(this,e)}const Hs=e=>{var t,i;e.type==vt.CHILD&&((t=e._$AP)!=null||(e._$AP=Vs),(i=e._$AQ)!=null||(e._$AQ=Bs))};class js extends Yt{constructor(){super(...arguments),this._$AN=void 0}_$AT(t,i,s){super._$AT(t,i,s),Ve(this),this.isConnected=t._$AU}_$AO(t,i=!0){var s,r;t!==this.isConnected&&(this.isConnected=t,t?(s=this.reconnected)==null||s.call(this):(r=this.disconnected)==null||r.call(this)),i&&(ht(this,t),bt(this))}setValue(t){if(zs(this._$Ct))this._$Ct._$AI(t,this);else{const i=[...this._$Ct._$AH];i[this._$Ci]=t,this._$Ct._$AI(i,this,0)}}disconnected(){}reconnected(){}}/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const He=(e,t,i)=>{const s=new Map;for(let r=t;r<=i;r++)s.set(e[r],r);return s},Ks=Kt(class extends Yt{constructor(e){if(super(e),e.type!==vt.CHILD)throw Error("repeat() can only be used in text expressions")}dt(e,t,i){let s;i===void 0?i=t:t!==void 0&&(s=t);const r=[],n=[];let a=0;for(const o of e)r[a]=s?s(o,a):a,n[a]=i(o,a),a++;return{values:n,keys:r}}render(e,t,i){return this.dt(e,t,i).values}update(e,[t,i,s]){var A;const r=Us(e),{values:n,keys:a}=this.dt(t,i,s);if(!Array.isArray(r))return this.ut=a,n;const o=(A=this.ut)!=null?A:this.ut=[],l=[];let h,c,u=0,d=r.length-1,f=0,y=n.length-1;for(;u<=d&&f<=y;)if(r[u]===null)u++;else if(r[d]===null)d--;else if(o[u]===a[f])l[f]=W(r[u],n[f]),u++,f++;else if(o[d]===a[y])l[y]=W(r[d],n[y]),d--,y--;else if(o[u]===a[y])l[y]=W(r[u],n[y]),lt(e,l[y+1],r[u]),u++,y--;else if(o[d]===a[f])l[f]=W(r[d],n[f]),lt(e,r[u],r[d]),d--,f++;else if(h===void 0&&(h=He(a,f,y),c=He(o,u,d)),h.has(o[u]))if(h.has(o[d])){const p=c.get(a[f]),b=p!==void 0?r[p]:null;if(b===null){const m=lt(e,r[u]);W(m,n[f]),l[f]=m}else l[f]=W(b,n[f]),lt(e,r[u],b),r[p]=null;f++}else qt(r[d]),d--;else qt(r[u]),u++;for(;f<=y;){const p=lt(e,l[y+1]);W(p,n[f]),l[f++]=p}for(;u<=d;){const p=r[u++];p!==null&&qt(p)}return this.ut=a,Ds(e,l),F}});/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */class Ot extends Event{constructor(t){super(Ot.eventName,{bubbles:!1}),this.first=t.first,this.last=t.last}}Ot.eventName="rangeChanged";class Lt extends Event{constructor(t){super(Lt.eventName,{bubbles:!1}),this.first=t.first,this.last=t.last}}Lt.eventName="visibilityChanged";class Nt extends Event{constructor(){super(Nt.eventName,{bubbles:!1})}}Nt.eventName="unpinned";/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */class Ys{constructor(t){this._element=null;const i=t!=null?t:window;this._node=i,t&&(this._element=t)}get element(){return this._element||document.scrollingElement||document.documentElement}get scrollTop(){return this.element.scrollTop||window.scrollY}get scrollLeft(){return this.element.scrollLeft||window.scrollX}get scrollHeight(){return this.element.scrollHeight}get scrollWidth(){return this.element.scrollWidth}get viewportHeight(){return this._element?this._element.getBoundingClientRect().height:window.innerHeight}get viewportWidth(){return this._element?this._element.getBoundingClientRect().width:window.innerWidth}get maxScrollTop(){return this.scrollHeight-this.viewportHeight}get maxScrollLeft(){return this.scrollWidth-this.viewportWidth}}class qs extends Ys{constructor(t,i){super(i),this._clients=new Set,this._retarget=null,this._end=null,this.__destination=null,this.correctingScrollError=!1,this._checkForArrival=this._checkForArrival.bind(this),this._updateManagedScrollTo=this._updateManagedScrollTo.bind(this),this.scrollTo=this.scrollTo.bind(this),this.scrollBy=this.scrollBy.bind(this);const s=this._node;this._originalScrollTo=s.scrollTo,this._originalScrollBy=s.scrollBy,this._originalScroll=s.scroll,this._attach(t)}get _destination(){return this.__destination}get scrolling(){return this._destination!==null}scrollTo(t,i){const s=typeof t=="number"&&typeof i=="number"?{left:t,top:i}:t;this._scrollTo(s)}scrollBy(t,i){const s=typeof t=="number"&&typeof i=="number"?{left:t,top:i}:t;s.top!==void 0&&(s.top+=this.scrollTop),s.left!==void 0&&(s.left+=this.scrollLeft),this._scrollTo(s)}_nativeScrollTo(t){this._originalScrollTo.bind(this._element||window)(t)}_scrollTo(t,i=null,s=null){this._end!==null&&this._end(),t.behavior==="smooth"?(this._setDestination(t),this._retarget=i,this._end=s):this._resetScrollState(),this._nativeScrollTo(t)}_setDestination(t){let{top:i,left:s}=t;return i=i===void 0?void 0:Math.max(0,Math.min(i,this.maxScrollTop)),s=s===void 0?void 0:Math.max(0,Math.min(s,this.maxScrollLeft)),this._destination!==null&&s===this._destination.left&&i===this._destination.top?!1:(this.__destination={top:i,left:s,behavior:"smooth"},!0)}_resetScrollState(){this.__destination=null,this._retarget=null,this._end=null}_updateManagedScrollTo(t){this._destination&&this._setDestination(t)&&this._nativeScrollTo(this._destination)}managedScrollTo(t,i,s){return this._scrollTo(t,i,s),this._updateManagedScrollTo}correctScrollError(t){this.correctingScrollError=!0,requestAnimationFrame(()=>requestAnimationFrame(()=>this.correctingScrollError=!1)),this._nativeScrollTo(t),this._retarget&&this._setDestination(this._retarget()),this._destination&&this._nativeScrollTo(this._destination)}_checkForArrival(){if(this._destination!==null){const{scrollTop:t,scrollLeft:i}=this;let{top:s,left:r}=this._destination;s=Math.min(s||0,this.maxScrollTop),r=Math.min(r||0,this.maxScrollLeft);const n=Math.abs(s-t),a=Math.abs(r-i);n<1&&a<1&&(this._end&&this._end(),this._resetScrollState())}}detach(t){return this._clients.delete(t),this._clients.size===0&&(this._node.scrollTo=this._originalScrollTo,this._node.scrollBy=this._originalScrollBy,this._node.scroll=this._originalScroll,this._node.removeEventListener("scroll",this._checkForArrival)),null}_attach(t){this._clients.add(t),this._clients.size===1&&(this._node.scrollTo=this.scrollTo,this._node.scrollBy=this.scrollBy,this._node.scroll=this.scrollTo,this._node.addEventListener("scroll",this._checkForArrival))}}/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */let je=typeof window!="undefined"?window.ResizeObserver:void 0;const Wt=Symbol("virtualizerRef"),St="virtualizer-sizer";let Ke;class Ws{constructor(t){if(this._benchmarkStart=null,this._layout=null,this._clippingAncestors=[],this._scrollSize=null,this._scrollError=null,this._childrenPos=null,this._childMeasurements=null,this._toBeMeasured=new Map,this._rangeChanged=!0,this._itemsChanged=!0,this._visibilityChanged=!0,this._scrollerController=null,this._isScroller=!1,this._sizer=null,this._hostElementRO=null,this._childrenRO=null,this._mutationObserver=null,this._scrollEventListeners=[],this._scrollEventListenerOptions={passive:!0},this._loadListener=this._childLoaded.bind(this),this._scrollIntoViewTarget=null,this._updateScrollIntoViewCoordinates=null,this._items=[],this._first=-1,this._last=-1,this._firstVisible=-1,this._lastVisible=-1,this._scheduled=new WeakSet,this._measureCallback=null,this._measureChildOverride=null,this._layoutCompletePromise=null,this._layoutCompleteResolver=null,this._layoutCompleteRejecter=null,this._pendingLayoutComplete=null,this._layoutInitialized=null,this._connected=!1,!t)throw new Error("Virtualizer constructor requires a configuration object");if(t.hostElement)this._init(t);else throw new Error('Virtualizer configuration requires the "hostElement" property')}set items(t){Array.isArray(t)&&t!==this._items&&(this._itemsChanged=!0,this._items=t,this._schedule(this._updateLayout))}_init(t){this._isScroller=!!t.scroller,this._initHostElement(t);const i=t.layout||{};this._layoutInitialized=this._initLayout(i)}_initObservers(){this._mutationObserver=new MutationObserver(this._finishDOMUpdate.bind(this)),this._hostElementRO=new je(()=>this._hostElementSizeChanged()),this._childrenRO=new je(this._childrenSizeChanged.bind(this))}_initHostElement(t){const i=this._hostElement=t.hostElement;this._applyVirtualizerStyles(),i[Wt]=this}connected(){this._initObservers();const t=this._isScroller;this._clippingAncestors=Xs(this._hostElement,t),this._scrollerController=new qs(this,this._clippingAncestors[0]),this._schedule(this._updateLayout),this._observeAndListen(),this._connected=!0}_observeAndListen(){this._mutationObserver.observe(this._hostElement,{childList:!0}),this._hostElementRO.observe(this._hostElement),this._scrollEventListeners.push(window),window.addEventListener("scroll",this,this._scrollEventListenerOptions),this._clippingAncestors.forEach(t=>{t.addEventListener("scroll",this,this._scrollEventListenerOptions),this._scrollEventListeners.push(t),this._hostElementRO.observe(t)}),this._hostElementRO.observe(this._scrollerController.element),this._children.forEach(t=>this._childrenRO.observe(t)),this._scrollEventListeners.forEach(t=>t.addEventListener("scroll",this,this._scrollEventListenerOptions))}disconnected(){var t,i,s,r;this._scrollEventListeners.forEach(n=>n.removeEventListener("scroll",this,this._scrollEventListenerOptions)),this._scrollEventListeners=[],this._clippingAncestors=[],(t=this._scrollerController)==null||t.detach(this),this._scrollerController=null,(i=this._mutationObserver)==null||i.disconnect(),this._mutationObserver=null,(s=this._hostElementRO)==null||s.disconnect(),this._hostElementRO=null,(r=this._childrenRO)==null||r.disconnect(),this._childrenRO=null,this._rejectLayoutCompletePromise("disconnected"),this._connected=!1}_applyVirtualizerStyles(){const i=this._hostElement.style;i.display=i.display||"block",i.position=i.position||"relative",i.contain=i.contain||"size layout",this._isScroller&&(i.overflow=i.overflow||"auto",i.minHeight=i.minHeight||"150px")}_getSizer(){const t=this._hostElement;if(!this._sizer){let i=t.querySelector(`[${St}]`);i||(i=document.createElement("div"),i.setAttribute(St,""),t.appendChild(i)),Object.assign(i.style,{position:"absolute",margin:"-2px 0 0 0",padding:0,visibility:"hidden",fontSize:"2px"}),i.textContent="&nbsp;",i.setAttribute(St,""),this._sizer=i}return this._sizer}async updateLayoutConfig(t){await this._layoutInitialized;const i=t.type||Ke;if(typeof i=="function"&&this._layout instanceof i){const s=C({},t);return delete s.type,this._layout.config=s,!0}return!1}async _initLayout(t){let i,s;if(typeof t.type=="function"){s=t.type;const r=C({},t);delete r.type,i=r}else i=t;s===void 0&&(Ke=s=(await Promise.resolve().then(function(){return Pa})).FlowLayout),this._layout=new s(r=>this._handleLayoutMessage(r),i),this._layout.measureChildren&&typeof this._layout.updateItemSizes=="function"&&(typeof this._layout.measureChildren=="function"&&(this._measureChildOverride=this._layout.measureChildren),this._measureCallback=this._layout.updateItemSizes.bind(this._layout)),this._layout.listenForChildLoadEvents&&this._hostElement.addEventListener("load",this._loadListener,!0),this._schedule(this._updateLayout)}startBenchmarking(){this._benchmarkStart===null&&(this._benchmarkStart=window.performance.now())}stopBenchmarking(){if(this._benchmarkStart!==null){const t=window.performance.now(),i=t-this._benchmarkStart,r=performance.getEntriesByName("uv-virtualizing","measure").filter(n=>n.startTime>=this._benchmarkStart&&n.startTime<t).reduce((n,a)=>n+a.duration,0);return this._benchmarkStart=null,{timeElapsed:i,virtualizationTime:r}}return null}_measureChildren(){const t={},i=this._children,s=this._measureChildOverride||this._measureChild;for(let r=0;r<i.length;r++){const n=i[r],a=this._first+r;(this._itemsChanged||this._toBeMeasured.has(n))&&(t[a]=s.call(this,n,this._items[a]))}this._childMeasurements=t,this._schedule(this._updateLayout),this._toBeMeasured.clear()}_measureChild(t){const{width:i,height:s}=t.getBoundingClientRect();return Object.assign({width:i,height:s},Qs(t))}async _schedule(t){this._scheduled.has(t)||(this._scheduled.add(t),await Promise.resolve(),this._scheduled.delete(t),t.call(this))}async _updateDOM(t){this._scrollSize=t.scrollSize,this._adjustRange(t.range),this._childrenPos=t.childPositions,this._scrollError=t.scrollError||null;const{_rangeChanged:i,_itemsChanged:s}=this;this._visibilityChanged&&(this._notifyVisibility(),this._visibilityChanged=!1),(i||s)&&(this._notifyRange(),this._rangeChanged=!1),this._finishDOMUpdate()}_finishDOMUpdate(){this._connected&&(this._children.forEach(t=>this._childrenRO.observe(t)),this._checkScrollIntoViewTarget(this._childrenPos),this._positionChildren(this._childrenPos),this._sizeHostElement(this._scrollSize),this._correctScrollError(),this._benchmarkStart&&"mark"in window.performance&&window.performance.mark("uv-end"))}_updateLayout(){this._layout&&this._connected&&(this._layout.items=this._items,this._updateView(),this._childMeasurements!==null&&(this._measureCallback&&this._measureCallback(this._childMeasurements),this._childMeasurements=null),this._layout.reflowIfNeeded(),this._benchmarkStart&&"mark"in window.performance&&window.performance.mark("uv-end"))}_handleScrollEvent(){var t;if(this._benchmarkStart&&"mark"in window.performance){try{window.performance.measure("uv-virtualizing","uv-start","uv-end")}catch(i){console.warn("Error measuring performance data: ",i)}window.performance.mark("uv-start")}this._scrollerController.correctingScrollError===!1&&((t=this._layout)==null||t.unpin()),this._schedule(this._updateLayout)}handleEvent(t){t.type==="scroll"?(t.currentTarget===window||this._clippingAncestors.includes(t.currentTarget))&&this._handleScrollEvent():console.warn("event not handled",t)}_handleLayoutMessage(t){t.type==="stateChanged"?this._updateDOM(t):t.type==="visibilityChanged"?(this._firstVisible=t.firstVisible,this._lastVisible=t.lastVisible,this._notifyVisibility()):t.type==="unpinned"&&this._hostElement.dispatchEvent(new Nt)}get _children(){const t=[];let i=this._hostElement.firstElementChild;for(;i;)i.hasAttribute(St)||t.push(i),i=i.nextElementSibling;return t}_updateView(){var r;const t=this._hostElement,i=(r=this._scrollerController)==null?void 0:r.element,s=this._layout;if(t&&i&&s){let n,a,o,l;const h=t.getBoundingClientRect();n=0,a=0,o=window.innerHeight,l=window.innerWidth;const c=this._clippingAncestors.map(m=>m.getBoundingClientRect());c.unshift(h);for(const m of c)n=Math.max(n,m.top),a=Math.max(a,m.left),o=Math.min(o,m.bottom),l=Math.min(l,m.right);const u=i.getBoundingClientRect(),d={left:h.left-u.left,top:h.top-u.top},f={width:i.scrollWidth,height:i.scrollHeight},y=n-h.top+t.scrollTop,A=a-h.left+t.scrollLeft,p=Math.max(0,o-n),b=Math.max(0,l-a);s.viewportSize={width:b,height:p},s.viewportScroll={top:y,left:A},s.totalScrollSize=f,s.offsetWithinScroller=d}}_sizeHostElement(t){const s=t&&t.width!==null?Math.min(82e5,t.width):0,r=t&&t.height!==null?Math.min(82e5,t.height):0;if(this._isScroller)this._getSizer().style.transform=`translate(${s}px, ${r}px)`;else{const n=this._hostElement.style;n.minWidth=s?`${s}px`:"100%",n.minHeight=r?`${r}px`:"100%"}}_positionChildren(t){t&&t.forEach(({top:i,left:s,width:r,height:n,xOffset:a,yOffset:o},l)=>{const h=this._children[l-this._first];h&&(h.style.position="absolute",h.style.boxSizing="border-box",h.style.transform=`translate(${s}px, ${i}px)`,r!==void 0&&(h.style.width=r+"px"),n!==void 0&&(h.style.height=n+"px"),h.style.left=a===void 0?null:a+"px",h.style.top=o===void 0?null:o+"px")})}async _adjustRange(t){const{_first:i,_last:s,_firstVisible:r,_lastVisible:n}=this;this._first=t.first,this._last=t.last,this._firstVisible=t.firstVisible,this._lastVisible=t.lastVisible,this._rangeChanged=this._rangeChanged||this._first!==i||this._last!==s,this._visibilityChanged=this._visibilityChanged||this._firstVisible!==r||this._lastVisible!==n}_correctScrollError(){if(this._scrollError){const{scrollTop:t,scrollLeft:i}=this._scrollerController,{top:s,left:r}=this._scrollError;this._scrollError=null,this._scrollerController.correctScrollError({top:t-s,left:i-r})}}element(t){var i;return t===1/0&&(t=this._items.length-1),((i=this._items)==null?void 0:i[t])===void 0?void 0:{scrollIntoView:(s={})=>this._scrollElementIntoView(D(C({},s),{index:t}))}}_scrollElementIntoView(t){if(t.index>=this._first&&t.index<=this._last)this._children[t.index-this._first].scrollIntoView(t);else if(t.index=Math.min(t.index,this._items.length-1),t.behavior==="smooth"){const i=this._layout.getScrollIntoViewCoordinates(t),{behavior:s}=t;this._updateScrollIntoViewCoordinates=this._scrollerController.managedScrollTo(Object.assign(i,{behavior:s}),()=>this._layout.getScrollIntoViewCoordinates(t),()=>this._scrollIntoViewTarget=null),this._scrollIntoViewTarget=t}else this._layout.pin=t}_checkScrollIntoViewTarget(t){const{index:i}=this._scrollIntoViewTarget||{};i&&(t!=null&&t.has(i))&&this._updateScrollIntoViewCoordinates(this._layout.getScrollIntoViewCoordinates(this._scrollIntoViewTarget))}_notifyRange(){this._hostElement.dispatchEvent(new Ot({first:this._first,last:this._last}))}_notifyVisibility(){this._hostElement.dispatchEvent(new Lt({first:this._firstVisible,last:this._lastVisible}))}get layoutComplete(){return this._layoutCompletePromise||(this._layoutCompletePromise=new Promise((t,i)=>{this._layoutCompleteResolver=t,this._layoutCompleteRejecter=i})),this._layoutCompletePromise}_rejectLayoutCompletePromise(t){this._layoutCompleteRejecter!==null&&this._layoutCompleteRejecter(t),this._resetLayoutCompleteState()}_scheduleLayoutComplete(){this._layoutCompletePromise&&this._pendingLayoutComplete===null&&(this._pendingLayoutComplete=requestAnimationFrame(()=>requestAnimationFrame(()=>this._resolveLayoutCompletePromise())))}_resolveLayoutCompletePromise(){this._layoutCompleteResolver!==null&&this._layoutCompleteResolver(),this._resetLayoutCompleteState()}_resetLayoutCompleteState(){this._layoutCompletePromise=null,this._layoutCompleteResolver=null,this._layoutCompleteRejecter=null,this._pendingLayoutComplete=null}_hostElementSizeChanged(){this._schedule(this._updateLayout)}_childLoaded(){}_childrenSizeChanged(t){var i;if((i=this._layout)!=null&&i.measureChildren){for(const s of t)this._toBeMeasured.set(s.target,s.contentRect);this._measureChildren()}this._scheduleLayoutComplete(),this._itemsChanged=!1,this._rangeChanged=!1}}function Qs(e){const t=window.getComputedStyle(e);return{marginTop:$t(t.marginTop),marginRight:$t(t.marginRight),marginBottom:$t(t.marginBottom),marginLeft:$t(t.marginLeft)}}function $t(e){const t=e?parseFloat(e):NaN;return Number.isNaN(t)?0:t}function Ye(e){if(e.assignedSlot!==null)return e.assignedSlot;if(e.parentElement!==null)return e.parentElement;const t=e.parentNode;return t&&t.nodeType===Node.DOCUMENT_FRAGMENT_NODE&&t.host||null}function Gs(e,t=!1){const i=[];let s=t?e:Ye(e);for(;s!==null;)i.push(s),s=Ye(s);return i}function Xs(e,t=!1){let i=!1;return Gs(e,t).filter(s=>{if(i)return!1;const r=getComputedStyle(s);return i=r.position==="fixed",r.overflow!=="visible"})}/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const qe=e=>e,We=(e,t)=>T`${t}: ${JSON.stringify(e,null,2)}`;class Js extends js{constructor(t){if(super(t),this._virtualizer=null,this._first=0,this._last=-1,this._renderItem=(i,s)=>We(i,s+this._first),this._keyFunction=(i,s)=>qe(i,s+this._first),this._items=[],t.type!==vt.CHILD)throw new Error("The virtualize directive can only be used in child expressions")}render(t){t&&this._setFunctions(t);const i=[];if(this._first>=0&&this._last>=this._first)for(let s=this._first;s<=this._last;s++)i.push(this._items[s]);return Ks(i,this._keyFunction,this._renderItem)}update(t,[i]){this._setFunctions(i);const s=this._items!==i.items;return this._items=i.items||[],this._virtualizer?this._updateVirtualizerConfig(t,i):this._initialize(t,i),s?F:this.render()}async _updateVirtualizerConfig(t,i){if(!await this._virtualizer.updateLayoutConfig(i.layout||{})){const r=t.parentNode;this._makeVirtualizer(r,i)}this._virtualizer.items=this._items}_setFunctions(t){const{renderItem:i,keyFunction:s}=t;i&&(this._renderItem=(r,n)=>i(r,n+this._first)),s&&(this._keyFunction=(r,n)=>s(r,n+this._first))}_makeVirtualizer(t,i){this._virtualizer&&this._virtualizer.disconnected();const{layout:s,scroller:r,items:n}=i;this._virtualizer=new Ws({hostElement:t,layout:s,scroller:r}),this._virtualizer.items=n,this._virtualizer.connected()}_initialize(t,i){const s=t.parentNode;s&&s.nodeType===1&&(s.addEventListener("rangeChanged",r=>{this._first=r.first,this._last=r.last,this.setValue(this.render())}),this._makeVirtualizer(s,i))}disconnected(){var t;(t=this._virtualizer)==null||t.disconnected()}reconnected(){var t;(t=this._virtualizer)==null||t.connected()}}const Zs=Kt(Js);/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */class Z extends V{constructor(){super(...arguments),this.items=[],this.renderItem=We,this.keyFunction=qe,this.layout={},this.scroller=!1}createRenderRoot(){return this}render(){const{items:t,renderItem:i,keyFunction:s,layout:r,scroller:n}=this;return T`${Zs({items:t,renderItem:i,keyFunction:s,layout:r,scroller:n})}`}element(t){var i;return(i=this[Wt])==null?void 0:i.element(t)}get layoutComplete(){var t;return(t=this[Wt])==null?void 0:t.layoutComplete}scrollToIndex(t,i="start"){var s;(s=this.element(t))==null||s.scrollIntoView({block:i})}}ot([x({attribute:!1})],Z.prototype,"items",void 0),ot([x()],Z.prototype,"renderItem",void 0),ot([x()],Z.prototype,"keyFunction",void 0),ot([x({attribute:!1})],Z.prototype,"layout",void 0),ot([x({reflect:!0,type:Boolean})],Z.prototype,"scroller",void 0);/*! js-yaml 5.6.0 https://github.com/nodeca/js-yaml @license MIT */var v=Symbol("NOT_RESOLVED");function I(e,t){var i,s,r,n,a,o;return{tagName:e,nodeKind:"scalar",implicit:(i=t.implicit)!=null?i:!1,matchByTagPrefix:(s=t.matchByTagPrefix)!=null?s:!1,implicitFirstChars:(r=t.implicitFirstChars)!=null?r:null,resolve:t.resolve,checkPattern:(n=t.checkPattern)!=null?n:(l=>t.resolve(l,!1,e)!==v),identify:t.identify,represent:(a=t.represent)!=null?a:(l=>String(l)),representTagName:(o=t.representTagName)!=null?o:(()=>e)}}function Qt(e,t){var s,r,n,a;const i=t.finalize===void 0;return{tagName:e,nodeKind:"sequence",implicit:!1,matchByTagPrefix:(s=t.matchByTagPrefix)!=null?s:!1,create:t.create,addItem:t.addItem,finalize:(r=t.finalize)!=null?r:(o=>o),carrierIsResult:i,identify:t.identify,represent:(n=t.represent)!=null?n:(o=>o),representTagName:(a=t.representTagName)!=null?a:(()=>e)}}function wt(e,t){var s,r,n,a;const i=t.finalize===void 0;return{tagName:e,nodeKind:"mapping",implicit:!1,matchByTagPrefix:(s=t.matchByTagPrefix)!=null?s:!1,create:t.create,addPair:t.addPair,has:t.has,keys:t.keys,get:t.get,finalize:(r=t.finalize)!=null?r:(o=>o),carrierIsResult:i,identify:t.identify,represent:(n=t.represent)!=null?n:(o=>o),representTagName:(a=t.representTagName)!=null?a:(()=>e)}}var tr=I("tag:yaml.org,2002:str",{resolve:e=>e,identify:e=>typeof e=="string"}),er=["","~","null","Null","NULL"],ir=I("tag:yaml.org,2002:null",{implicit:!0,implicitFirstChars:["","~","n","N"],resolve:e=>er.indexOf(e)!==-1?null:v,identify:e=>e===null,represent:()=>"null"}),sr=I("tag:yaml.org,2002:null",{implicit:!0,implicitFirstChars:["n"],resolve:(e,t)=>e==="null"||t&&e===""?null:v,identify:e=>e===null,represent:()=>"null"}),rr=["","~","null","Null","NULL"],nr=I("tag:yaml.org,2002:null",{implicit:!0,implicitFirstChars:["","~","n","N"],resolve:e=>rr.indexOf(e)!==-1?null:v,identify:e=>e===null,represent:()=>"null"}),ar=["true","True","TRUE"],or=["false","False","FALSE"],lr=I("tag:yaml.org,2002:bool",{implicit:!0,implicitFirstChars:["t","T","f","F"],resolve:e=>ar.indexOf(e)!==-1?!0:or.indexOf(e)!==-1?!1:v,identify:e=>Object.prototype.toString.call(e)==="[object Boolean]",represent:e=>e?"true":"false"}),hr=["true"],cr=["false"],ur=I("tag:yaml.org,2002:bool",{implicit:!0,implicitFirstChars:["t","f"],resolve:e=>hr.indexOf(e)!==-1?!0:cr.indexOf(e)!==-1?!1:v,identify:e=>Object.prototype.toString.call(e)==="[object Boolean]",represent:e=>e?"true":"false"}),dr=["true","True","TRUE","y","Y","yes","Yes","YES","on","On","ON"],fr=["false","False","FALSE","n","N","no","No","NO","off","Off","OFF"],_r=I("tag:yaml.org,2002:bool",{implicit:!0,implicitFirstChars:["y","Y","n","N","t","T","f","F","o","O"],resolve:e=>dr.indexOf(e)!==-1?!0:fr.indexOf(e)!==-1?!1:v,identify:e=>Object.prototype.toString.call(e)==="[object Boolean]",represent:e=>e?"true":"false"}),pr=new RegExp("^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$"),gr=new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");function mr(e){let t=e,i=1;return(t[0]==="-"||t[0]==="+")&&(t[0]==="-"&&(i=-1),t=t.slice(1)),t.startsWith("0b")?i*parseInt(t.slice(2),2):t.startsWith("0o")?i*parseInt(t.slice(2),8):t.startsWith("0x")?i*parseInt(t.slice(2),16):i*parseInt(t,10)}function Qe(e){return pr.test(e)}function yr(e,t){if(t){if(!gr.test(e))return v}else if(!Qe(e))return v;const i=mr(e);return Number.isFinite(i)?i:v}var Ge=I("tag:yaml.org,2002:int",{implicit:!0,implicitFirstChars:["-","+",..."0123456789"],resolve:yr,checkPattern:Qe,identify:e=>Number.isInteger(e)&&!Object.is(e,-0)&&e.toString(10).indexOf("e")<0,represent:e=>e.toString(10)}),vr=new RegExp("^-?(?:0|[1-9][0-9]*)$"),br=new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");function Sr(e){let t=e,i=1;return(t[0]==="-"||t[0]==="+")&&(t[0]==="-"&&(i=-1),t=t.slice(1)),t.startsWith("0b")?i*parseInt(t.slice(2),2):t.startsWith("0o")?i*parseInt(t.slice(2),8):t.startsWith("0x")?i*parseInt(t.slice(2),16):i*parseInt(t,10)}function Xe(e){return vr.test(e)}function $r(e,t){if(t){if(!br.test(e))return v}else if(!Xe(e))return v;const i=Sr(e);return Number.isFinite(i)?i:v}var wr=I("tag:yaml.org,2002:int",{implicit:!0,implicitFirstChars:["-",..."0123456789"],resolve:$r,checkPattern:Xe,identify:e=>Number.isInteger(e)&&!Object.is(e,-0)&&e.toString(10).indexOf("e")<0,represent:e=>e.toString(10)}),Er=new RegExp("^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$");function Ar(e){let t=e.replace(/_/g,""),i=1;if((t[0]==="-"||t[0]==="+")&&(t[0]==="-"&&(i=-1),t=t.slice(1)),t.startsWith("0b"))return i*parseInt(t.slice(2),2);if(t.startsWith("0x"))return i*parseInt(t.slice(2),16);if(t.includes(":")){let s=0;for(const r of t.split(":"))s=s*60+Number(r);return i*s}return t!=="0"&&t[0]==="0"?i*parseInt(t,8):i*parseInt(t,10)}function Je(e){return Er.test(e)}function Cr(e){if(!Je(e))return v;const t=Ar(e);return Number.isFinite(t)?t:v}var Gt=I("tag:yaml.org,2002:int",{implicit:!0,implicitFirstChars:["-","+",..."0123456789"],resolve:Cr,checkPattern:Je,identify:e=>Number.isInteger(e)&&!Object.is(e,-0)&&e.toString(10).indexOf("e")<0,represent:e=>e.toString(10)}),xr=new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"),Ir=new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");function Ze(e){return xr.test(e)}function Tr(e){if(!Ze(e))return v;let t=e.toLowerCase();const i=t[0]==="-"?-1:1;if("+-".includes(t[0])&&(t=t.slice(1)),t===".inf")return i===1?Number.POSITIVE_INFINITY:Number.NEGATIVE_INFINITY;if(t===".nan")return NaN;const s=i*parseFloat(t);return Number.isFinite(s)||Ir.test(e)?s:v}function Or(e){if(isNaN(e))return".nan";if(e===Number.POSITIVE_INFINITY)return".inf";if(e===Number.NEGATIVE_INFINITY)return"-.inf";if(Object.is(e,-0))return"-0.0";const t=e.toString(10);return/^[-+]?[0-9]+e/.test(t)?t.replace("e",".e"):t}var ti=I("tag:yaml.org,2002:float",{implicit:!0,implicitFirstChars:["-","+",".",..."0123456789"],resolve:Tr,checkPattern:Ze,identify:e=>typeof e=="number"&&(!Number.isInteger(e)||Object.is(e,-0)||e.toString(10).indexOf("e")>=0),represent:Or}),Lr=new RegExp("^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$"),Nr=new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");function ei(e){return Lr.test(e)}function kr(e,t){if(t){if(!Nr.test(e))return v;let s=e.toLowerCase();const r=s[0]==="-"?-1:1;if("+-".includes(s[0])&&(s=s.slice(1)),s===".inf")return r===1?Number.POSITIVE_INFINITY:Number.NEGATIVE_INFINITY;if(s===".nan")return NaN;const n=r*parseFloat(s);return Number.isFinite(n)?n:v}if(!ei(e))return v;const i=Number(e);return Number.isFinite(i)?i:v}function Pr(e){if(isNaN(e))return".nan";if(e===Number.POSITIVE_INFINITY)return".inf";if(e===Number.NEGATIVE_INFINITY)return"-.inf";if(Object.is(e,-0))return"-0.0";const t=e.toString(10);return/^[-+]?[0-9]+e/.test(t)?t.replace("e",".e"):t}var Mr=I("tag:yaml.org,2002:float",{implicit:!0,implicitFirstChars:["-",..."0123456789"],resolve:kr,checkPattern:ei,identify:e=>typeof e=="number"&&(!Number.isInteger(e)||Object.is(e,-0)||e.toString(10).indexOf("e")>=0),represent:Pr}),Fr=new RegExp("^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"),zr=new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");function ii(e){return Fr.test(e)}function Rr(e){if(!ii(e))return v;let t=e.toLowerCase().replace(/_/g,"");const i=t[0]==="-"?-1:1;if("+-".includes(t[0])&&(t=t.slice(1)),t===".inf")return i===1?Number.POSITIVE_INFINITY:Number.NEGATIVE_INFINITY;if(t===".nan")return NaN;let s=0;if(t.includes(":")){for(const r of t.split(":"))s=s*60+Number(r);s*=i}else s=i*parseFloat(t);return Number.isFinite(s)||zr.test(e)?s:v}function Dr(e){if(isNaN(e))return".nan";if(e===Number.POSITIVE_INFINITY)return".inf";if(e===Number.NEGATIVE_INFINITY)return"-.inf";if(Object.is(e,-0))return"-0.0";const t=e.toString(10);return/^[-+]?[0-9]+e/.test(t)?t.replace("e",".e"):t}var Xt=I("tag:yaml.org,2002:float",{implicit:!0,implicitFirstChars:["-","+",".",..."0123456789"],resolve:Rr,checkPattern:ii,identify:e=>typeof e=="number"&&(!Number.isInteger(e)||Object.is(e,-0)||e.toString(10).indexOf("e")>=0),represent:Dr}),Ur=I("tag:yaml.org,2002:merge",{implicit:!0,implicitFirstChars:["<"],resolve:(e,t)=>e==="<<"||t&&e===""?"<<":v,identify:()=>!1}),Br=/^[A-Za-z0-9+/]*={0,2}$/;function Vr(e){const t=e.replace(/\s/g,"");if(t.length%4!==0||!Br.test(t))return v;const i=atob(t),s=new Uint8Array(i.length);for(let r=0;r<i.length;r++)s[r]=i.charCodeAt(r);return s}function Hr(e){let t="";for(let i=0;i<e.length;i++)t+=String.fromCharCode(e[i]);return btoa(t)}var jr=I("tag:yaml.org,2002:binary",{resolve:Vr,identify:e=>Object.prototype.toString.call(e)==="[object Uint8Array]",represent:Hr}),si=new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"),ri=new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$");function ni(e,t,i,s=0,r=0,n=0,a=0){const o=new Date(Date.UTC(e,t,i,s,r,n,a));return o.setUTCFullYear(e,t,i),o}function Kr(e){return si.test(e)||ri.test(e)}function Yr(e){let t=si.exec(e);if(t===null&&(t=ri.exec(e)),t===null)return v;const i=+t[1],s=+t[2]-1,r=+t[3];if(!t[4]){const c=ni(i,s,r);return c.getUTCFullYear()!==i||c.getUTCMonth()!==s||c.getUTCDate()!==r?v:c}const n=+t[4],a=+t[5],o=+t[6];let l=0;if(n>23||a>59||o>59)return v;if(t[7]){let c=t[7].slice(0,3);for(;c.length<3;)c+="0";l=+c}const h=ni(i,s,r,n,a,o,l);if(h.getUTCFullYear()!==i||h.getUTCMonth()!==s||h.getUTCDate()!==r)return v;if(t[9]){const c=+t[10],u=+(t[11]||0);if(c>23||u>59)return v;const d=(c*60+u)*6e4;h.setTime(h.getTime()-(t[9]==="-"?-d:d))}return h}var qr=I("tag:yaml.org,2002:timestamp",{implicit:!0,implicitFirstChars:[..."0123456789"],resolve:Yr,checkPattern:Kr,identify:e=>e instanceof Date,represent:e=>e.toISOString()}),Wr=Qt("tag:yaml.org,2002:seq",{create:()=>[],addItem:(e,t)=>{e.push(t)},identify:Array.isArray});function Et(e){if(e===null||typeof e!="object"||Array.isArray(e))return!1;const t=Object.getPrototypeOf(e);return t===null||t===Object.prototype}function Qr(e,t){const i={};for(const s of t)e[s]!==void 0&&(i[s]=e[s]);return i}var Gr=Qt("tag:yaml.org,2002:omap",{create:()=>({list:[],seen:new Set}),addItem:(e,t)=>{let i;if(t instanceof Map){if(t.size!==1)return"cannot resolve an ordered map item";i=t.keys().next().value}else if(Et(t)){const s=Object.keys(t);if(s.length!==1)return"cannot resolve an ordered map item";i=s[0]}else return"cannot resolve an ordered map item";return e.seen.has(i)?"duplicate key in ordered map":(e.seen.add(i),e.list.push(t),"")},finalize:e=>e.list,identify:()=>!1}),Xr=Qt("tag:yaml.org,2002:pairs",{create:()=>[],addItem:(e,t)=>{if(t instanceof Map)return t.size!==1?"cannot resolve a pairs item":(e.push(t.entries().next().value),"");if(Object.prototype.toString.call(t)!=="[object Object]")return"cannot resolve a pairs item";const i=t,s=Object.keys(i);return s.length!==1?"cannot resolve a pairs item":(e.push([s[0],i[s[0]]]),"")},identify:()=>!1}),Jr=wt("tag:yaml.org,2002:map",{create:()=>({}),identify:Et,represent:e=>{const t=new Map;for(const i of Object.keys(e))t.set(i,e[i]);return t},addPair:(e,t,i)=>{if(t!==null&&typeof t=="object")return"object-based map does not support complex keys";const s=String(t);return s==="__proto__"?Object.defineProperty(e,s,{value:i,enumerable:!0,configurable:!0,writable:!0}):e[s]=i,""},has:(e,t)=>t!==null&&typeof t=="object"?!1:Object.prototype.hasOwnProperty.call(e,String(t)),keys:e=>Object.keys(e),get:(e,t)=>{const i=String(t);return Object.prototype.hasOwnProperty.call(e,i)?e[i]:null}}),Zr=wt("tag:yaml.org,2002:set",{create:()=>new Set,identify:e=>e instanceof Set,represent:e=>{const t=new Map;for(const i of e)t.set(i,null);return t},addPair:(e,t,i)=>i!==null?"cannot resolve a set item":(e.add(t),""),has:(e,t)=>e.has(t),keys:e=>e.keys(),get:()=>null});function tn(){return{scalar:Object.create(null),sequence:Object.create(null),mapping:Object.create(null)}}function en(){return{scalar:[],sequence:[],mapping:[]}}function sn(e){const t=[];for(const i of e){let s=t.length;for(let r=0;r<t.length;r++){const n=t[r];if(n.nodeKind===i.nodeKind&&n.tagName===i.tagName&&n.matchByTagPrefix===i.matchByTagPrefix){s=r;break}}t[s]=i}return t}var At=class Hi{constructor(t){L(this,"tags");L(this,"implicitScalarTags");L(this,"implicitScalarByFirstChar");L(this,"implicitScalarAnyFirstChar");L(this,"defaultScalarTag");L(this,"defaultSequenceTag");L(this,"defaultMappingTag");L(this,"exact");L(this,"prefix");const i=sn(t),s=[],r=tn(),n=en();for(const c of i){if(c.nodeKind==="scalar"&&c.implicit){if(c.matchByTagPrefix)throw new Error("Implicit scalar tags cannot match by tag prefix");s.push(c)}switch(c.nodeKind){case"scalar":c.matchByTagPrefix?n.scalar.push(c):r.scalar[c.tagName]=c;break;case"sequence":c.matchByTagPrefix?n.sequence.push(c):r.sequence[c.tagName]=c;break;case"mapping":c.matchByTagPrefix?n.mapping.push(c):r.mapping[c.tagName]=c}}const a=s.filter(c=>c.implicitFirstChars===null),o=new Set;for(const c of s)if(c.implicitFirstChars!==null)for(const u of c.implicitFirstChars)o.add(u);const l=new Map;for(const c of o)l.set(c,s.filter(u=>u.implicitFirstChars===null||u.implicitFirstChars.indexOf(c)!==-1));const h=r.scalar["tag:yaml.org,2002:str"];if(!h)throw new Error("schema does not define the default scalar tag (tag:yaml.org,2002:str)");this.tags=i,this.implicitScalarTags=s,this.implicitScalarByFirstChar=l,this.implicitScalarAnyFirstChar=a,this.defaultScalarTag=h,this.defaultSequenceTag=r.sequence["tag:yaml.org,2002:seq"],this.defaultMappingTag=r.mapping["tag:yaml.org,2002:map"],this.exact=r,this.prefix=n}lookupScalarTag(t){const i=this.exact.scalar[t];if(i)return i;for(const s of this.prefix.scalar)if(t.startsWith(s.tagName))return s}lookupSequenceTag(t){const i=this.exact.sequence[t];if(i)return i;for(const s of this.prefix.sequence)if(t.startsWith(s.tagName))return s}lookupMappingTag(t){const i=this.exact.mapping[t];if(i)return i;for(const s of this.prefix.mapping)if(t.startsWith(s.tagName))return s}resolveImplicitScalarTag(t){var r;const i=(r=this.implicitScalarByFirstChar.get(t.charAt(0)))!=null?r:this.implicitScalarAnyFirstChar;for(const n of i){const a=n.resolve(t,!1,n.tagName);if(a!==v)return{value:a,tag:n}}const s=this.defaultScalarTag;return{value:s.resolve(t,!1,s.tagName),tag:s}}checkImplicitScalarTag(t){var s;const i=(s=this.implicitScalarByFirstChar.get(t.charAt(0)))!=null?s:this.implicitScalarAnyFirstChar;for(const r of i)if(r.checkPattern(t))return r;return this.defaultScalarTag}withTags(...t){let i=[];for(const s of t)i=i.concat(s);return new Hi([...this.tags,...i])}},Jt=new At([tr,Wr,Jr]);new At([...Jt.tags,sr,ur,wr,Mr]),new At([...Jt.tags,ir,lr,Ge,ti]);var rn=new At([...Jt.tags,nr,_r,Gt,Xt,qr,Ur,jr,Gr,Xr,Zr]),nn=rn.withTags(D(C({},Gt),{checkPattern:e=>Gt.checkPattern(e)||Ge.checkPattern(e)}),D(C({},Xt),{checkPattern:e=>Xt.checkPattern(e)||ti.checkPattern(e)}));wt("tag:yaml.org,2002:map",{create:()=>new Map,addPair:(e,t,i)=>(e.set(t,i),""),has:(e,t)=>e.has(t),keys:e=>e.keys(),get:(e,t)=>e.get(t),identify:e=>e instanceof Map||Et(e),represent:e=>{if(e instanceof Map)return e;const t=new Map,i=e;for(const s of Object.keys(i))t.set(s,i[s]);return t}});var an=20,ai=256;function oi(e){if(Array.isArray(e)){let t="";for(let i=0;i<e.length;i++){if(i===an||t.length===ai)return t+"...";let s=e[i];if(Array.isArray(s))return null;i>0&&(t+=",");const r=ai-t.length;if(s==null)s="";else if(typeof s=="object"){const a=Object.prototype.toString.call(s);a==="[object Object]"?s="[object Object]":a==="[object Uint8Array]"&&(s="[Binary]")}const n=String(s);if(n.length>r)return t+n.slice(0,r)+"...";t+=n}return t}if(typeof e=="object"&&e!==null){const t=Object.prototype.toString.call(e);if(t==="[object Object]")return"[object Object]";if(t==="[object Uint8Array]")return null}return String(e)}wt("tag:yaml.org,2002:map",{create:()=>({}),identify:Et,represent:e=>{const t=new Map;for(const i of Object.keys(e))t.set(i,e[i]);return t},addPair:(e,t,i)=>{const s=oi(t);return s===null?Array.isArray(t)?"nested arrays are not supported inside keys":"binary keys are not supported":(s==="__proto__"?Object.defineProperty(e,s,{value:i,enumerable:!0,configurable:!0,writable:!0}):e[s]=i,"")},has:(e,t)=>{const i=oi(t);return i!==null&&Object.prototype.hasOwnProperty.call(e,i)},keys:e=>Object.keys(e),get:(e,t)=>{const i=String(t);return Object.prototype.hasOwnProperty.call(e,i)?e[i]:null}});var on={maxLength:79,indent:1,linesBefore:3,linesAfter:2};function Zt(e,t,i,s,r){let n="",a="";const o=Math.floor(r/2)-1;return s-t>o&&(n=" ... ",t=s-o+n.length),i-s>o&&(a=" ...",i=s+o-a.length),{str:n+e.slice(t,i).replace(/\t/g,"\u2192")+a,pos:s-t+n.length}}function te(e,t){return" ".repeat(Math.max(t-e.length,0))+e}function ln(e,t){if(!e.buffer)return null;const i=C(C({},on),t),s=/\r?\n|\r|\0/g,r=[0],n=[];let a,o=-1;for(;a=s.exec(e.buffer);)n.push(a.index),r.push(a.index+a[0].length),e.position<=a.index&&o<0&&(o=r.length-2);o<0&&(o=r.length-1);let l="";const h=Math.min(e.line+i.linesAfter,n.length).toString().length,c=i.maxLength-(i.indent+h+3);for(let d=1;d<=i.linesBefore&&!(o-d<0);d++){const f=Zt(e.buffer,r[o-d],n[o-d],e.position-(r[o]-r[o-d]),c);l=`${" ".repeat(i.indent)}${te((e.line-d+1).toString(),h)} | ${f.str}
${l}`}const u=Zt(e.buffer,r[o],n[o],e.position,c);l+=`${" ".repeat(i.indent)}${te((e.line+1).toString(),h)} | ${u.str}
`,l+=`${"-".repeat(i.indent+h+3+u.pos)}^
`;for(let d=1;d<=i.linesAfter&&!(o+d>=n.length);d++){const f=Zt(e.buffer,r[o+d],n[o+d],e.position-(r[o]-r[o+d]),c);l+=`${" ".repeat(i.indent)}${te((e.line+d+1).toString(),h)} | ${f.str}
`}return l.replace(/\n$/,"")}function li(e,t){let i="";return e.mark?(e.mark.name&&(i+=`in "${e.mark.name}" `),i+=`(${e.mark.line+1}:${e.mark.column+1})`,!t&&e.mark.snippet&&(i+=`

${e.mark.snippet}`),`${e.reason} ${i}`):e.reason}var hn=class ji extends Error{constructor(i,s){super();L(this,"reason");L(this,"mark");this.name="YAMLException",this.reason=i,this.mark=s,this.message=li(this,!1),Error.captureStackTrace&&Error.captureStackTrace(this,this.constructor)}toString(i){return`${this.name}: ${li(this,i)}`}static throwAt(i,s,r,n=""){let a=0,o=0;for(let h=0;h<s;h++){const c=i.charCodeAt(h);c===10?(a++,o=h+1):c===13&&(a++,i.charCodeAt(h+1)===10&&h++,o=h+1)}const l={name:n,buffer:i,position:s,line:a,column:s-o};throw l.snippet=ln(l),new ji(r,l)}},_={PLAIN:1,SINGLE_QUOTED:2,DOUBLE_QUOTED:3,LITERAL_BLOCK:4,FOLDED_BLOCK:5},tt={BLOCK:1,FLOW:2};function hi(e){switch(e){case 48:return"\0";case 97:return"\x07";case 98:return"\b";case 116:return"	";case 9:return"	";case 110:return`
`;case 118:return"\v";case 102:return"\f";case 114:return"\r";case 101:return"\x1B";case 32:return" ";case 34:return'"';case 47:return"/";case 92:return"\\";case 78:return"\x85";case 95:return"\xA0";case 76:return"\u2028";case 80:return"\u2029";default:return""}}var cn=new Array(256),un=new Array(256);for(let e=0;e<256;e++)cn[e]=hi(e)?1:0,un[e]=hi(e);Object.assign(Object.create(null),{"!":"!","!!":"tag:yaml.org,2002:"});var ci="-#;/?:@&=+$_.~*'()",dn=ci+"!,[]",ui="0123456789ABCDEF";function P(e){return"%"+ui[e>>4]+ui[e&15]}function ee(e,t){const i=t?ci:dn;let s="";for(let r=0;r<e.length;r++){let n=e.charCodeAt(r);if(n>=48&&n<=57||n>=65&&n<=90||n>=97&&n<=122||i.includes(e[r])){s+=e[r];continue}n>=55296&&n<=56319&&(n=65536+((n&1023)<<10)+(e.charCodeAt(++r)&1023)),n<128?s+=P(n):n<2048?s+=P(192|n>>6)+P(128|n&63):n<65536?s+=P(224|n>>12)+P(128|n>>6&63)+P(128|n&63):s+=P(240|n>>18)+P(128|n>>12&63)+P(128|n>>6&63)+P(128|n&63)}return s}function di(e){let t=e;return t.charCodeAt(0)===33?(t=t.slice(1),`!${ee(t,!0)}`):t.slice(0,18)==="tag:yaml.org,2002:"?`!!${ee(t.slice(18),!0)}`:`!<${ee(t,!1)}>`}var Q=Symbol("INVALID");function fn(e){const t=new Set([e.defaultScalarTag,e.defaultSequenceTag,e.defaultMappingTag].filter(n=>n!==void 0)),i=e.implicitScalarTags,s=e.tags.filter(n=>!(n.nodeKind==="scalar"&&n.implicit)&&!t.has(n)),r=e.tags.filter(n=>t.has(n));return[...i.map(n=>({tag:n,implicitTag:!0})),...s.map(n=>({tag:n,implicitTag:!1})),...r.map(n=>({tag:n,implicitTag:!0}))]}function _n(e,t){for(let i=0,s=e.representTypes.length;i<s;i+=1){const{tag:r,implicitTag:n}=e.representTypes[i];if(r.identify(t)){let a;return r.matchByTagPrefix?a=r.representTagName(t):a=r.tagName,{tag:r,tagName:a,implicitTag:n}}}return null}function ct(e,t){if(!e.noRefs&&t!==null&&typeof t=="object"){const h=e.refs.get(t);if(h)return h.anchor===void 0&&(h.anchor=`ref_${e.refCounter++}`),{kind:"alias",anchor:h.anchor}}const i=_n(e,t);if(!i){if(t===void 0||e.skipInvalid)return Q;throw new hn(`unacceptable kind of an object to dump ${Object.prototype.toString.call(t)}`)}const{tag:s,tagName:r,implicitTag:n}=i,a=n?r:di(r);if(s.nodeKind==="scalar")return{kind:"scalar",tag:a,tagged:!n,style:_.PLAIN,value:s.represent(t)};if(s.nodeKind==="sequence"){const h=s.represent(t),c={kind:"sequence",tag:a,tagged:!n,style:tt.BLOCK,items:[]};e.noRefs||e.refs.set(t,c);for(let u=0,d=h.length;u<d;u+=1){let f=ct(e,h[u]);f===Q&&h[u]===void 0&&(f=ct(e,null)),f!==Q&&c.items.push(f)}return c}const o=s.represent(t),l={kind:"mapping",tag:a,tagged:!n,style:tt.BLOCK,items:[]};e.noRefs||e.refs.set(t,l);for(const[h,c]of o){const u=ct(e,h);if(u===Q)continue;const d=ct(e,c);d!==Q&&l.items.push({key:u,value:d})}return l}function pn(e,t,i={}){var r,n;const s=ct({representTypes:fn(t),noRefs:(r=i.noRefs)!=null?r:!1,skipInvalid:(n=i.skipInvalid)!=null?n:!1,refs:new Map,refCounter:0},e);return[{contents:s===Q?null:s,directives:[]}]}var gn=Symbol("visit:break"),fi=Symbol("visit:skip");function Ct(e,t,i){const s=t(e,i);if(s===gn)return!0;if(s===fi)return!1;const r=i.depth+1;switch(e.kind){case"sequence":for(const n of e.items)if(Ct(n,t,{depth:r,parent:e,isKey:!1}))return!0;break;case"mapping":for(const{key:n,value:a}of e.items)if(Ct(n,t,{depth:r,parent:e,isKey:!0})||Ct(a,t,{depth:r,parent:e,isKey:!1}))return!0}return!1}function _i(e,t){for(const i of e)if(i.contents&&Ct(i.contents,t,{depth:0,parent:null,isKey:!1}))return}function xt(e,t){return(e&1<<t)!==0}var pi={applyQuoteFlowKeysOption:mn,doubleQuoteForInvisibles:yn,doubleQuoteWhitespaceOnly:vn,applyForceQuotesOption:bn,tryLongOrMultilineAsBlock:Sn,forbidRootBlockScalarWithIndentIndicator:$n,quoteInvalidPlain:wn,fallbackToDoubleQuoted:En};function gi(e){return e.presenterOptions.quoteStyle==="single"&&xt(e.allowedStylesMask,_.SINGLE_QUOTED)?_.SINGLE_QUOTED:_.DOUBLE_QUOTED}function mn(e){e.presenterOptions.quoteFlowKeys&&(!e.isKey||!e.flowOnly||e.style!==_.PLAIN||(e.style=_.DOUBLE_QUOTED))}function yn(e){e.style===_.PLAIN&&/[\t\x7F-\xA0\u2028\u2029\uFEFF\uFFFE\uFFFF]/.test(e.node.value)&&(e.style=_.DOUBLE_QUOTED)}function vn(e){e.style===_.PLAIN&&/^\s+$/.test(e.node.value)&&(e.style=_.DOUBLE_QUOTED)}function bn(e){e.presenterOptions.forceQuotes&&(e.isKey||e.style!==_.PLAIN||e.node.tag===e.presenterOptions.schema.defaultScalarTag.tagName&&(e.style=e.node.value.includes(`
`)?_.DOUBLE_QUOTED:gi(e)))}function Sn(e){if(e.style!==_.PLAIN||e.isKey)return;const t=e.node.value,i=t.indexOf(`
`)!==-1;if(!xt(e.allowedStylesMask,_.LITERAL_BLOCK)){i&&(e.style=_.DOUBLE_QUOTED);return}const s=e.presenterOptions.lineWidth;if(s===-1){i&&(e.style=_.LITERAL_BLOCK);return}const r=Math.max(Math.min(s,40),s-e.shiftOfContent);let n=0,a=!1;for(;n<=t.length;){let o=t.length;const l=t.indexOf(`
`,n);l!==-1&&(o=l);const h=t.slice(n,o);if(h.length>r&&h[0]!==" "&&/ [^ \t]/.test(h)&&(a=!0),l===-1)break;n=l+1}a?e.style=_.FOLDED_BLOCK:i&&(e.style=_.LITERAL_BLOCK)}function $n(e){e.parent===null&&(e.style!==_.LITERAL_BLOCK&&e.style!==_.FOLDED_BLOCK||/^\n* /.test(e.node.value)&&(e.style=_.DOUBLE_QUOTED))}function wn(e){e.style===_.PLAIN&&!xt(e.allowedStylesMask,_.PLAIN)&&(e.style=gi(e))}function En(e){xt(e.allowedStylesMask,e.style)||(e.style=_.DOUBLE_QUOTED)}function ut(e,t){return e|1<<t}var An="[\\x09\\x0A\\x0D\\x20-\\x7E\\x85\\xA0-\\uD7FF\\uE000-\\uFFFD\\u{10000}-\\u{10FFFF}]",Cn="[\\n\\r]",xn="\\uFEFF",ie="[ \\t]",mi=`(?:(?!(?:${Cn}|${xn}))${An})`,It=`(?:(?!${ie})${mi})`,yi="[\\x09\\x20-\\uD7FF\\uE000-\\uFFFF\\u{10000}-\\u{10FFFF}]",vi="[-?:,\\[\\]{}#&*!|>'\"%@`]",In="[,\\[\\]{}]",se=It,re=`(?:(?!${In})${It})`,Tn=`(?:(?:(?!${vi})${It})|[?:-](?=${se}))`,On=`(?:(?:(?!${vi})${It})|[?:-](?=${re}))`,bi=`(?:(?:(?![:#])${se})|:(?=${se}))#*`,Si=`(?:(?:(?![:#])${re})|:(?=${re}))#*`,$i=`(?:${ie}*${bi})*`,wi=`(?:${ie}*${Si})*`,Ei=`${Tn}#*${$i}`,Ai=`${On}#*${wi}`,Ln=Ei,Nn=Ai,kn=`\\n+${bi}${$i}`,Pn=`\\n+${Si}${wi}`,Mn=`${Ei}(?:${kn})*`,Fn=`${Ai}(?:${Pn})*`,zn=new RegExp(`^(?:${Mn})$`,"u"),Rn=new RegExp(`^(?:${Fn})$`,"u"),Dn=new RegExp(`^(?:${Ln})$`,"u"),Un=new RegExp(`^(?:${Nn})$`,"u"),Bn=new RegExp(`^(?:${yi})*$`,"u"),Vn=new RegExp(`^(?:${yi}|\\n)*$`,"u"),Hn=new RegExp(`^(?:${mi}|\\n)*$`,"u"),jn=/^(?:---|\.\.\.)(?=$|[ \t\n\r])/,ne=/^(?:---|\.\.\.)(?=$|[ \t\n\r])/m;function Kn(e){const t=e.node.value;if(t!==""){if(!(e.isKey?e.flowOnly?Un:Dn:e.flowOnly?Rn:zn).test(t)||e.shiftOfFirstLine===0&&jn.test(t))return!1;if(e.shiftOfContent===0){const s=t.indexOf(`
`);if(s!==-1){const r=t.slice(s+1);if(ne.test(r))return!1}}}const i=e.presenterOptions.schema.checkImplicitScalarTag(t).tagName;return!(!e.node.tagged&&i!==e.node.tag||!e.node.tagged&&t==="="&&i===e.presenterOptions.schema.defaultScalarTag.tagName)}function Yn(e){const t=e.node.value;if(!(e.isKey?Bn:Vn).test(t)||/[ \t]\n|\n[ \t]/.test(t))return!1;if(!e.isKey&&e.shiftOfContent===0){const i=t.indexOf(`
`);if(i!==-1&&ne.test(t.slice(i+1)))return!1}return!0}function qn(e){if(e.flowOnly||!Hn.test(e.node.value))return!1;const t=e.shiftOfContent-e.shiftOfParent;return!(t<1||t>9&&/^\n* /.test(e.node.value)||e.shiftOfContent===0&&ne.test(e.node.value))}function Wn(e){let t=ut(0,_.DOUBLE_QUOTED);Kn(e)&&(t=ut(t,_.PLAIN)),Yn(e)&&(t=ut(t,_.SINGLE_QUOTED)),qn(e)&&(t=ut(ut(t,_.LITERAL_BLOCK),_.FOLDED_BLOCK)),e.allowedStylesMask=t}function Qn(e){switch(e.style){case _.PLAIN:return Gn(e);case _.SINGLE_QUOTED:return Xn(e);case _.LITERAL_BLOCK:return Jn(e);case _.FOLDED_BLOCK:return Zn(e);case _.DOUBLE_QUOTED:return ta(e)}}function Gn(e){return Ci(e.node.value,e.shiftOfContent)}function Xn(e){return`'${Ci(e.node.value,e.shiftOfContent).replace(/'/g,"''")}'`}function Jn(e){const t=e.node.value;return"|"+Ii(t,e.shiftOfParent,e.shiftOfContent)+Ti(xi(t,e.shiftOfContent))}function Zn(e){const t=e.node.value,i=e.presenterOptions.lineWidth;let s=1/0;return i!==-1&&(s=Math.max(Math.min(i,40),i-e.shiftOfContent)),">"+Ii(t,e.shiftOfParent,e.shiftOfContent)+Ti(xi(ia(t,s),e.shiftOfContent))}function ta(e){return`"${na(e.node.value)}"`}function Ci(e,t){let i=e.indexOf(`
`);if(i===-1)return e;const s=" ".repeat(t);let r=e.slice(0,i);const n=/(\n+)([^\n]*)/g;n.lastIndex=i;let a;for(;a=n.exec(e);){const o=a[1].length,l=a[2];r+=`
`.repeat(o+1)+s+l}return r}function xi(e,t){const i=" ".repeat(t);let s=0,r="";const n=e.length;for(;s<n;){let a;const o=e.indexOf(`
`,s);o===-1?(a=e.slice(s),s=n):(a=e.slice(s,o+1),s=o+1),a.length&&a!==`
`&&(r+=i),r+=a}return r}function ea(e){return/^\n* /.test(e)}function Ii(e,t,i){const s=ea(e)?String(i-t):"",r=e[e.length-1]===`
`;return`${s}${r&&(e[e.length-2]===`
`||e===`
`)?"+":r?"":"-"}
`}function Ti(e){return e[e.length-1]===`
`?e.slice(0,-1):e}function ae(e){return e===" "||e==="	"}function Oi(e,t){if(e===""||ae(e[0]))return e;const i=/ [^ \t]/g;let s,r=0,n,a=0,o=0,l="";for(;s=i.exec(e);)o=s.index,o-r>t&&(n=a>r?a:o,l+=`
${e.slice(r,n)}`,r=n+1),a=o;return l+=`
`,e.length-r>t&&a>r?l+=`${e.slice(r,a)}
${e.slice(a+1)}`:l+=e.slice(r),l.slice(1)}function ia(e,t){const i=/(\n+)([^\n]*)/g;let s=e.indexOf(`
`);s===-1&&(s=e.length),i.lastIndex=s;let r=Oi(e.slice(0,s),t),n=e[0]===`
`||ae(e[0]),a,o;for(;o=i.exec(e);){const l=o[1],h=o[2];a=h!==""&&ae(h[0]),r+=l+(!n&&!a&&h!==""?`
`:"")+Oi(h,t),n=a}return r}var sa=/["\\\x00-\x1F\x7F-\xA0\u2028\u2029\uD800-\uDFFF\uFEFF\uFFFE\uFFFF]/gu;function ra(e){switch(e){case"\0":return"\\0";case"\x07":return"\\a";case"\b":return"\\b";case"	":return"\\t";case`
`:return"\\n";case"\v":return"\\v";case"\f":return"\\f";case"\r":return"\\r";case"\x1B":return"\\e";case'"':return'\\"';case"\\":return"\\\\";case"\x85":return"\\N";case"\xA0":return"\\_";case"\u2028":return"\\L";case"\u2029":return"\\P"}const t=e.charCodeAt(0),i=t.toString(16).toUpperCase();return t<=255?`\\x${"0".repeat(2-i.length)}${i}`:`\\u${"0".repeat(4-i.length)}${i}`}function na(e){return e.replace(sa,ra)}var Tt=10,oe={indent:2,seqNoIndent:!1,seqInlineFirst:!0,lineWidth:80,flowBracketPadding:!1,flowSkipCommaSpace:!1,flowSkipColonSpace:!1,quoteFlowKeys:!1,quoteStyle:"single",forceQuotes:!1,scalarStyleRules:Object.keys(pi).map(e=>Reflect.get(pi,e)),tagBeforeAnchor:!1};function aa(e){return e.tagged?e.tag:di(e.tag)}function oa(e){const t=C(C({},oe),e);return t.flowSkipColonSpace&&(t.quoteFlowKeys=!0),D(C({},t),{defaultScalarTagName:t.schema.defaultScalarTag.tagName,openEnded:!1})}function le(e,t){return`
${" ".repeat(e.indent*t)}`}function la(e,t,i,s,r,n){return{node:t,parent:i,level:s,isKey:r,flowOnly:n,shiftOfParent:s===0?-1:e.indent*(s-1),shiftOfContent:e.indent*Math.max(1,s),shiftOfFirstLine:r&&!n?e.indent*(s-1):s===0?0:e.indent*s,presenterOptions:e,allowedStylesMask:0,style:t.style}}function ha(e,t,i){let s="";for(let n=0,a=i.items.length;n<a;n+=1){const o=z(e,t,i.items[n],i,{}).text;n>0&&(s+=`,${e.flowSkipCommaSpace?"":" "}`),s+=o}const r=e.flowBracketPadding&&i.items.length>0?" ":"";return`[${r}${s}${r}]`}function Li(e,t,i,s){let r="";for(let n=0,a=i.items.length;n<a;n+=1){const o=z(e,t+1,i.items[n],i,{block:!0,compact:e.seqInlineFirst,isblockseq:!0}).text;(!s||r!=="")&&(r+=le(e,t)),o===""||Tt===o.charCodeAt(0)?r+="-":r+="- ",r+=o}return r}function ca(e,t,i){let s="";for(const{key:n,value:a}of i.items){let o="";s!==""&&(o+=`,${e.flowSkipCommaSpace?"":" "}`);const l=z(e,t,n,i,{iskey:!0}),h=l.text,c=z(e,t,a,i,{}).text,u=e.flowSkipColonSpace||c===""?"":" ",d=n.kind==="scalar"&&l.noBody&&(n.tagged||n.anchor!==void 0),f=n.kind==="alias"||d?" ":"";o+=`${h}${f}:${u}${c}`,s+=o}const r=e.flowBracketPadding&&s!==""?" ":"";return`{${r}${s}${r}}`}function ua(e,t,i,s){let r="";for(let n=0,a=i.items.length;n<a;n+=1){let o="";(!s||r!=="")&&(o+=le(e,t));const{key:l,value:h}=i.items[n],c=(l.kind==="mapping"||l.kind==="sequence")&&l.style===tt.BLOCK&&l.items.length!==0||l.kind==="scalar"&&(l.style===_.LITERAL_BLOCK||l.style===_.FOLDED_BLOCK),u=c?z(e,t+1,l,i,{block:!0,compact:!0,isblockseq:!he(e,l,t+1)}):z(e,t+1,l,i,{block:!0,compact:!0,iskey:!0}),d=u.text,f=l.kind==="scalar"&&l.value.indexOf(`
`)!==-1,y=d.length>1024&&/^[\s\S]{1025}/u.test(d),A=c||f||y;A&&(d&&Tt===d.charCodeAt(0)?o+="?":o+="? "),o+=d,A&&(o+=le(e,t));const p=z(e,t+1,h,i,{block:!0,compact:A,isblockseq:A&&!he(e,h,t+1)}).text,b=l.kind==="scalar"&&u.noBody&&(l.tagged||l.anchor!==void 0),m=!A&&(l.kind==="alias"||b)?" ":"";p===""||Tt===p.charCodeAt(0)?o+=`${m}:`:o+=`${m}: `,o+=p,r+=o}return r}function he(e,t,i){return t.kind==="alias"?!0:t.tagged||t.anchor!==void 0||e.indent<2&&i>0}function z(e,t,i,s,r){var A;if(i.kind==="alias")return e.openEnded=!1,{text:`*${i.anchor}`,noBody:!1};const{block:n=!1,iskey:a=!1,isblockseq:o=!1}=r;let l=(A=r.compact)!=null?A:!1;const h=i.anchor!==void 0;he(e,i,t)&&(l=!1);let c,u=i.tagged;const d=n&&(i.kind==="mapping"||i.kind==="sequence")&&i.style===tt.BLOCK&&i.items.length!==0;if(i.kind==="mapping")d?c=ua(e,t,i,l):c=ca(e,t,i);else if(i.kind==="sequence")d?e.seqNoIndent&&!o&&t>0?c=Li(e,t-1,i,l):c=Li(e,t,i,l):c=ha(e,t,i);else{const p=la(e,i,s,t,a,!n);Wn(p);for(const b of e.scalarStyleRules)b(p);c=Qn(p),e.openEnded=(p.style===_.LITERAL_BLOCK||p.style===_.FOLDED_BLOCK)&&(i.value===`
`||i.value.endsWith(`

`)),u=i.tagged||c===""&&p.flowOnly&&(s==null?void 0:s.kind)==="sequence"&&!h||p.style!==_.PLAIN&&i.tag!==e.defaultScalarTagName}(i.kind==="mapping"||i.kind==="sequence")&&!d&&(e.openEnded=!1),d&&l&&t>0&&e.indent>2&&(c=`${" ".repeat(e.indent-2)}${c}`);const f=c==="";let y=c;if(u||h){const p=[],b=u?aa(i):null,m=h?`&${i.anchor}`:null;e.tagBeforeAnchor?(b!==null&&p.push(b),m!==null&&p.push(m)):(m!==null&&p.push(m),b!==null&&p.push(b));const O=c===""||c.charCodeAt(0)===Tt?"":" ";y=`${p.join(" ")}${O}${c}`}return{text:y,noBody:f}}function da(e){return(e.kind==="sequence"||e.kind==="mapping")&&e.style===tt.BLOCK&&e.items.length!==0&&!e.tagged&&e.anchor===void 0}function fa(e){let t="";for(const i of e.directives){if(i.kind==="yaml"){t+=`%YAML ${i.version}
`;continue}const{handle:s,prefix:r}=i;t+=`%TAG ${s} ${r}
`}return t}function _a(e,t){const i=oa(t);let s="",r=!1;for(let n=0;n<e.length;n+=1){const a=e[n];i.openEnded=!1;const o=fa(a),l=o!=="",h=a.explicitStart||l||n>0&&!r;if(s+=o,a.contents===null)h&&(s+=`---
`);else if(h){const c=z(i,0,a.contents,null,{block:!0,compact:!0}).text,u=c===""?"":l||da(a.contents)?`
`:" ";s+=`---${u}${c}
`}else s+=z(i,0,a.contents,null,{block:!0,compact:!0}).text+`
`;r=a.explicitEnd||i.openEnded,r&&(s+=`...
`)}return s}var pa=D(C({},oe),{schema:nn,skipInvalid:!1,noRefs:!1,flowLevel:-1,sortKeys:!1,transform:()=>{}});function ga(e,t){const i=String(e),s=String(t);return i<s?-1:i>s?1:0}function ma(e,t){for(const s of e){let n=function(a){if(a.anchor!==void 0){const o=r.get(a.anchor);if(!o)return{kind:"alias",anchor:a.anchor};r.delete(a.anchor),a=o}if(a.kind==="sequence")for(let o=0;o<a.items.length;o++)a.items[o]=n(a.items[o]);else if(a.kind==="mapping")for(const o of a.items)o.key=n(o.key),o.value=n(o.value);return a};var i=n;const r=new Map;_i([s],a=>{a.kind!=="alias"&&a.anchor!==void 0&&r.set(a.anchor,a),a.kind==="mapping"&&a.items.sort((o,l)=>t(o.key.kind==="scalar"?o.key.value:"",l.key.kind==="scalar"?l.key.value:""))}),r.size!==0&&s.contents&&(s.contents=n(s.contents))}}function ya(e,t={}){const i=C(C({},pa),t),s=pn(e,i.schema,{noRefs:i.noRefs,skipInvalid:i.skipInvalid});return i.sortKeys&&ma(s,i.sortKeys===!0?ga:i.sortKeys),i.flowLevel>=0&&_i(s,(r,n)=>{if(!(n.depth<i.flowLevel))return(r.kind==="sequence"||r.kind==="mapping")&&(r.style=tt.FLOW),fi}),i.transform(s),_a(s,D(C({},Qr(i,Object.keys(oe))),{schema:i.schema}))}/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */const Ni=Kt(class extends Yt{constructor(e){var t;if(super(e),e.type!==vt.ATTRIBUTE||e.name!=="class"||((t=e.strings)==null?void 0:t.length)>2)throw Error("`classMap()` can only be used in the `class` attribute and must be the only part in the attribute.")}render(e){return" "+Object.keys(e).filter(t=>e[t]).join(" ")+" "}update(e,[t]){var s,r;if(this.st===void 0){this.st=new Set,e.strings!==void 0&&(this.nt=new Set(e.strings.join(" ").split(/\s/).filter(n=>n!=="")));for(const n in t)t[n]&&!((s=this.nt)!=null&&s.has(n))&&this.st.add(n);return this.render(t)}const i=e.element.classList;for(const n of this.st)n in t||(i.remove(n),this.st.delete(n));for(const n in t){const a=!!t[n];a===this.st.has(n)||(r=this.nt)!=null&&r.has(n)||(a?(i.add(n),this.st.add(n)):(i.remove(n),this.st.delete(n)))}return F}});var va=Object.defineProperty,ba=Object.getOwnPropertyDescriptor,M=(e,t,i,s)=>{for(var r=s>1?void 0:s?ba(t,i):t,n=e.length-1,a;n>=0;n--)(a=e[n])&&(r=(s?a(t,i,r):a(r))||r);return s&&r&&va(t,i,r),r};class Sa extends Z{}customElements.get("uix-tools-virtualizer")||customElements.define("uix-tools-virtualizer",Sa);const $a=()=>{};let N=class extends V{constructor(){super(...arguments),this.entities=[],this.narrow=!1,this.virtualize=!0,this.showAttributes=!0,this.showDevice=!0,this.showArea=!0,this._renderStateItem=(t,i)=>{var s,r,n,a,o,l;if(!t||i===void 0)return $;const h=(r=(s=this._registries)==null?void 0:s.entities)==null?void 0:r[t.entity_id],c=h!=null&&h.device_id?(a=(n=this._registries)==null?void 0:n.devices)==null?void 0:a[h.device_id]:void 0,u=(h==null?void 0:h.area_id)||(c==null?void 0:c.area_id),d=u?(l=(o=this._registries)==null?void 0:o.areas)==null?void 0:l[u]:void 0,f=c?Fe(c):void 0,y=d?Me(d):void 0;return T`
      <div
        class=${Ni({row:!0,odd:i%2===0,even:i%2!==0})}
        role="row"
        aria-rowindex=${i+3}
      >
        <div class="cell" role="cell">
          <span class="padded">
            <div class="id-name-container">
              <div class="id-name-row">
                <ha-svg-icon
                  @click=${this._copyEntity}
                  @keydown=${this._iconKeyDown}
                  role="button"
                  tabindex="0"
                  .entity=${t}
                  aria-label=${g(this._i18n,"ui.panel.config.tools.tabs.states.copy_id")}
                  alt=${g(this._i18n,"ui.panel.config.tools.tabs.states.copy_id")}
                  title=${g(this._i18n,"ui.panel.config.tools.tabs.states.copy_id")}
                  .path=${Ss}
                ></ha-svg-icon>
                <a href="#" .entity=${t} @click=${this._entitySelected}
                  >${t.entity_id}</a
                >
              </div>
              <div class="id-name-row">
                <ha-svg-icon
                  @click=${this._entityMoreInfo}
                  @keydown=${this._iconKeyDown}
                  role="button"
                  tabindex="0"
                  .entity=${t}
                  aria-label=${g(this._i18n,"ui.panel.config.tools.tabs.states.more_info")}
                  alt=${g(this._i18n,"ui.panel.config.tools.tabs.states.more_info")}
                  title=${g(this._i18n,"ui.panel.config.tools.tabs.states.more_info")}
                  .path=${ws}
                ></ha-svg-icon>
                <span class="secondary">
                  ${this._formatters.formatEntityName(t,{type:"entity"})}
                </span>
              </div>
            </div>
          </span>
        </div>
        <div class="cell" role="cell">
          <span class="padded">${t.state}</span>
        </div>
        <div class="cell" role="cell">
          <span class="padded">${f||"\u2014"}</span>
        </div>
        <div class="cell" role="cell">
          <span class="padded">${y||"\u2014"}</span>
        </div>
        <div class="cell" role="cell">
          <span class="padded">${this._attributeString(t)}</span>
        </div>
      </div>
    `},this._copyEntity=async t=>{t.preventDefault();const i=t.currentTarget.entity;await ze(i.entity_id,document.body),De(this,{message:g(this._i18n,"ui.common.copied_clipboard")})}}willUpdate(t){super.willUpdate(t),(!this.hasUpdated&&this.virtualize||t.has("virtualize")&&this.virtualize)&&$a()}render(){if(!this._i18n||!this._registries||!this._formatters)return $;const t=!this.narrow&&this.showAttributes,i=!this.narrow&&this.showDevice,s=!this.narrow&&this.showArea;return T`
      <div
        class=${Ni({entities:!0,"hide-attributes":!t,"hide-device":!i,"hide-area":!s,"hide-extra":this.narrow})}
        role="table"
      >
        <div class="row" role="row" aria-rowindex="1">
          <div class="header" role="columnheader">
            <span class="padded">
              ${g(this._i18n,"ui.panel.config.tools.tabs.states.entity")}
            </span>
          </div>
          <div class="header" role="columnheader">
            <span class="padded">
              ${g(this._i18n,"ui.panel.config.tools.tabs.states.state")}
            </span>
          </div>
          <div class="header" role="columnheader" ?hidden=${!i}>
            <span class="padded">
              ${g(this._i18n,"ui.panel.config.entities.picker.headers.device")}
            </span>
          </div>
          <div class="header" role="columnheader" ?hidden=${!s}>
            <span class="padded">
              ${g(this._i18n,"ui.panel.config.generic.headers.area")}
            </span>
          </div>
          <div class="header" role="columnheader">
            <span class="padded">
              ${g(this._i18n,"ui.panel.config.tools.tabs.states.attributes")}
            </span>
          </div>
        </div>
        <div class="row filters" role="row" aria-rowindex="2">
          <div class="header filter-entities" role="columnheader">
            <slot name="filter-entities"></slot>
          </div>
          <div class="header filter-states" role="columnheader">
            <slot name="filter-states"></slot>
          </div>
          <div class="header filter-devices" role="columnheader">
            <slot name="filter-devices"></slot>
          </div>
          <div class="header filter-areas" role="columnheader">
            <slot name="filter-areas"></slot>
          </div>
          <div class="header filter-attributes" role="columnheader">
            <slot name="filter-attributes"></slot>
          </div>
        </div>
        ${this.entities.length===0?T` <div class="row" role="row" aria-rowindex="3">
                <div class="cell" role="cell" aria-colspan="5">
                  <span class="padded">
                    ${g(this._i18n,"ui.panel.config.tools.tabs.states.no_entities")}
                  </span>
                </div>
              </div>`:$}
        ${this.virtualize?T`<uix-tools-virtualizer
                .items=${this.entities}
                .renderItem=${this._renderStateItem}
              >
              </uix-tools-virtualizer>`:this.entities.map((r,n)=>this._renderStateItem(r,n))}
      </div>
    `}_formatAttributeValue(t){return Array.isArray(t)&&t.some(i=>i instanceof Object)||!Array.isArray(t)&&t instanceof Object?`
${ya(t)}`:Array.isArray(t)?t.join(", "):t}_attributeString(t){return t&&t.attributes?Object.keys(t.attributes).map(i=>`${i}: ${this._formatAttributeValue(t.attributes[i])}
`):""}_iconKeyDown(t){(t.key==="Enter"||t.key===" ")&&(t.preventDefault(),t.currentTarget.click())}_entityMoreInfo(t){t.preventDefault();const i=t.currentTarget.entity;jt(this,"hass-more-info",{entityId:i.entity_id})}_entitySelected(t){t.preventDefault();const i=t.currentTarget.entity;jt(this,"states-tool-entity-selected",{entity:i})}static get styles(){return[Pe,_t`
        :host {
          display: block;
          max-width: 100%;
          overflow-x: auto;
        }

        :host([virtualize]) {
          height: 100%;
          overflow: auto;
        }

        .entities {
          width: 100%;
        }

        .entities .row {
          display: flex;
          width: 100%;
        }

        .entities .odd .cell {
          background-color: var(--table-row-background-color, #fff);
        }

        .entities .even .cell {
          background-color: var(--table-row-alternative-background-color, #eee);
        }

        .header,
        .cell {
          min-width: 200px;
          flex: 1;
          display: flex;
          margin: 0 1px 0 1px;
        }

        .header {
          font-weight: bold;
          text-align: var(--float-start);
          direction: var(--direction);
        }

        .header .padded {
          padding: 0 8px;
        }

        .filters .header {
          background-color: var(--table-row-alternative-background-color, #eee);
          --mdc-text-field-fill-color: var(
            --table-row-alternative-background-color,
            #eee
          );
        }

        .cell {
          word-break: break-word;
          vertical-align: top;
          direction: ltr;
        }

        .cell .padded {
          padding: var(--ha-space-1);
        }

        .entities .row .header:nth-child(1),
        .entities .row .cell:nth-child(1) {
          min-width: 300px;
          width: 30%;
          flex: 2;
        }

        .entities .row .header:nth-child(5),
        .entities .row .cell:nth-child(5) {
          flex: 2;
        }

        .entities .row .cell:nth-child(5) {
          white-space: pre-wrap;
        }

        .hide-device .filter-devices {
          display: none;
        }

        .hide-device .row .header:nth-child(3),
        .hide-device .row .cell:nth-child(3) {
          display: none;
        }

        .hide-area .filter-areas {
          display: none;
        }

        .hide-area .row .header:nth-child(4),
        .hide-area .row .cell:nth-child(4) {
          display: none;
        }

        .hide-attributes .filter-attributes {
          display: none;
        }

        .hide-attributes .row .header:nth-child(5),
        .hide-attributes .row .cell:nth-child(5) {
          display: none;
        }

        .hide-extra .row .header:nth-child(3),
        .hide-extra .row .cell:nth-child(3),
        .hide-extra .row .header:nth-child(4),
        .hide-extra .row .cell:nth-child(4) {
          display: none;
        }

        .hide-extra .filter-devices,
        .hide-extra .filter-areas {
          display: none;
        }

        .entities ha-svg-icon {
          --mdc-icon-size: 20px;
          padding: var(--ha-space-1);
          cursor: pointer;
          flex-shrink: 0;
          margin-right: var(--ha-space-2);
          margin-inline-end: var(--ha-space-2);
          margin-inline-start: initial;
        }

        .entities ha-svg-icon:focus-visible {
          outline: 2px solid var(--primary-color);
          outline-offset: 2px;
        }

        .entities a {
          color: var(--primary-color);
        }

        .entities .id-name-container {
          display: flex;
          flex-direction: column;
        }

        .entities .id-name-row {
          display: flex;
          align-items: center;
        }
      `]}};M([x({attribute:!1})],N.prototype,"entities",2),M([x({type:Boolean,attribute:"narrow"})],N.prototype,"narrow",2),M([x({type:Boolean,attribute:"virtualize",reflect:!0})],N.prototype,"virtualize",2),M([x({attribute:!1})],N.prototype,"showAttributes",2),M([x({attribute:!1})],N.prototype,"showDevice",2),M([x({attribute:!1})],N.prototype,"showArea",2),M([S(),k({context:Ht,subscribe:!0})],N.prototype,"_i18n",2),M([S(),k({context:Ne,subscribe:!0})],N.prototype,"_registries",2),M([S(),k({context:ke,subscribe:!0})],N.prototype,"_formatters",2),N=M([Vt("uix-tools-state-renderer")],N);var wa=Object.defineProperty,Ea=Object.getOwnPropertyDescriptor,E=(e,t,i,s)=>{for(var r=s>1?void 0:s?Ea(t,i):t,n=e.length-1,a;n>=0;n--)(a=e[n])&&(r=(s?a(t,i,r):a(r))||r);return s&&r&&wa(t,i,r),r};const Aa=100;let w=class extends V{constructor(){super(...arguments),this._error="",this._entityId="",this._entityFilter="",this._stateFilter="",this._attributeFilter="",this._deviceFilter="",this._areaFilter="",this._state="",this._stateAttributes={},this._expanded=!1,this._validJSON=!0,this._showAttributes=localStorage.getItem("devToolsShowAttributes")!=="false",this._showDevice=localStorage.getItem("devToolsShowDevice")!=="false",this._showArea=localStorage.getItem("devToolsShowArea")!=="false",this.narrow=!1,this._filteredEntities=Os((e,t,i,s,r,n,a,o,l,h)=>this._applyFiltersOnEntities(e,t,i,s,r,n,a,o,l,h))}render(){if(!this._states||!this._registries||!this._i18n||!this._api||!this._config||!this._formatters)return $;const e=this._filteredEntities(this._entityFilter,this._stateFilter,this._attributeFilter,this._deviceFilter,this._areaFilter,!this.narrow&&this._showDevice,this._states,this._registries.entities,this._registries.devices,this._registries.areas);return T`
      <div class="heading">
        <h1>
          ${g(this._i18n,"ui.panel.config.tools.tabs.states.current_entities")}
        </h1>
        ${this.narrow?$:T`
                <div class="filters-toggles">
                  <ha-checkbox
                    .checked=${this._showDevice}
                    @change=${this._saveDeviceCheckboxState}
                  >
                    ${g(this._i18n,"ui.panel.config.entities.picker.headers.device")}
                  </ha-checkbox>
                  <ha-checkbox
                    .checked=${this._showArea}
                    @change=${this._saveAreaCheckboxState}
                  >
                    ${g(this._i18n,"ui.panel.config.generic.headers.area")}
                  </ha-checkbox>
                </div>
                <ha-checkbox
                  .checked=${this._showAttributes}
                  @change=${this._saveAttributeCheckboxState}
                >
                  ${g(this._i18n,"ui.panel.config.tools.tabs.states.attributes")}
                </ha-checkbox>
              `}
      </div>
      <ha-expansion-panel
        .header=${g(this._i18n,"ui.panel.config.tools.tabs.states.set_state")}
        outlined
        .expanded=${this._expanded}
        @expanded-changed=${this._expandedChanged}
      >
        <p>
          ${g(this._i18n,"ui.panel.config.tools.tabs.states.description1")}<br />
          ${g(this._i18n,"ui.panel.config.tools.tabs.states.description2")}
        </p>
        ${this._error?T`<ha-alert alert-type="error">${this._error}</ha-alert>`:$}
        <div class="state-wrapper flex-horizontal">
          <div class="inputs">
            <ha-entity-picker
              autofocus
              .value=${this._entityId}
              @value-changed=${this._entityIdChanged}
              show-entity-id
            ></ha-entity-picker>
            ${this._entityId?T`
                    <div class="entity-id">
                      <span>${this._entityId}</span>
                      <ha-icon-button
                        .path=${$s}
                        @click=${this._copyStateEntity}
                        .label=${g(this._i18n,"ui.panel.config.tools.tabs.states.copy_id")}
                      ></ha-icon-button>
                    </div>
                  `:$}
            <ha-input
              .label=${g(this._i18n,"ui.panel.config.tools.tabs.states.state")}
              required
              autocapitalize="none"
              autocomplete="off"
              .autocorrect=${!1}
              .spellcheck=${!1}
              .value=${this._state}
              @change=${this._stateChanged}
              class="state-input"
            ></ha-input>
            <p>
              ${g(this._i18n,"ui.panel.config.tools.tabs.states.state_attributes")}
            </p>
            <ha-yaml-editor
              .value=${this._stateAttributes}
              .error=${!this._validJSON}
              @value-changed=${this._yamlChanged}
              dir="ltr"
            ></ha-yaml-editor>
            <div class="button-row">
              <ha-button
                @click=${this._handleSetState}
                .disabled=${!this._validJSON}
                raised
                >${g(this._i18n,"ui.panel.config.tools.tabs.states.set_state")}</ha-button
              >
              <ha-icon-button
                @click=${this._updateEntity}
                .label=${g(this._i18n,"ui.common.refresh")}
                .path=${Es}
              ></ha-icon-button>
            </div>
          </div>
          <div class="info">
            ${this._entity?T`<p>
                      <b
                        >${g(this._i18n,"ui.panel.config.tools.tabs.states.last_changed")}:</b
                      ><br />
                      <a href=${this._historyFromLastChanged(this._entity)}
                        >${this._lastChangedString(this._entity)}</a
                      >
                    </p>
                    <p>
                      <b
                        >${g(this._i18n,"ui.panel.config.tools.tabs.states.last_updated")}:</b
                      ><br />
                      <a href=${this._historyFromLastUpdated(this._entity)}
                        >${this._lastUpdatedString(this._entity)}</a
                      >
                    </p>`:$}
          </div>
        </div>
      </ha-expansion-panel>
      <uix-tools-state-renderer
        .narrow=${this.narrow}
        .entities=${e}
        .virtualize=${e.length>Aa}
        .showAttributes=${this._showAttributes}
        .showDevice=${this._showDevice}
        .showArea=${this._showArea}
        @states-tool-entity-selected=${this._entitySelected}
      >
        <ha-input-search
          slot="filter-entities"
          .label=${g(this._i18n,"ui.panel.config.tools.tabs.states.filter_entities")}
          .value=${this._entityFilter}
          @input=${this._entityFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-states"
          .label=${g(this._i18n,"ui.panel.config.tools.tabs.states.filter_states")}
          type="search"
          .value=${this._stateFilter}
          @input=${this._stateFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-devices"
          .label=${g(this._i18n,"ui.panel.config.entities.picker.headers.device")}
          type="search"
          .value=${this._deviceFilter}
          @input=${this._deviceFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-areas"
          .label=${g(this._i18n,"ui.panel.config.generic.headers.area")}
          type="search"
          .value=${this._areaFilter}
          @input=${this._areaFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-attributes"
          .label=${g(this._i18n,"ui.panel.config.tools.tabs.states.filter_attributes")}
          type="search"
          .value=${this._attributeFilter}
          @input=${this._attributeFilterChanged}
        ></ha-input-search>
      </uix-tools-state-renderer>
    `}async _copyStateEntity(e){e.preventDefault(),await ze(this._entityId),De(this,{message:g(this._i18n,"ui.common.copied_clipboard")})}_entitySelected(e){const t=e.detail.entity;this._entityId=t.entity_id,this._entity=t,this._state=t.state,this._stateAttributes=t.attributes,this._updateEditor(),this._expanded=!0,e.preventDefault(),window.scrollTo({top:0})}_updateEditor(){var e;(e=this._yamlEditor)==null||e.setValue(this._stateAttributes)}_entityIdChanged(e){this._entityId=e.detail.value,this._updateEntity()}_updateEntity(){const e=this._entityId?this._states[this._entityId]:void 0;if(!e){this._entity=void 0,this._state="",this._stateAttributes={},this._updateEditor();return}this._entity=e,this._state=e.state,this._stateAttributes=e.attributes,this._updateEditor(),this._expanded=!0}_stateChanged(e){var t;this._state=(t=e.target.value)!=null?t:""}_entityFilterChanged(e){var t;this._entityFilter=(t=e.target.value)!=null?t:""}_stateFilterChanged(e){var t;this._stateFilter=(t=e.target.value)!=null?t:""}_attributeFilterChanged(e){var t;this._attributeFilter=(t=e.target.value)!=null?t:""}_deviceFilterChanged(e){var t;this._deviceFilter=(t=e.target.value)!=null?t:""}_areaFilterChanged(e){var t;this._areaFilter=(t=e.target.value)!=null?t:""}_getHistoryURL(e,t){const i=new Date(t),s=Is(i,-1).toISOString();return`/history?entity_id=${e}&start_date=${s}`}_historyFromLastChanged(e){return this._getHistoryURL(e.entity_id,e.last_changed)}_historyFromLastUpdated(e){return this._getHistoryURL(e.entity_id,e.last_updated)}_expandedChanged(e){this._expanded=e.detail.expanded,e.detail.expanded||setTimeout(()=>{window.dispatchEvent(new Event("scroll"))},100)}async _handleSetState(){var e;if(this._error="",!this._entityId){Ps(this,{text:g(this._i18n,"ui.panel.config.tools.tabs.states.alert_entity_field")});return}this._updateEditor();try{await this._api.callApi("POST","states/"+this._entityId,{state:this._state,attributes:this._stateAttributes})}catch(t){this._error=((e=t.body)==null?void 0:e.message)||"Unknown error"}}_applyFiltersOnEntities(e,t,i,s,r,n,a,o,l,h){const c=e&&RegExp(J(e).replace(/\\\*/g,".*"),"i"),u=t&&RegExp(J(t).replace(/\\\*/g,".*"),"i"),d=s&&RegExp(J(s).replace(/\\\*/g,".*"),"i"),f=r&&RegExp(J(r).replace(/\\\*/g,".*"),"i");let y,A,p=!1;if(i){const b=i.indexOf(":");p=b!==-1;const m=p?i.substring(0,b).trim():i,O=p?i.substring(b+1).trim():i;y=RegExp(J(m).replace(/\\\*/g,".*"),"i"),A=p?RegExp(J(O).replace(/\\\*/g,".*"),"i"):y}return Object.values(a).filter(b=>{if(c&&!c.test(b.entity_id)&&!c.test(this._formatters.formatEntityName(b,n?{type:"entity"}:void 0))||u&&!u.test(b.state))return!1;if(d){const m=o[b.entity_id],O=m!=null&&m.device_id?l[m.device_id]:void 0,R=O?Fe(O):void 0;if(!R||!d.test(R))return!1}if(f){const m=o[b.entity_id],O=m!=null&&m.device_id?l[m.device_id]:void 0,R=(m==null?void 0:m.area_id)||(O==null?void 0:O.area_id),ce=R?h[R]:void 0,ue=ce?Me(ce):void 0;if(!ue||!f.test(ue))return!1}if(y&&A){for(const[m,O]of Object.entries(b.attributes)){const R=y.test(m);if(R&&!p||!(!R&&p)&&O!==void 0&&A.test(JSON.stringify(O)))return!0}return!1}return!0}).sort((b,m)=>b.entity_id<m.entity_id?-1:b.entity_id>m.entity_id?1:0)}_lastChangedString(e){return Re(new Date(e.last_changed),this._i18n.locale,this._config.config)}_lastUpdatedString(e){return Re(new Date(e.last_updated),this._i18n.locale,this._config.config)}_saveAttributeCheckboxState(e){this._showAttributes=e.target.checked,localStorage.setItem("devToolsShowAttributes",String(this._showAttributes))}_saveDeviceCheckboxState(e){this._showDevice=e.target.checked,localStorage.setItem("devToolsShowDevice",String(this._showDevice))}_saveAreaCheckboxState(e){this._showArea=e.target.checked,localStorage.setItem("devToolsShowArea",String(this._showArea))}_yamlChanged(e){this._stateAttributes=e.detail.value,this._validJSON=e.detail.isValid}static get styles(){return[Pe,_t`
        :host {
          user-select: initial;
          display: block;
          padding: var(--ha-space-4);
        }

        :host ha-input-search {
          width: 100%;
          --ha-input-padding-bottom: 0;
        }

        .heading {
          display: flex;
          justify-content: flex-start;
          align-items: center;
          gap: var(--ha-space-4);
        }

        .heading h1 {
          margin-right: auto;
        }

        .filters-toggles {
          display: flex;
          align-items: center;
          gap: var(--ha-space-4);
        }

        .heading .filters-toggles ha-checkbox {
          margin-right: 0;
          width: max-content;
          display: inline-flex;
        }

        .entity-id {
          display: block;
          font-family: var(--ha-font-family-code);
          color: var(--secondary-text-color);
          padding: 0 var(--ha-space-2);
          margin-bottom: var(--ha-space-2);
          margin-top: var(--ha-space-1);
          font-size: var(--ha-font-size-s);
          --mdc-icon-size: 14px;
          --ha-icon-button-size: 24px;
          display: flex;
          align-items: center;
          gap: var(--ha-space-2);
        }

        .entity-id ha-icon-button {
          flex: none;
        }

        .entity-id span {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .state-input {
          margin-top: var(--ha-space-4);
        }

        ha-expansion-panel {
          margin: 0 var(--ha-space-2) var(--ha-space-4);
        }

        ha-expansion-panel p {
          padding: 0 var(--ha-space-2);
        }

        .inputs {
          width: 100%;
          max-width: 800px;
        }

        .info {
          padding: 0 var(--ha-space-4);
        }

        .button-row {
          display: flex;
          margin: var(--ha-space-2) 0;
          align-items: center;
          gap: var(--ha-space-2);
        }

        :host([narrow]) .state-wrapper {
          flex-direction: column;
        }

        :host([narrow]) .info {
          padding: 0;
        }

        .flex-horizontal {
          display: flex;
          flex-direction: row;
        }
      `]}};E([x({attribute:!1})],w.prototype,"hass",2),E([S()],w.prototype,"_error",2),E([S()],w.prototype,"_entityId",2),E([S()],w.prototype,"_entityFilter",2),E([S()],w.prototype,"_stateFilter",2),E([S()],w.prototype,"_attributeFilter",2),E([S()],w.prototype,"_deviceFilter",2),E([S()],w.prototype,"_areaFilter",2),E([S()],w.prototype,"_entity",2),E([S()],w.prototype,"_state",2),E([S()],w.prototype,"_stateAttributes",2),E([S()],w.prototype,"_expanded",2),E([S()],w.prototype,"_validJSON",2),E([S()],w.prototype,"_showAttributes",2),E([S()],w.prototype,"_showDevice",2),E([S()],w.prototype,"_showArea",2),E([x({type:Boolean,reflect:!0})],w.prototype,"narrow",2),E([S(),k({context:Ns,subscribe:!0})],w.prototype,"_api",2),E([S(),k({context:ks,subscribe:!0})],w.prototype,"_config",2),E([S(),k({context:Ht,subscribe:!0})],w.prototype,"_i18n",2),E([S(),k({context:Ne,subscribe:!0})],w.prototype,"_registries",2),E([S(),k({context:Ls,subscribe:!0})],w.prototype,"_states",2),E([S(),k({context:ke,subscribe:!0})],w.prototype,"_formatters",2),E([bs("ha-yaml-editor")],w.prototype,"_yamlEditor",2),w=E([Vt("uix-tools-state")],w);var Ca=Object.defineProperty,xa=Object.getOwnPropertyDescriptor,et=(e,t,i,s)=>{for(var r=s>1?void 0:s?xa(t,i):t,n=e.length-1,a;n>=0;n--)(a=e[n])&&(r=(s?a(t,i,r):a(r))||r);return s&&r&&Ca(t,i,r),r};let H=class extends V{constructor(){super(...arguments),this.narrow=!1,this.ready=!1,this.loadError=!1}updated(e){var t;if(super.updated(e),!e.has("i18n")||!((t=this.i18n)!=null&&t.language)||this.translationLanguage===this.i18n.language)return;const i=this.i18n.language;this.translationLanguage=i,this.i18n.loadFragmentTranslation("config").catch(s=>{this.translationLanguage===i&&(this.translationLanguage=void 0),console.warn("UIX Tools could not load Home Assistant config translations",s)})}async connectedCallback(){super.connectedCallback();try{await customElements.whenDefined("partial-panel-resolver"),await document.createElement("partial-panel-resolver")._getRoutes([{component_name:"config",url_path:"uix-config"}]).routes["uix-config"].load();const e=document.createElement("ha-panel-config");await e.routerOptions.routes.tools.load();const t=document.createElement("tools-router");await Promise.all([t.routerOptions.routes.action.load(),t.routerOptions.routes.template.load(),e.routerOptions.routes.entities.load()]);const i=["ha-top-app-bar-fixed","ha-menu-button","ha-tab-group","ha-tab-group-tab","ha-entity-picker","ha-expansion-panel","ha-input","ha-input-search","ha-checkbox","ha-yaml-editor","ha-button","ha-icon-button","ha-svg-icon","ha-alert"].filter(s=>!customElements.get(s));if(i.length)throw new Error(`Missing Home Assistant components: ${i.join(", ")}`);this.ready=!0}catch(e){console.error("UIX Tools could not load Home Assistant components",e),this.loadError=!0}}render(){return T`<ha-top-app-bar-fixed .narrow=${this.narrow}>
      <ha-menu-button slot="navigationIcon" .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
      <div slot="title">UIX Tools</div>
      <ha-tab-group slot="subRow">
        <ha-tab-group-tab slot="nav" panel="states" .active=${!0}>
          <a href="/uix-tools" @click=${e=>e.preventDefault()}>
            ${this.i18n?g(this.i18n,"ui.panel.config.tools.tabs.states.title"):"States"}
          </a>
        </ha-tab-group-tab>
      </ha-tab-group>
      ${this.loadError?T`<p>Unable to load Home Assistant components.</p>`:this.ready?T`<uix-tools-state .hass=${this.hass} .narrow=${this.narrow}></uix-tools-state>`:T`<p>Loading…</p>`}
    </ha-top-app-bar-fixed>`}};H.styles=_t`
    :host {
      display: block;
      height: 100%;
      --app-header-background-color: var(--sidebar-background-color);
      --app-header-text-color: var(--sidebar-text-color);
      --app-header-border-bottom: 1px solid var(--divider-color);
    }

    ha-tab-group {
      --ha-tab-active-text-color: var(--app-header-text-color, var(--primary-text-color));
      --ha-tab-indicator-color: var(--app-header-text-color, var(--primary-text-color));
      --ha-tab-track-color: transparent;
    }

    ha-tab-group-tab::part(base) { padding: 0; }
    ha-tab-group-tab a {
      color: inherit;
      text-decoration: none;
      display: flex;
      align-items: center;
      padding: 1em 1.5em;
    }
  `,et([x({attribute:!1})],H.prototype,"hass",2),et([x({type:Boolean})],H.prototype,"narrow",2),et([S()],H.prototype,"ready",2),et([S()],H.prototype,"loadError",2),et([S(),k({context:Ht,subscribe:!0})],H.prototype,"i18n",2),H=et([Vt("uix-tools-panel")],H);/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */class ki{constructor(t){this._map=new Map,this._roundAverageSize=!1,this.totalSize=0,(t==null?void 0:t.roundAverageSize)===!0&&(this._roundAverageSize=!0)}set(t,i){const s=this._map.get(t)||0;this._map.set(t,i),this.totalSize+=i-s}get averageSize(){if(this._map.size>0){const t=this.totalSize/this._map.size;return this._roundAverageSize?Math.round(t):t}return 0}getSize(t){return this._map.get(t)}clear(){this._map.clear(),this.totalSize=0}}/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function Pi(e){return e==="horizontal"?"width":"height"}class Ia{_getDefaultConfig(){return{direction:"vertical"}}constructor(t,i){this._latestCoords={left:0,top:0},this._direction=null,this._viewportSize={width:0,height:0},this.totalScrollSize={width:0,height:0},this.offsetWithinScroller={left:0,top:0},this._pendingReflow=!1,this._pendingLayoutUpdate=!1,this._pin=null,this._firstVisible=0,this._lastVisible=0,this._physicalMin=0,this._physicalMax=0,this._first=-1,this._last=-1,this._sizeDim="height",this._secondarySizeDim="width",this._positionDim="top",this._secondaryPositionDim="left",this._scrollPosition=0,this._scrollError=0,this._items=[],this._scrollSize=1,this._overhang=1e3,this._hostSink=t,Promise.resolve().then(()=>this.config=i||this._getDefaultConfig())}set config(t){Object.assign(this,Object.assign({},this._getDefaultConfig(),t))}get config(){return{direction:this.direction}}get items(){return this._items}set items(t){this._setItems(t)}_setItems(t){t!==this._items&&(this._items=t,this._scheduleReflow())}get direction(){return this._direction}set direction(t){t=t==="horizontal"?t:"vertical",t!==this._direction&&(this._direction=t,this._sizeDim=t==="horizontal"?"width":"height",this._secondarySizeDim=t==="horizontal"?"height":"width",this._positionDim=t==="horizontal"?"left":"top",this._secondaryPositionDim=t==="horizontal"?"top":"left",this._triggerReflow())}get viewportSize(){return this._viewportSize}set viewportSize(t){const{_viewDim1:i,_viewDim2:s}=this;Object.assign(this._viewportSize,t),s!==this._viewDim2?this._scheduleLayoutUpdate():i!==this._viewDim1&&this._checkThresholds()}get viewportScroll(){return this._latestCoords}set viewportScroll(t){Object.assign(this._latestCoords,t);const i=this._scrollPosition;this._scrollPosition=this._latestCoords[this._positionDim],Math.abs(i-this._scrollPosition)>=1&&this._checkThresholds()}reflowIfNeeded(t=!1){(t||this._pendingReflow)&&(this._pendingReflow=!1,this._reflow())}set pin(t){this._pin=t,this._triggerReflow()}get pin(){if(this._pin!==null){const{index:t,block:i}=this._pin;return{index:Math.max(0,Math.min(t,this.items.length-1)),block:i}}return null}_clampScrollPosition(t){return Math.max(-this.offsetWithinScroller[this._positionDim],Math.min(t,this.totalScrollSize[Pi(this.direction)]-this._viewDim1))}unpin(){this._pin!==null&&(this._sendUnpinnedMessage(),this._pin=null)}_updateLayout(){}get _viewDim1(){return this._viewportSize[this._sizeDim]}get _viewDim2(){return this._viewportSize[this._secondarySizeDim]}_scheduleReflow(){this._pendingReflow=!0}_scheduleLayoutUpdate(){this._pendingLayoutUpdate=!0,this._scheduleReflow()}_triggerReflow(){this._scheduleLayoutUpdate(),Promise.resolve().then(()=>this.reflowIfNeeded())}_reflow(){this._pendingLayoutUpdate&&(this._updateLayout(),this._pendingLayoutUpdate=!1),this._updateScrollSize(),this._setPositionFromPin(),this._getActiveItems(),this._updateVisibleIndices(),this._sendStateChangedMessage()}_setPositionFromPin(){if(this.pin!==null){const t=this._scrollPosition,{index:i,block:s}=this.pin;this._scrollPosition=this._calculateScrollIntoViewPosition({index:i,block:s||"start"})-this.offsetWithinScroller[this._positionDim],this._scrollError=t-this._scrollPosition}}_calculateScrollIntoViewPosition(t){const{block:i}=t,s=Math.min(this.items.length,Math.max(0,t.index)),r=this._getItemPosition(s)[this._positionDim];let n=r;if(i!=="start"){const a=this._getItemSize(s)[this._sizeDim];if(i==="center")n=r-.5*this._viewDim1+.5*a;else{const o=r-this._viewDim1+a;if(i==="end")n=o;else{const l=this._scrollPosition;n=Math.abs(l-r)<Math.abs(l-o)?r:o}}}return n+=this.offsetWithinScroller[this._positionDim],this._clampScrollPosition(n)}getScrollIntoViewCoordinates(t){return{[this._positionDim]:this._calculateScrollIntoViewPosition(t)}}_sendUnpinnedMessage(){this._hostSink({type:"unpinned"})}_sendVisibilityChangedMessage(){this._hostSink({type:"visibilityChanged",firstVisible:this._firstVisible,lastVisible:this._lastVisible})}_sendStateChangedMessage(){const t=new Map;if(this._first!==-1&&this._last!==-1)for(let s=this._first;s<=this._last;s++)t.set(s,this._getItemPosition(s));const i={type:"stateChanged",scrollSize:{[this._sizeDim]:this._scrollSize,[this._secondarySizeDim]:null},range:{first:this._first,last:this._last,firstVisible:this._firstVisible,lastVisible:this._lastVisible},childPositions:t};this._scrollError&&(i.scrollError={[this._positionDim]:this._scrollError,[this._secondaryPositionDim]:0},this._scrollError=0),this._hostSink(i)}get _num(){return this._first===-1||this._last===-1?0:this._last-this._first+1}_checkThresholds(){if(this._viewDim1===0&&this._num>0||this._pin!==null)this._scheduleReflow();else{const t=Math.max(0,this._scrollPosition-this._overhang),i=Math.min(this._scrollSize,this._scrollPosition+this._viewDim1+this._overhang);this._physicalMin>t||this._physicalMax<i?this._scheduleReflow():this._updateVisibleIndices({emit:!0})}}_updateVisibleIndices(t){if(this._first===-1||this._last===-1)return;let i=this._first;for(;i<this._last&&Math.round(this._getItemPosition(i)[this._positionDim]+this._getItemSize(i)[this._sizeDim])<=Math.round(this._scrollPosition);)i++;let s=this._last;for(;s>this._first&&Math.round(this._getItemPosition(s)[this._positionDim])>=Math.round(this._scrollPosition+this._viewDim1);)s--;(i!==this._firstVisible||s!==this._lastVisible)&&(this._firstVisible=i,this._lastVisible=s,t&&t.emit&&this._sendVisibilityChangedMessage())}}/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function Mi(e){return e==="horizontal"?"marginLeft":"marginTop"}function Ta(e){return e==="horizontal"?"marginRight":"marginBottom"}function Oa(e){return e==="horizontal"?"xOffset":"yOffset"}function La(e,t){const i=[e,t].sort();return i[1]<=0?Math.min(...i):i[0]>=0?Math.max(...i):i[0]+i[1]}class Na{constructor(){this._childSizeCache=new ki,this._marginSizeCache=new ki,this._metricsCache=new Map}update(t,i){var r,n;const s=new Set;Object.keys(t).forEach(a=>{const o=Number(a);this._metricsCache.set(o,t[o]),this._childSizeCache.set(o,t[o][Pi(i)]),s.add(o),s.add(o+1)});for(const a of s){const o=((r=this._metricsCache.get(a))==null?void 0:r[Mi(i)])||0,l=((n=this._metricsCache.get(a-1))==null?void 0:n[Ta(i)])||0;this._marginSizeCache.set(a,La(o,l))}}get averageChildSize(){return this._childSizeCache.averageSize}get totalChildSize(){return this._childSizeCache.totalSize}get averageMarginSize(){return this._marginSizeCache.averageSize}get totalMarginSize(){return this._marginSizeCache.totalSize}getLeadingMarginValue(t,i){var s;return((s=this._metricsCache.get(t))==null?void 0:s[Mi(i)])||0}getChildSize(t){return this._childSizeCache.getSize(t)}getMarginSize(t){return this._marginSizeCache.getSize(t)}clear(){this._childSizeCache.clear(),this._marginSizeCache.clear(),this._metricsCache.clear()}}class ka extends Ia{constructor(){super(...arguments),this._itemSize={width:100,height:100},this._physicalItems=new Map,this._newPhysicalItems=new Map,this._metricsCache=new Na,this._anchorIdx=null,this._anchorPos=null,this._stable=!0,this._measureChildren=!0,this._estimate=!0}get measureChildren(){return this._measureChildren}updateItemSizes(t){this._metricsCache.update(t,this.direction),this._scheduleReflow()}_getPhysicalItem(t){var i;return(i=this._newPhysicalItems.get(t))!=null?i:this._physicalItems.get(t)}_getSize(t){return this._getPhysicalItem(t)&&this._metricsCache.getChildSize(t)}_getAverageSize(){return this._metricsCache.averageChildSize||this._itemSize[this._sizeDim]}_estimatePosition(t){const i=this._metricsCache;if(this._first===-1||this._last===-1)return i.averageMarginSize+t*(i.averageMarginSize+this._getAverageSize());if(t<this._first){const s=this._first-t;return this._getPhysicalItem(this._first).pos-(i.getMarginSize(this._first-1)||i.averageMarginSize)-(s*i.averageChildSize+(s-1)*i.averageMarginSize)}else{const s=t-this._last;return this._getPhysicalItem(this._last).pos+(i.getChildSize(this._last)||i.averageChildSize)+(i.getMarginSize(this._last)||i.averageMarginSize)+s*(i.averageChildSize+i.averageMarginSize)}}_getPosition(t){var r;const i=this._getPhysicalItem(t),{averageMarginSize:s}=this._metricsCache;return t===0?(r=this._metricsCache.getMarginSize(0))!=null?r:s:i?i.pos:this._estimatePosition(t)}_calculateAnchor(t,i){return t<=0?0:i>this._scrollSize-this._viewDim1?this.items.length-1:Math.max(0,Math.min(this.items.length-1,Math.floor((t+i)/2/this._delta)))}_getAnchor(t,i){if(this._physicalItems.size===0)return this._calculateAnchor(t,i);if(this._first<0)return this._calculateAnchor(t,i);if(this._last<0)return this._calculateAnchor(t,i);const s=this._getPhysicalItem(this._first),r=this._getPhysicalItem(this._last),n=s.pos;if(r.pos+this._metricsCache.getChildSize(this._last)<t)return this._calculateAnchor(t,i);if(n>i)return this._calculateAnchor(t,i);let l=this._firstVisible-1,h=-1/0;for(;h<t;)h=this._getPhysicalItem(++l).pos+this._metricsCache.getChildSize(l);return l}_getActiveItems(){this._viewDim1===0||this.items.length===0?this._clearItems():this._getItems()}_clearItems(){this._first=-1,this._last=-1,this._physicalMin=0,this._physicalMax=0;const t=this._newPhysicalItems;this._newPhysicalItems=this._physicalItems,this._newPhysicalItems.clear(),this._physicalItems=t,this._stable=!0}_getItems(){var h,c;const t=this._newPhysicalItems;this._stable=!0;let i,s;if(this.pin!==null){const{index:u}=this.pin;this._anchorIdx=u,this._anchorPos=this._getPosition(u)}if(i=this._scrollPosition-this._overhang,s=this._scrollPosition+this._viewDim1+this._overhang,s<0||i>this._scrollSize){this._clearItems();return}(this._anchorIdx===null||this._anchorPos===null)&&(this._anchorIdx=this._getAnchor(i,s),this._anchorPos=this._getPosition(this._anchorIdx));let r=this._getSize(this._anchorIdx);r===void 0&&(this._stable=!1,r=this._getAverageSize());const n=(h=this._metricsCache.getMarginSize(this._anchorIdx))!=null?h:this._metricsCache.averageMarginSize,a=(c=this._metricsCache.getMarginSize(this._anchorIdx+1))!=null?c:this._metricsCache.averageMarginSize;this._anchorIdx===0&&(this._anchorPos=n),this._anchorIdx===this.items.length-1&&(this._anchorPos=this._scrollSize-a-r);let o=0;for(this._anchorPos+r+a<i&&(o=i-(this._anchorPos+r+a)),this._anchorPos-n>s&&(o=s-(this._anchorPos-n)),o&&(this._scrollPosition-=o,i-=o,s-=o,this._scrollError+=o),t.set(this._anchorIdx,{pos:this._anchorPos,size:r}),this._first=this._last=this._anchorIdx,this._physicalMin=this._anchorPos-n,this._physicalMax=this._anchorPos+r+a;this._physicalMin>i&&this._first>0;){let u=this._getSize(--this._first);u===void 0&&(this._stable=!1,u=this._getAverageSize());let d=this._metricsCache.getMarginSize(this._first);d===void 0&&(this._stable=!1,d=this._metricsCache.averageMarginSize),this._physicalMin-=u;const f=this._physicalMin;if(t.set(this._first,{pos:f,size:u}),this._physicalMin-=d,this._stable===!1&&this._estimate===!1)break}for(;this._physicalMax<s&&this._last<this.items.length-1;){let u=this._getSize(++this._last);u===void 0&&(this._stable=!1,u=this._getAverageSize());let d=this._metricsCache.getMarginSize(this._last);d===void 0&&(this._stable=!1,d=this._metricsCache.averageMarginSize);const f=this._physicalMax;if(t.set(this._last,{pos:f,size:u}),this._physicalMax+=u+d,!this._stable&&!this._estimate)break}const l=this._calculateError();l&&(this._physicalMin-=l,this._physicalMax-=l,this._anchorPos-=l,this._scrollPosition-=l,t.forEach(u=>u.pos-=l),this._scrollError+=l),this._stable&&(this._newPhysicalItems=this._physicalItems,this._newPhysicalItems.clear(),this._physicalItems=t)}_calculateError(){return this._first===0?this._physicalMin:this._physicalMin<=0?this._physicalMin-this._first*this._delta:this._last===this.items.length-1?this._physicalMax-this._scrollSize:this._physicalMax>=this._scrollSize?this._physicalMax-this._scrollSize+(this.items.length-1-this._last)*this._delta:0}_reflow(){const{_first:t,_last:i}=this;super._reflow(),(this._first===-1&&this._last==-1||this._first===t&&this._last===i)&&this._resetReflowState()}_resetReflowState(){this._anchorIdx=null,this._anchorPos=null,this._stable=!0}_updateScrollSize(){const{averageMarginSize:t}=this._metricsCache;this._scrollSize=Math.max(1,this.items.length*(t+this._getAverageSize())+t)}get _delta(){const{averageMarginSize:t}=this._metricsCache;return this._getAverageSize()+t}_getItemPosition(t){var i;return{[this._positionDim]:this._getPosition(t),[this._secondaryPositionDim]:0,[Oa(this.direction)]:-((i=this._metricsCache.getLeadingMarginValue(t,this.direction))!=null?i:this._metricsCache.averageMarginSize)}}_getItemSize(t){return{[this._sizeDim]:this._getSize(t)||this._getAverageSize(),[this._secondarySizeDim]:this._itemSize[this._secondarySizeDim]}}_viewDim2Changed(){this._metricsCache.clear(),this._scheduleReflow()}}var Pa=Object.freeze({__proto__:null,FlowLayout:ka});
