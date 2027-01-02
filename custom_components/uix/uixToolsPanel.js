var f=Object.defineProperty,e=(e,t,n)=>()=>{if(n)throw n[0];try{return e&&(t=e(e=0)),t}catch(e){throw n=[e],e}},t=(e,t)=>{let n=Object.setPrototypeOf({},null);for(var r in e)f(n,r,{get:e[r],enumerable:!0});return t&1||f(n,Symbol.toStringTag,{value:`Module`}),t&2?n:Object.preventExtensions(n)};
/**
* @license
* Copyright 2019 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
const p=globalThis,i=p.ShadowRoot&&(p.ShadyCSS===void 0||p.ShadyCSS.nativeShadow)&&`adoptedStyleSheets`in Document.prototype&&`replace`in CSSStyleSheet.prototype,a=Symbol(),o=/* @__PURE__ */ new WeakMap;var s=class{constructor(e,t,n){if(this._$cssResult$=!0,n!==a)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(i&&e===void 0){let n=t!==void 0&&t.length===1;n&&(e=o.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&o.set(t,e))}return e}toString(){return this.cssText}};const c=e=>new s(typeof e==`string`?e:e+``,void 0,a),l=(e,...t)=>new s(e.length===1?e[0]:t.reduce((t,n,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if(typeof e==`number`)return e;throw Error(`Value passed to 'css' function must be a 'css' function result: `+e+`. Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.`)})(n)+e[r+1],e[0]),e,a),u=(e,t)=>{if(i)e.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let n of t){let t=document.createElement(`style`),r=p.litNonce;r!==void 0&&t.setAttribute(`nonce`,r),t.textContent=n.cssText,e.appendChild(t)}},d=i?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t=``;for(let n of e.cssRules)t+=n.cssText;return c(t)})(e):e;var n,r;
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/const{is:m,defineProperty:h,getOwnPropertyDescriptor:g,getOwnPropertyNames:ee,getOwnPropertySymbols:te,getPrototypeOf:ne}=Object,_=globalThis,re=_.trustedTypes,ie=re?re.emptyScript:``,ae=_.reactiveElementPolyfillSupport,v=(e,t)=>e,oe={toAttribute(e,t){switch(t){case Boolean:e=e?ie:null;break;case Object:case Array:e=e==null?e:JSON.stringify(e)}return e},fromAttribute(e,t){let n=e;switch(t){case Boolean:n=e!==null;break;case Number:n=e===null?null:Number(e);break;case Object:case Array:try{n=JSON.parse(e)}catch(e){n=null}}return n}},se=(e,t)=>!m(e,t),ce={attribute:!0,type:String,converter:oe,reflect:!1,useDefault:!1,hasChanged:se};(n=Symbol).metadata!=null||(n.metadata=Symbol(`metadata`)),_.litPropertyMetadata!=null||(_.litPropertyMetadata=/* @__PURE__ */ new WeakMap);var y=class extends HTMLElement{static addInitializer(e){var t;this._$Ei(),((t=this.l)==null?this.l=[]:t).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=ce){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,t);r!==void 0&&h(this.prototype,e,r)}}static getPropertyDescriptor(e,t,n){var r;let{get:i,set:a}=(r=g(this.prototype,e))==null?{get(){return this[t]},set(e){this[t]=e}}:r;return{get:i,set(t){let r=i==null?void 0:i.call(this);a==null||a.call(this,t),this.requestUpdate(e,r,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){var t;return(t=this.elementProperties.get(e))==null?ce:t}static _$Ei(){if(this.hasOwnProperty(v(`elementProperties`)))return;let e=ne(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(v(`finalized`)))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(v(`properties`))){let e=this.properties,t=[...ee(e),...te(e)];for(let n of t)this.createProperty(n,e[n])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[e,n]of t)this.elementProperties.set(e,n)}this._$Eh=/* @__PURE__ */ new Map;for(let[e,t]of this.elementProperties){let n=this._$Eu(e,t);n!==void 0&&this._$Eh.set(n,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let e of n)t.unshift(d(e))}else e!==void 0&&t.push(d(e));return t}static _$Eu(e,t){let n=t.attribute;return!1===n?void 0:typeof n==`string`?n:typeof e==`string`?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){var e;this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=/* @__PURE__ */ new Map,this._$E_(),this.requestUpdate(),(e=this.constructor.l)==null||e.forEach(e=>e(this))}addController(e){var t,n;((t=this._$EO)==null?this._$EO=/* @__PURE__ */ new Set:t).add(e),this.renderRoot!==void 0&&this.isConnected&&((n=e.hostConnected)==null||n.call(e))}removeController(e){var t;(t=this._$EO)==null||t.delete(e)}_$E_(){let e=/* @__PURE__ */ new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){var e;let t=(e=this.shadowRoot)==null?this.attachShadow(this.constructor.shadowRootOptions):e;return u(t,this.constructor.elementStyles),t}connectedCallback(){var e;this.renderRoot!=null||(this.renderRoot=this.createRenderRoot()),this.enableUpdating(!0),(e=this._$EO)==null||e.forEach(e=>{var t;return(t=e.hostConnected)==null?void 0:t.call(e)})}enableUpdating(e){}disconnectedCallback(){var e;(e=this._$EO)==null||e.forEach(e=>{var t;return(t=e.hostDisconnected)==null?void 0:t.call(e)})}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&!0===n.reflect){var i;let a=(((i=n.converter)==null?void 0:i.toAttribute)===void 0?oe:n.converter).toAttribute(t,n.type);this._$Em=e,a==null?this.removeAttribute(r):this.setAttribute(r,a),this._$Em=null}}_$AK(e,t){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){var i,a,o;let e=n.getPropertyOptions(r),s=typeof e.converter==`function`?{fromAttribute:e.converter}:((i=e.converter)==null?void 0:i.fromAttribute)===void 0?oe:e.converter;this._$Em=r;let c=s.fromAttribute(t,e.type);this[r]=(a=c==null?(o=this._$Ej)==null?void 0:o.get(r):c)==null?c:a,this._$Em=null}}requestUpdate(e,t,n,r=!1,i){if(e!==void 0){var a,o;let s=this.constructor;if(!1===r&&(i=this[e]),n!=null||(n=s.getPropertyOptions(e)),!(((a=n.hasChanged)==null?se:a)(i,t)||n.useDefault&&n.reflect&&i===((o=this._$Ej)==null?void 0:o.get(e))&&!this.hasAttribute(s._$Eu(e,n))))return;this.C(e,t,n)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:r,wrapped:i},a){var o,s,c;n&&!((o=this._$Ej)==null?this._$Ej=/* @__PURE__ */ new Map:o).has(e)&&(this._$Ej.set(e,(s=a==null?t:a)==null?this[e]:s),!0!==i||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&((c=this._$Eq)==null?this._$Eq=/* @__PURE__ */ new Set:c).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot!=null||(this.renderRoot=this.createRenderRoot()),this._$Ep){for(let[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[t,n]of e){let{wrapped:e}=n,r=this[t];!0!==e||this._$AL.has(t)||r===void 0||this.C(t,void 0,n,r)}}let e=!1,t=this._$AL;try{var n;(e=this.shouldUpdate(t))?(this.willUpdate(t),(n=this._$EO)==null||n.forEach(e=>{var t;return(t=e.hostUpdate)==null?void 0:t.call(e)}),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){var t;(t=this._$EO)==null||t.forEach(e=>{var t;return(t=e.hostUpdated)==null?void 0:t.call(e)}),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=/* @__PURE__ */ new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&(this._$Eq=this._$Eq.forEach(e=>this._$ET(e,this[e]))),this._$EM()}updated(e){}firstUpdated(e){}};y.elementStyles=[],y.shadowRootOptions={mode:`open`},y[v(`elementProperties`)]=/* @__PURE__ */ new Map,y[v(`finalized`)]=/* @__PURE__ */ new Map,ae==null||ae({ReactiveElement:y}),((r=_.reactiveElementVersions)==null?_.reactiveElementVersions=[]:r).push(`2.1.2`);var le;
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
const ue=globalThis,de=e=>e,et=ue.trustedTypes,tt=et?et.createPolicy(`lit-html`,{createHTML:e=>e}):void 0,nt=`$lit$`,b=`lit$${Math.random().toFixed(9).slice(2)}$`,rt=`?`+b,it=`<${rt}>`,x=document,at=()=>x.createComment(``),ot=e=>e===null||typeof e!=`object`&&typeof e!=`function`,st=Array.isArray,ct=e=>st(e)||typeof(e==null?void 0:e[Symbol.iterator])==`function`,lt=`[ 	
\f\r]`,ut=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,dt=/-->/g,en=/>/g,S=RegExp(`>|${lt}(?:([^\\s"'>=/]+)(${lt}*=${lt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,`g`),tn=/'/g,nn=/"/g,rn=/^(?:script|style|textarea|title)$/i,C=(e=>(t,...n)=>({_$litType$:e,strings:t,values:n}))(1),w=Symbol.for(`lit-noChange`),T=Symbol.for(`lit-nothing`),an=/* @__PURE__ */ new WeakMap,E=x.createTreeWalker(x,129);function on(e,t){if(!st(e)||!e.hasOwnProperty(`raw`))throw Error(`invalid template strings array`);return tt===void 0?t:tt.createHTML(t)}const sn=(e,t)=>{let n=e.length-1,r=[],i,a=t===2?`<svg>`:t===3?`<math>`:``,o=ut;for(let t=0;t<n;t++){var s;let n=e[t],c,l,u=-1,d=0;for(;d<n.length&&(o.lastIndex=d,(l=o.exec(n))!==null);)d=o.lastIndex,o===ut?l[1]===`!--`?o=dt:l[1]===void 0?l[2]===void 0?l[3]!==void 0&&(o=S):(rn.test(l[2])&&(i=RegExp(`</`+l[2],`g`)),o=S):o=en:o===S?l[0]===`>`?(o=(s=i)==null?ut:s,u=-1):l[1]===void 0?u=-2:(u=o.lastIndex-l[2].length,c=l[1],o=l[3]===void 0?S:l[3]===`"`?nn:tn):o===nn||o===tn?o=S:o===dt||o===en?o=ut:(o=S,i=void 0);let f=o===S&&e[t+1].startsWith(`/>`)?` `:``;a+=o===ut?n+it:u>=0?(r.push(c),n.slice(0,u)+nt+n.slice(u)+b+f):n+b+(u===-2?t:f)}return[on(e,a+(e[n]||`<?>`)+(t===2?`</svg>`:t===3?`</math>`:``)),r]};var cn=class e{constructor({strings:t,_$litType$:n},r){let i;this.parts=[];let a=0,o=0,s=t.length-1,c=this.parts,[l,u]=sn(t,n);if(this.el=e.createElement(l,r),E.currentNode=this.el.content,n===2||n===3){let e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;(i=E.nextNode())!==null&&c.length<s;){if(i.nodeType===1){if(i.hasAttributes())for(let e of i.getAttributeNames())if(e.endsWith(nt)){let t=u[o++],n=i.getAttribute(e).split(b),r=/([.?@])?(.*)/.exec(t);c.push({type:1,index:a,name:r[2],strings:n,ctor:r[1]===`.`?er:r[1]===`?`?tr:r[1]===`@`?nr:dn}),i.removeAttribute(e)}else e.startsWith(b)&&(c.push({type:6,index:a}),i.removeAttribute(e));if(rn.test(i.tagName)){let e=i.textContent.split(b),t=e.length-1;if(t>0){i.textContent=et?et.emptyScript:``;for(let n=0;n<t;n++)i.append(e[n],at()),E.nextNode(),c.push({type:2,index:++a});i.append(e[t],at())}}}else if(i.nodeType===8){if(i.data===rt)c.push({type:2,index:a});else{let e=-1;for(;(e=i.data.indexOf(b,e+1))!==-1;)c.push({type:7,index:a}),e+=b.length-1}}a++}}static createElement(e,t){let n=x.createElement(`template`);return n.innerHTML=e,n}};function D(e,t,n=e,r){var i,a,o,s;if(t===w)return t;let c=r===void 0?n._$Cl:(i=n._$Co)==null?void 0:i[r],l=ot(t)?void 0:t._$litDirective$;return(c==null?void 0:c.constructor)!==l&&(c==null||(o=(a=c)._$AO)==null||o.call(a,!1),l===void 0?c=void 0:(c=new l(e))._$AT(e,n,r),r===void 0?n._$Cl=c:((s=n._$Co)==null?n._$Co=[]:s)[r]=c),c!==void 0&&(t=D(e,c._$AS(e,t.values),c,r)),t}var ln=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){var t;let{el:{content:n},parts:r}=this._$AD,i=((t=e==null?void 0:e.creationScope)==null?x:t).importNode(n,!0);E.currentNode=i;let a=E.nextNode(),o=0,s=0,c=r[0];for(;c!==void 0;){if(o===c.index){let t;c.type===2?t=new un(a,a.nextSibling,this,e):c.type===1?t=new c.ctor(a,c.name,c.strings,this,e):c.type===6&&(t=new rr(a,this,e)),this._$AV.push(t),c=r[++s]}o!==(c==null?void 0:c.index)&&(a=E.nextNode(),o++)}return E.currentNode=x,i}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings===void 0?n._$AI(e[t]):(n._$AI(e,n,t),t+=n.strings.length-2)),t++}},un=class e{get _$AU(){var e,t;return(e=(t=this._$AM)==null?void 0:t._$AU)==null?this._$Cv:e}constructor(e,t,n,r){var i;this.type=2,this._$AH=T,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=r,this._$Cv=(i=r==null?void 0:r.isConnected)==null||i}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&(e==null?void 0:e.nodeType)===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=D(this,e,t),ot(e)?e===T||e==null||e===``?(this._$AH!==T&&this._$AR(),this._$AH=T):e!==this._$AH&&e!==w&&this._(e):e._$litType$===void 0?e.nodeType===void 0?ct(e)?this.k(e):this._(e):this.T(e):this.$(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==T&&ot(this._$AH)?this._$AA.nextSibling.data=e:this.T(x.createTextNode(e)),this._$AH=e}$(e){var t;let{values:n,_$litType$:r}=e,i=typeof r==`number`?this._$AC(e):(r.el===void 0&&(r.el=cn.createElement(on(r.h,r.h[0]),this.options)),r);if(((t=this._$AH)==null?void 0:t._$AD)===i)this._$AH.p(n);else{let e=new ln(i,this),t=e.u(this.options);e.p(n),this.T(t),this._$AH=e}}_$AC(e){let t=an.get(e.strings);return t===void 0&&an.set(e.strings,t=new cn(e)),t}k(t){st(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,r,i=0;for(let a of t)i===n.length?n.push(r=new e(this.O(at()),this.O(at()),this,this.options)):r=n[i],r._$AI(a),i++;i<n.length&&(this._$AR(r&&r._$AB.nextSibling,i),n.length=i)}_$AR(e=this._$AA.nextSibling,t){var n;for((n=this._$AP)==null||n.call(this,!1,!0,t);e!==this._$AB;){let t=de(e).nextSibling;de(e).remove(),e=t}}setConnected(e){var t;this._$AM===void 0&&(this._$Cv=e,(t=this._$AP)==null||t.call(this,e))}},dn=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,r,i){this.type=1,this._$AH=T,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=i,n.length>2||n[0]!==``||n[1]!==``?(this._$AH=Array(n.length-1).fill(/* @__PURE__ */ new String),this.strings=n):this._$AH=T}_$AI(e,t=this,n,r){let i=this.strings,a=!1;if(i===void 0)e=D(this,e,t,0),(a=!ot(e)||e!==this._$AH&&e!==w)&&(this._$AH=e);else{var o;let r=e,s,c;for(e=i[0],s=0;s<i.length-1;s++)(c=D(this,r[n+s],t,s))===w&&(c=this._$AH[s]),a||(a=!ot(c)||c!==this._$AH[s]),c===T?e=T:e!==T&&(e+=((o=c)==null?``:o)+i[s+1]),this._$AH[s]=c}a&&!r&&this.j(e)}j(e){e===T?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e==null?``:e)}},er=class extends dn{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===T?void 0:e}},tr=class extends dn{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==T)}},nr=class extends dn{constructor(e,t,n,r,i){super(e,t,n,r,i),this.type=5}_$AI(e,t=this){var n;if((e=(n=D(this,e,t,0))==null?T:n)===w)return;let r=this._$AH,i=e===T&&r!==T||e.capture!==r.capture||e.once!==r.once||e.passive!==r.passive,a=e!==T&&(r===T||i);i&&this.element.removeEventListener(this.name,this,r),a&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){var t,n;typeof this._$AH==`function`?this._$AH.call((t=(n=this.options)==null?void 0:n.host)==null?this.element:t,e):this._$AH.handleEvent(e)}},rr=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){D(this,e)}};const ir={M:nt,P:b,A:rt,C:1,L:sn,R:ln,D:ct,V:D,I:un,H:dn,N:tr,U:nr,B:er,F:rr},ar=ue.litHtmlPolyfillSupport;ar==null||ar(cn,un),((le=ue.litHtmlVersions)==null?ue.litHtmlVersions=[]:le).push(`3.3.2`);const or=(e,t,n)=>{var r;let i=(r=n==null?void 0:n.renderBefore)==null?t:r,a=i._$litPart$;if(a===void 0){var o;let e=(o=n==null?void 0:n.renderBefore)==null?null:o;i._$litPart$=a=new un(t.insertBefore(at(),e),e,void 0,n==null?{}:n)}return a._$AI(e),a};var sr,cr;
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/const lr=globalThis;var O=class extends y{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){var e;let t=super.createRenderRoot();return(e=this.renderOptions).renderBefore!=null||(e.renderBefore=t.firstChild),t}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=or(t,this.renderRoot,this.renderOptions)}connectedCallback(){var e;super.connectedCallback(),(e=this._$Do)==null||e.setConnected(!0)}disconnectedCallback(){var e;super.disconnectedCallback(),(e=this._$Do)==null||e.setConnected(!1)}render(){return w}};O._$litElement$=!0,O.finalized=!0,(sr=lr.litElementHydrateSupport)==null||sr.call(lr,{LitElement:O});const ur=lr.litElementPolyfillSupport;ur==null||ur({LitElement:O}),((cr=lr.litElementVersions)==null?lr.litElementVersions=[]:cr).push(`4.2.2`);
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var dr=class extends Event{constructor(e,t,n,r){super(`context-request`,{bubbles:!0,composed:!0}),this.context=e,this.contextTarget=t,this.callback=n,this.subscribe=r!=null&&r}};
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
function k(e){return e}
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/var ei=class{constructor(e,t,n,r){if(this.subscribe=!1,this.provided=!1,this.value=void 0,this.t=(e,t)=>{this.unsubscribe&&(this.unsubscribe!==t&&(this.provided=!1,this.unsubscribe()),this.subscribe||this.unsubscribe()),this.value=e,this.host.requestUpdate(),this.provided&&!this.subscribe||(this.provided=!0,this.callback&&this.callback(e,t)),this.unsubscribe=t},this.host=e,t.context!==void 0){var i;this.context=t.context,this.callback=t.callback,this.subscribe=(i=t.subscribe)!=null&&i}else this.context=t,this.callback=n,this.subscribe=r!=null&&r;this.host.addController(this)}hostConnected(){this.dispatchRequest()}hostDisconnected(){this.unsubscribe&&(this.unsubscribe(),this.unsubscribe=void 0)}dispatchRequest(){this.host.dispatchEvent(new dr(this.context,this.host,this.t,this.subscribe))}};function ti(e){"@babel/helpers - typeof";return ti=typeof Symbol==`function`&&typeof Symbol.iterator==`symbol`?function(e){return typeof e}:function(e){return e&&typeof Symbol==`function`&&e.constructor===Symbol&&e!==Symbol.prototype?`symbol`:typeof e},ti(e)}function A(e,t,n){return(t=function(e){var t=function(e,t){if(ti(e)!=`object`||!e)return e;var n;if(typeof Symbol<`u`&&(n=e[Symbol.toPrimitive])!==void 0){var r=n.call(e,t);if(ti(r)!=`object`)return r;throw TypeError(`@@toPrimitive must return a primitive value.`)}return String(e)}(e,`string`);return ti(t)==`symbol`?t:t+``}(t))in e?Object.defineProperty(e,t,{value:n,enumerable:!0,configurable:!0,writable:!0}):e[t]=n,e}function ni(e,t){var n=Object.keys(e);if(Object.getOwnPropertySymbols){var r=Object.getOwnPropertySymbols(e);t&&(r=r.filter(function(t){return Object.getOwnPropertyDescriptor(e,t).enumerable})),n.push.apply(n,r)}return n}function j(e){for(var t=1;t<arguments.length;t++){var n=arguments[t]==null?{}:arguments[t];t%2?ni(Object(n),!0).forEach(function(t){A(e,t,n[t])}):Object.getOwnPropertyDescriptors?Object.defineProperties(e,Object.getOwnPropertyDescriptors(n)):ni(Object(n)).forEach(function(t){Object.defineProperty(e,t,Object.getOwnPropertyDescriptor(n,t))})}return e}
/**
* @license
* Copyright 2022 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/function M({context:e,subscribe:t}){return(n,r)=>{typeof r==`object`?r.addInitializer((function(){new ei(this,{context:e,callback:e=>{n.set.call(this,e)},subscribe:t})})):n.constructor.addInitializer((n=>{new ei(n,{context:e,callback:e=>{n[r]=e},subscribe:t})}))}}
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
const ri=e=>(t,n)=>{n===void 0?customElements.define(e,t):n.addInitializer(()=>{customElements.define(e,t)})},
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/ii={attribute:!0,type:String,converter:oe,reflect:!1,hasChanged:se},ai=(e=ii,t,n)=>{let{kind:r,metadata:i}=n,a=globalThis.litPropertyMetadata.get(i);if(a===void 0&&globalThis.litPropertyMetadata.set(i,a=/* @__PURE__ */ new Map),r===`setter`&&((e=Object.create(e)).wrapped=!0),a.set(n.name,e),r===`accessor`){let{name:r}=n;return{set(n){let i=t.get.call(this);t.set.call(this,n),this.requestUpdate(r,i,e,!0,n)},init(t){return t!==void 0&&this.C(r,void 0,e,t),t}}}if(r===`setter`){let{name:r}=n;return function(n){let i=this[r];t.call(this,n),this.requestUpdate(r,i,e,!0,n)}}throw Error(`Unsupported decorator location: `+r)};function N(e){return(t,n)=>typeof n==`object`?ai(e,t,n):((e,t,n)=>{let r=t.hasOwnProperty(n);return t.constructor.createProperty(n,e),r?Object.getOwnPropertyDescriptor(t,n):void 0})(e,t,n)}
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/function P(e){return N(j(j({},e),{},{state:!0,attribute:!1}))}
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/var oi=`M4 7V21H18V23H4C2.9 23 2 22.1 2 21V7H4M20 3C21.1 3 22 3.9 22 5V17C22 18.1 21.1 19 20 19H8C6.9 19 6 18.1 6 17V5C6 3.9 6.9 3 8 3H11.18C11.6 1.84 12.7 1 14 1C15.3 1 16.4 1.84 16.82 3H20M14 3C13.45 3 13 3.45 13 4C13 4.55 13.45 5 14 5C14.55 5 15 4.55 15 4C15 3.45 14.55 3 14 3M10 7V5H8V17H20V5H18V7M15 15H10V13H15M18 11H10V9H18V11Z`,si=`M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z`,ci=`M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z`,li=`M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z`;const ui=Symbol.for(`constructDateFrom`);function di(e,t){return typeof e==`function`?e(t):e&&typeof e==`object`&&ui in e?e[ui](t):e instanceof Date?new e.constructor(t):new Date(t)}function ea(e,t){if(e.length!==t.length)return!1;for(let n=0;n<e.length;n++)if(!Object.is(e[n],t[n]))return!1;return!0}function ta(e,t=ea){let n=null;function r(...r){if(n&&Object.is(n.lastThis,this)&&t(r,n.lastArgs))return n.lastResult;let i=e.apply(this,r);return n={lastResult:i,lastArgs:r,lastThis:this},i}return r.clear=function(){n=null},r}const na=k(`states`),ra=k(`hassRegistries`),ia=k(`hassInternationalization`),aa=k(`hassApi`),oa=k(`hassConfig`),sa=k(`hassFormatters`),ca=l`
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
`,la=e=>{var t;return(t=e.name)==null?void 0:t.trim()},ua=e=>{var t;return(t=e.name_by_user||e.name)==null?void 0:t.trim()},F=e=>e.replace(/[.*+?^${}()|[\]\\]/g,`\\$&`),da=async(e,t)=>{var n,r;if((n=navigator.clipboard)!=null&&n.writeText)try{await navigator.clipboard.writeText(e);return}catch(e){}let i=document.activeElement;for(;i!=null&&(r=i.shadowRoot)!=null&&r.activeElement;)i=i.shadowRoot.activeElement;let a=t||(i==null?void 0:i.getRootNode())||document.body,o=a.nodeType===Node.DOCUMENT_NODE?document.body:a,s=document.createElement(`textarea`);s.value=e,s.setAttribute(`readonly`,``),s.style.position=`fixed`,s.style.top=`0`,s.style.left=`0`,s.style.opacity=`0`,o.appendChild(s);try{if(s.select(),!document.execCommand(`copy`))throw Error(`Copy to clipboard failed`)}finally{s.remove(),i==null||i.focus()}},eo=(e,t,n)=>{let r=(t==null?void 0:t.time_zone)===`local`||n==null?void 0:n.time_zone,i;return(t==null?void 0:t.time_format)===`12`&&(i=!0),(t==null?void 0:t.time_format)===`24`&&(i=!1),new Intl.DateTimeFormat(t==null?void 0:t.language,{year:`numeric`,month:`long`,day:`numeric`,hour:`numeric`,minute:`2-digit`,second:`2-digit`,timeZone:r,hour12:i}).format(e)},to=(e,t,n)=>e.dispatchEvent(new CustomEvent(t,{detail:n,bubbles:!0,composed:!0})),no=(e,t)=>to(e,`hass-notification`,t),ro={title:`States`,description1:`Set the current state representation of an entity within Home Assistant.`,description2:`If the entity belongs to a device, there will be no actual communication with that device.`,entity:`Entity`,state:`State`,attributes:`Attributes`,state_attributes:`State attributes (YAML, optional)`,set_state:`Set state`,current_entities:`Current entity states`,filter_entities:`Filter entities`,filter_states:`Filter states`,filter_attributes:`Filter attributes`,no_entities:`No entities`,more_info:`More information`,alert_entity_field:`Entity is a mandatory field`,last_updated:`Last updated`,last_changed:`Last changed`,copy_id:`Copy ID to clipboard`},I=(e,t)=>{let n=e.localize(t);return n&&n!==t?n:t.startsWith(`ui.panel.config.tools.tabs.states.`)&&ro[t.slice(34)]||t};function L(e,t,n,r){var i=arguments.length,a=i<3?t:r===null?r=Object.getOwnPropertyDescriptor(t,n):r,o;if(typeof Reflect==`object`&&typeof Reflect.decorate==`function`)a=Reflect.decorate(e,t,n,r);else for(var s=e.length-1;s>=0;s--)(o=e[s])&&(a=(i<3?o(a):i>3?o(t,n,a):o(t,n))||a);return i>3&&a&&Object.defineProperty(t,n,a),a}
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
const io={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},ao=e=>(...t)=>({_$litDirective$:e,values:t});var oo=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};
/**
* @license
* Copyright 2020 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/const{I:so}=ir,co=e=>e,lo=()=>document.createComment(``),R=(e,t,n)=>{let r=e._$AA.parentNode,i=t===void 0?e._$AB:t._$AA;if(n===void 0){let t=r.insertBefore(lo(),i),a=r.insertBefore(lo(),i);n=new so(t,a,e,e.options)}else{let t=n._$AB.nextSibling,s=n._$AM,c=s!==e;if(c){var a,o;let t;(a=(o=n)._$AQ)==null||a.call(o,e),n._$AM=e,n._$AP!==void 0&&(t=e._$AU)!==s._$AU&&n._$AP(t)}if(t!==i||c){let e=n._$AA;for(;e!==t;){let t=co(e).nextSibling;co(r).insertBefore(e,i),e=t}}}return n},z=(e,t,n=e)=>(e._$AI(t,n),e),uo={},es=(e,t=uo)=>e._$AH=t,ts=e=>{e._$AR(),e._$AA.remove()},
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/B=(e,t)=>{var n;let r=e._$AN;if(r===void 0)return!1;for(let e of r)(n=e._$AO)==null||n.call(e,t,!1),B(e,t);return!0},ns=e=>{let t,n;do{if((t=e._$AM)===void 0)break;(n=t._$AN).delete(e),e=t}while((n==null?void 0:n.size)===0)},rs=e=>{for(let t;t=e._$AM;e=t){let n=t._$AN;if(n===void 0)t._$AN=n=/* @__PURE__ */ new Set;else if(n.has(e))break;n.add(e),os(t)}};function is(e){this._$AN===void 0?this._$AM=e:(ns(this),this._$AM=e,rs(this))}function as(e,t=!1,n=0){let r=this._$AH,i=this._$AN;if(i!==void 0&&i.size!==0){if(t){if(Array.isArray(r))for(let e=n;e<r.length;e++)B(r[e],!1),ns(r[e]);else r!=null&&(B(r,!1),ns(r))}else B(this,e)}}const os=e=>{e.type==io.CHILD&&(e._$AP!=null||(e._$AP=as),e._$AQ!=null||(e._$AQ=is))};var ss=class extends oo{constructor(){super(...arguments),this._$AN=void 0}_$AT(e,t,n){super._$AT(e,t,n),rs(this),this.isConnected=e._$AU}_$AO(e,t=!0){var n,r;e!==this.isConnected&&(this.isConnected=e,e?(n=this.reconnected)==null||n.call(this):(r=this.disconnected)==null||r.call(this)),t&&(B(this,e),ns(this))}setValue(e){if(this._$Ct.strings===void 0)this._$Ct._$AI(e,this);else{let t=[...this._$Ct._$AH];t[this._$Ci]=e,this._$Ct._$AI(t,this,0)}}disconnected(){}reconnected(){}};
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
const cs=(e,t,n)=>{let r=/* @__PURE__ */ new Map;for(let i=t;i<=n;i++)r.set(e[i],i);return r},ls=ao(class extends oo{constructor(e){if(super(e),e.type!==io.CHILD)throw Error(`repeat() can only be used in text expressions`)}dt(e,t,n){let r;n===void 0?n=t:t!==void 0&&(r=t);let i=[],a=[],o=0;for(let t of e)i[o]=r?r(t,o):o,a[o]=n(t,o),o++;return{values:a,keys:i}}render(e,t,n){return this.dt(e,t,n).values}update(e,[t,n,r]){var i;let a=e._$AH,{values:o,keys:s}=this.dt(t,n,r);if(!Array.isArray(a))return this.ut=s,o;let c=(i=this.ut)==null?this.ut=[]:i,l=[],u,d,f=0,p=a.length-1,m=0,h=o.length-1;for(;f<=p&&m<=h;)if(a[f]===null)f++;else if(a[p]===null)p--;else if(c[f]===s[m])l[m]=z(a[f],o[m]),f++,m++;else if(c[p]===s[h])l[h]=z(a[p],o[h]),p--,h--;else if(c[f]===s[h])l[h]=z(a[f],o[h]),R(e,l[h+1],a[f]),f++,h--;else if(c[p]===s[m])l[m]=z(a[p],o[m]),R(e,a[f],a[p]),p--,m++;else if(u===void 0&&(u=cs(s,m,h),d=cs(c,f,p)),u.has(c[f])){if(u.has(c[p])){let t=d.get(s[m]),n=t===void 0?null:a[t];if(n===null){let t=R(e,a[f]);z(t,o[m]),l[m]=t}else l[m]=z(n,o[m]),R(e,a[f],n),a[t]=null;m++}else ts(a[p]),p--}else ts(a[f]),f++;for(;m<=h;){let t=R(e,l[h+1]);z(t,o[m]),l[m++]=t}for(;f<=p;){let e=a[f++];e!==null&&ts(e)}return this.ut=s,es(e,l),w}});
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var us=class e extends Event{constructor(t){super(e.eventName,{bubbles:!1}),this.first=t.first,this.last=t.last}};us.eventName=`rangeChanged`;var ds=class e extends Event{constructor(t){super(e.eventName,{bubbles:!1}),this.first=t.first,this.last=t.last}};ds.eventName=`visibilityChanged`;var ec=class e extends Event{constructor(){super(e.eventName,{bubbles:!1})}};ec.eventName=`unpinned`;
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var tc=class{constructor(e){this._element=null;let t=e==null?window:e;this._node=t,e&&(this._element=e)}get element(){return this._element||document.scrollingElement||document.documentElement}get scrollTop(){return this.element.scrollTop||window.scrollY}get scrollLeft(){return this.element.scrollLeft||window.scrollX}get scrollHeight(){return this.element.scrollHeight}get scrollWidth(){return this.element.scrollWidth}get viewportHeight(){return this._element?this._element.getBoundingClientRect().height:window.innerHeight}get viewportWidth(){return this._element?this._element.getBoundingClientRect().width:window.innerWidth}get maxScrollTop(){return this.scrollHeight-this.viewportHeight}get maxScrollLeft(){return this.scrollWidth-this.viewportWidth}},nc=class extends tc{constructor(e,t){super(t),this._clients=/* @__PURE__ */ new Set,this._retarget=null,this._end=null,this.__destination=null,this.correctingScrollError=!1,this._checkForArrival=this._checkForArrival.bind(this),this._updateManagedScrollTo=this._updateManagedScrollTo.bind(this),this.scrollTo=this.scrollTo.bind(this),this.scrollBy=this.scrollBy.bind(this);let n=this._node;this._originalScrollTo=n.scrollTo,this._originalScrollBy=n.scrollBy,this._originalScroll=n.scroll,this._attach(e)}get _destination(){return this.__destination}get scrolling(){return this._destination!==null}scrollTo(e,t){let n=typeof e==`number`&&typeof t==`number`?{left:e,top:t}:e;this._scrollTo(n)}scrollBy(e,t){let n=typeof e==`number`&&typeof t==`number`?{left:e,top:t}:e;n.top!==void 0&&(n.top+=this.scrollTop),n.left!==void 0&&(n.left+=this.scrollLeft),this._scrollTo(n)}_nativeScrollTo(e){this._originalScrollTo.bind(this._element||window)(e)}_scrollTo(e,t=null,n=null){this._end!==null&&this._end(),e.behavior===`smooth`?(this._setDestination(e),this._retarget=t,this._end=n):this._resetScrollState(),this._nativeScrollTo(e)}_setDestination(e){let{top:t,left:n}=e;return t=t===void 0?void 0:Math.max(0,Math.min(t,this.maxScrollTop)),n=n===void 0?void 0:Math.max(0,Math.min(n,this.maxScrollLeft)),this._destination!==null&&n===this._destination.left&&t===this._destination.top?!1:(this.__destination={top:t,left:n,behavior:`smooth`},!0)}_resetScrollState(){this.__destination=null,this._retarget=null,this._end=null}_updateManagedScrollTo(e){this._destination&&this._setDestination(e)&&this._nativeScrollTo(this._destination)}managedScrollTo(e,t,n){return this._scrollTo(e,t,n),this._updateManagedScrollTo}correctScrollError(e){this.correctingScrollError=!0,requestAnimationFrame(()=>requestAnimationFrame(()=>this.correctingScrollError=!1)),this._nativeScrollTo(e),this._retarget&&this._setDestination(this._retarget()),this._destination&&this._nativeScrollTo(this._destination)}_checkForArrival(){if(this._destination!==null){let{scrollTop:e,scrollLeft:t}=this,{top:n,left:r}=this._destination;n=Math.min(n||0,this.maxScrollTop),r=Math.min(r||0,this.maxScrollLeft);let i=Math.abs(n-e),a=Math.abs(r-t);i<1&&a<1&&(this._end&&this._end(),this._resetScrollState())}}detach(e){return this._clients.delete(e),this._clients.size===0&&(this._node.scrollTo=this._originalScrollTo,this._node.scrollBy=this._originalScrollBy,this._node.scroll=this._originalScroll,this._node.removeEventListener(`scroll`,this._checkForArrival)),null}_attach(e){this._clients.add(e),this._clients.size===1&&(this._node.scrollTo=this.scrollTo,this._node.scrollBy=this.scrollBy,this._node.scroll=this.scrollTo,this._node.addEventListener(`scroll`,this._checkForArrival))}},rc,ic=e((()=>{
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
rc=class{constructor(e){this._map=/* @__PURE__ */ new Map,this._roundAverageSize=!1,this.totalSize=0,(e==null?void 0:e.roundAverageSize)===!0&&(this._roundAverageSize=!0)}set(e,t){let n=this._map.get(e)||0;this._map.set(e,t),this.totalSize+=t-n}get averageSize(){if(this._map.size>0){let e=this.totalSize/this._map.size;return this._roundAverageSize?Math.round(e):e}return 0}getSize(e){return this._map.get(e)}clear(){this._map.clear(),this.totalSize=0}}}));
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
function ac(e){return e===`horizontal`?`width`:`height`}var oc,sc=e((()=>{oc=class{_getDefaultConfig(){return{direction:`vertical`}}constructor(e,t){this._latestCoords={left:0,top:0},this._direction=null,this._viewportSize={width:0,height:0},this.totalScrollSize={width:0,height:0},this.offsetWithinScroller={left:0,top:0},this._pendingReflow=!1,this._pendingLayoutUpdate=!1,this._pin=null,this._firstVisible=0,this._lastVisible=0,this._physicalMin=0,this._physicalMax=0,this._first=-1,this._last=-1,this._sizeDim=`height`,this._secondarySizeDim=`width`,this._positionDim=`top`,this._secondaryPositionDim=`left`,this._scrollPosition=0,this._scrollError=0,this._items=[],this._scrollSize=1,this._overhang=1e3,this._hostSink=e,Promise.resolve().then(()=>this.config=t||this._getDefaultConfig())}set config(e){Object.assign(this,Object.assign({},this._getDefaultConfig(),e))}get config(){return{direction:this.direction}}get items(){return this._items}set items(e){this._setItems(e)}_setItems(e){e!==this._items&&(this._items=e,this._scheduleReflow())}get direction(){return this._direction}set direction(e){(e=e===`horizontal`?e:`vertical`)!==this._direction&&(this._direction=e,this._sizeDim=e===`horizontal`?`width`:`height`,this._secondarySizeDim=e===`horizontal`?`height`:`width`,this._positionDim=e===`horizontal`?`left`:`top`,this._secondaryPositionDim=e===`horizontal`?`top`:`left`,this._triggerReflow())}get viewportSize(){return this._viewportSize}set viewportSize(e){let{_viewDim1:t,_viewDim2:n}=this;Object.assign(this._viewportSize,e),n===this._viewDim2?t!==this._viewDim1&&this._checkThresholds():this._scheduleLayoutUpdate()}get viewportScroll(){return this._latestCoords}set viewportScroll(e){Object.assign(this._latestCoords,e);let t=this._scrollPosition;this._scrollPosition=this._latestCoords[this._positionDim],Math.abs(t-this._scrollPosition)>=1&&this._checkThresholds()}reflowIfNeeded(e=!1){(e||this._pendingReflow)&&(this._pendingReflow=!1,this._reflow())}set pin(e){this._pin=e,this._triggerReflow()}get pin(){if(this._pin!==null){let{index:e,block:t}=this._pin;return{index:Math.max(0,Math.min(e,this.items.length-1)),block:t}}return null}_clampScrollPosition(e){return Math.max(-this.offsetWithinScroller[this._positionDim],Math.min(e,this.totalScrollSize[ac(this.direction)]-this._viewDim1))}unpin(){this._pin!==null&&(this._sendUnpinnedMessage(),this._pin=null)}_updateLayout(){}get _viewDim1(){return this._viewportSize[this._sizeDim]}get _viewDim2(){return this._viewportSize[this._secondarySizeDim]}_scheduleReflow(){this._pendingReflow=!0}_scheduleLayoutUpdate(){this._pendingLayoutUpdate=!0,this._scheduleReflow()}_triggerReflow(){this._scheduleLayoutUpdate(),Promise.resolve().then(()=>this.reflowIfNeeded())}_reflow(){this._pendingLayoutUpdate&&(this._updateLayout(),this._pendingLayoutUpdate=!1),this._updateScrollSize(),this._setPositionFromPin(),this._getActiveItems(),this._updateVisibleIndices(),this._sendStateChangedMessage()}_setPositionFromPin(){if(this.pin!==null){let e=this._scrollPosition,{index:t,block:n}=this.pin;this._scrollPosition=this._calculateScrollIntoViewPosition({index:t,block:n||`start`})-this.offsetWithinScroller[this._positionDim],this._scrollError=e-this._scrollPosition}}_calculateScrollIntoViewPosition(e){let{block:t}=e,n=Math.min(this.items.length,Math.max(0,e.index)),r=this._getItemPosition(n)[this._positionDim],i=r;if(t!==`start`){let e=this._getItemSize(n)[this._sizeDim];if(t===`center`)i=r-.5*this._viewDim1+.5*e;else{let n=r-this._viewDim1+e;if(t===`end`)i=n;else{let e=this._scrollPosition;i=Math.abs(e-r)<Math.abs(e-n)?r:n}}}return i+=this.offsetWithinScroller[this._positionDim],this._clampScrollPosition(i)}getScrollIntoViewCoordinates(e){return{[this._positionDim]:this._calculateScrollIntoViewPosition(e)}}_sendUnpinnedMessage(){this._hostSink({type:`unpinned`})}_sendVisibilityChangedMessage(){this._hostSink({type:`visibilityChanged`,firstVisible:this._firstVisible,lastVisible:this._lastVisible})}_sendStateChangedMessage(){let e=/* @__PURE__ */ new Map;if(this._first!==-1&&this._last!==-1)for(let t=this._first;t<=this._last;t++)e.set(t,this._getItemPosition(t));let t={type:`stateChanged`,scrollSize:{[this._sizeDim]:this._scrollSize,[this._secondarySizeDim]:null},range:{first:this._first,last:this._last,firstVisible:this._firstVisible,lastVisible:this._lastVisible},childPositions:e};this._scrollError&&(t.scrollError={[this._positionDim]:this._scrollError,[this._secondaryPositionDim]:0},this._scrollError=0),this._hostSink(t)}get _num(){return this._first===-1||this._last===-1?0:this._last-this._first+1}_checkThresholds(){if(this._viewDim1===0&&this._num>0||this._pin!==null)this._scheduleReflow();else{let e=Math.max(0,this._scrollPosition-this._overhang),t=Math.min(this._scrollSize,this._scrollPosition+this._viewDim1+this._overhang);this._physicalMin>e||this._physicalMax<t?this._scheduleReflow():this._updateVisibleIndices({emit:!0})}}_updateVisibleIndices(e){if(this._first===-1||this._last===-1)return;let t=this._first;for(;t<this._last&&Math.round(this._getItemPosition(t)[this._positionDim]+this._getItemSize(t)[this._sizeDim])<=Math.round(this._scrollPosition);)t++;let n=this._last;for(;n>this._first&&Math.round(this._getItemPosition(n)[this._positionDim])>=Math.round(this._scrollPosition+this._viewDim1);)n--;(t!==this._firstVisible||n!==this._lastVisible)&&(this._firstVisible=t,this._lastVisible=n,e&&e.emit&&this._sendVisibilityChangedMessage())}}})),
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
cc=/* @__PURE__ */ t({FlowLayout:()=>tl});function lc(e){return e===`horizontal`?`marginLeft`:`marginTop`}function uc(e){return e===`horizontal`?`marginRight`:`marginBottom`}function dc(e,t){let n=[e,t].sort();return n[1]<=0?Math.min(...n):n[0]>=0?Math.max(...n):n[0]+n[1]}var el,tl,nl=e((()=>{ic(),sc(),el=class{constructor(){this._childSizeCache=new rc,this._marginSizeCache=new rc,this._metricsCache=/* @__PURE__ */ new Map}update(e,t){let n=/* @__PURE__ */ new Set;Object.keys(e).forEach(r=>{let i=Number(r);this._metricsCache.set(i,e[i]),this._childSizeCache.set(i,e[i][ac(t)]),n.add(i),n.add(i+1)});for(let e of n){var r,i;let n=((r=this._metricsCache.get(e))==null?void 0:r[lc(t)])||0,a=((i=this._metricsCache.get(e-1))==null?void 0:i[uc(t)])||0;this._marginSizeCache.set(e,dc(n,a))}}get averageChildSize(){return this._childSizeCache.averageSize}get totalChildSize(){return this._childSizeCache.totalSize}get averageMarginSize(){return this._marginSizeCache.averageSize}get totalMarginSize(){return this._marginSizeCache.totalSize}getLeadingMarginValue(e,t){var n;return((n=this._metricsCache.get(e))==null?void 0:n[lc(t)])||0}getChildSize(e){return this._childSizeCache.getSize(e)}getMarginSize(e){return this._marginSizeCache.getSize(e)}clear(){this._childSizeCache.clear(),this._marginSizeCache.clear(),this._metricsCache.clear()}},tl=class extends oc{constructor(){super(...arguments),this._itemSize={width:100,height:100},this._physicalItems=/* @__PURE__ */ new Map,this._newPhysicalItems=/* @__PURE__ */ new Map,this._metricsCache=new el,this._anchorIdx=null,this._anchorPos=null,this._stable=!0,this._measureChildren=!0,this._estimate=!0}get measureChildren(){return this._measureChildren}updateItemSizes(e){this._metricsCache.update(e,this.direction),this._scheduleReflow()}_getPhysicalItem(e){var t;return(t=this._newPhysicalItems.get(e))==null?this._physicalItems.get(e):t}_getSize(e){return this._getPhysicalItem(e)&&this._metricsCache.getChildSize(e)}_getAverageSize(){return this._metricsCache.averageChildSize||this._itemSize[this._sizeDim]}_estimatePosition(e){let t=this._metricsCache;if(this._first===-1||this._last===-1)return t.averageMarginSize+e*(t.averageMarginSize+this._getAverageSize());if(e<this._first){let n=this._first-e;return this._getPhysicalItem(this._first).pos-(t.getMarginSize(this._first-1)||t.averageMarginSize)-(n*t.averageChildSize+(n-1)*t.averageMarginSize)}{let n=e-this._last;return this._getPhysicalItem(this._last).pos+(t.getChildSize(this._last)||t.averageChildSize)+(t.getMarginSize(this._last)||t.averageMarginSize)+n*(t.averageChildSize+t.averageMarginSize)}}_getPosition(e){var t;let n=this._getPhysicalItem(e),{averageMarginSize:r}=this._metricsCache;return e===0?(t=this._metricsCache.getMarginSize(0))==null?r:t:n?n.pos:this._estimatePosition(e)}_calculateAnchor(e,t){return e<=0?0:t>this._scrollSize-this._viewDim1?this.items.length-1:Math.max(0,Math.min(this.items.length-1,Math.floor((e+t)/2/this._delta)))}_getAnchor(e,t){if(this._physicalItems.size===0||this._first<0||this._last<0)return this._calculateAnchor(e,t);let n=this._getPhysicalItem(this._first),r=this._getPhysicalItem(this._last),i=n.pos;if(r.pos+this._metricsCache.getChildSize(this._last)<e||i>t)return this._calculateAnchor(e,t);let a=this._firstVisible-1,o=-1/0;for(;o<e;)o=this._getPhysicalItem(++a).pos+this._metricsCache.getChildSize(a);return a}_getActiveItems(){this._viewDim1===0||this.items.length===0?this._clearItems():this._getItems()}_clearItems(){this._first=-1,this._last=-1,this._physicalMin=0,this._physicalMax=0;let e=this._newPhysicalItems;this._newPhysicalItems=this._physicalItems,this._newPhysicalItems.clear(),this._physicalItems=e,this._stable=!0}_getItems(){var e,t;let n=this._newPhysicalItems,r,i;if(this._stable=!0,this.pin!==null){let{index:e}=this.pin;this._anchorIdx=e,this._anchorPos=this._getPosition(e)}if(r=this._scrollPosition-this._overhang,(i=this._scrollPosition+this._viewDim1+this._overhang)<0||r>this._scrollSize){this._clearItems();return}(this._anchorIdx===null||this._anchorPos===null)&&(this._anchorIdx=this._getAnchor(r,i),this._anchorPos=this._getPosition(this._anchorIdx));let a=this._getSize(this._anchorIdx);a===void 0&&(this._stable=!1,a=this._getAverageSize());let o=(e=this._metricsCache.getMarginSize(this._anchorIdx))==null?this._metricsCache.averageMarginSize:e,s=(t=this._metricsCache.getMarginSize(this._anchorIdx+1))==null?this._metricsCache.averageMarginSize:t;this._anchorIdx===0&&(this._anchorPos=o),this._anchorIdx===this.items.length-1&&(this._anchorPos=this._scrollSize-s-a);let c=0;for(this._anchorPos+a+s<r&&(c=r-(this._anchorPos+a+s)),this._anchorPos-o>i&&(c=i-(this._anchorPos-o)),c&&(this._scrollPosition-=c,r-=c,i-=c,this._scrollError+=c),n.set(this._anchorIdx,{pos:this._anchorPos,size:a}),this._first=this._last=this._anchorIdx,this._physicalMin=this._anchorPos-o,this._physicalMax=this._anchorPos+a+s;this._physicalMin>r&&this._first>0;){let e=this._getSize(--this._first);e===void 0&&(this._stable=!1,e=this._getAverageSize());let t=this._metricsCache.getMarginSize(this._first);t===void 0&&(this._stable=!1,t=this._metricsCache.averageMarginSize),this._physicalMin-=e;let r=this._physicalMin;if(n.set(this._first,{pos:r,size:e}),this._physicalMin-=t,this._stable===!1&&this._estimate===!1)break}for(;this._physicalMax<i&&this._last<this.items.length-1;){let e=this._getSize(++this._last);e===void 0&&(this._stable=!1,e=this._getAverageSize());let t=this._metricsCache.getMarginSize(this._last);t===void 0&&(this._stable=!1,t=this._metricsCache.averageMarginSize);let r=this._physicalMax;if(n.set(this._last,{pos:r,size:e}),this._physicalMax+=e+t,!this._stable&&!this._estimate)break}let l=this._calculateError();l&&(this._physicalMin-=l,this._physicalMax-=l,this._anchorPos-=l,this._scrollPosition-=l,n.forEach(e=>e.pos-=l),this._scrollError+=l),this._stable&&(this._newPhysicalItems=this._physicalItems,this._newPhysicalItems.clear(),this._physicalItems=n)}_calculateError(){return this._first===0?this._physicalMin:this._physicalMin<=0?this._physicalMin-this._first*this._delta:this._last===this.items.length-1?this._physicalMax-this._scrollSize:this._physicalMax>=this._scrollSize?this._physicalMax-this._scrollSize+(this.items.length-1-this._last)*this._delta:0}_reflow(){let{_first:e,_last:t}=this;super._reflow(),(this._first===-1&&this._last==-1||this._first===e&&this._last===t)&&this._resetReflowState()}_resetReflowState(){this._anchorIdx=null,this._anchorPos=null,this._stable=!0}_updateScrollSize(){let{averageMarginSize:e}=this._metricsCache;this._scrollSize=Math.max(1,this.items.length*(e+this._getAverageSize())+e)}get _delta(){let{averageMarginSize:e}=this._metricsCache;return this._getAverageSize()+e}_getItemPosition(e){var t;return{[this._positionDim]:this._getPosition(e),[this._secondaryPositionDim]:0,[this.direction===`horizontal`?`xOffset`:`yOffset`]:-((t=this._metricsCache.getLeadingMarginValue(e,this.direction))==null?this._metricsCache.averageMarginSize:t)}}_getItemSize(e){return{[this._sizeDim]:this._getSize(e)||this._getAverageSize(),[this._secondarySizeDim]:this._itemSize[this._secondarySizeDim]}}_viewDim2Changed(){this._metricsCache.clear(),this._scheduleReflow()}}}));
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
let rl=typeof window<`u`?window.ResizeObserver:void 0;const il=Symbol(`virtualizerRef`),al=`virtualizer-sizer`;let ol;var sl=class{constructor(e){if(this._benchmarkStart=null,this._layout=null,this._clippingAncestors=[],this._scrollSize=null,this._scrollError=null,this._childrenPos=null,this._childMeasurements=null,this._toBeMeasured=/* @__PURE__ */ new Map,this._rangeChanged=!0,this._itemsChanged=!0,this._visibilityChanged=!0,this._scrollerController=null,this._isScroller=!1,this._sizer=null,this._hostElementRO=null,this._childrenRO=null,this._mutationObserver=null,this._scrollEventListeners=[],this._scrollEventListenerOptions={passive:!0},this._loadListener=this._childLoaded.bind(this),this._scrollIntoViewTarget=null,this._updateScrollIntoViewCoordinates=null,this._items=[],this._first=-1,this._last=-1,this._firstVisible=-1,this._lastVisible=-1,this._scheduled=/* @__PURE__ */ new WeakSet,this._measureCallback=null,this._measureChildOverride=null,this._layoutCompletePromise=null,this._layoutCompleteResolver=null,this._layoutCompleteRejecter=null,this._pendingLayoutComplete=null,this._layoutInitialized=null,this._connected=!1,!e)throw Error(`Virtualizer constructor requires a configuration object`);if(e.hostElement)this._init(e);else throw Error(`Virtualizer configuration requires the "hostElement" property`)}set items(e){Array.isArray(e)&&e!==this._items&&(this._itemsChanged=!0,this._items=e,this._schedule(this._updateLayout))}_init(e){this._isScroller=!!e.scroller,this._initHostElement(e);let t=e.layout||{};this._layoutInitialized=this._initLayout(t)}_initObservers(){this._mutationObserver=new MutationObserver(this._finishDOMUpdate.bind(this)),this._hostElementRO=new rl(()=>this._hostElementSizeChanged()),this._childrenRO=new rl(this._childrenSizeChanged.bind(this))}_initHostElement(e){let t=this._hostElement=e.hostElement;this._applyVirtualizerStyles(),t[il]=this}connected(){this._initObservers();let e=this._isScroller;this._clippingAncestors=dl(this._hostElement,e),this._scrollerController=new nc(this,this._clippingAncestors[0]),this._schedule(this._updateLayout),this._observeAndListen(),this._connected=!0}_observeAndListen(){this._mutationObserver.observe(this._hostElement,{childList:!0}),this._hostElementRO.observe(this._hostElement),this._scrollEventListeners.push(window),window.addEventListener(`scroll`,this,this._scrollEventListenerOptions),this._clippingAncestors.forEach(e=>{e.addEventListener(`scroll`,this,this._scrollEventListenerOptions),this._scrollEventListeners.push(e),this._hostElementRO.observe(e)}),this._hostElementRO.observe(this._scrollerController.element),this._children.forEach(e=>this._childrenRO.observe(e)),this._scrollEventListeners.forEach(e=>e.addEventListener(`scroll`,this,this._scrollEventListenerOptions))}disconnected(){var e,t,n,r;this._scrollEventListeners.forEach(e=>e.removeEventListener(`scroll`,this,this._scrollEventListenerOptions)),this._scrollEventListeners=[],this._clippingAncestors=[],(e=this._scrollerController)==null||e.detach(this),this._scrollerController=null,(t=this._mutationObserver)==null||t.disconnect(),this._mutationObserver=null,(n=this._hostElementRO)==null||n.disconnect(),this._hostElementRO=null,(r=this._childrenRO)==null||r.disconnect(),this._childrenRO=null,this._rejectLayoutCompletePromise(`disconnected`),this._connected=!1}_applyVirtualizerStyles(){let e=this._hostElement.style;e.display=e.display||`block`,e.position=e.position||`relative`,e.contain=e.contain||`size layout`,this._isScroller&&(e.overflow=e.overflow||`auto`,e.minHeight=e.minHeight||`150px`)}_getSizer(){let e=this._hostElement;if(!this._sizer){let t=e.querySelector(`[${al}]`);t||(t=document.createElement(`div`),t.setAttribute(al,``),e.appendChild(t)),Object.assign(t.style,{position:`absolute`,margin:`-2px 0 0 0`,padding:0,visibility:`hidden`,fontSize:`2px`}),t.textContent=`&nbsp;`,t.setAttribute(al,``),this._sizer=t}return this._sizer}async updateLayoutConfig(e){await this._layoutInitialized;let t=e.type||ol;if(typeof t==`function`&&this._layout instanceof t){let t=j({},e);return delete t.type,this._layout.config=t,!0}return!1}async _initLayout(e){let t,n;if(typeof e.type==`function`){n=e.type;let r=j({},e);delete r.type,t=r}else t=e;n===void 0&&(ol=n=(await Promise.resolve().then(()=>(nl(),cc))).FlowLayout),this._layout=new n(e=>this._handleLayoutMessage(e),t),this._layout.measureChildren&&typeof this._layout.updateItemSizes==`function`&&(typeof this._layout.measureChildren==`function`&&(this._measureChildOverride=this._layout.measureChildren),this._measureCallback=this._layout.updateItemSizes.bind(this._layout)),this._layout.listenForChildLoadEvents&&this._hostElement.addEventListener(`load`,this._loadListener,!0),this._schedule(this._updateLayout)}startBenchmarking(){this._benchmarkStart===null&&(this._benchmarkStart=window.performance.now())}stopBenchmarking(){if(this._benchmarkStart!==null){let e=window.performance.now(),t=e-this._benchmarkStart,n=performance.getEntriesByName(`uv-virtualizing`,`measure`).filter(t=>t.startTime>=this._benchmarkStart&&t.startTime<e).reduce((e,t)=>e+t.duration,0);return this._benchmarkStart=null,{timeElapsed:t,virtualizationTime:n}}return null}_measureChildren(){let e={},t=this._children,n=this._measureChildOverride||this._measureChild;for(let r=0;r<t.length;r++){let i=t[r],a=this._first+r;(this._itemsChanged||this._toBeMeasured.has(i))&&(e[a]=n.call(this,i,this._items[a]))}this._childMeasurements=e,this._schedule(this._updateLayout),this._toBeMeasured.clear()}_measureChild(e){let{width:t,height:n}=e.getBoundingClientRect();return Object.assign({width:t,height:n},function(e){let t=window.getComputedStyle(e);return{marginTop:cl(t.marginTop),marginRight:cl(t.marginRight),marginBottom:cl(t.marginBottom),marginLeft:cl(t.marginLeft)}}(e))}async _schedule(e){this._scheduled.has(e)||(this._scheduled.add(e),await Promise.resolve(),this._scheduled.delete(e),e.call(this))}async _updateDOM(e){this._scrollSize=e.scrollSize,this._adjustRange(e.range),this._childrenPos=e.childPositions,this._scrollError=e.scrollError||null;let{_rangeChanged:t,_itemsChanged:n}=this;this._visibilityChanged&&(this._notifyVisibility(),this._visibilityChanged=!1),(t||n)&&(this._notifyRange(),this._rangeChanged=!1),this._finishDOMUpdate()}_finishDOMUpdate(){this._connected&&(this._children.forEach(e=>this._childrenRO.observe(e)),this._checkScrollIntoViewTarget(this._childrenPos),this._positionChildren(this._childrenPos),this._sizeHostElement(this._scrollSize),this._correctScrollError(),this._benchmarkStart&&`mark`in window.performance&&window.performance.mark(`uv-end`))}_updateLayout(){this._layout&&this._connected&&(this._layout.items=this._items,this._updateView(),this._childMeasurements!==null&&(this._measureCallback&&this._measureCallback(this._childMeasurements),this._childMeasurements=null),this._layout.reflowIfNeeded(),this._benchmarkStart&&`mark`in window.performance&&window.performance.mark(`uv-end`))}_handleScrollEvent(){if(this._benchmarkStart&&`mark`in window.performance){try{window.performance.measure(`uv-virtualizing`,`uv-start`,`uv-end`)}catch(e){console.warn(`Error measuring performance data: `,e)}window.performance.mark(`uv-start`)}if(this._scrollerController.correctingScrollError===!1){var e;(e=this._layout)==null||e.unpin()}this._schedule(this._updateLayout)}handleEvent(e){e.type===`scroll`?(e.currentTarget===window||this._clippingAncestors.includes(e.currentTarget))&&this._handleScrollEvent():console.warn(`event not handled`,e)}_handleLayoutMessage(e){e.type===`stateChanged`?this._updateDOM(e):e.type===`visibilityChanged`?(this._firstVisible=e.firstVisible,this._lastVisible=e.lastVisible,this._notifyVisibility()):e.type===`unpinned`&&this._hostElement.dispatchEvent(new ec)}get _children(){let e=[],t=this._hostElement.firstElementChild;for(;t;)t.hasAttribute(al)||e.push(t),t=t.nextElementSibling;return e}_updateView(){var e;let t=this._hostElement,n=(e=this._scrollerController)==null?void 0:e.element,r=this._layout;if(t&&n&&r){let e,i,a,o,s=t.getBoundingClientRect();e=0,i=0,a=window.innerHeight,o=window.innerWidth;let c=this._clippingAncestors.map(e=>e.getBoundingClientRect());c.unshift(s);for(let t of c)e=Math.max(e,t.top),i=Math.max(i,t.left),a=Math.min(a,t.bottom),o=Math.min(o,t.right);let l=n.getBoundingClientRect(),u={left:s.left-l.left,top:s.top-l.top},d={width:n.scrollWidth,height:n.scrollHeight},f=e-s.top+t.scrollTop,p=i-s.left+t.scrollLeft,m=Math.max(0,a-e);r.viewportSize={width:Math.max(0,o-i),height:m},r.viewportScroll={top:f,left:p},r.totalScrollSize=d,r.offsetWithinScroller=u}}_sizeHostElement(e){let t=e&&e.width!==null?Math.min(82e5,e.width):0,n=e&&e.height!==null?Math.min(82e5,e.height):0;if(this._isScroller)this._getSizer().style.transform=`translate(${t}px, ${n}px)`;else{let e=this._hostElement.style;e.minWidth=t?`${t}px`:`100%`,e.minHeight=n?`${n}px`:`100%`}}_positionChildren(e){e&&e.forEach(({top:e,left:t,width:n,height:r,xOffset:i,yOffset:a},o)=>{let s=this._children[o-this._first];s&&(s.style.position=`absolute`,s.style.boxSizing=`border-box`,s.style.transform=`translate(${t}px, ${e}px)`,n!==void 0&&(s.style.width=n+`px`),r!==void 0&&(s.style.height=r+`px`),s.style.left=i===void 0?null:i+`px`,s.style.top=a===void 0?null:a+`px`)})}async _adjustRange(e){let{_first:t,_last:n,_firstVisible:r,_lastVisible:i}=this;this._first=e.first,this._last=e.last,this._firstVisible=e.firstVisible,this._lastVisible=e.lastVisible,this._rangeChanged=this._rangeChanged||this._first!==t||this._last!==n,this._visibilityChanged=this._visibilityChanged||this._firstVisible!==r||this._lastVisible!==i}_correctScrollError(){if(this._scrollError){let{scrollTop:e,scrollLeft:t}=this._scrollerController,{top:n,left:r}=this._scrollError;this._scrollError=null,this._scrollerController.correctScrollError({top:e-n,left:t-r})}}element(e){var t;return e===1/0&&(e=this._items.length-1),((t=this._items)==null?void 0:t[e])===void 0?void 0:{scrollIntoView:(t={})=>this._scrollElementIntoView(j(j({},t),{},{index:e}))}}_scrollElementIntoView(e){if(e.index>=this._first&&e.index<=this._last)this._children[e.index-this._first].scrollIntoView(e);else if(e.index=Math.min(e.index,this._items.length-1),e.behavior===`smooth`){let t=this._layout.getScrollIntoViewCoordinates(e),{behavior:n}=e;this._updateScrollIntoViewCoordinates=this._scrollerController.managedScrollTo(Object.assign(t,{behavior:n}),()=>this._layout.getScrollIntoViewCoordinates(e),()=>this._scrollIntoViewTarget=null),this._scrollIntoViewTarget=e}else this._layout.pin=e}_checkScrollIntoViewTarget(e){let{index:t}=this._scrollIntoViewTarget||{};t&&e!=null&&e.has(t)&&this._updateScrollIntoViewCoordinates(this._layout.getScrollIntoViewCoordinates(this._scrollIntoViewTarget))}_notifyRange(){this._hostElement.dispatchEvent(new us({first:this._first,last:this._last}))}_notifyVisibility(){this._hostElement.dispatchEvent(new ds({first:this._firstVisible,last:this._lastVisible}))}get layoutComplete(){return this._layoutCompletePromise||(this._layoutCompletePromise=new Promise((e,t)=>{this._layoutCompleteResolver=e,this._layoutCompleteRejecter=t})),this._layoutCompletePromise}_rejectLayoutCompletePromise(e){this._layoutCompleteRejecter!==null&&this._layoutCompleteRejecter(e),this._resetLayoutCompleteState()}_scheduleLayoutComplete(){this._layoutCompletePromise&&this._pendingLayoutComplete===null&&(this._pendingLayoutComplete=requestAnimationFrame(()=>requestAnimationFrame(()=>this._resolveLayoutCompletePromise())))}_resolveLayoutCompletePromise(){this._layoutCompleteResolver!==null&&this._layoutCompleteResolver(),this._resetLayoutCompleteState()}_resetLayoutCompleteState(){this._layoutCompletePromise=null,this._layoutCompleteResolver=null,this._layoutCompleteRejecter=null,this._pendingLayoutComplete=null}_hostElementSizeChanged(){this._schedule(this._updateLayout)}_childLoaded(){}_childrenSizeChanged(e){var t;if((t=this._layout)!=null&&t.measureChildren){for(let t of e)this._toBeMeasured.set(t.target,t.contentRect);this._measureChildren()}this._scheduleLayoutComplete(),this._itemsChanged=!1,this._rangeChanged=!1}};function cl(e){let t=e?parseFloat(e):NaN;return Number.isNaN(t)?0:t}function ll(e){if(e.assignedSlot!==null)return e.assignedSlot;if(e.parentElement!==null)return e.parentElement;let t=e.parentNode;return t&&t.nodeType===Node.DOCUMENT_FRAGMENT_NODE&&t.host||null}function ul(e,t=!1){let n=[],r=t?e:ll(e);for(;r!==null;)n.push(r),r=ll(r);return n}function dl(e,t=!1){let n=!1;return ul(e,t).filter(e=>{if(n)return!1;let t=getComputedStyle(e);return n=t.position===`fixed`,t.overflow!==`visible`})}
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
const eu=e=>e,tu=(e,t)=>C`${t}: ${JSON.stringify(e,null,2)}`,nu=ao(class extends ss{constructor(e){if(super(e),this._virtualizer=null,this._first=0,this._last=-1,this._renderItem=(e,t)=>tu(e,t+this._first),this._keyFunction=(e,t)=>eu(e,t+this._first),this._items=[],e.type!==io.CHILD)throw Error(`The virtualize directive can only be used in child expressions`)}render(e){e&&this._setFunctions(e);let t=[];if(this._first>=0&&this._last>=this._first)for(let e=this._first;e<=this._last;e++)t.push(this._items[e]);return ls(t,this._keyFunction,this._renderItem)}update(e,[t]){this._setFunctions(t);let n=this._items!==t.items;return this._items=t.items||[],this._virtualizer?this._updateVirtualizerConfig(e,t):this._initialize(e,t),n?w:this.render()}async _updateVirtualizerConfig(e,t){if(!await this._virtualizer.updateLayoutConfig(t.layout||{})){let n=e.parentNode;this._makeVirtualizer(n,t)}this._virtualizer.items=this._items}_setFunctions(e){let{renderItem:t,keyFunction:n}=e;t&&(this._renderItem=(e,n)=>t(e,n+this._first)),n&&(this._keyFunction=(e,t)=>n(e,t+this._first))}_makeVirtualizer(e,t){this._virtualizer&&this._virtualizer.disconnected();let{layout:n,scroller:r,items:i}=t;this._virtualizer=new sl({hostElement:e,layout:n,scroller:r}),this._virtualizer.items=i,this._virtualizer.connected()}_initialize(e,t){let n=e.parentNode;n&&n.nodeType===1&&(n.addEventListener(`rangeChanged`,e=>{this._first=e.first,this._last=e.last,this.setValue(this.render())}),this._makeVirtualizer(n,t))}disconnected(){var e;(e=this._virtualizer)==null||e.disconnected()}reconnected(){var e;(e=this._virtualizer)==null||e.connected()}});
/**
* @license
* Copyright 2021 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var V=class extends O{constructor(){super(...arguments),this.items=[],this.renderItem=tu,this.keyFunction=eu,this.layout={},this.scroller=!1}createRenderRoot(){return this}render(){let{items:e,renderItem:t,keyFunction:n,layout:r,scroller:i}=this;return C`${nu({items:e,renderItem:t,keyFunction:n,layout:r,scroller:i})}`}element(e){var t;return(t=this[il])==null?void 0:t.element(e)}get layoutComplete(){var e;return(e=this[il])==null?void 0:e.layoutComplete}scrollToIndex(e,t=`start`){var n;(n=this.element(e))==null||n.scrollIntoView({block:t})}};L([N({attribute:!1})],V.prototype,`items`,void 0),L([N()],V.prototype,`renderItem`,void 0),L([N()],V.prototype,`keyFunction`,void 0),L([N({attribute:!1})],V.prototype,`layout`,void 0),L([N({reflect:!0,type:Boolean})],V.prototype,`scroller`,void 0);function H(e,t,n,r){var i=arguments.length,a=i<3?t:r===null?r=Object.getOwnPropertyDescriptor(t,n):r,o;if(typeof Reflect==`object`&&typeof Reflect.decorate==`function`)a=Reflect.decorate(e,t,n,r);else for(var s=e.length-1;s>=0;s--)(o=e[s])&&(a=(i<3?o(a):i>3?o(t,n,a):o(t,n))||a);return i>3&&a&&Object.defineProperty(t,n,a),a}
/*! js-yaml 5.6.2 https://github.com/nodeca/js-yaml @license MIT */
var U=Symbol(`NOT_RESOLVED`);function W(e,t){var n,r,i,a,o,s;return{tagName:e,nodeKind:`scalar`,implicit:(n=t.implicit)!=null&&n,matchByTagPrefix:(r=t.matchByTagPrefix)!=null&&r,implicitFirstChars:(i=t.implicitFirstChars)==null?null:i,resolve:t.resolve,checkPattern:(a=t.checkPattern)==null?(n=>t.resolve(n,!1,e)!==U):a,identify:t.identify,represent:(o=t.represent)==null?(e=>String(e)):o,representTagName:(s=t.representTagName)==null?(()=>e):s}}function ru(e,t){var n,r,i,a;let o=t.finalize===void 0;return{tagName:e,nodeKind:`sequence`,implicit:!1,matchByTagPrefix:(n=t.matchByTagPrefix)!=null&&n,create:t.create,addItem:t.addItem,finalize:(r=t.finalize)==null?(e=>e):r,carrierIsResult:o,identify:t.identify,represent:(i=t.represent)==null?(e=>e):i,representTagName:(a=t.representTagName)==null?(()=>e):a}}function iu(e,t){var n,r,i,a;let o=t.finalize===void 0;return{tagName:e,nodeKind:`mapping`,implicit:!1,matchByTagPrefix:(n=t.matchByTagPrefix)!=null&&n,create:t.create,addPair:t.addPair,has:t.has,keys:t.keys,get:t.get,finalize:(r=t.finalize)==null?(e=>e):r,carrierIsResult:o,identify:t.identify,represent:(i=t.represent)==null?(e=>e):i,representTagName:(a=t.representTagName)==null?(()=>e):a}}var au=W(`tag:yaml.org,2002:str`,{resolve:e=>e,identify:e=>typeof e==`string`}),ou=[``,`~`,`null`,`Null`,`NULL`],su=W(`tag:yaml.org,2002:null`,{implicit:!0,implicitFirstChars:[``,`~`,`n`,`N`],resolve:e=>ou.indexOf(e)===-1?U:null,identify:e=>e===null,represent:()=>`null`}),cu=W(`tag:yaml.org,2002:null`,{implicit:!0,implicitFirstChars:[`n`],resolve:(e,t)=>e===`null`||t&&e===``?null:U,identify:e=>e===null,represent:()=>`null`}),lu=[``,`~`,`null`,`Null`,`NULL`],uu=W(`tag:yaml.org,2002:null`,{implicit:!0,implicitFirstChars:[``,`~`,`n`,`N`],resolve:e=>lu.indexOf(e)===-1?U:null,identify:e=>e===null,represent:()=>`null`}),du=[`true`,`True`,`TRUE`],ed=[`false`,`False`,`FALSE`],td=W(`tag:yaml.org,2002:bool`,{implicit:!0,implicitFirstChars:[`t`,`T`,`f`,`F`],resolve:e=>du.indexOf(e)!==-1||ed.indexOf(e)===-1&&U,identify:e=>Object.prototype.toString.call(e)===`[object Boolean]`,represent:e=>e?`true`:`false`}),nd=[`true`],rd=[`false`],id=W(`tag:yaml.org,2002:bool`,{implicit:!0,implicitFirstChars:[`t`,`f`],resolve:e=>nd.indexOf(e)!==-1||rd.indexOf(e)===-1&&U,identify:e=>Object.prototype.toString.call(e)===`[object Boolean]`,represent:e=>e?`true`:`false`}),ad=[`true`,`True`,`TRUE`,`y`,`Y`,`yes`,`Yes`,`YES`,`on`,`On`,`ON`],od=[`false`,`False`,`FALSE`,`n`,`N`,`no`,`No`,`NO`,`off`,`Off`,`OFF`],sd=W(`tag:yaml.org,2002:bool`,{implicit:!0,implicitFirstChars:[`y`,`Y`,`n`,`N`,`t`,`T`,`f`,`F`,`o`,`O`],resolve:e=>ad.indexOf(e)!==-1||od.indexOf(e)===-1&&U,identify:e=>Object.prototype.toString.call(e)===`[object Boolean]`,represent:e=>e?`true`:`false`}),cd=/* @__PURE__ */ RegExp(`^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$`),ld=/* @__PURE__ */ RegExp(`^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$`);function ud(e){return cd.test(e)}var dd=W(`tag:yaml.org,2002:int`,{implicit:!0,implicitFirstChars:[`-`,`+`,...`0123456789`],resolve:function(e,t){if(t){if(!ld.test(e))return U}else if(!ud(e))return U;let n=function(e){let t=e,n=1;return(t[0]===`-`||t[0]===`+`)&&(t[0]===`-`&&(n=-1),t=t.slice(1)),t.startsWith(`0b`)?n*parseInt(t.slice(2),2):t.startsWith(`0o`)?n*parseInt(t.slice(2),8):t.startsWith(`0x`)?n*parseInt(t.slice(2),16):n*parseInt(t,10)}(e);return Number.isFinite(n)?n:U},checkPattern:ud,identify:e=>Number.isInteger(e)&&!Object.is(e,-0)&&e.toString(10).indexOf(`e`)<0,represent:e=>e.toString(10)}),ef=/* @__PURE__ */ RegExp(`^-?(?:0|[1-9][0-9]*)$`),tf=/* @__PURE__ */ RegExp(`^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$`);function nf(e){return ef.test(e)}var rf=W(`tag:yaml.org,2002:int`,{implicit:!0,implicitFirstChars:[`-`,...`0123456789`],resolve:function(e,t){if(t){if(!tf.test(e))return U}else if(!nf(e))return U;let n=function(e){let t=e,n=1;return(t[0]===`-`||t[0]===`+`)&&(t[0]===`-`&&(n=-1),t=t.slice(1)),t.startsWith(`0b`)?n*parseInt(t.slice(2),2):t.startsWith(`0o`)?n*parseInt(t.slice(2),8):t.startsWith(`0x`)?n*parseInt(t.slice(2),16):n*parseInt(t,10)}(e);return Number.isFinite(n)?n:U},checkPattern:nf,identify:e=>Number.isInteger(e)&&!Object.is(e,-0)&&e.toString(10).indexOf(`e`)<0,represent:e=>e.toString(10)}),af=/* @__PURE__ */ RegExp(`^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$`);function of(e){return af.test(e)}var sf=W(`tag:yaml.org,2002:int`,{implicit:!0,implicitFirstChars:[`-`,`+`,...`0123456789`],resolve:function(e){if(!of(e))return U;let t=function(e){let t=e.replace(/_/g,``),n=1;if((t[0]===`-`||t[0]===`+`)&&(t[0]===`-`&&(n=-1),t=t.slice(1)),t.startsWith(`0b`))return n*parseInt(t.slice(2),2);if(t.startsWith(`0x`))return n*parseInt(t.slice(2),16);if(t.includes(`:`)){let e=0;for(let n of t.split(`:`))e=e*60+Number(n);return n*e}return t!==`0`&&t[0]===`0`?n*parseInt(t,8):n*parseInt(t,10)}(e);return Number.isFinite(t)?t:U},checkPattern:of,identify:e=>Number.isInteger(e)&&!Object.is(e,-0)&&e.toString(10).indexOf(`e`)<0,represent:e=>e.toString(10)}),cf=/* @__PURE__ */ RegExp(`^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`),lf=/* @__PURE__ */ RegExp(`^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`);function uf(e){return cf.test(e)}var df=W(`tag:yaml.org,2002:float`,{implicit:!0,implicitFirstChars:[`-`,`+`,`.`,...`0123456789`],resolve:function(e){if(!uf(e))return U;let t=e.toLowerCase(),n=t[0]===`-`?-1:1;if(`+-`.includes(t[0])&&(t=t.slice(1)),t===`.inf`)return n===1?1/0:-1/0;if(t===`.nan`)return NaN;let r=n*parseFloat(t);return Number.isFinite(r)||lf.test(e)?r:U},checkPattern:uf,identify:e=>typeof e==`number`&&(!Number.isInteger(e)||Object.is(e,-0)||e.toString(10).indexOf(`e`)>=0),represent:function(e){if(isNaN(e))return`.nan`;if(e===1/0)return`.inf`;if(e===-1/0)return`-.inf`;if(Object.is(e,-0))return`-0.0`;let t=e.toString(10);return/^[-+]?[0-9]+e/.test(t)?t.replace(`e`,`.e`):t}}),ep=/* @__PURE__ */ RegExp(`^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$`),tp=/* @__PURE__ */ RegExp(`^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`);function np(e){return ep.test(e)}var rp=W(`tag:yaml.org,2002:float`,{implicit:!0,implicitFirstChars:[`-`,...`0123456789`],resolve:function(e,t){if(t){if(!tp.test(e))return U;let t=e.toLowerCase(),n=t[0]===`-`?-1:1;if(`+-`.includes(t[0])&&(t=t.slice(1)),t===`.inf`)return n===1?1/0:-1/0;if(t===`.nan`)return NaN;let r=n*parseFloat(t);return Number.isFinite(r)?r:U}if(!np(e))return U;let n=Number(e);return Number.isFinite(n)?n:U},checkPattern:np,identify:e=>typeof e==`number`&&(!Number.isInteger(e)||Object.is(e,-0)||e.toString(10).indexOf(`e`)>=0),represent:function(e){if(isNaN(e))return`.nan`;if(e===1/0)return`.inf`;if(e===-1/0)return`-.inf`;if(Object.is(e,-0))return`-0.0`;let t=e.toString(10);return/^[-+]?[0-9]+e/.test(t)?t.replace(`e`,`.e`):t}}),ip=/* @__PURE__ */ RegExp(`^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`),ap=/* @__PURE__ */ RegExp(`^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`);function op(e){return ip.test(e)}var sp=W(`tag:yaml.org,2002:float`,{implicit:!0,implicitFirstChars:[`-`,`+`,`.`,...`0123456789`],resolve:function(e){if(!op(e))return U;let t=e.toLowerCase().replace(/_/g,``),n=t[0]===`-`?-1:1;if(`+-`.includes(t[0])&&(t=t.slice(1)),t===`.inf`)return n===1?1/0:-1/0;if(t===`.nan`)return NaN;let r=0;if(t.includes(`:`)){for(let e of t.split(`:`))r=r*60+Number(e);r*=n}else r=n*parseFloat(t);return Number.isFinite(r)||ap.test(e)?r:U},checkPattern:op,identify:e=>typeof e==`number`&&(!Number.isInteger(e)||Object.is(e,-0)||e.toString(10).indexOf(`e`)>=0),represent:function(e){if(isNaN(e))return`.nan`;if(e===1/0)return`.inf`;if(e===-1/0)return`-.inf`;if(Object.is(e,-0))return`-0.0`;let t=e.toString(10);return/^[-+]?[0-9]+e/.test(t)?t.replace(`e`,`.e`):t}}),cp=W(`tag:yaml.org,2002:merge`,{implicit:!0,implicitFirstChars:[`<`],resolve:(e,t)=>e===`<<`||t&&e===``?`<<`:U,identify:()=>!1}),lp=/^[A-Za-z0-9+/]*={0,2}$/,up=W(`tag:yaml.org,2002:binary`,{resolve:function(e){let t=e.replace(/\s/g,``);if(t.length%4!=0||!lp.test(t))return U;let n=atob(t),r=new Uint8Array(n.length);for(let e=0;e<n.length;e++)r[e]=n.charCodeAt(e);return r},identify:e=>Object.prototype.toString.call(e)===`[object Uint8Array]`,represent:function(e){let t=``;for(let n=0;n<e.length;n++)t+=String.fromCharCode(e[n]);return btoa(t)}}),dp=/* @__PURE__ */ RegExp(`^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$`),em=/* @__PURE__ */ RegExp(`^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$`);function tm(e,t,n,r=0,i=0,a=0,o=0){let s=new Date(Date.UTC(e,t,n,r,i,a,o));return s.setUTCFullYear(e,t,n),s}var nm=W(`tag:yaml.org,2002:timestamp`,{implicit:!0,implicitFirstChars:[...`0123456789`],resolve:function(e){let t=dp.exec(e);if(t===null&&(t=em.exec(e)),t===null)return U;let n=+t[1],r=t[2]-1,i=+t[3];if(!t[4]){let e=tm(n,r,i);return e.getUTCFullYear()!==n||e.getUTCMonth()!==r||e.getUTCDate()!==i?U:e}let a=+t[4],o=+t[5],s=+t[6],c=0;if(a>23||o>59||s>59)return U;if(t[7]){let e=t[7].slice(0,3);for(;e.length<3;)e+=`0`;c=+e}let l=tm(n,r,i,a,o,s,c);if(l.getUTCFullYear()!==n||l.getUTCMonth()!==r||l.getUTCDate()!==i)return U;if(t[9]){let e=+t[10],n=+(t[11]||0);if(e>23||n>59)return U;let r=(e*60+n)*6e4;l.setTime(l.getTime()-(t[9]===`-`?-r:r))}return l},checkPattern:function(e){return dp.test(e)||em.test(e)},identify:e=>{if(!(e instanceof Date))return!1;let t=e.getUTCFullYear();return t>=0&&t<=9999},represent:e=>e.toISOString()}),rm=ru(`tag:yaml.org,2002:seq`,{create:()=>[],addItem:(e,t)=>{e.push(t)},identify:Array.isArray});function im(e){if(typeof e!=`object`||!e||Array.isArray(e))return!1;let t=Object.getPrototypeOf(e);return t===null||t===Object.prototype}var am=ru(`tag:yaml.org,2002:omap`,{create:()=>({list:[],seen:/* @__PURE__ */ new Set}),addItem:(e,t)=>{let n;if(t instanceof Map){if(t.size!==1)return`cannot resolve an ordered map item`;n=t.keys().next().value}else if(im(t)){let e=Object.keys(t);if(e.length!==1)return`cannot resolve an ordered map item`;n=e[0]}else return`cannot resolve an ordered map item`;return e.seen.has(n)?`duplicate key in ordered map`:(e.seen.add(n),e.list.push(t),``)},finalize:e=>e.list,identify:()=>!1}),om=ru(`tag:yaml.org,2002:pairs`,{create:()=>[],addItem:(e,t)=>{if(t instanceof Map)return t.size===1?(e.push(t.entries().next().value),``):`cannot resolve a pairs item`;if(Object.prototype.toString.call(t)!==`[object Object]`)return`cannot resolve a pairs item`;let n=Object.keys(t);return n.length===1?(e.push([n[0],t[n[0]]]),``):`cannot resolve a pairs item`},identify:()=>!1}),sm=iu(`tag:yaml.org,2002:map`,{create:()=>({}),identify:im,represent:e=>{let t=/* @__PURE__ */ new Map;for(let n of Object.keys(e))t.set(n,e[n]);return t},addPair:(e,t,n)=>{if(typeof t==`object`&&t)return`object-based map does not support complex keys`;let r=String(t);return r===`__proto__`?Object.defineProperty(e,r,{value:n,enumerable:!0,configurable:!0,writable:!0}):e[r]=n,``},has:(e,t)=>typeof t==`object`&&t?!1:Object.prototype.hasOwnProperty.call(e,String(t)),keys:e=>Object.keys(e),get:(e,t)=>{let n=String(t);return Object.prototype.hasOwnProperty.call(e,n)?e[n]:null}}),cm=iu(`tag:yaml.org,2002:set`,{create:()=>/* @__PURE__ */ new Set,identify:e=>e instanceof Set,represent:e=>{let t=/* @__PURE__ */ new Map;for(let n of e)t.set(n,null);return t},addPair:(e,t,n)=>n===null?(e.add(t),``):`cannot resolve a set item`,has:(e,t)=>e.has(t),keys:e=>e.keys(),get:()=>null}),lm=class e{constructor(e){A(this,`tags`,void 0),A(this,`implicitScalarTags`,void 0),A(this,`implicitScalarByFirstChar`,void 0),A(this,`implicitScalarAnyFirstChar`,void 0),A(this,`defaultScalarTag`,void 0),A(this,`defaultSequenceTag`,void 0),A(this,`defaultMappingTag`,void 0),A(this,`exact`,void 0),A(this,`prefix`,void 0);let t=function(e){let t=[];for(let n of e){let e=t.length;for(let r=0;r<t.length;r++){let i=t[r];if(i.nodeKind===n.nodeKind&&i.tagName===n.tagName&&i.matchByTagPrefix===n.matchByTagPrefix){e=r;break}}t[e]=n}return t}(e),n=[],r={scalar:Object.create(null),sequence:Object.create(null),mapping:Object.create(null)},i={scalar:[],sequence:[],mapping:[]};for(let e of t){if(e.nodeKind===`scalar`&&e.implicit){if(e.matchByTagPrefix)throw Error(`Implicit scalar tags cannot match by tag prefix`);n.push(e)}switch(e.nodeKind){case`scalar`:e.matchByTagPrefix?i.scalar.push(e):r.scalar[e.tagName]=e;break;case`sequence`:e.matchByTagPrefix?i.sequence.push(e):r.sequence[e.tagName]=e;break;case`mapping`:e.matchByTagPrefix?i.mapping.push(e):r.mapping[e.tagName]=e}}let a=n.filter(e=>e.implicitFirstChars===null),o=/* @__PURE__ */ new Set;for(let e of n)if(e.implicitFirstChars!==null)for(let t of e.implicitFirstChars)o.add(t);let s=/* @__PURE__ */ new Map;for(let e of o)s.set(e,n.filter(t=>t.implicitFirstChars===null||t.implicitFirstChars.indexOf(e)!==-1));let c=r.scalar[`tag:yaml.org,2002:str`];if(!c)throw Error(`schema does not define the default scalar tag (tag:yaml.org,2002:str)`);this.tags=t,this.implicitScalarTags=n,this.implicitScalarByFirstChar=s,this.implicitScalarAnyFirstChar=a,this.defaultScalarTag=c,this.defaultSequenceTag=r.sequence[`tag:yaml.org,2002:seq`],this.defaultMappingTag=r.mapping[`tag:yaml.org,2002:map`],this.exact=r,this.prefix=i}lookupScalarTag(e){let t=this.exact.scalar[e];if(t)return t;for(let t of this.prefix.scalar)if(e.startsWith(t.tagName))return t}lookupSequenceTag(e){let t=this.exact.sequence[e];if(t)return t;for(let t of this.prefix.sequence)if(e.startsWith(t.tagName))return t}lookupMappingTag(e){let t=this.exact.mapping[e];if(t)return t;for(let t of this.prefix.mapping)if(e.startsWith(t.tagName))return t}resolveImplicitScalarTag(e){var t;let n=(t=this.implicitScalarByFirstChar.get(e.charAt(0)))==null?this.implicitScalarAnyFirstChar:t;for(let t of n){let n=t.resolve(e,!1,t.tagName);if(n!==U)return{value:n,tag:t}}let r=this.defaultScalarTag;return{value:r.resolve(e,!1,r.tagName),tag:r}}checkImplicitScalarTag(e){var t;let n=(t=this.implicitScalarByFirstChar.get(e.charAt(0)))==null?this.implicitScalarAnyFirstChar:t;for(let t of n)if(t.checkPattern(e))return t;return this.defaultScalarTag}withTags(...t){let n=[];for(let e of t)n=n.concat(e);return new e([...this.tags,...n])}},um=new lm([au,rm,sm]);new lm([...um.tags,cu,id,rf,rp]);var dm=new lm([...um.tags,su,td,dd,df]),eh=new lm([...um.tags,uu,sd,sf,sp,nm,cp,up,am,om,cm]).withTags(j(j({},sf),{},{checkPattern:e=>sf.checkPattern(e)||dd.checkPattern(e)}),j(j({},sp),{},{checkPattern:e=>sp.checkPattern(e)||df.checkPattern(e)}));iu(`tag:yaml.org,2002:map`,{create:()=>/* @__PURE__ */ new Map,addPair:(e,t,n)=>(e.set(t,n),``),has:(e,t)=>e.has(t),keys:e=>e.keys(),get:(e,t)=>e.get(t),identify:e=>e instanceof Map||im(e),represent:e=>{if(e instanceof Map)return e;let t=/* @__PURE__ */ new Map;for(let n of Object.keys(e))t.set(n,e[n]);return t}});var th=20,nh=256;function rh(e){if(Array.isArray(e)){let t=``;for(let n=0;n<e.length;n++){if(n===th||t.length===nh)return t+`...`;let r=e[n];if(Array.isArray(r))return null;n>0&&(t+=`,`);let i=nh-t.length;if(r==null)r=``;else if(typeof r==`object`){let e=Object.prototype.toString.call(r);e===`[object Object]`?r=`[object Object]`:e===`[object Uint8Array]`&&(r=`[Binary]`)}let a=String(r);if(a.length>i)return t+a.slice(0,i)+`...`;t+=a}return t}if(typeof e==`object`&&e){let t=Object.prototype.toString.call(e);if(t===`[object Object]`)return`[object Object]`;if(t===`[object Uint8Array]`)return null}return String(e)}iu(`tag:yaml.org,2002:map`,{create:()=>({}),identify:im,represent:e=>{let t=/* @__PURE__ */ new Map;for(let n of Object.keys(e))t.set(n,e[n]);return t},addPair:(e,t,n)=>{let r=rh(t);return r===null?Array.isArray(t)?`nested arrays are not supported inside keys`:`binary keys are not supported`:(r===`__proto__`?Object.defineProperty(e,r,{value:n,enumerable:!0,configurable:!0,writable:!0}):e[r]=n,``)},has:(e,t)=>{let n=rh(t);return n!==null&&Object.prototype.hasOwnProperty.call(e,n)},keys:e=>Object.keys(e),get:(e,t)=>{let n=String(t);return Object.prototype.hasOwnProperty.call(e,n)?e[n]:null}});var ih={maxLength:79,indent:1,linesBefore:3,linesAfter:2};function ah(e,t,n,r,i){let a=``,o=``,s=Math.floor(i/2)-1;return r-t>s&&(a=` ... `,t=r-s+a.length),n-r>s&&(o=` ...`,n=r+s-o.length),{str:a+e.slice(t,n).replace(/\t/g,`→`)+o,pos:r-t+a.length}}function oh(e,t){return` `.repeat(Math.max(t-e.length,0))+e}function sh(e,t){let n=``;return e.mark?(e.mark.name&&(n+=`in "${e.mark.name}" `),n+=`(${e.mark.line+1}:${e.mark.column+1})`,!t&&e.mark.snippet&&(n+=`

${e.mark.snippet}`),`${e.reason} ${n}`):e.reason}var ch=class e extends Error{constructor(e,t){super(),A(this,`reason`,void 0),A(this,`mark`,void 0),this.name=`YAMLException`,this.reason=e,this.mark=t,this.message=sh(this,!1),Error.captureStackTrace&&Error.captureStackTrace(this,this.constructor)}toString(e){return`${this.name}: ${sh(this,e)}`}static throwAt(t,n,r,i=``){let a=0,o=0;for(let e=0;e<n;e++){let n=t.charCodeAt(e);n===10?(a++,o=e+1):n===13&&(a++,t.charCodeAt(e+1)===10&&e++,o=e+1)}let s={name:i,buffer:t,position:n,line:a,column:n-o};throw s.snippet=function(e,t){if(!e.buffer)return null;let n=j(j({},ih),t),r=/\r?\n|\r|\0/g,i=[0],a=[],o,s=-1;for(;o=r.exec(e.buffer);)a.push(o.index),i.push(o.index+o[0].length),e.position<=o.index&&s<0&&(s=i.length-2);s<0&&(s=i.length-1);let c=``,l=Math.min(e.line+n.linesAfter,a.length).toString().length,u=n.maxLength-(n.indent+l+3);for(let t=1;t<=n.linesBefore&&!(s-t<0);t++){let r=ah(e.buffer,i[s-t],a[s-t],e.position-(i[s]-i[s-t]),u);c=`${` `.repeat(n.indent)}${oh((e.line-t+1).toString(),l)} | ${r.str}
${c}`}let d=ah(e.buffer,i[s],a[s],e.position,u);c+=`${` `.repeat(n.indent)}${oh((e.line+1).toString(),l)} | ${d.str}
`,c+=`${`-`.repeat(n.indent+l+3+d.pos)}^
`;for(let t=1;t<=n.linesAfter&&!(s+t>=a.length);t++){let r=ah(e.buffer,i[s+t],a[s+t],e.position-(i[s]-i[s+t]),u);c+=`${` `.repeat(n.indent)}${oh((e.line+t+1).toString(),l)} | ${r.str}
`}return c.replace(/\n$/,``)}(s),new e(r,s)}},G={PLAIN:1,SINGLE_QUOTED:2,DOUBLE_QUOTED:3,LITERAL_BLOCK:4,FOLDED_BLOCK:5},K={BLOCK:1,FLOW:2};function lh(e){switch(e){case 48:return`\0`;case 97:return`\x07`;case 98:return`\b`;case 116:case 9:return`	`;case 110:return`
`;case 118:return`\v`;case 102:return`\f`;case 114:return`\r`;case 101:return`\x1B`;case 32:return` `;case 34:return`"`;case 47:return`/`;case 92:return`\\`;case 78:return``;case 95:return`\xA0`;case 76:return`\u2028`;case 80:return`\u2029`;default:return``}}var uh=Array(256),dh=Array(256);for(let e=0;e<256;e++)uh[e]=+!!lh(e),dh[e]=lh(e);Object.assign(Object.create(null),{"!":`!`,"!!":`tag:yaml.org,2002:`});var eg=`-#;/?:@&=+$_.~*'()`,tg=eg+`!,[]`,ng=`0123456789ABCDEF`;function q(e){return`%`+ng[e>>4]+ng[e&15]}function rg(e,t){let n=t?eg:tg,r=``;for(let t=0;t<e.length;t++){let i=e.charCodeAt(t);i>=48&&i<=57||i>=65&&i<=90||i>=97&&i<=122||n.includes(e[t])?r+=e[t]:(i>=55296&&i<=56319&&(i=65536+((i&1023)<<10)+(e.charCodeAt(++t)&1023)),r+=i<128?q(i):i<2048?q(192|i>>6)+q(128|i&63):i<65536?q(224|i>>12)+q(128|i>>6&63)+q(128|i&63):q(240|i>>18)+q(128|i>>12&63)+q(128|i>>6&63)+q(128|i&63))}return r}function ig(e){let t=e;return t.charCodeAt(0)===33?(t=t.slice(1),`!${rg(t,!0)}`):t.slice(0,18)===`tag:yaml.org,2002:`?`!!${rg(t.slice(18),!0)}`:`!<${rg(t,!1)}>`}var ag={filename:``,schema:dm,json:!1,maxTotalMergeKeys:1e4,maxAliases:-1},og=String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`,sg=String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`;RegExp(`^(?:${og})*$`),RegExp(`^(?:${sg})+$`),RegExp(`^(?:!(?:${og})*|${sg}(?:${og})*)$`),j(j({},{filename:``,maxDepth:100}),ag);var J=Symbol(`INVALID`);function cg(e,t){if(!e.noRefs&&typeof t==`object`&&t){let n=e.refs.get(t);if(n)return n.anchor===void 0&&(n.anchor=`ref_${e.refCounter++}`),{kind:`alias`,anchor:n.anchor}}let n=function(e,t){for(let n=0,r=e.representTypes.length;n<r;n+=1){let{tag:r,implicitTag:i}=e.representTypes[n];if(r.identify(t)){let e;return e=r.matchByTagPrefix?r.representTagName(t):r.tagName,{tag:r,tagName:e,implicitTag:i}}}return null}(e,t);if(!n){if(t===void 0||e.skipInvalid)return J;throw new ch(`unacceptable kind of an object to dump ${Object.prototype.toString.call(t)}`)}let{tag:r,tagName:i,implicitTag:a}=n,o=a?i:ig(i);if(r.nodeKind===`scalar`)return{kind:`scalar`,tag:o,tagged:!a,style:G.PLAIN,value:r.represent(t)};if(r.nodeKind===`sequence`){let n=r.represent(t),i={kind:`sequence`,tag:o,tagged:!a,style:K.BLOCK,items:[]};e.noRefs||e.refs.set(t,i);for(let t=0,r=n.length;t<r;t+=1){let r=cg(e,n[t]);r===J&&n[t]===void 0&&(r=cg(e,null)),r!==J&&i.items.push(r)}return i}let s=r.represent(t),c={kind:`mapping`,tag:o,tagged:!a,style:K.BLOCK,items:[]};e.noRefs||e.refs.set(t,c);for(let[t,n]of s){let r=cg(e,t);if(r===J)continue;let i=cg(e,n);i!==J&&c.items.push({key:r,value:i})}return c}function lg(e,t,n={}){var r,i;let a=cg({representTypes:function(e){let t=new Set([e.defaultScalarTag,e.defaultSequenceTag,e.defaultMappingTag].filter(e=>e!==void 0)),n=e.implicitScalarTags,r=e.tags.filter(e=>!(e.nodeKind===`scalar`&&e.implicit)&&!t.has(e)),i=e.tags.filter(e=>t.has(e));return[...n.map(e=>({tag:e,implicitTag:!0})),...r.map(e=>({tag:e,implicitTag:!1})),...i.map(e=>({tag:e,implicitTag:!0}))]}(t),noRefs:(r=n.noRefs)!=null&&r,skipInvalid:(i=n.skipInvalid)!=null&&i,refs:/* @__PURE__ */ new Map,refCounter:0},e);return[{contents:a===J?null:a,directives:[]}]}var ug=Symbol(`visit:break`),dg=Symbol(`visit:skip`);function e_(e,t,n){let r=t(e,n);if(r===ug)return!0;if(r===dg)return!1;let i=n.depth+1;switch(e.kind){case`sequence`:for(let n of e.items)if(e_(n,t,{depth:i,parent:e,isKey:!1}))return!0;break;case`mapping`:for(let{key:n,value:r}of e.items)if(e_(n,t,{depth:i,parent:e,isKey:!0})||e_(r,t,{depth:i,parent:e,isKey:!1}))return!0}return!1}function t_(e,t){for(let n of e)if(n.contents&&e_(n.contents,t,{depth:0,parent:null,isKey:!1}))return}function n_(e,t){return!!(e&1<<t)}var r_={applyQuoteFlowKeysOption:function(e){e.presenterOptions.quoteFlowKeys&&e.isKey&&e.flowOnly&&e.style===G.PLAIN&&(e.style=G.DOUBLE_QUOTED)},doubleQuoteForInvisibles:function(e){e.style===G.PLAIN&&/[\t\x7F-\xA0\u2028\u2029\uFEFF\uFFFE\uFFFF]/.test(e.node.value)&&(e.style=G.DOUBLE_QUOTED)},doubleQuoteWhitespaceOnly:function(e){e.style===G.PLAIN&&/^\s+$/.test(e.node.value)&&(e.style=G.DOUBLE_QUOTED)},applyForceQuotesOption:function(e){e.presenterOptions.forceQuotes&&(e.isKey||e.style!==G.PLAIN||e.node.tag===e.presenterOptions.schema.defaultScalarTag.tagName&&(e.style=e.node.value.includes(`
`)?G.DOUBLE_QUOTED:i_(e)))},tryLongOrMultilineAsBlock:function(e){if(e.style!==G.PLAIN||e.isKey)return;let t=e.node.value,n=t.indexOf(`
`)!==-1;if(!n_(e.allowedStylesMask,G.LITERAL_BLOCK)){n&&(e.style=G.DOUBLE_QUOTED);return}let r=e.presenterOptions.lineWidth;if(r===-1){n&&(e.style=G.LITERAL_BLOCK);return}let i=Math.max(Math.min(r,40),r-e.shiftOfContent),a=0,o=!1;for(;a<=t.length;){let e=t.length,n=t.indexOf(`
`,a);n!==-1&&(e=n);let r=t.slice(a,e);if(r.length>i&&r[0]!==` `&&/ [^ \t]/.test(r)&&(o=!0),n===-1)break;a=n+1}o?e.style=G.FOLDED_BLOCK:n&&(e.style=G.LITERAL_BLOCK)},forbidRootBlockScalarWithIndentIndicator:function(e){e.parent===null&&(e.style===G.LITERAL_BLOCK||e.style===G.FOLDED_BLOCK)&&/^\n* /.test(e.node.value)&&(e.style=G.DOUBLE_QUOTED)},quoteInvalidPlain:function(e){e.style===G.PLAIN&&!n_(e.allowedStylesMask,G.PLAIN)&&(e.style=i_(e))},fallbackToDoubleQuoted:function(e){n_(e.allowedStylesMask,e.style)||(e.style=G.DOUBLE_QUOTED)}};function i_(e){return e.presenterOptions.quoteStyle===`single`&&n_(e.allowedStylesMask,G.SINGLE_QUOTED)?G.SINGLE_QUOTED:G.DOUBLE_QUOTED}function a_(e,t){return e|1<<t}var o_=`[ \\t]`,s_=`(?:(?!(?:[\\n\\r]|\\uFEFF))[\\x09\\x0A\\x0D\\x20-\\x7E\\x85\\xA0-\\uD7FF\\uE000-\\uFFFD\\u{10000}-\\u{10FFFF}])`,Y=`(?:(?!${o_})${s_})`,c_=`[\\x09\\x20-\\uD7FF\\uE000-\\uFFFF\\u{10000}-\\u{10FFFF}]`,l_=`[-?:,\\[\\]{}#&*!|>'"%@\`]`,u_=`(?:(?![,\\[\\]{}])${Y})`,d_=`(?:(?:(?!${l_})${Y})|[?:-](?=${Y}))`,e1=`(?:(?:(?!${l_})${Y})|[?:-](?=${u_}))`,t1=`(?:(?:(?![:#])${Y})|:(?=${Y}))#*`,n1=`(?:(?:(?![:#])${u_})|:(?=${u_}))#*`,r1=`(?:${o_}*${t1})*`,i1=`(?:${o_}*${n1})*`,a1=`${d_}#*${r1}`,o1=`${e1}#*${i1}`,s1=`\\n+${t1}${r1}`,c1=`\\n+${n1}${i1}`,l1=`${a1}(?:${s1})*`,u1=`${o1}(?:${c1})*`,d1=RegExp(`^(?:${l1})$`,`u`),e0=RegExp(`^(?:${u1})$`,`u`),t0=RegExp(`^(?:${a1})$`,`u`),n0=RegExp(`^(?:${o1})$`,`u`),r0=RegExp(`^(?:${c_})*$`,`u`),i0=RegExp(`^(?:${c_}|\\n)*$`,`u`),a0=RegExp(`^(?:${s_}|\\n)*$`,`u`),o0=/^(?:---|\.\.\.)(?=$|[ \t\n\r])/,s0=/^(?:---|\.\.\.)(?=$|[ \t\n\r])/m;function c0(e){return tv(e.node.value,e.shiftOfContent)}function l0(e){return`'${tv(e.node.value,e.shiftOfContent).replace(/'/g,`''`)}'`}function u0(e){let t=e.node.value;return`|`+rv(t,e.shiftOfParent,e.shiftOfContent)+iv(nv(t,e.shiftOfContent))}function d0(e){let t=e.node.value,n=e.presenterOptions.lineWidth,r=1/0;return n!==-1&&(r=Math.max(Math.min(n,40),n-e.shiftOfContent)),`>`+rv(t,e.shiftOfParent,e.shiftOfContent)+iv(nv(function(e,t){let n=/(\n+)([^\n]*)/g,r=e.indexOf(`
`);r===-1&&(r=e.length),n.lastIndex=r;let i=ov(e.slice(0,r),t),a=e[0]===`
`||av(e[0]),o,s;for(;s=n.exec(e);){let e=s[1],n=s[2];o=n!==``&&av(n[0]),i+=e+(!a&&!o&&n!==``?`
`:``)+ov(n,t),a=o}return i}(t,r),e.shiftOfContent))}function ev(e){return`"${e.node.value.replace(sv,cv)}"`}function tv(e,t){let n=e.indexOf(`
`);if(n===-1)return e;let r=` `.repeat(t),i=e.slice(0,n),a=/(\n+)([^\n]*)/g,o;for(a.lastIndex=n;o=a.exec(e);){let e=o[1].length,t=o[2];i+=`
`.repeat(e+1)+r+t}return i}function nv(e,t){let n=` `.repeat(t),r=0,i=``,a=e.length;for(;r<a;){let t,o=e.indexOf(`
`,r);o===-1?(t=e.slice(r),r=a):(t=e.slice(r,o+1),r=o+1),t.length&&t!==`
`&&(i+=n),i+=t}return i}function rv(e,t,n){let r=function(e){return/^\n* /.test(e)}(e)?String(n-t):``,i=e[e.length-1]===`
`;return`${r}${i&&(e[e.length-2]===`
`||e===`
`)?`+`:i?``:`-`}
`}function iv(e){return e[e.length-1]===`
`?e.slice(0,-1):e}function av(e){return e===` `||e===`	`}function ov(e,t){if(e===``||av(e[0]))return e;let n=/ [^ \t]/g,r,i=0,a,o=0,s=0,c=``;for(;r=n.exec(e);)(s=r.index)-i>t&&(a=o>i?o:s,c+=`
${e.slice(i,a)}`,i=a+1),o=s;return c+=`
`,e.length-i>t&&o>i?c+=`${e.slice(i,o)}
${e.slice(o+1)}`:c+=e.slice(i),c.slice(1)}var sv=/["\\\x00-\x1F\x7F-\xA0\u2028\u2029\uD800-\uDFFF\uFEFF\uFFFE\uFFFF]/gu;function cv(e){switch(e){case`\0`:return`\\0`;case`\x07`:return`\\a`;case`\b`:return`\\b`;case`	`:return`\\t`;case`
`:return`\\n`;case`\v`:return`\\v`;case`\f`:return`\\f`;case`\r`:return`\\r`;case`\x1B`:return`\\e`;case`"`:return`\\"`;case`\\`:return`\\\\`;case``:return`\\N`;case`\xA0`:return`\\_`;case`\u2028`:return`\\L`;case`\u2029`:return`\\P`}let t=e.charCodeAt(0),n=t.toString(16).toUpperCase();return t<=255?`\\x${`0`.repeat(2-n.length)}${n}`:`\\u${`0`.repeat(4-n.length)}${n}`}var lv=10,uv={indent:2,seqNoIndent:!1,seqInlineFirst:!0,lineWidth:80,flowBracketPadding:!1,flowSkipCommaSpace:!1,flowSkipColonSpace:!1,quoteFlowKeys:!1,quoteStyle:`single`,forceQuotes:!1,scalarStyleRules:Object.keys(r_).map(e=>Reflect.get(r_,e)),tagBeforeAnchor:!1};function dv(e,t){return`
${` `.repeat(e.indent*t)}`}function ey(e,t,n,r){let i=``;for(let a=0,o=n.items.length;a<o;a+=1){let o=X(e,t+1,n.items[a],n,{block:!0,compact:e.seqInlineFirst,isblockseq:!0}).text;r&&i===``||(i+=dv(e,t)),o===``||lv===o.charCodeAt(0)?i+=`-`:i+=`- `,i+=o}return i}function ty(e,t,n){return t.kind===`alias`||t.tagged||t.anchor!==void 0||e.indent<2&&n>0}function X(e,t,n,r,i){var a;if(n.kind===`alias`)return e.openEnded=!1,{text:`*${n.anchor}`,noBody:!1};let{block:o=!1,iskey:s=!1,isblockseq:c=!1}=i,l=(a=i.compact)!=null&&a,u=n.anchor!==void 0;ty(e,n,t)&&(l=!1);let d,f=n.tagged,p=o&&(n.kind===`mapping`||n.kind===`sequence`)&&n.style===K.BLOCK&&n.items.length!==0;if(n.kind===`mapping`)d=p?function(e,t,n,r){let i=``;for(let a=0,o=n.items.length;a<o;a+=1){let o=``;r&&i===``||(o+=dv(e,t));let{key:s,value:c}=n.items[a],l=(s.kind===`mapping`||s.kind===`sequence`)&&s.style===K.BLOCK&&s.items.length!==0||s.kind===`scalar`&&(s.style===G.LITERAL_BLOCK||s.style===G.FOLDED_BLOCK),u=l?X(e,t+1,s,n,{block:!0,compact:!0,isblockseq:!ty(e,s,t+1)}):X(e,t+1,s,n,{block:!0,compact:!0,iskey:!0}),d=u.text,f=s.kind===`scalar`&&s.value.indexOf(`
`)!==-1,p=d.length>1024&&/^[\s\S]{1025}/u.test(d),m=l||f||p;m&&(d&&lv===d.charCodeAt(0)?o+=`?`:o+=`? `),o+=d,m&&(o+=dv(e,t));let h=X(e,t+1,c,n,{block:!0,compact:m,isblockseq:m&&!ty(e,c,t+1)}).text,g=s.kind===`scalar`&&u.noBody&&(s.tagged||s.anchor!==void 0),ee=!m&&(s.kind===`alias`||g)?` `:``;h===``||lv===h.charCodeAt(0)?o+=`${ee}:`:o+=`${ee}: `,o+=h,i+=o}return i}(e,t,n,l):function(e,t,n){let r=``;for(let{key:i,value:a}of n.items){let o=``;r!==``&&(o+=`,${e.flowSkipCommaSpace?``:` `}`);let s=X(e,t,i,n,{iskey:!0}),c=s.text,l=X(e,t,a,n,{}).text,u=e.flowSkipColonSpace||l===``?``:` `,d=i.kind===`scalar`&&s.noBody&&(i.tagged||i.anchor!==void 0),f=i.kind===`alias`||d?` `:``;o+=`${c}${f}:${u}${l}`,r+=o}let i=e.flowBracketPadding&&r!==``?` `:``;return`{${i}${r}${i}}`}(e,t,n);else if(n.kind===`sequence`)d=p?e.seqNoIndent&&!c&&t>0?ey(e,t-1,n,l):ey(e,t,n,l):function(e,t,n){let r=``;for(let i=0,a=n.items.length;i<a;i+=1){let a=X(e,t,n.items[i],n,{}).text;i>0&&(r+=`,${e.flowSkipCommaSpace?``:` `}`),r+=a}let i=e.flowBracketPadding&&n.items.length>0?` `:``;return`[${i}${r}${i}]`}(e,t,n);else{let i=function(e,t,n,r,i,a){return{node:t,parent:n,level:r,isKey:i,flowOnly:a,shiftOfParent:r===0?-1:e.indent*(r-1),shiftOfContent:e.indent*Math.max(1,r),shiftOfFirstLine:i&&!a?e.indent*(r-1):r===0?0:e.indent*r,presenterOptions:e,allowedStylesMask:0,style:t.style}}(e,n,r,t,s,!o);{let e=a_(0,G.DOUBLE_QUOTED);(function(e){let t=e.node.value;if(t===``&&!e.node.tagged&&e.node.tag===e.presenterOptions.schema.defaultScalarTag.tagName)return!1;if(t!==``){if(!(e.isKey?e.flowOnly?n0:t0:e.flowOnly?e0:d1).test(t)||e.shiftOfFirstLine===0&&o0.test(t))return!1;if(e.shiftOfContent===0){let e=t.indexOf(`
`);if(e!==-1){let n=t.slice(e+1);if(s0.test(n))return!1}}}let n=e.presenterOptions.schema.checkImplicitScalarTag(t).tagName;return!(!e.node.tagged&&n!==e.node.tag||!e.node.tagged&&t===`=`&&n===e.presenterOptions.schema.defaultScalarTag.tagName)})(i)&&(e=a_(e,G.PLAIN)),function(e){let t=e.node.value;if(!(e.isKey?r0:i0).test(t)||/[ \t]\n|\n[ \t]/.test(t))return!1;if(!e.isKey&&e.shiftOfContent===0){let e=t.indexOf(`
`);if(e!==-1&&s0.test(t.slice(e+1)))return!1}return!0}(i)&&(e=a_(e,G.SINGLE_QUOTED)),function(e){if(e.flowOnly||!a0.test(e.node.value))return!1;let t=e.shiftOfContent-e.shiftOfParent;return!(t<1||t>9&&/^\n* /.test(e.node.value)||e.shiftOfContent===0&&s0.test(e.node.value))}(i)&&(e=a_(a_(e,G.LITERAL_BLOCK),G.FOLDED_BLOCK)),i.allowedStylesMask=e}for(let t of e.scalarStyleRules)t(i);d=function(e){switch(e.style){case G.PLAIN:return c0(e);case G.SINGLE_QUOTED:return l0(e);case G.LITERAL_BLOCK:return u0(e);case G.FOLDED_BLOCK:return d0(e);case G.DOUBLE_QUOTED:return ev(e)}}(i),e.openEnded=(i.style===G.LITERAL_BLOCK||i.style===G.FOLDED_BLOCK)&&(n.value===`
`||n.value.endsWith(`

`)),f=n.tagged||d===``&&i.flowOnly&&(r==null?void 0:r.kind)===`sequence`&&!u||i.style!==G.PLAIN&&n.tag!==e.defaultScalarTagName}n.kind!==`mapping`&&n.kind!==`sequence`||p||(e.openEnded=!1),p&&l&&t>0&&e.indent>2&&(d=`${` `.repeat(e.indent-2)}${d}`);let m=d===``,h=d;if(f||u){let t=[],r=f?function(e){return e.tagged?e.tag:ig(e.tag)}(n):null,i=u?`&${n.anchor}`:null;e.tagBeforeAnchor?(r!==null&&t.push(r),i!==null&&t.push(i)):(i!==null&&t.push(i),r!==null&&t.push(r));let a=d===``||d.charCodeAt(0)===lv?``:` `;h=`${t.join(` `)}${a}${d}`}return{text:h,noBody:m}}function ny(e){return(e.kind===`sequence`||e.kind===`mapping`)&&e.style===K.BLOCK&&e.items.length!==0&&!e.tagged&&e.anchor===void 0}function ry(e){let t=``;for(let n of e.directives){if(n.kind===`yaml`){t+=`%YAML ${n.version}
`;continue}let{handle:e,prefix:r}=n;t+=`%TAG ${e} ${r}
`}return t}var iy=j(j({},uv),{},{schema:eh,skipInvalid:!1,noRefs:!1,flowLevel:-1,sortKeys:!1,transform:()=>{}});function ay(e,t){let n=String(e),r=String(t);return n<r?-1:+(n>r)}function oy(e,t={}){let n=j(j({},iy),t),r=lg(e,n.schema,{noRefs:n.noRefs,skipInvalid:n.skipInvalid});return n.sortKeys&&function(e,t){for(let n of e){let e=/* @__PURE__ */ new Map;if(t_([n],n=>{n.kind!==`alias`&&n.anchor!==void 0&&e.set(n.anchor,n),n.kind===`mapping`&&n.items.sort((e,n)=>t(e.key.kind===`scalar`?e.key.value:``,n.key.kind===`scalar`?n.key.value:``))}),e.size===0)continue;function r(t){if(t.anchor!==void 0){let n=e.get(t.anchor);if(!n)return{kind:`alias`,anchor:t.anchor};e.delete(t.anchor),t=n}if(t.kind===`sequence`)for(let e=0;e<t.items.length;e++)t.items[e]=r(t.items[e]);else if(t.kind===`mapping`)for(let e of t.items)e.key=r(e.key),e.value=r(e.value);return t}n.contents&&(n.contents=r(n.contents))}}(r,n.sortKeys===!0?ay:n.sortKeys),n.flowLevel>=0&&t_(r,(e,t)=>{if(!(t.depth<n.flowLevel))return(e.kind===`sequence`||e.kind===`mapping`)&&(e.style=K.FLOW),dg}),n.transform(r),function(e,t){let n=function(e){let t=j(j({},uv),e);return t.flowSkipColonSpace&&(t.quoteFlowKeys=!0),j(j({},t),{},{defaultScalarTagName:t.schema.defaultScalarTag.tagName,openEnded:!1})}(t),r=``,i=!1;for(let t=0;t<e.length;t+=1){let a=e[t];n.openEnded=!1;let o=ry(a),s=o!==``,c=a.explicitStart||s||t>0&&!i;if(r+=o,a.contents===null)c&&(r+=`---
`);else if(c){let e=X(n,0,a.contents,null,{block:!0,compact:!0}).text,t=e===``?``:s||ny(a.contents)?`
`:` `;r+=`---${t}${e}
`}else r+=X(n,0,a.contents,null,{block:!0,compact:!0}).text+`
`;(i=a.explicitEnd||n.openEnded)&&(r+=`...
`)}return r}(r,j(j({},function(e,t){let n={};for(let r of t)e[r]!==void 0&&(n[r]=e[r]);return n}(n,Object.keys(uv))),{},{schema:n.schema}))}G.PLAIN,G.SINGLE_QUOTED,G.DOUBLE_QUOTED,G.LITERAL_BLOCK,G.FOLDED_BLOCK,K.BLOCK,K.FLOW;
/**
* @license
* Copyright 2018 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/const sy=ao(class extends oo{constructor(e){var t;if(super(e),e.type!==io.ATTRIBUTE||e.name!==`class`||((t=e.strings)==null?void 0:t.length)>2)throw Error("`classMap()` can only be used in the `class` attribute and must be the only part in the attribute.")}render(e){return` `+Object.keys(e).filter(t=>e[t]).join(` `)+` `}update(e,[t]){if(this.st===void 0){var n;this.st=/* @__PURE__ */ new Set,e.strings!==void 0&&(this.nt=new Set(e.strings.join(` `).split(/\s/).filter(e=>e!==``)));for(let e in t)t[e]&&!((n=this.nt)!=null&&n.has(e))&&this.st.add(e);return this.render(t)}let r=e.element.classList;for(let e of this.st)e in t||(r.remove(e),this.st.delete(e));for(let e in t){var i;let n=!!t[e];n===this.st.has(e)||(i=this.nt)!=null&&i.has(e)||(n?(r.add(e),this.st.add(e)):(r.remove(e),this.st.delete(e)))}return w}});var cy=class extends V{};customElements.get(`uix-tools-virtualizer`)||customElements.define(`uix-tools-virtualizer`,cy);let Z=class extends O{constructor(...e){super(...e),this.entities=[],this.narrow=!1,this.virtualize=!0,this.showAttributes=!0,this.showDevice=!0,this.showArea=!0,this._renderStateItem=(e,t)=>{var n,r,i;if(!e||t===void 0)return T;let a=(n=this._registries)==null||(n=n.entities)==null?void 0:n[e.entity_id],o=a!=null&&a.device_id?(r=this._registries)==null||(r=r.devices)==null?void 0:r[a.device_id]:void 0,s=(a==null?void 0:a.area_id)||(o==null?void 0:o.area_id),c=s?(i=this._registries)==null||(i=i.areas)==null?void 0:i[s]:void 0,l=o?ua(o):void 0,u=c?la(c):void 0;return C`
      <div
        class=${sy({row:!0,odd:t%2==0,even:t%2!=0})}
        role="row"
        aria-rowindex=${t+3}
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
                  .entity=${e}
                  aria-label=${I(this._i18n,`ui.panel.config.tools.tabs.states.copy_id`)}
                  alt=${I(this._i18n,`ui.panel.config.tools.tabs.states.copy_id`)}
                  title=${I(this._i18n,`ui.panel.config.tools.tabs.states.copy_id`)}
                  .path=${oi}
                ></ha-svg-icon>
                <a href="#" .entity=${e} @click=${this._entitySelected}
                  >${e.entity_id}</a
                >
              </div>
              <div class="id-name-row">
                <ha-svg-icon
                  @click=${this._entityMoreInfo}
                  @keydown=${this._iconKeyDown}
                  role="button"
                  tabindex="0"
                  .entity=${e}
                  aria-label=${I(this._i18n,`ui.panel.config.tools.tabs.states.more_info`)}
                  alt=${I(this._i18n,`ui.panel.config.tools.tabs.states.more_info`)}
                  title=${I(this._i18n,`ui.panel.config.tools.tabs.states.more_info`)}
                  .path=${ci}
                ></ha-svg-icon>
                <span class="secondary">
                  ${this._formatters.formatEntityName(e,{type:`entity`})}
                </span>
              </div>
            </div>
          </span>
        </div>
        <div class="cell" role="cell">
          <span class="padded">${e.state}</span>
        </div>
        <div class="cell" role="cell">
          <span class="padded">${l||`—`}</span>
        </div>
        <div class="cell" role="cell">
          <span class="padded">${u||`—`}</span>
        </div>
        <div class="cell" role="cell">
          <span class="padded">${this._attributeString(e)}</span>
        </div>
      </div>
    `},this._copyEntity=async e=>{e.preventDefault();let t=e.currentTarget.entity;await da(t.entity_id,document.body),no(this,{message:I(this._i18n,`ui.common.copied_clipboard`)})}}willUpdate(e){super.willUpdate(e),!this.hasUpdated&&this.virtualize||e.has(`virtualize`)&&this.virtualize}render(){if(!this._i18n||!this._registries||!this._formatters)return T;let e=!this.narrow&&this.showAttributes,t=!this.narrow&&this.showDevice,n=!this.narrow&&this.showArea;return C`
      <div
        class=${sy({entities:!0,"hide-attributes":!e,"hide-device":!t,"hide-area":!n,"hide-extra":this.narrow})}
        role="table"
      >
        <div class="row" role="row" aria-rowindex="1">
          <div class="header" role="columnheader">
            <span class="padded">
              ${I(this._i18n,`ui.panel.config.tools.tabs.states.entity`)}
            </span>
          </div>
          <div class="header" role="columnheader">
            <span class="padded">
              ${I(this._i18n,`ui.panel.config.tools.tabs.states.state`)}
            </span>
          </div>
          <div class="header" role="columnheader" ?hidden=${!t}>
            <span class="padded">
              ${I(this._i18n,`ui.panel.config.entities.picker.headers.device`)}
            </span>
          </div>
          <div class="header" role="columnheader" ?hidden=${!n}>
            <span class="padded">
              ${I(this._i18n,`ui.panel.config.generic.headers.area`)}
            </span>
          </div>
          <div class="header" role="columnheader">
            <span class="padded">
              ${I(this._i18n,`ui.panel.config.tools.tabs.states.attributes`)}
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
        ${this.entities.length===0?C` <div class="row" role="row" aria-rowindex="3">
                <div class="cell" role="cell" aria-colspan="5">
                  <span class="padded">
                    ${I(this._i18n,`ui.panel.config.tools.tabs.states.no_entities`)}
                  </span>
                </div>
              </div>`:T}
        ${this.virtualize?C`<uix-tools-virtualizer
                .items=${this.entities}
                .renderItem=${this._renderStateItem}
              >
              </uix-tools-virtualizer>`:this.entities.map((e,t)=>this._renderStateItem(e,t))}
      </div>
    `}_formatAttributeValue(e){return Array.isArray(e)&&e.some(e=>e instanceof Object)||!Array.isArray(e)&&e instanceof Object?`
${oy(e)}`:Array.isArray(e)?e.join(`, `):e}_attributeString(e){return e&&e.attributes?Object.keys(e.attributes).map(t=>`${t}: ${this._formatAttributeValue(e.attributes[t])}
`):``}_iconKeyDown(e){(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),e.currentTarget.click())}_entityMoreInfo(e){e.preventDefault();let t=e.currentTarget.entity;to(this,`hass-more-info`,{entityId:t.entity_id})}_entitySelected(e){e.preventDefault();let t=e.currentTarget.entity;to(this,`states-tool-entity-selected`,{entity:t})}static get styles(){return[ca,l`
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
      `]}};H([N({attribute:!1})],Z.prototype,`entities`,void 0),H([N({type:Boolean,attribute:`narrow`})],Z.prototype,`narrow`,void 0),H([N({type:Boolean,attribute:`virtualize`,reflect:!0})],Z.prototype,`virtualize`,void 0),H([N({attribute:!1})],Z.prototype,`showAttributes`,void 0),H([N({attribute:!1})],Z.prototype,`showDevice`,void 0),H([N({attribute:!1})],Z.prototype,`showArea`,void 0),H([P(),M({context:ia,subscribe:!0})],Z.prototype,`_i18n`,void 0),H([P(),M({context:ra,subscribe:!0})],Z.prototype,`_registries`,void 0),H([P(),M({context:sa,subscribe:!0})],Z.prototype,`_formatters`,void 0),Z=H([ri(`uix-tools-state-renderer`)],Z);let Q=class extends O{constructor(...e){super(...e),this._error=``,this._entityId=``,this._entityFilter=``,this._stateFilter=``,this._attributeFilter=``,this._deviceFilter=``,this._areaFilter=``,this._state=``,this._stateAttributes={},this._expanded=!1,this._validJSON=!0,this._showAttributes=localStorage.getItem(`devToolsShowAttributes`)!==`false`,this._showDevice=localStorage.getItem(`devToolsShowDevice`)!==`false`,this._showArea=localStorage.getItem(`devToolsShowArea`)!==`false`,this.narrow=!1,this._filteredEntities=ta((e,t,n,r,i,a,o,s,c,l)=>this._applyFiltersOnEntities(e,t,n,r,i,a,o,s,c,l))}render(){if(!this._states||!this._registries||!this._i18n||!this._api||!this._config||!this._formatters)return T;let e=this._filteredEntities(this._entityFilter,this._stateFilter,this._attributeFilter,this._deviceFilter,this._areaFilter,!this.narrow&&this._showDevice,this._states,this._registries.entities,this._registries.devices,this._registries.areas);return C`
      <div class="heading">
        <h1>
          ${I(this._i18n,`ui.panel.config.tools.tabs.states.current_entities`)}
        </h1>
        ${this.narrow?T:C`
                <div class="filters-toggles">
                  <ha-checkbox
                    .checked=${this._showDevice}
                    @change=${this._saveDeviceCheckboxState}
                  >
                    ${I(this._i18n,`ui.panel.config.entities.picker.headers.device`)}
                  </ha-checkbox>
                  <ha-checkbox
                    .checked=${this._showArea}
                    @change=${this._saveAreaCheckboxState}
                  >
                    ${I(this._i18n,`ui.panel.config.generic.headers.area`)}
                  </ha-checkbox>
                </div>
                <ha-checkbox
                  .checked=${this._showAttributes}
                  @change=${this._saveAttributeCheckboxState}
                >
                  ${I(this._i18n,`ui.panel.config.tools.tabs.states.attributes`)}
                </ha-checkbox>
              `}
      </div>
      <ha-expansion-panel
        .header=${I(this._i18n,`ui.panel.config.tools.tabs.states.set_state`)}
        outlined
        .expanded=${this._expanded}
        @expanded-changed=${this._expandedChanged}
      >
        <p>
          ${I(this._i18n,`ui.panel.config.tools.tabs.states.description1`)}<br />
          ${I(this._i18n,`ui.panel.config.tools.tabs.states.description2`)}
        </p>
        ${this._error?C`<ha-alert alert-type="error">${this._error}</ha-alert>`:T}
        <div class="state-wrapper flex-horizontal">
          <div class="inputs">
            <ha-entity-picker
              autofocus
              .value=${this._entityId}
              @value-changed=${this._entityIdChanged}
              show-entity-id
            ></ha-entity-picker>
            ${this._entityId?C`
                    <div class="entity-id">
                      <span>${this._entityId}</span>
                      <ha-icon-button
                        .path=${si}
                        @click=${this._copyStateEntity}
                        .label=${I(this._i18n,`ui.panel.config.tools.tabs.states.copy_id`)}
                      ></ha-icon-button>
                    </div>
                  `:T}
            <ha-input
              .label=${I(this._i18n,`ui.panel.config.tools.tabs.states.state`)}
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
              ${I(this._i18n,`ui.panel.config.tools.tabs.states.state_attributes`)}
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
                >${I(this._i18n,`ui.panel.config.tools.tabs.states.set_state`)}</ha-button
              >
              <ha-icon-button
                @click=${this._updateEntity}
                .label=${I(this._i18n,`ui.common.refresh`)}
                .path=${li}
              ></ha-icon-button>
            </div>
          </div>
          <div class="info">
            ${this._entity?C`<p>
                      <b
                        >${I(this._i18n,`ui.panel.config.tools.tabs.states.last_changed`)}:</b
                      ><br />
                      <a href=${this._historyFromLastChanged(this._entity)}
                        >${this._lastChangedString(this._entity)}</a
                      >
                    </p>
                    <p>
                      <b
                        >${I(this._i18n,`ui.panel.config.tools.tabs.states.last_updated`)}:</b
                      ><br />
                      <a href=${this._historyFromLastUpdated(this._entity)}
                        >${this._lastUpdatedString(this._entity)}</a
                      >
                    </p>`:T}
          </div>
        </div>
      </ha-expansion-panel>
      <uix-tools-state-renderer
        .narrow=${this.narrow}
        .entities=${e}
        .virtualize=${e.length>100}
        .showAttributes=${this._showAttributes}
        .showDevice=${this._showDevice}
        .showArea=${this._showArea}
        @states-tool-entity-selected=${this._entitySelected}
      >
        <ha-input-search
          slot="filter-entities"
          .label=${I(this._i18n,`ui.panel.config.tools.tabs.states.filter_entities`)}
          .value=${this._entityFilter}
          @input=${this._entityFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-states"
          .label=${I(this._i18n,`ui.panel.config.tools.tabs.states.filter_states`)}
          type="search"
          .value=${this._stateFilter}
          @input=${this._stateFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-devices"
          .label=${I(this._i18n,`ui.panel.config.entities.picker.headers.device`)}
          type="search"
          .value=${this._deviceFilter}
          @input=${this._deviceFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-areas"
          .label=${I(this._i18n,`ui.panel.config.generic.headers.area`)}
          type="search"
          .value=${this._areaFilter}
          @input=${this._areaFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-attributes"
          .label=${I(this._i18n,`ui.panel.config.tools.tabs.states.filter_attributes`)}
          type="search"
          .value=${this._attributeFilter}
          @input=${this._attributeFilterChanged}
        ></ha-input-search>
      </uix-tools-state-renderer>
    `}async _copyStateEntity(e){e.preventDefault(),await da(this._entityId),no(this,{message:I(this._i18n,`ui.common.copied_clipboard`)})}_entitySelected(e){let t=e.detail.entity;this._entityId=t.entity_id,this._entity=t,this._state=t.state,this._stateAttributes=t.attributes,this._updateEditor(),this._expanded=!0,e.preventDefault(),window.scrollTo({top:0})}_updateEditor(){var e;(e=this._yamlEditor)==null||e.setValue(this._stateAttributes)}_entityIdChanged(e){this._entityId=e.detail.value,this._updateEntity()}_updateEntity(){let e=this._entityId?this._states[this._entityId]:void 0;e?(this._entity=e,this._state=e.state,this._stateAttributes=e.attributes,this._updateEditor(),this._expanded=!0):(this._entity=void 0,this._state=``,this._stateAttributes={},this._updateEditor())}_stateChanged(e){var t;this._state=(t=e.target.value)==null?``:t}_entityFilterChanged(e){var t;this._entityFilter=(t=e.target.value)==null?``:t}_stateFilterChanged(e){var t;this._stateFilter=(t=e.target.value)==null?``:t}_attributeFilterChanged(e){var t;this._attributeFilter=(t=e.target.value)==null?``:t}_deviceFilterChanged(e){var t;this._deviceFilter=(t=e.target.value)==null?``:t}_areaFilterChanged(e){var t;this._areaFilter=(t=e.target.value)==null?``:t}_getHistoryURL(e,t){return`/history?entity_id=${e}&start_date=${function(e,t,n){return function(e,t,n){return di(e,+di(e,e)+t)}(e,t*36e5,n)}(new Date(t),-1).toISOString()}`}_historyFromLastChanged(e){return this._getHistoryURL(e.entity_id,e.last_changed)}_historyFromLastUpdated(e){return this._getHistoryURL(e.entity_id,e.last_updated)}_expandedChanged(e){this._expanded=e.detail.expanded,e.detail.expanded||setTimeout(()=>{window.dispatchEvent(new Event(`scroll`))},100)}async _handleSetState(){if(this._error=``,!this._entityId)((e,t)=>window.alert(t.text))(this,{text:I(this._i18n,`ui.panel.config.tools.tabs.states.alert_entity_field`)});else{this._updateEditor();try{await this._api.callApi(`POST`,`states/`+this._entityId,{state:this._state,attributes:this._stateAttributes})}catch(t){var e;this._error=((e=t.body)==null?void 0:e.message)||`Unknown error`}}}_applyFiltersOnEntities(e,t,n,r,i,a,o,s,c,l){let u=e&&RegExp(F(e).replace(/\\\*/g,`.*`),`i`),d=t&&RegExp(F(t).replace(/\\\*/g,`.*`),`i`),f=r&&RegExp(F(r).replace(/\\\*/g,`.*`),`i`),p=i&&RegExp(F(i).replace(/\\\*/g,`.*`),`i`),m,h,g=!1;if(n){let e=n.indexOf(`:`);g=e!==-1;let t=g?n.substring(0,e).trim():n,r=g?n.substring(e+1).trim():n;m=RegExp(F(t).replace(/\\\*/g,`.*`),`i`),h=g?RegExp(F(r).replace(/\\\*/g,`.*`),`i`):m}return Object.values(o).filter(e=>{if(u&&!u.test(e.entity_id)&&!u.test(this._formatters.formatEntityName(e,a?{type:`entity`}:void 0))||d&&!d.test(e.state))return!1;if(f){let t=s[e.entity_id],n=t!=null&&t.device_id?c[t.device_id]:void 0,r=n?ua(n):void 0;if(!r||!f.test(r))return!1}if(p){let t=s[e.entity_id],n=t!=null&&t.device_id?c[t.device_id]:void 0,r=(t==null?void 0:t.area_id)||(n==null?void 0:n.area_id),i=r?l[r]:void 0,a=i?la(i):void 0;if(!a||!p.test(a))return!1}if(m&&h){for(let[t,n]of Object.entries(e.attributes)){let e=m.test(t);if(e&&!g||(e||!g)&&n!==void 0&&h.test(JSON.stringify(n)))return!0}return!1}return!0}).sort((e,t)=>e.entity_id<t.entity_id?-1:+(e.entity_id>t.entity_id))}_lastChangedString(e){return eo(new Date(e.last_changed),this._i18n.locale,this._config.config)}_lastUpdatedString(e){return eo(new Date(e.last_updated),this._i18n.locale,this._config.config)}_saveAttributeCheckboxState(e){this._showAttributes=e.target.checked,localStorage.setItem(`devToolsShowAttributes`,String(this._showAttributes))}_saveDeviceCheckboxState(e){this._showDevice=e.target.checked,localStorage.setItem(`devToolsShowDevice`,String(this._showDevice))}_saveAreaCheckboxState(e){this._showArea=e.target.checked,localStorage.setItem(`devToolsShowArea`,String(this._showArea))}_yamlChanged(e){this._stateAttributes=e.detail.value,this._validJSON=e.detail.isValid}static get styles(){return[ca,l`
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
      `]}};H([N({attribute:!1})],Q.prototype,`hass`,void 0),H([P()],Q.prototype,`_error`,void 0),H([P()],Q.prototype,`_entityId`,void 0),H([P()],Q.prototype,`_entityFilter`,void 0),H([P()],Q.prototype,`_stateFilter`,void 0),H([P()],Q.prototype,`_attributeFilter`,void 0),H([P()],Q.prototype,`_deviceFilter`,void 0),H([P()],Q.prototype,`_areaFilter`,void 0),H([P()],Q.prototype,`_entity`,void 0),H([P()],Q.prototype,`_state`,void 0),H([P()],Q.prototype,`_stateAttributes`,void 0),H([P()],Q.prototype,`_expanded`,void 0),H([P()],Q.prototype,`_validJSON`,void 0),H([P()],Q.prototype,`_showAttributes`,void 0),H([P()],Q.prototype,`_showDevice`,void 0),H([P()],Q.prototype,`_showArea`,void 0),H([N({type:Boolean,reflect:!0})],Q.prototype,`narrow`,void 0),H([P(),M({context:aa,subscribe:!0})],Q.prototype,`_api`,void 0),H([P(),M({context:oa,subscribe:!0})],Q.prototype,`_config`,void 0),H([P(),M({context:ia,subscribe:!0})],Q.prototype,`_i18n`,void 0),H([P(),M({context:ra,subscribe:!0})],Q.prototype,`_registries`,void 0),H([P(),M({context:na,subscribe:!0})],Q.prototype,`_states`,void 0),H([P(),M({context:sa,subscribe:!0})],Q.prototype,`_formatters`,void 0),H([function(e,t){return(t,n,r)=>{let i=t=>{var n,r;return(n=(r=t.renderRoot)==null?void 0:r.querySelector(e))==null?null:n};return((e,t,n)=>(n.configurable=!0,n.enumerable=!0,Reflect.decorate&&typeof t!=`object`&&Object.defineProperty(e,t,n),n))(t,n,{get(){return i(this)}})}}(`ha-yaml-editor`)],Q.prototype,`_yamlEditor`,void 0),Q=H([ri(`uix-tools-state`)],Q);let $=class extends O{constructor(...e){super(...e),this.narrow=!1,this.ready=!1,this.loadError=!1}updated(e){var t;if(super.updated(e),!e.has(`i18n`)||!((t=this.i18n)!=null&&t.language)||this.translationLanguage===this.i18n.language)return;let n=this.i18n.language;this.translationLanguage=n,this.i18n.loadFragmentTranslation(`config`).catch(e=>{this.translationLanguage===n&&(this.translationLanguage=void 0),console.warn(`UIX Tools could not load Home Assistant config translations`,e)})}async connectedCallback(){super.connectedCallback();try{await customElements.whenDefined(`partial-panel-resolver`),await document.createElement(`partial-panel-resolver`)._getRoutes([{component_name:`config`,url_path:`uix-config`}]).routes[`uix-config`].load();let e=document.createElement(`ha-panel-config`);await e.routerOptions.routes.tools.load();let t=document.createElement(`tools-router`);await Promise.all([t.routerOptions.routes.action.load(),t.routerOptions.routes.template.load(),e.routerOptions.routes.entities.load()]);let n=[`ha-top-app-bar-fixed`,`ha-menu-button`,`ha-tab-group`,`ha-tab-group-tab`,`ha-entity-picker`,`ha-expansion-panel`,`ha-input`,`ha-input-search`,`ha-checkbox`,`ha-yaml-editor`,`ha-button`,`ha-icon-button`,`ha-svg-icon`,`ha-alert`].filter(e=>!customElements.get(e));if(n.length)throw Error(`Missing Home Assistant components: ${n.join(`, `)}`);this.ready=!0}catch(e){console.error(`UIX Tools could not load Home Assistant components`,e),this.loadError=!0}}render(){return C`<ha-top-app-bar-fixed .narrow=${this.narrow}>
      <ha-menu-button slot="navigationIcon" .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
      <div slot="title">UIX Tools</div>
      <ha-tab-group slot="subRow">
        <ha-tab-group-tab slot="nav" panel="states" .active=${!0}>
          <a href="/uix-tools" @click=${e=>e.preventDefault()}>
            ${this.i18n?I(this.i18n,`ui.panel.config.tools.tabs.states.title`):`States`}
          </a>
        </ha-tab-group-tab>
      </ha-tab-group>
      ${this.loadError?C`<p>Unable to load Home Assistant components.</p>`:this.ready?C`<uix-tools-state .hass=${this.hass} .narrow=${this.narrow}></uix-tools-state>`:C`<p>Loading…</p>`}
    </ha-top-app-bar-fixed>`}};$.styles=l`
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
  `,H([N({attribute:!1})],$.prototype,`hass`,void 0),H([N({type:Boolean})],$.prototype,`narrow`,void 0),H([P()],$.prototype,`ready`,void 0),H([P()],$.prototype,`loadError`,void 0),H([P(),M({context:ia,subscribe:!0})],$.prototype,`i18n`,void 0),$=H([ri(`uix-tools-panel`)],$);