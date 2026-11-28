(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))r(o);new MutationObserver(o=>{for(const c of o)if(c.type==="childList")for(const u of c.addedNodes)u.tagName==="LINK"&&u.rel==="modulepreload"&&r(u)}).observe(document,{childList:!0,subtree:!0});function n(o){const c={};return o.integrity&&(c.integrity=o.integrity),o.referrerPolicy&&(c.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?c.credentials="include":o.crossOrigin==="anonymous"?c.credentials="omit":c.credentials="same-origin",c}function r(o){if(o.ep)return;o.ep=!0;const c=n(o);fetch(o.href,c)}})();function $m(s){return s&&s.__esModule&&Object.prototype.hasOwnProperty.call(s,"default")?s.default:s}var gu={exports:{}},Ca={},vu={exports:{}},pt={};/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var bp;function Gv(){if(bp)return pt;bp=1;var s=Symbol.for("react.element"),e=Symbol.for("react.portal"),n=Symbol.for("react.fragment"),r=Symbol.for("react.strict_mode"),o=Symbol.for("react.profiler"),c=Symbol.for("react.provider"),u=Symbol.for("react.context"),d=Symbol.for("react.forward_ref"),h=Symbol.for("react.suspense"),m=Symbol.for("react.memo"),g=Symbol.for("react.lazy"),x=Symbol.iterator;function y(I){return I===null||typeof I!="object"?null:(I=x&&I[x]||I["@@iterator"],typeof I=="function"?I:null)}var S={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},w=Object.assign,T={};function _(I,ie,Te){this.props=I,this.context=ie,this.refs=T,this.updater=Te||S}_.prototype.isReactComponent={},_.prototype.setState=function(I,ie){if(typeof I!="object"&&typeof I!="function"&&I!=null)throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,I,ie,"setState")},_.prototype.forceUpdate=function(I){this.updater.enqueueForceUpdate(this,I,"forceUpdate")};function v(){}v.prototype=_.prototype;function N(I,ie,Te){this.props=I,this.context=ie,this.refs=T,this.updater=Te||S}var L=N.prototype=new v;L.constructor=N,w(L,_.prototype),L.isPureReactComponent=!0;var b=Array.isArray,W=Object.prototype.hasOwnProperty,O={current:null},U={key:!0,ref:!0,__self:!0,__source:!0};function z(I,ie,Te){var ne,he={},ye=null,ve=null;if(ie!=null)for(ne in ie.ref!==void 0&&(ve=ie.ref),ie.key!==void 0&&(ye=""+ie.key),ie)W.call(ie,ne)&&!U.hasOwnProperty(ne)&&(he[ne]=ie[ne]);var be=arguments.length-2;if(be===1)he.children=Te;else if(1<be){for(var Ce=Array(be),ze=0;ze<be;ze++)Ce[ze]=arguments[ze+2];he.children=Ce}if(I&&I.defaultProps)for(ne in be=I.defaultProps,be)he[ne]===void 0&&(he[ne]=be[ne]);return{$$typeof:s,type:I,key:ye,ref:ve,props:he,_owner:O.current}}function P(I,ie){return{$$typeof:s,type:I.type,key:ie,ref:I.ref,props:I.props,_owner:I._owner}}function A(I){return typeof I=="object"&&I!==null&&I.$$typeof===s}function B(I){var ie={"=":"=0",":":"=2"};return"$"+I.replace(/[=:]/g,function(Te){return ie[Te]})}var V=/\/+/g;function $(I,ie){return typeof I=="object"&&I!==null&&I.key!=null?B(""+I.key):ie.toString(36)}function se(I,ie,Te,ne,he){var ye=typeof I;(ye==="undefined"||ye==="boolean")&&(I=null);var ve=!1;if(I===null)ve=!0;else switch(ye){case"string":case"number":ve=!0;break;case"object":switch(I.$$typeof){case s:case e:ve=!0}}if(ve)return ve=I,he=he(ve),I=ne===""?"."+$(ve,0):ne,b(he)?(Te="",I!=null&&(Te=I.replace(V,"$&/")+"/"),se(he,ie,Te,"",function(ze){return ze})):he!=null&&(A(he)&&(he=P(he,Te+(!he.key||ve&&ve.key===he.key?"":(""+he.key).replace(V,"$&/")+"/")+I)),ie.push(he)),1;if(ve=0,ne=ne===""?".":ne+":",b(I))for(var be=0;be<I.length;be++){ye=I[be];var Ce=ne+$(ye,be);ve+=se(ye,ie,Te,Ce,he)}else if(Ce=y(I),typeof Ce=="function")for(I=Ce.call(I),be=0;!(ye=I.next()).done;)ye=ye.value,Ce=ne+$(ye,be++),ve+=se(ye,ie,Te,Ce,he);else if(ye==="object")throw ie=String(I),Error("Objects are not valid as a React child (found: "+(ie==="[object Object]"?"object with keys {"+Object.keys(I).join(", ")+"}":ie)+"). If you meant to render a collection of children, use an array instead.");return ve}function ae(I,ie,Te){if(I==null)return I;var ne=[],he=0;return se(I,ne,"","",function(ye){return ie.call(Te,ye,he++)}),ne}function te(I){if(I._status===-1){var ie=I._result;ie=ie(),ie.then(function(Te){(I._status===0||I._status===-1)&&(I._status=1,I._result=Te)},function(Te){(I._status===0||I._status===-1)&&(I._status=2,I._result=Te)}),I._status===-1&&(I._status=0,I._result=ie)}if(I._status===1)return I._result.default;throw I._result}var J={current:null},k={transition:null},j={ReactCurrentDispatcher:J,ReactCurrentBatchConfig:k,ReactCurrentOwner:O};function Q(){throw Error("act(...) is not supported in production builds of React.")}return pt.Children={map:ae,forEach:function(I,ie,Te){ae(I,function(){ie.apply(this,arguments)},Te)},count:function(I){var ie=0;return ae(I,function(){ie++}),ie},toArray:function(I){return ae(I,function(ie){return ie})||[]},only:function(I){if(!A(I))throw Error("React.Children.only expected to receive a single React element child.");return I}},pt.Component=_,pt.Fragment=n,pt.Profiler=o,pt.PureComponent=N,pt.StrictMode=r,pt.Suspense=h,pt.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=j,pt.act=Q,pt.cloneElement=function(I,ie,Te){if(I==null)throw Error("React.cloneElement(...): The argument must be a React element, but you passed "+I+".");var ne=w({},I.props),he=I.key,ye=I.ref,ve=I._owner;if(ie!=null){if(ie.ref!==void 0&&(ye=ie.ref,ve=O.current),ie.key!==void 0&&(he=""+ie.key),I.type&&I.type.defaultProps)var be=I.type.defaultProps;for(Ce in ie)W.call(ie,Ce)&&!U.hasOwnProperty(Ce)&&(ne[Ce]=ie[Ce]===void 0&&be!==void 0?be[Ce]:ie[Ce])}var Ce=arguments.length-2;if(Ce===1)ne.children=Te;else if(1<Ce){be=Array(Ce);for(var ze=0;ze<Ce;ze++)be[ze]=arguments[ze+2];ne.children=be}return{$$typeof:s,type:I.type,key:he,ref:ye,props:ne,_owner:ve}},pt.createContext=function(I){return I={$$typeof:u,_currentValue:I,_currentValue2:I,_threadCount:0,Provider:null,Consumer:null,_defaultValue:null,_globalName:null},I.Provider={$$typeof:c,_context:I},I.Consumer=I},pt.createElement=z,pt.createFactory=function(I){var ie=z.bind(null,I);return ie.type=I,ie},pt.createRef=function(){return{current:null}},pt.forwardRef=function(I){return{$$typeof:d,render:I}},pt.isValidElement=A,pt.lazy=function(I){return{$$typeof:g,_payload:{_status:-1,_result:I},_init:te}},pt.memo=function(I,ie){return{$$typeof:m,type:I,compare:ie===void 0?null:ie}},pt.startTransition=function(I){var ie=k.transition;k.transition={};try{I()}finally{k.transition=ie}},pt.unstable_act=Q,pt.useCallback=function(I,ie){return J.current.useCallback(I,ie)},pt.useContext=function(I){return J.current.useContext(I)},pt.useDebugValue=function(){},pt.useDeferredValue=function(I){return J.current.useDeferredValue(I)},pt.useEffect=function(I,ie){return J.current.useEffect(I,ie)},pt.useId=function(){return J.current.useId()},pt.useImperativeHandle=function(I,ie,Te){return J.current.useImperativeHandle(I,ie,Te)},pt.useInsertionEffect=function(I,ie){return J.current.useInsertionEffect(I,ie)},pt.useLayoutEffect=function(I,ie){return J.current.useLayoutEffect(I,ie)},pt.useMemo=function(I,ie){return J.current.useMemo(I,ie)},pt.useReducer=function(I,ie,Te){return J.current.useReducer(I,ie,Te)},pt.useRef=function(I){return J.current.useRef(I)},pt.useState=function(I){return J.current.useState(I)},pt.useSyncExternalStore=function(I,ie,Te){return J.current.useSyncExternalStore(I,ie,Te)},pt.useTransition=function(){return J.current.useTransition()},pt.version="18.3.1",pt}var Cp;function Gd(){return Cp||(Cp=1,vu.exports=Gv()),vu.exports}/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Rp;function Wv(){if(Rp)return Ca;Rp=1;var s=Gd(),e=Symbol.for("react.element"),n=Symbol.for("react.fragment"),r=Object.prototype.hasOwnProperty,o=s.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,c={key:!0,ref:!0,__self:!0,__source:!0};function u(d,h,m){var g,x={},y=null,S=null;m!==void 0&&(y=""+m),h.key!==void 0&&(y=""+h.key),h.ref!==void 0&&(S=h.ref);for(g in h)r.call(h,g)&&!c.hasOwnProperty(g)&&(x[g]=h[g]);if(d&&d.defaultProps)for(g in h=d.defaultProps,h)x[g]===void 0&&(x[g]=h[g]);return{$$typeof:e,type:d,key:y,ref:S,props:x,_owner:o.current}}return Ca.Fragment=n,Ca.jsx=u,Ca.jsxs=u,Ca}var Pp;function jv(){return Pp||(Pp=1,gu.exports=Wv()),gu.exports}var M=jv(),Ve=Gd();const Xv=$m(Ve);var Qo={},_u={exports:{}},Pn={},xu={exports:{}},yu={};/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Np;function $v(){return Np||(Np=1,(function(s){function e(k,j){var Q=k.length;k.push(j);e:for(;0<Q;){var I=Q-1>>>1,ie=k[I];if(0<o(ie,j))k[I]=j,k[Q]=ie,Q=I;else break e}}function n(k){return k.length===0?null:k[0]}function r(k){if(k.length===0)return null;var j=k[0],Q=k.pop();if(Q!==j){k[0]=Q;e:for(var I=0,ie=k.length,Te=ie>>>1;I<Te;){var ne=2*(I+1)-1,he=k[ne],ye=ne+1,ve=k[ye];if(0>o(he,Q))ye<ie&&0>o(ve,he)?(k[I]=ve,k[ye]=Q,I=ye):(k[I]=he,k[ne]=Q,I=ne);else if(ye<ie&&0>o(ve,Q))k[I]=ve,k[ye]=Q,I=ye;else break e}}return j}function o(k,j){var Q=k.sortIndex-j.sortIndex;return Q!==0?Q:k.id-j.id}if(typeof performance=="object"&&typeof performance.now=="function"){var c=performance;s.unstable_now=function(){return c.now()}}else{var u=Date,d=u.now();s.unstable_now=function(){return u.now()-d}}var h=[],m=[],g=1,x=null,y=3,S=!1,w=!1,T=!1,_=typeof setTimeout=="function"?setTimeout:null,v=typeof clearTimeout=="function"?clearTimeout:null,N=typeof setImmediate<"u"?setImmediate:null;typeof navigator<"u"&&navigator.scheduling!==void 0&&navigator.scheduling.isInputPending!==void 0&&navigator.scheduling.isInputPending.bind(navigator.scheduling);function L(k){for(var j=n(m);j!==null;){if(j.callback===null)r(m);else if(j.startTime<=k)r(m),j.sortIndex=j.expirationTime,e(h,j);else break;j=n(m)}}function b(k){if(T=!1,L(k),!w)if(n(h)!==null)w=!0,te(W);else{var j=n(m);j!==null&&J(b,j.startTime-k)}}function W(k,j){w=!1,T&&(T=!1,v(z),z=-1),S=!0;var Q=y;try{for(L(j),x=n(h);x!==null&&(!(x.expirationTime>j)||k&&!B());){var I=x.callback;if(typeof I=="function"){x.callback=null,y=x.priorityLevel;var ie=I(x.expirationTime<=j);j=s.unstable_now(),typeof ie=="function"?x.callback=ie:x===n(h)&&r(h),L(j)}else r(h);x=n(h)}if(x!==null)var Te=!0;else{var ne=n(m);ne!==null&&J(b,ne.startTime-j),Te=!1}return Te}finally{x=null,y=Q,S=!1}}var O=!1,U=null,z=-1,P=5,A=-1;function B(){return!(s.unstable_now()-A<P)}function V(){if(U!==null){var k=s.unstable_now();A=k;var j=!0;try{j=U(!0,k)}finally{j?$():(O=!1,U=null)}}else O=!1}var $;if(typeof N=="function")$=function(){N(V)};else if(typeof MessageChannel<"u"){var se=new MessageChannel,ae=se.port2;se.port1.onmessage=V,$=function(){ae.postMessage(null)}}else $=function(){_(V,0)};function te(k){U=k,O||(O=!0,$())}function J(k,j){z=_(function(){k(s.unstable_now())},j)}s.unstable_IdlePriority=5,s.unstable_ImmediatePriority=1,s.unstable_LowPriority=4,s.unstable_NormalPriority=3,s.unstable_Profiling=null,s.unstable_UserBlockingPriority=2,s.unstable_cancelCallback=function(k){k.callback=null},s.unstable_continueExecution=function(){w||S||(w=!0,te(W))},s.unstable_forceFrameRate=function(k){0>k||125<k?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):P=0<k?Math.floor(1e3/k):5},s.unstable_getCurrentPriorityLevel=function(){return y},s.unstable_getFirstCallbackNode=function(){return n(h)},s.unstable_next=function(k){switch(y){case 1:case 2:case 3:var j=3;break;default:j=y}var Q=y;y=j;try{return k()}finally{y=Q}},s.unstable_pauseExecution=function(){},s.unstable_requestPaint=function(){},s.unstable_runWithPriority=function(k,j){switch(k){case 1:case 2:case 3:case 4:case 5:break;default:k=3}var Q=y;y=k;try{return j()}finally{y=Q}},s.unstable_scheduleCallback=function(k,j,Q){var I=s.unstable_now();switch(typeof Q=="object"&&Q!==null?(Q=Q.delay,Q=typeof Q=="number"&&0<Q?I+Q:I):Q=I,k){case 1:var ie=-1;break;case 2:ie=250;break;case 5:ie=1073741823;break;case 4:ie=1e4;break;default:ie=5e3}return ie=Q+ie,k={id:g++,callback:j,priorityLevel:k,startTime:Q,expirationTime:ie,sortIndex:-1},Q>I?(k.sortIndex=Q,e(m,k),n(h)===null&&k===n(m)&&(T?(v(z),z=-1):T=!0,J(b,Q-I))):(k.sortIndex=ie,e(h,k),w||S||(w=!0,te(W))),k},s.unstable_shouldYield=B,s.unstable_wrapCallback=function(k){var j=y;return function(){var Q=y;y=j;try{return k.apply(this,arguments)}finally{y=Q}}}})(yu)),yu}var Lp;function qv(){return Lp||(Lp=1,xu.exports=$v()),xu.exports}/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Dp;function Yv(){if(Dp)return Pn;Dp=1;var s=Gd(),e=qv();function n(t){for(var i="https://reactjs.org/docs/error-decoder.html?invariant="+t,a=1;a<arguments.length;a++)i+="&args[]="+encodeURIComponent(arguments[a]);return"Minified React error #"+t+"; visit "+i+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}var r=new Set,o={};function c(t,i){u(t,i),u(t+"Capture",i)}function u(t,i){for(o[t]=i,t=0;t<i.length;t++)r.add(i[t])}var d=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),h=Object.prototype.hasOwnProperty,m=/^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,g={},x={};function y(t){return h.call(x,t)?!0:h.call(g,t)?!1:m.test(t)?x[t]=!0:(g[t]=!0,!1)}function S(t,i,a,l){if(a!==null&&a.type===0)return!1;switch(typeof i){case"function":case"symbol":return!0;case"boolean":return l?!1:a!==null?!a.acceptsBooleans:(t=t.toLowerCase().slice(0,5),t!=="data-"&&t!=="aria-");default:return!1}}function w(t,i,a,l){if(i===null||typeof i>"u"||S(t,i,a,l))return!0;if(l)return!1;if(a!==null)switch(a.type){case 3:return!i;case 4:return i===!1;case 5:return isNaN(i);case 6:return isNaN(i)||1>i}return!1}function T(t,i,a,l,f,p,E){this.acceptsBooleans=i===2||i===3||i===4,this.attributeName=l,this.attributeNamespace=f,this.mustUseProperty=a,this.propertyName=t,this.type=i,this.sanitizeURL=p,this.removeEmptyString=E}var _={};"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(t){_[t]=new T(t,0,!1,t,null,!1,!1)}),[["acceptCharset","accept-charset"],["className","class"],["htmlFor","for"],["httpEquiv","http-equiv"]].forEach(function(t){var i=t[0];_[i]=new T(i,1,!1,t[1],null,!1,!1)}),["contentEditable","draggable","spellCheck","value"].forEach(function(t){_[t]=new T(t,2,!1,t.toLowerCase(),null,!1,!1)}),["autoReverse","externalResourcesRequired","focusable","preserveAlpha"].forEach(function(t){_[t]=new T(t,2,!1,t,null,!1,!1)}),"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(t){_[t]=new T(t,3,!1,t.toLowerCase(),null,!1,!1)}),["checked","multiple","muted","selected"].forEach(function(t){_[t]=new T(t,3,!0,t,null,!1,!1)}),["capture","download"].forEach(function(t){_[t]=new T(t,4,!1,t,null,!1,!1)}),["cols","rows","size","span"].forEach(function(t){_[t]=new T(t,6,!1,t,null,!1,!1)}),["rowSpan","start"].forEach(function(t){_[t]=new T(t,5,!1,t.toLowerCase(),null,!1,!1)});var v=/[\-:]([a-z])/g;function N(t){return t[1].toUpperCase()}"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(t){var i=t.replace(v,N);_[i]=new T(i,1,!1,t,null,!1,!1)}),"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(t){var i=t.replace(v,N);_[i]=new T(i,1,!1,t,"http://www.w3.org/1999/xlink",!1,!1)}),["xml:base","xml:lang","xml:space"].forEach(function(t){var i=t.replace(v,N);_[i]=new T(i,1,!1,t,"http://www.w3.org/XML/1998/namespace",!1,!1)}),["tabIndex","crossOrigin"].forEach(function(t){_[t]=new T(t,1,!1,t.toLowerCase(),null,!1,!1)}),_.xlinkHref=new T("xlinkHref",1,!1,"xlink:href","http://www.w3.org/1999/xlink",!0,!1),["src","href","action","formAction"].forEach(function(t){_[t]=new T(t,1,!1,t.toLowerCase(),null,!0,!0)});function L(t,i,a,l){var f=_.hasOwnProperty(i)?_[i]:null;(f!==null?f.type!==0:l||!(2<i.length)||i[0]!=="o"&&i[0]!=="O"||i[1]!=="n"&&i[1]!=="N")&&(w(i,a,f,l)&&(a=null),l||f===null?y(i)&&(a===null?t.removeAttribute(i):t.setAttribute(i,""+a)):f.mustUseProperty?t[f.propertyName]=a===null?f.type===3?!1:"":a:(i=f.attributeName,l=f.attributeNamespace,a===null?t.removeAttribute(i):(f=f.type,a=f===3||f===4&&a===!0?"":""+a,l?t.setAttributeNS(l,i,a):t.setAttribute(i,a))))}var b=s.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,W=Symbol.for("react.element"),O=Symbol.for("react.portal"),U=Symbol.for("react.fragment"),z=Symbol.for("react.strict_mode"),P=Symbol.for("react.profiler"),A=Symbol.for("react.provider"),B=Symbol.for("react.context"),V=Symbol.for("react.forward_ref"),$=Symbol.for("react.suspense"),se=Symbol.for("react.suspense_list"),ae=Symbol.for("react.memo"),te=Symbol.for("react.lazy"),J=Symbol.for("react.offscreen"),k=Symbol.iterator;function j(t){return t===null||typeof t!="object"?null:(t=k&&t[k]||t["@@iterator"],typeof t=="function"?t:null)}var Q=Object.assign,I;function ie(t){if(I===void 0)try{throw Error()}catch(a){var i=a.stack.trim().match(/\n( *(at )?)/);I=i&&i[1]||""}return`
`+I+t}var Te=!1;function ne(t,i){if(!t||Te)return"";Te=!0;var a=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{if(i)if(i=function(){throw Error()},Object.defineProperty(i.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(i,[])}catch(ce){var l=ce}Reflect.construct(t,[],i)}else{try{i.call()}catch(ce){l=ce}t.call(i.prototype)}else{try{throw Error()}catch(ce){l=ce}t()}}catch(ce){if(ce&&l&&typeof ce.stack=="string"){for(var f=ce.stack.split(`
`),p=l.stack.split(`
`),E=f.length-1,F=p.length-1;1<=E&&0<=F&&f[E]!==p[F];)F--;for(;1<=E&&0<=F;E--,F--)if(f[E]!==p[F]){if(E!==1||F!==1)do if(E--,F--,0>F||f[E]!==p[F]){var H=`
`+f[E].replace(" at new "," at ");return t.displayName&&H.includes("<anonymous>")&&(H=H.replace("<anonymous>",t.displayName)),H}while(1<=E&&0<=F);break}}}finally{Te=!1,Error.prepareStackTrace=a}return(t=t?t.displayName||t.name:"")?ie(t):""}function he(t){switch(t.tag){case 5:return ie(t.type);case 16:return ie("Lazy");case 13:return ie("Suspense");case 19:return ie("SuspenseList");case 0:case 2:case 15:return t=ne(t.type,!1),t;case 11:return t=ne(t.type.render,!1),t;case 1:return t=ne(t.type,!0),t;default:return""}}function ye(t){if(t==null)return null;if(typeof t=="function")return t.displayName||t.name||null;if(typeof t=="string")return t;switch(t){case U:return"Fragment";case O:return"Portal";case P:return"Profiler";case z:return"StrictMode";case $:return"Suspense";case se:return"SuspenseList"}if(typeof t=="object")switch(t.$$typeof){case B:return(t.displayName||"Context")+".Consumer";case A:return(t._context.displayName||"Context")+".Provider";case V:var i=t.render;return t=t.displayName,t||(t=i.displayName||i.name||"",t=t!==""?"ForwardRef("+t+")":"ForwardRef"),t;case ae:return i=t.displayName||null,i!==null?i:ye(t.type)||"Memo";case te:i=t._payload,t=t._init;try{return ye(t(i))}catch{}}return null}function ve(t){var i=t.type;switch(t.tag){case 24:return"Cache";case 9:return(i.displayName||"Context")+".Consumer";case 10:return(i._context.displayName||"Context")+".Provider";case 18:return"DehydratedFragment";case 11:return t=i.render,t=t.displayName||t.name||"",i.displayName||(t!==""?"ForwardRef("+t+")":"ForwardRef");case 7:return"Fragment";case 5:return i;case 4:return"Portal";case 3:return"Root";case 6:return"Text";case 16:return ye(i);case 8:return i===z?"StrictMode":"Mode";case 22:return"Offscreen";case 12:return"Profiler";case 21:return"Scope";case 13:return"Suspense";case 19:return"SuspenseList";case 25:return"TracingMarker";case 1:case 0:case 17:case 2:case 14:case 15:if(typeof i=="function")return i.displayName||i.name||null;if(typeof i=="string")return i}return null}function be(t){switch(typeof t){case"boolean":case"number":case"string":case"undefined":return t;case"object":return t;default:return""}}function Ce(t){var i=t.type;return(t=t.nodeName)&&t.toLowerCase()==="input"&&(i==="checkbox"||i==="radio")}function ze(t){var i=Ce(t)?"checked":"value",a=Object.getOwnPropertyDescriptor(t.constructor.prototype,i),l=""+t[i];if(!t.hasOwnProperty(i)&&typeof a<"u"&&typeof a.get=="function"&&typeof a.set=="function"){var f=a.get,p=a.set;return Object.defineProperty(t,i,{configurable:!0,get:function(){return f.call(this)},set:function(E){l=""+E,p.call(this,E)}}),Object.defineProperty(t,i,{enumerable:a.enumerable}),{getValue:function(){return l},setValue:function(E){l=""+E},stopTracking:function(){t._valueTracker=null,delete t[i]}}}}function mt(t){t._valueTracker||(t._valueTracker=ze(t))}function ft(t){if(!t)return!1;var i=t._valueTracker;if(!i)return!0;var a=i.getValue(),l="";return t&&(l=Ce(t)?t.checked?"true":"false":t.value),t=l,t!==a?(i.setValue(t),!0):!1}function Pt(t){if(t=t||(typeof document<"u"?document:void 0),typeof t>"u")return null;try{return t.activeElement||t.body}catch{return t.body}}function Y(t,i){var a=i.checked;return Q({},i,{defaultChecked:void 0,defaultValue:void 0,value:void 0,checked:a??t._wrapperState.initialChecked})}function rn(t,i){var a=i.defaultValue==null?"":i.defaultValue,l=i.checked!=null?i.checked:i.defaultChecked;a=be(i.value!=null?i.value:a),t._wrapperState={initialChecked:l,initialValue:a,controlled:i.type==="checkbox"||i.type==="radio"?i.checked!=null:i.value!=null}}function ut(t,i){i=i.checked,i!=null&&L(t,"checked",i,!1)}function lt(t,i){ut(t,i);var a=be(i.value),l=i.type;if(a!=null)l==="number"?(a===0&&t.value===""||t.value!=a)&&(t.value=""+a):t.value!==""+a&&(t.value=""+a);else if(l==="submit"||l==="reset"){t.removeAttribute("value");return}i.hasOwnProperty("value")?Tt(t,i.type,a):i.hasOwnProperty("defaultValue")&&Tt(t,i.type,be(i.defaultValue)),i.checked==null&&i.defaultChecked!=null&&(t.defaultChecked=!!i.defaultChecked)}function Ke(t,i,a){if(i.hasOwnProperty("value")||i.hasOwnProperty("defaultValue")){var l=i.type;if(!(l!=="submit"&&l!=="reset"||i.value!==void 0&&i.value!==null))return;i=""+t._wrapperState.initialValue,a||i===t.value||(t.value=i),t.defaultValue=i}a=t.name,a!==""&&(t.name=""),t.defaultChecked=!!t._wrapperState.initialChecked,a!==""&&(t.name=a)}function Tt(t,i,a){(i!=="number"||Pt(t.ownerDocument)!==t)&&(a==null?t.defaultValue=""+t._wrapperState.initialValue:t.defaultValue!==""+a&&(t.defaultValue=""+a))}var qe=Array.isArray;function D(t,i,a,l){if(t=t.options,i){i={};for(var f=0;f<a.length;f++)i["$"+a[f]]=!0;for(a=0;a<t.length;a++)f=i.hasOwnProperty("$"+t[a].value),t[a].selected!==f&&(t[a].selected=f),f&&l&&(t[a].defaultSelected=!0)}else{for(a=""+be(a),i=null,f=0;f<t.length;f++){if(t[f].value===a){t[f].selected=!0,l&&(t[f].defaultSelected=!0);return}i!==null||t[f].disabled||(i=t[f])}i!==null&&(i.selected=!0)}}function C(t,i){if(i.dangerouslySetInnerHTML!=null)throw Error(n(91));return Q({},i,{value:void 0,defaultValue:void 0,children:""+t._wrapperState.initialValue})}function G(t,i){var a=i.value;if(a==null){if(a=i.children,i=i.defaultValue,a!=null){if(i!=null)throw Error(n(92));if(qe(a)){if(1<a.length)throw Error(n(93));a=a[0]}i=a}i==null&&(i=""),a=i}t._wrapperState={initialValue:be(a)}}function le(t,i){var a=be(i.value),l=be(i.defaultValue);a!=null&&(a=""+a,a!==t.value&&(t.value=a),i.defaultValue==null&&t.defaultValue!==a&&(t.defaultValue=a)),l!=null&&(t.defaultValue=""+l)}function me(t){var i=t.textContent;i===t._wrapperState.initialValue&&i!==""&&i!==null&&(t.value=i)}function pe(t){switch(t){case"svg":return"http://www.w3.org/2000/svg";case"math":return"http://www.w3.org/1998/Math/MathML";default:return"http://www.w3.org/1999/xhtml"}}function Be(t,i){return t==null||t==="http://www.w3.org/1999/xhtml"?pe(i):t==="http://www.w3.org/2000/svg"&&i==="foreignObject"?"http://www.w3.org/1999/xhtml":t}var Re,Ue=(function(t){return typeof MSApp<"u"&&MSApp.execUnsafeLocalFunction?function(i,a,l,f){MSApp.execUnsafeLocalFunction(function(){return t(i,a,l,f)})}:t})(function(t,i){if(t.namespaceURI!=="http://www.w3.org/2000/svg"||"innerHTML"in t)t.innerHTML=i;else{for(Re=Re||document.createElement("div"),Re.innerHTML="<svg>"+i.valueOf().toString()+"</svg>",i=Re.firstChild;t.firstChild;)t.removeChild(t.firstChild);for(;i.firstChild;)t.appendChild(i.firstChild)}});function dt(t,i){if(i){var a=t.firstChild;if(a&&a===t.lastChild&&a.nodeType===3){a.nodeValue=i;return}}t.textContent=i}var Me={animationIterationCount:!0,aspectRatio:!0,borderImageOutset:!0,borderImageSlice:!0,borderImageWidth:!0,boxFlex:!0,boxFlexGroup:!0,boxOrdinalGroup:!0,columnCount:!0,columns:!0,flex:!0,flexGrow:!0,flexPositive:!0,flexShrink:!0,flexNegative:!0,flexOrder:!0,gridArea:!0,gridRow:!0,gridRowEnd:!0,gridRowSpan:!0,gridRowStart:!0,gridColumn:!0,gridColumnEnd:!0,gridColumnSpan:!0,gridColumnStart:!0,fontWeight:!0,lineClamp:!0,lineHeight:!0,opacity:!0,order:!0,orphans:!0,tabSize:!0,widows:!0,zIndex:!0,zoom:!0,fillOpacity:!0,floodOpacity:!0,stopOpacity:!0,strokeDasharray:!0,strokeDashoffset:!0,strokeMiterlimit:!0,strokeOpacity:!0,strokeWidth:!0},Oe=["Webkit","ms","Moz","O"];Object.keys(Me).forEach(function(t){Oe.forEach(function(i){i=i+t.charAt(0).toUpperCase()+t.substring(1),Me[i]=Me[t]})});function Je(t,i,a){return i==null||typeof i=="boolean"||i===""?"":a||typeof i!="number"||i===0||Me.hasOwnProperty(t)&&Me[t]?(""+i).trim():i+"px"}function et(t,i){t=t.style;for(var a in i)if(i.hasOwnProperty(a)){var l=a.indexOf("--")===0,f=Je(a,i[a],l);a==="float"&&(a="cssFloat"),l?t.setProperty(a,f):t[a]=f}}var ke=Q({menuitem:!0},{area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,keygen:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function ht(t,i){if(i){if(ke[t]&&(i.children!=null||i.dangerouslySetInnerHTML!=null))throw Error(n(137,t));if(i.dangerouslySetInnerHTML!=null){if(i.children!=null)throw Error(n(60));if(typeof i.dangerouslySetInnerHTML!="object"||!("__html"in i.dangerouslySetInnerHTML))throw Error(n(61))}if(i.style!=null&&typeof i.style!="object")throw Error(n(62))}}function rt(t,i){if(t.indexOf("-")===-1)return typeof i.is=="string";switch(t){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var bt=null;function q(t){return t=t.target||t.srcElement||window,t.correspondingUseElement&&(t=t.correspondingUseElement),t.nodeType===3?t.parentNode:t}var Pe=null,fe=null,ge=null;function De(t){if(t=ha(t)){if(typeof Pe!="function")throw Error(n(280));var i=t.stateNode;i&&(i=ho(i),Pe(t.stateNode,t.type,i))}}function Le(t){fe?ge?ge.push(t):ge=[t]:fe=t}function st(){if(fe){var t=fe,i=ge;if(ge=fe=null,De(t),i)for(t=0;t<i.length;t++)De(i[t])}}function It(t,i){return t(i)}function $t(){}var yt=!1;function En(t,i,a){if(yt)return t(i,a);yt=!0;try{return It(t,i,a)}finally{yt=!1,(fe!==null||ge!==null)&&($t(),st())}}function vn(t,i){var a=t.stateNode;if(a===null)return null;var l=ho(a);if(l===null)return null;a=l[i];e:switch(i){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(l=!l.disabled)||(t=t.type,l=!(t==="button"||t==="input"||t==="select"||t==="textarea")),t=!l;break e;default:t=!1}if(t)return null;if(a&&typeof a!="function")throw Error(n(231,i,typeof a));return a}var Qr=!1;if(d)try{var ji={};Object.defineProperty(ji,"passive",{get:function(){Qr=!0}}),window.addEventListener("test",ji,ji),window.removeEventListener("test",ji,ji)}catch{Qr=!1}function Mi(t,i,a,l,f,p,E,F,H){var ce=Array.prototype.slice.call(arguments,3);try{i.apply(a,ce)}catch(xe){this.onError(xe)}}var Ei=!1,Er=null,wr=!1,Xi=null,Xa={onError:function(t){Ei=!0,Er=t}};function Jr(t,i,a,l,f,p,E,F,H){Ei=!1,Er=null,Mi.apply(Xa,arguments)}function $a(t,i,a,l,f,p,E,F,H){if(Jr.apply(this,arguments),Ei){if(Ei){var ce=Er;Ei=!1,Er=null}else throw Error(n(198));wr||(wr=!0,Xi=ce)}}function fi(t){var i=t,a=t;if(t.alternate)for(;i.return;)i=i.return;else{t=i;do i=t,(i.flags&4098)!==0&&(a=i.return),t=i.return;while(t)}return i.tag===3?a:null}function qa(t){if(t.tag===13){var i=t.memoizedState;if(i===null&&(t=t.alternate,t!==null&&(i=t.memoizedState)),i!==null)return i.dehydrated}return null}function Ya(t){if(fi(t)!==t)throw Error(n(188))}function kl(t){var i=t.alternate;if(!i){if(i=fi(t),i===null)throw Error(n(188));return i!==t?null:t}for(var a=t,l=i;;){var f=a.return;if(f===null)break;var p=f.alternate;if(p===null){if(l=f.return,l!==null){a=l;continue}break}if(f.child===p.child){for(p=f.child;p;){if(p===a)return Ya(f),t;if(p===l)return Ya(f),i;p=p.sibling}throw Error(n(188))}if(a.return!==l.return)a=f,l=p;else{for(var E=!1,F=f.child;F;){if(F===a){E=!0,a=f,l=p;break}if(F===l){E=!0,l=f,a=p;break}F=F.sibling}if(!E){for(F=p.child;F;){if(F===a){E=!0,a=p,l=f;break}if(F===l){E=!0,l=p,a=f;break}F=F.sibling}if(!E)throw Error(n(189))}}if(a.alternate!==l)throw Error(n(190))}if(a.tag!==3)throw Error(n(188));return a.stateNode.current===a?t:i}function R(t){return t=kl(t),t!==null?K(t):null}function K(t){if(t.tag===5||t.tag===6)return t;for(t=t.child;t!==null;){var i=K(t);if(i!==null)return i;t=t.sibling}return null}var ue=e.unstable_scheduleCallback,de=e.unstable_cancelCallback,Z=e.unstable_shouldYield,Ae=e.unstable_requestPaint,Ee=e.unstable_now,je=e.unstable_getCurrentPriorityLevel,Ge=e.unstable_ImmediatePriority,tt=e.unstable_UserBlockingPriority,it=e.unstable_NormalPriority,Xe=e.unstable_LowPriority,vt=e.unstable_IdlePriority,At=null,gt=null;function ln(t){if(gt&&typeof gt.onCommitFiberRoot=="function")try{gt.onCommitFiberRoot(At,t,void 0,(t.current.flags&128)===128)}catch{}}var at=Math.clz32?Math.clz32:Et,Ye=Math.log,Qn=Math.LN2;function Et(t){return t>>>=0,t===0?32:31-(Ye(t)/Qn|0)|0}var cn=64,Jn=4194304;function qt(t){switch(t&-t){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t&4194240;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return t&130023424;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 1073741824;default:return t}}function hi(t,i){var a=t.pendingLanes;if(a===0)return 0;var l=0,f=t.suspendedLanes,p=t.pingedLanes,E=a&268435455;if(E!==0){var F=E&~f;F!==0?l=qt(F):(p&=E,p!==0&&(l=qt(p)))}else E=a&~f,E!==0?l=qt(E):p!==0&&(l=qt(p));if(l===0)return 0;if(i!==0&&i!==l&&(i&f)===0&&(f=l&-l,p=i&-i,f>=p||f===16&&(p&4194240)!==0))return i;if((l&4)!==0&&(l|=a&16),i=t.entangledLanes,i!==0)for(t=t.entanglements,i&=l;0<i;)a=31-at(i),f=1<<a,l|=t[a],i&=~f;return l}function Lt(t,i){switch(t){case 1:case 2:case 4:return i+250;case 8:case 16:case 32:case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return i+5e3;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return-1;case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function Hn(t,i){for(var a=t.suspendedLanes,l=t.pingedLanes,f=t.expirationTimes,p=t.pendingLanes;0<p;){var E=31-at(p),F=1<<E,H=f[E];H===-1?((F&a)===0||(F&l)!==0)&&(f[E]=Lt(F,i)):H<=i&&(t.expiredLanes|=F),p&=~F}}function wi(t){return t=t.pendingLanes&-1073741825,t!==0?t:t&1073741824?1073741824:0}function _n(){var t=cn;return cn<<=1,(cn&4194240)===0&&(cn=64),t}function Vn(t){for(var i=[],a=0;31>a;a++)i.push(t);return i}function wn(t,i,a){t.pendingLanes|=i,i!==536870912&&(t.suspendedLanes=0,t.pingedLanes=0),t=t.eventTimes,i=31-at(i),t[i]=a}function Ka(t,i){var a=t.pendingLanes&~i;t.pendingLanes=i,t.suspendedLanes=0,t.pingedLanes=0,t.expiredLanes&=i,t.mutableReadLanes&=i,t.entangledLanes&=i,i=t.entanglements;var l=t.eventTimes;for(t=t.expirationTimes;0<a;){var f=31-at(a),p=1<<f;i[f]=0,l[f]=-1,t[f]=-1,a&=~p}}function zl(t,i){var a=t.entangledLanes|=i;for(t=t.entanglements;a;){var l=31-at(a),f=1<<l;f&i|t[l]&i&&(t[l]|=i),a&=~f}}var Rt=0;function sf(t){return t&=-t,1<t?4<t?(t&268435455)!==0?16:536870912:4:1}var af,Bl,of,lf,cf,Hl=!1,Za=[],$i=null,qi=null,Yi=null,Zs=new Map,Qs=new Map,Ki=[],dg="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");function uf(t,i){switch(t){case"focusin":case"focusout":$i=null;break;case"dragenter":case"dragleave":qi=null;break;case"mouseover":case"mouseout":Yi=null;break;case"pointerover":case"pointerout":Zs.delete(i.pointerId);break;case"gotpointercapture":case"lostpointercapture":Qs.delete(i.pointerId)}}function Js(t,i,a,l,f,p){return t===null||t.nativeEvent!==p?(t={blockedOn:i,domEventName:a,eventSystemFlags:l,nativeEvent:p,targetContainers:[f]},i!==null&&(i=ha(i),i!==null&&Bl(i)),t):(t.eventSystemFlags|=l,i=t.targetContainers,f!==null&&i.indexOf(f)===-1&&i.push(f),t)}function fg(t,i,a,l,f){switch(i){case"focusin":return $i=Js($i,t,i,a,l,f),!0;case"dragenter":return qi=Js(qi,t,i,a,l,f),!0;case"mouseover":return Yi=Js(Yi,t,i,a,l,f),!0;case"pointerover":var p=f.pointerId;return Zs.set(p,Js(Zs.get(p)||null,t,i,a,l,f)),!0;case"gotpointercapture":return p=f.pointerId,Qs.set(p,Js(Qs.get(p)||null,t,i,a,l,f)),!0}return!1}function df(t){var i=Tr(t.target);if(i!==null){var a=fi(i);if(a!==null){if(i=a.tag,i===13){if(i=qa(a),i!==null){t.blockedOn=i,cf(t.priority,function(){of(a)});return}}else if(i===3&&a.stateNode.current.memoizedState.isDehydrated){t.blockedOn=a.tag===3?a.stateNode.containerInfo:null;return}}}t.blockedOn=null}function Qa(t){if(t.blockedOn!==null)return!1;for(var i=t.targetContainers;0<i.length;){var a=Gl(t.domEventName,t.eventSystemFlags,i[0],t.nativeEvent);if(a===null){a=t.nativeEvent;var l=new a.constructor(a.type,a);bt=l,a.target.dispatchEvent(l),bt=null}else return i=ha(a),i!==null&&Bl(i),t.blockedOn=a,!1;i.shift()}return!0}function ff(t,i,a){Qa(t)&&a.delete(i)}function hg(){Hl=!1,$i!==null&&Qa($i)&&($i=null),qi!==null&&Qa(qi)&&(qi=null),Yi!==null&&Qa(Yi)&&(Yi=null),Zs.forEach(ff),Qs.forEach(ff)}function ea(t,i){t.blockedOn===i&&(t.blockedOn=null,Hl||(Hl=!0,e.unstable_scheduleCallback(e.unstable_NormalPriority,hg)))}function ta(t){function i(f){return ea(f,t)}if(0<Za.length){ea(Za[0],t);for(var a=1;a<Za.length;a++){var l=Za[a];l.blockedOn===t&&(l.blockedOn=null)}}for($i!==null&&ea($i,t),qi!==null&&ea(qi,t),Yi!==null&&ea(Yi,t),Zs.forEach(i),Qs.forEach(i),a=0;a<Ki.length;a++)l=Ki[a],l.blockedOn===t&&(l.blockedOn=null);for(;0<Ki.length&&(a=Ki[0],a.blockedOn===null);)df(a),a.blockedOn===null&&Ki.shift()}var es=b.ReactCurrentBatchConfig,Ja=!0;function pg(t,i,a,l){var f=Rt,p=es.transition;es.transition=null;try{Rt=1,Vl(t,i,a,l)}finally{Rt=f,es.transition=p}}function mg(t,i,a,l){var f=Rt,p=es.transition;es.transition=null;try{Rt=4,Vl(t,i,a,l)}finally{Rt=f,es.transition=p}}function Vl(t,i,a,l){if(Ja){var f=Gl(t,i,a,l);if(f===null)ac(t,i,l,eo,a),uf(t,l);else if(fg(f,t,i,a,l))l.stopPropagation();else if(uf(t,l),i&4&&-1<dg.indexOf(t)){for(;f!==null;){var p=ha(f);if(p!==null&&af(p),p=Gl(t,i,a,l),p===null&&ac(t,i,l,eo,a),p===f)break;f=p}f!==null&&l.stopPropagation()}else ac(t,i,l,null,a)}}var eo=null;function Gl(t,i,a,l){if(eo=null,t=q(l),t=Tr(t),t!==null)if(i=fi(t),i===null)t=null;else if(a=i.tag,a===13){if(t=qa(i),t!==null)return t;t=null}else if(a===3){if(i.stateNode.current.memoizedState.isDehydrated)return i.tag===3?i.stateNode.containerInfo:null;t=null}else i!==t&&(t=null);return eo=t,null}function hf(t){switch(t){case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 1;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"toggle":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 4;case"message":switch(je()){case Ge:return 1;case tt:return 4;case it:case Xe:return 16;case vt:return 536870912;default:return 16}default:return 16}}var Zi=null,Wl=null,to=null;function pf(){if(to)return to;var t,i=Wl,a=i.length,l,f="value"in Zi?Zi.value:Zi.textContent,p=f.length;for(t=0;t<a&&i[t]===f[t];t++);var E=a-t;for(l=1;l<=E&&i[a-l]===f[p-l];l++);return to=f.slice(t,1<l?1-l:void 0)}function no(t){var i=t.keyCode;return"charCode"in t?(t=t.charCode,t===0&&i===13&&(t=13)):t=i,t===10&&(t=13),32<=t||t===13?t:0}function io(){return!0}function mf(){return!1}function In(t){function i(a,l,f,p,E){this._reactName=a,this._targetInst=f,this.type=l,this.nativeEvent=p,this.target=E,this.currentTarget=null;for(var F in t)t.hasOwnProperty(F)&&(a=t[F],this[F]=a?a(p):p[F]);return this.isDefaultPrevented=(p.defaultPrevented!=null?p.defaultPrevented:p.returnValue===!1)?io:mf,this.isPropagationStopped=mf,this}return Q(i.prototype,{preventDefault:function(){this.defaultPrevented=!0;var a=this.nativeEvent;a&&(a.preventDefault?a.preventDefault():typeof a.returnValue!="unknown"&&(a.returnValue=!1),this.isDefaultPrevented=io)},stopPropagation:function(){var a=this.nativeEvent;a&&(a.stopPropagation?a.stopPropagation():typeof a.cancelBubble!="unknown"&&(a.cancelBubble=!0),this.isPropagationStopped=io)},persist:function(){},isPersistent:io}),i}var ts={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(t){return t.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},jl=In(ts),na=Q({},ts,{view:0,detail:0}),gg=In(na),Xl,$l,ia,ro=Q({},na,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:Yl,button:0,buttons:0,relatedTarget:function(t){return t.relatedTarget===void 0?t.fromElement===t.srcElement?t.toElement:t.fromElement:t.relatedTarget},movementX:function(t){return"movementX"in t?t.movementX:(t!==ia&&(ia&&t.type==="mousemove"?(Xl=t.screenX-ia.screenX,$l=t.screenY-ia.screenY):$l=Xl=0,ia=t),Xl)},movementY:function(t){return"movementY"in t?t.movementY:$l}}),gf=In(ro),vg=Q({},ro,{dataTransfer:0}),_g=In(vg),xg=Q({},na,{relatedTarget:0}),ql=In(xg),yg=Q({},ts,{animationName:0,elapsedTime:0,pseudoElement:0}),Sg=In(yg),Mg=Q({},ts,{clipboardData:function(t){return"clipboardData"in t?t.clipboardData:window.clipboardData}}),Eg=In(Mg),wg=Q({},ts,{data:0}),vf=In(wg),Tg={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},Ag={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},bg={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function Cg(t){var i=this.nativeEvent;return i.getModifierState?i.getModifierState(t):(t=bg[t])?!!i[t]:!1}function Yl(){return Cg}var Rg=Q({},na,{key:function(t){if(t.key){var i=Tg[t.key]||t.key;if(i!=="Unidentified")return i}return t.type==="keypress"?(t=no(t),t===13?"Enter":String.fromCharCode(t)):t.type==="keydown"||t.type==="keyup"?Ag[t.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:Yl,charCode:function(t){return t.type==="keypress"?no(t):0},keyCode:function(t){return t.type==="keydown"||t.type==="keyup"?t.keyCode:0},which:function(t){return t.type==="keypress"?no(t):t.type==="keydown"||t.type==="keyup"?t.keyCode:0}}),Pg=In(Rg),Ng=Q({},ro,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),_f=In(Ng),Lg=Q({},na,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:Yl}),Dg=In(Lg),Ig=Q({},ts,{propertyName:0,elapsedTime:0,pseudoElement:0}),Ug=In(Ig),Fg=Q({},ro,{deltaX:function(t){return"deltaX"in t?t.deltaX:"wheelDeltaX"in t?-t.wheelDeltaX:0},deltaY:function(t){return"deltaY"in t?t.deltaY:"wheelDeltaY"in t?-t.wheelDeltaY:"wheelDelta"in t?-t.wheelDelta:0},deltaZ:0,deltaMode:0}),Og=In(Fg),kg=[9,13,27,32],Kl=d&&"CompositionEvent"in window,ra=null;d&&"documentMode"in document&&(ra=document.documentMode);var zg=d&&"TextEvent"in window&&!ra,xf=d&&(!Kl||ra&&8<ra&&11>=ra),yf=" ",Sf=!1;function Mf(t,i){switch(t){case"keyup":return kg.indexOf(i.keyCode)!==-1;case"keydown":return i.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function Ef(t){return t=t.detail,typeof t=="object"&&"data"in t?t.data:null}var ns=!1;function Bg(t,i){switch(t){case"compositionend":return Ef(i);case"keypress":return i.which!==32?null:(Sf=!0,yf);case"textInput":return t=i.data,t===yf&&Sf?null:t;default:return null}}function Hg(t,i){if(ns)return t==="compositionend"||!Kl&&Mf(t,i)?(t=pf(),to=Wl=Zi=null,ns=!1,t):null;switch(t){case"paste":return null;case"keypress":if(!(i.ctrlKey||i.altKey||i.metaKey)||i.ctrlKey&&i.altKey){if(i.char&&1<i.char.length)return i.char;if(i.which)return String.fromCharCode(i.which)}return null;case"compositionend":return xf&&i.locale!=="ko"?null:i.data;default:return null}}var Vg={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function wf(t){var i=t&&t.nodeName&&t.nodeName.toLowerCase();return i==="input"?!!Vg[t.type]:i==="textarea"}function Tf(t,i,a,l){Le(l),i=co(i,"onChange"),0<i.length&&(a=new jl("onChange","change",null,a,l),t.push({event:a,listeners:i}))}var sa=null,aa=null;function Gg(t){Gf(t,0)}function so(t){var i=os(t);if(ft(i))return t}function Wg(t,i){if(t==="change")return i}var Af=!1;if(d){var Zl;if(d){var Ql="oninput"in document;if(!Ql){var bf=document.createElement("div");bf.setAttribute("oninput","return;"),Ql=typeof bf.oninput=="function"}Zl=Ql}else Zl=!1;Af=Zl&&(!document.documentMode||9<document.documentMode)}function Cf(){sa&&(sa.detachEvent("onpropertychange",Rf),aa=sa=null)}function Rf(t){if(t.propertyName==="value"&&so(aa)){var i=[];Tf(i,aa,t,q(t)),En(Gg,i)}}function jg(t,i,a){t==="focusin"?(Cf(),sa=i,aa=a,sa.attachEvent("onpropertychange",Rf)):t==="focusout"&&Cf()}function Xg(t){if(t==="selectionchange"||t==="keyup"||t==="keydown")return so(aa)}function $g(t,i){if(t==="click")return so(i)}function qg(t,i){if(t==="input"||t==="change")return so(i)}function Yg(t,i){return t===i&&(t!==0||1/t===1/i)||t!==t&&i!==i}var ei=typeof Object.is=="function"?Object.is:Yg;function oa(t,i){if(ei(t,i))return!0;if(typeof t!="object"||t===null||typeof i!="object"||i===null)return!1;var a=Object.keys(t),l=Object.keys(i);if(a.length!==l.length)return!1;for(l=0;l<a.length;l++){var f=a[l];if(!h.call(i,f)||!ei(t[f],i[f]))return!1}return!0}function Pf(t){for(;t&&t.firstChild;)t=t.firstChild;return t}function Nf(t,i){var a=Pf(t);t=0;for(var l;a;){if(a.nodeType===3){if(l=t+a.textContent.length,t<=i&&l>=i)return{node:a,offset:i-t};t=l}e:{for(;a;){if(a.nextSibling){a=a.nextSibling;break e}a=a.parentNode}a=void 0}a=Pf(a)}}function Lf(t,i){return t&&i?t===i?!0:t&&t.nodeType===3?!1:i&&i.nodeType===3?Lf(t,i.parentNode):"contains"in t?t.contains(i):t.compareDocumentPosition?!!(t.compareDocumentPosition(i)&16):!1:!1}function Df(){for(var t=window,i=Pt();i instanceof t.HTMLIFrameElement;){try{var a=typeof i.contentWindow.location.href=="string"}catch{a=!1}if(a)t=i.contentWindow;else break;i=Pt(t.document)}return i}function Jl(t){var i=t&&t.nodeName&&t.nodeName.toLowerCase();return i&&(i==="input"&&(t.type==="text"||t.type==="search"||t.type==="tel"||t.type==="url"||t.type==="password")||i==="textarea"||t.contentEditable==="true")}function Kg(t){var i=Df(),a=t.focusedElem,l=t.selectionRange;if(i!==a&&a&&a.ownerDocument&&Lf(a.ownerDocument.documentElement,a)){if(l!==null&&Jl(a)){if(i=l.start,t=l.end,t===void 0&&(t=i),"selectionStart"in a)a.selectionStart=i,a.selectionEnd=Math.min(t,a.value.length);else if(t=(i=a.ownerDocument||document)&&i.defaultView||window,t.getSelection){t=t.getSelection();var f=a.textContent.length,p=Math.min(l.start,f);l=l.end===void 0?p:Math.min(l.end,f),!t.extend&&p>l&&(f=l,l=p,p=f),f=Nf(a,p);var E=Nf(a,l);f&&E&&(t.rangeCount!==1||t.anchorNode!==f.node||t.anchorOffset!==f.offset||t.focusNode!==E.node||t.focusOffset!==E.offset)&&(i=i.createRange(),i.setStart(f.node,f.offset),t.removeAllRanges(),p>l?(t.addRange(i),t.extend(E.node,E.offset)):(i.setEnd(E.node,E.offset),t.addRange(i)))}}for(i=[],t=a;t=t.parentNode;)t.nodeType===1&&i.push({element:t,left:t.scrollLeft,top:t.scrollTop});for(typeof a.focus=="function"&&a.focus(),a=0;a<i.length;a++)t=i[a],t.element.scrollLeft=t.left,t.element.scrollTop=t.top}}var Zg=d&&"documentMode"in document&&11>=document.documentMode,is=null,ec=null,la=null,tc=!1;function If(t,i,a){var l=a.window===a?a.document:a.nodeType===9?a:a.ownerDocument;tc||is==null||is!==Pt(l)||(l=is,"selectionStart"in l&&Jl(l)?l={start:l.selectionStart,end:l.selectionEnd}:(l=(l.ownerDocument&&l.ownerDocument.defaultView||window).getSelection(),l={anchorNode:l.anchorNode,anchorOffset:l.anchorOffset,focusNode:l.focusNode,focusOffset:l.focusOffset}),la&&oa(la,l)||(la=l,l=co(ec,"onSelect"),0<l.length&&(i=new jl("onSelect","select",null,i,a),t.push({event:i,listeners:l}),i.target=is)))}function ao(t,i){var a={};return a[t.toLowerCase()]=i.toLowerCase(),a["Webkit"+t]="webkit"+i,a["Moz"+t]="moz"+i,a}var rs={animationend:ao("Animation","AnimationEnd"),animationiteration:ao("Animation","AnimationIteration"),animationstart:ao("Animation","AnimationStart"),transitionend:ao("Transition","TransitionEnd")},nc={},Uf={};d&&(Uf=document.createElement("div").style,"AnimationEvent"in window||(delete rs.animationend.animation,delete rs.animationiteration.animation,delete rs.animationstart.animation),"TransitionEvent"in window||delete rs.transitionend.transition);function oo(t){if(nc[t])return nc[t];if(!rs[t])return t;var i=rs[t],a;for(a in i)if(i.hasOwnProperty(a)&&a in Uf)return nc[t]=i[a];return t}var Ff=oo("animationend"),Of=oo("animationiteration"),kf=oo("animationstart"),zf=oo("transitionend"),Bf=new Map,Hf="abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");function Qi(t,i){Bf.set(t,i),c(i,[t])}for(var ic=0;ic<Hf.length;ic++){var rc=Hf[ic],Qg=rc.toLowerCase(),Jg=rc[0].toUpperCase()+rc.slice(1);Qi(Qg,"on"+Jg)}Qi(Ff,"onAnimationEnd"),Qi(Of,"onAnimationIteration"),Qi(kf,"onAnimationStart"),Qi("dblclick","onDoubleClick"),Qi("focusin","onFocus"),Qi("focusout","onBlur"),Qi(zf,"onTransitionEnd"),u("onMouseEnter",["mouseout","mouseover"]),u("onMouseLeave",["mouseout","mouseover"]),u("onPointerEnter",["pointerout","pointerover"]),u("onPointerLeave",["pointerout","pointerover"]),c("onChange","change click focusin focusout input keydown keyup selectionchange".split(" ")),c("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")),c("onBeforeInput",["compositionend","keypress","textInput","paste"]),c("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" ")),c("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" ")),c("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var ca="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),ev=new Set("cancel close invalid load scroll toggle".split(" ").concat(ca));function Vf(t,i,a){var l=t.type||"unknown-event";t.currentTarget=a,$a(l,i,void 0,t),t.currentTarget=null}function Gf(t,i){i=(i&4)!==0;for(var a=0;a<t.length;a++){var l=t[a],f=l.event;l=l.listeners;e:{var p=void 0;if(i)for(var E=l.length-1;0<=E;E--){var F=l[E],H=F.instance,ce=F.currentTarget;if(F=F.listener,H!==p&&f.isPropagationStopped())break e;Vf(f,F,ce),p=H}else for(E=0;E<l.length;E++){if(F=l[E],H=F.instance,ce=F.currentTarget,F=F.listener,H!==p&&f.isPropagationStopped())break e;Vf(f,F,ce),p=H}}}if(wr)throw t=Xi,wr=!1,Xi=null,t}function Ut(t,i){var a=i[fc];a===void 0&&(a=i[fc]=new Set);var l=t+"__bubble";a.has(l)||(Wf(i,t,2,!1),a.add(l))}function sc(t,i,a){var l=0;i&&(l|=4),Wf(a,t,l,i)}var lo="_reactListening"+Math.random().toString(36).slice(2);function ua(t){if(!t[lo]){t[lo]=!0,r.forEach(function(a){a!=="selectionchange"&&(ev.has(a)||sc(a,!1,t),sc(a,!0,t))});var i=t.nodeType===9?t:t.ownerDocument;i===null||i[lo]||(i[lo]=!0,sc("selectionchange",!1,i))}}function Wf(t,i,a,l){switch(hf(i)){case 1:var f=pg;break;case 4:f=mg;break;default:f=Vl}a=f.bind(null,i,a,t),f=void 0,!Qr||i!=="touchstart"&&i!=="touchmove"&&i!=="wheel"||(f=!0),l?f!==void 0?t.addEventListener(i,a,{capture:!0,passive:f}):t.addEventListener(i,a,!0):f!==void 0?t.addEventListener(i,a,{passive:f}):t.addEventListener(i,a,!1)}function ac(t,i,a,l,f){var p=l;if((i&1)===0&&(i&2)===0&&l!==null)e:for(;;){if(l===null)return;var E=l.tag;if(E===3||E===4){var F=l.stateNode.containerInfo;if(F===f||F.nodeType===8&&F.parentNode===f)break;if(E===4)for(E=l.return;E!==null;){var H=E.tag;if((H===3||H===4)&&(H=E.stateNode.containerInfo,H===f||H.nodeType===8&&H.parentNode===f))return;E=E.return}for(;F!==null;){if(E=Tr(F),E===null)return;if(H=E.tag,H===5||H===6){l=p=E;continue e}F=F.parentNode}}l=l.return}En(function(){var ce=p,xe=q(a),Se=[];e:{var _e=Bf.get(t);if(_e!==void 0){var Ie=jl,He=t;switch(t){case"keypress":if(no(a)===0)break e;case"keydown":case"keyup":Ie=Pg;break;case"focusin":He="focus",Ie=ql;break;case"focusout":He="blur",Ie=ql;break;case"beforeblur":case"afterblur":Ie=ql;break;case"click":if(a.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":Ie=gf;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":Ie=_g;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":Ie=Dg;break;case Ff:case Of:case kf:Ie=Sg;break;case zf:Ie=Ug;break;case"scroll":Ie=gg;break;case"wheel":Ie=Og;break;case"copy":case"cut":case"paste":Ie=Eg;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":Ie=_f}var We=(i&4)!==0,Gt=!We&&t==="scroll",ee=We?_e!==null?_e+"Capture":null:_e;We=[];for(var X=ce,oe;X!==null;){oe=X;var we=oe.stateNode;if(oe.tag===5&&we!==null&&(oe=we,ee!==null&&(we=vn(X,ee),we!=null&&We.push(da(X,we,oe)))),Gt)break;X=X.return}0<We.length&&(_e=new Ie(_e,He,null,a,xe),Se.push({event:_e,listeners:We}))}}if((i&7)===0){e:{if(_e=t==="mouseover"||t==="pointerover",Ie=t==="mouseout"||t==="pointerout",_e&&a!==bt&&(He=a.relatedTarget||a.fromElement)&&(Tr(He)||He[Ti]))break e;if((Ie||_e)&&(_e=xe.window===xe?xe:(_e=xe.ownerDocument)?_e.defaultView||_e.parentWindow:window,Ie?(He=a.relatedTarget||a.toElement,Ie=ce,He=He?Tr(He):null,He!==null&&(Gt=fi(He),He!==Gt||He.tag!==5&&He.tag!==6)&&(He=null)):(Ie=null,He=ce),Ie!==He)){if(We=gf,we="onMouseLeave",ee="onMouseEnter",X="mouse",(t==="pointerout"||t==="pointerover")&&(We=_f,we="onPointerLeave",ee="onPointerEnter",X="pointer"),Gt=Ie==null?_e:os(Ie),oe=He==null?_e:os(He),_e=new We(we,X+"leave",Ie,a,xe),_e.target=Gt,_e.relatedTarget=oe,we=null,Tr(xe)===ce&&(We=new We(ee,X+"enter",He,a,xe),We.target=oe,We.relatedTarget=Gt,we=We),Gt=we,Ie&&He)t:{for(We=Ie,ee=He,X=0,oe=We;oe;oe=ss(oe))X++;for(oe=0,we=ee;we;we=ss(we))oe++;for(;0<X-oe;)We=ss(We),X--;for(;0<oe-X;)ee=ss(ee),oe--;for(;X--;){if(We===ee||ee!==null&&We===ee.alternate)break t;We=ss(We),ee=ss(ee)}We=null}else We=null;Ie!==null&&jf(Se,_e,Ie,We,!1),He!==null&&Gt!==null&&jf(Se,Gt,He,We,!0)}}e:{if(_e=ce?os(ce):window,Ie=_e.nodeName&&_e.nodeName.toLowerCase(),Ie==="select"||Ie==="input"&&_e.type==="file")var $e=Wg;else if(wf(_e))if(Af)$e=qg;else{$e=Xg;var Ze=jg}else(Ie=_e.nodeName)&&Ie.toLowerCase()==="input"&&(_e.type==="checkbox"||_e.type==="radio")&&($e=$g);if($e&&($e=$e(t,ce))){Tf(Se,$e,a,xe);break e}Ze&&Ze(t,_e,ce),t==="focusout"&&(Ze=_e._wrapperState)&&Ze.controlled&&_e.type==="number"&&Tt(_e,"number",_e.value)}switch(Ze=ce?os(ce):window,t){case"focusin":(wf(Ze)||Ze.contentEditable==="true")&&(is=Ze,ec=ce,la=null);break;case"focusout":la=ec=is=null;break;case"mousedown":tc=!0;break;case"contextmenu":case"mouseup":case"dragend":tc=!1,If(Se,a,xe);break;case"selectionchange":if(Zg)break;case"keydown":case"keyup":If(Se,a,xe)}var Qe;if(Kl)e:{switch(t){case"compositionstart":var nt="onCompositionStart";break e;case"compositionend":nt="onCompositionEnd";break e;case"compositionupdate":nt="onCompositionUpdate";break e}nt=void 0}else ns?Mf(t,a)&&(nt="onCompositionEnd"):t==="keydown"&&a.keyCode===229&&(nt="onCompositionStart");nt&&(xf&&a.locale!=="ko"&&(ns||nt!=="onCompositionStart"?nt==="onCompositionEnd"&&ns&&(Qe=pf()):(Zi=xe,Wl="value"in Zi?Zi.value:Zi.textContent,ns=!0)),Ze=co(ce,nt),0<Ze.length&&(nt=new vf(nt,t,null,a,xe),Se.push({event:nt,listeners:Ze}),Qe?nt.data=Qe:(Qe=Ef(a),Qe!==null&&(nt.data=Qe)))),(Qe=zg?Bg(t,a):Hg(t,a))&&(ce=co(ce,"onBeforeInput"),0<ce.length&&(xe=new vf("onBeforeInput","beforeinput",null,a,xe),Se.push({event:xe,listeners:ce}),xe.data=Qe))}Gf(Se,i)})}function da(t,i,a){return{instance:t,listener:i,currentTarget:a}}function co(t,i){for(var a=i+"Capture",l=[];t!==null;){var f=t,p=f.stateNode;f.tag===5&&p!==null&&(f=p,p=vn(t,a),p!=null&&l.unshift(da(t,p,f)),p=vn(t,i),p!=null&&l.push(da(t,p,f))),t=t.return}return l}function ss(t){if(t===null)return null;do t=t.return;while(t&&t.tag!==5);return t||null}function jf(t,i,a,l,f){for(var p=i._reactName,E=[];a!==null&&a!==l;){var F=a,H=F.alternate,ce=F.stateNode;if(H!==null&&H===l)break;F.tag===5&&ce!==null&&(F=ce,f?(H=vn(a,p),H!=null&&E.unshift(da(a,H,F))):f||(H=vn(a,p),H!=null&&E.push(da(a,H,F)))),a=a.return}E.length!==0&&t.push({event:i,listeners:E})}var tv=/\r\n?/g,nv=/\u0000|\uFFFD/g;function Xf(t){return(typeof t=="string"?t:""+t).replace(tv,`
`).replace(nv,"")}function uo(t,i,a){if(i=Xf(i),Xf(t)!==i&&a)throw Error(n(425))}function fo(){}var oc=null,lc=null;function cc(t,i){return t==="textarea"||t==="noscript"||typeof i.children=="string"||typeof i.children=="number"||typeof i.dangerouslySetInnerHTML=="object"&&i.dangerouslySetInnerHTML!==null&&i.dangerouslySetInnerHTML.__html!=null}var uc=typeof setTimeout=="function"?setTimeout:void 0,iv=typeof clearTimeout=="function"?clearTimeout:void 0,$f=typeof Promise=="function"?Promise:void 0,rv=typeof queueMicrotask=="function"?queueMicrotask:typeof $f<"u"?function(t){return $f.resolve(null).then(t).catch(sv)}:uc;function sv(t){setTimeout(function(){throw t})}function dc(t,i){var a=i,l=0;do{var f=a.nextSibling;if(t.removeChild(a),f&&f.nodeType===8)if(a=f.data,a==="/$"){if(l===0){t.removeChild(f),ta(i);return}l--}else a!=="$"&&a!=="$?"&&a!=="$!"||l++;a=f}while(a);ta(i)}function Ji(t){for(;t!=null;t=t.nextSibling){var i=t.nodeType;if(i===1||i===3)break;if(i===8){if(i=t.data,i==="$"||i==="$!"||i==="$?")break;if(i==="/$")return null}}return t}function qf(t){t=t.previousSibling;for(var i=0;t;){if(t.nodeType===8){var a=t.data;if(a==="$"||a==="$!"||a==="$?"){if(i===0)return t;i--}else a==="/$"&&i++}t=t.previousSibling}return null}var as=Math.random().toString(36).slice(2),pi="__reactFiber$"+as,fa="__reactProps$"+as,Ti="__reactContainer$"+as,fc="__reactEvents$"+as,av="__reactListeners$"+as,ov="__reactHandles$"+as;function Tr(t){var i=t[pi];if(i)return i;for(var a=t.parentNode;a;){if(i=a[Ti]||a[pi]){if(a=i.alternate,i.child!==null||a!==null&&a.child!==null)for(t=qf(t);t!==null;){if(a=t[pi])return a;t=qf(t)}return i}t=a,a=t.parentNode}return null}function ha(t){return t=t[pi]||t[Ti],!t||t.tag!==5&&t.tag!==6&&t.tag!==13&&t.tag!==3?null:t}function os(t){if(t.tag===5||t.tag===6)return t.stateNode;throw Error(n(33))}function ho(t){return t[fa]||null}var hc=[],ls=-1;function er(t){return{current:t}}function Ft(t){0>ls||(t.current=hc[ls],hc[ls]=null,ls--)}function Dt(t,i){ls++,hc[ls]=t.current,t.current=i}var tr={},un=er(tr),Tn=er(!1),Ar=tr;function cs(t,i){var a=t.type.contextTypes;if(!a)return tr;var l=t.stateNode;if(l&&l.__reactInternalMemoizedUnmaskedChildContext===i)return l.__reactInternalMemoizedMaskedChildContext;var f={},p;for(p in a)f[p]=i[p];return l&&(t=t.stateNode,t.__reactInternalMemoizedUnmaskedChildContext=i,t.__reactInternalMemoizedMaskedChildContext=f),f}function An(t){return t=t.childContextTypes,t!=null}function po(){Ft(Tn),Ft(un)}function Yf(t,i,a){if(un.current!==tr)throw Error(n(168));Dt(un,i),Dt(Tn,a)}function Kf(t,i,a){var l=t.stateNode;if(i=i.childContextTypes,typeof l.getChildContext!="function")return a;l=l.getChildContext();for(var f in l)if(!(f in i))throw Error(n(108,ve(t)||"Unknown",f));return Q({},a,l)}function mo(t){return t=(t=t.stateNode)&&t.__reactInternalMemoizedMergedChildContext||tr,Ar=un.current,Dt(un,t),Dt(Tn,Tn.current),!0}function Zf(t,i,a){var l=t.stateNode;if(!l)throw Error(n(169));a?(t=Kf(t,i,Ar),l.__reactInternalMemoizedMergedChildContext=t,Ft(Tn),Ft(un),Dt(un,t)):Ft(Tn),Dt(Tn,a)}var Ai=null,go=!1,pc=!1;function Qf(t){Ai===null?Ai=[t]:Ai.push(t)}function lv(t){go=!0,Qf(t)}function nr(){if(!pc&&Ai!==null){pc=!0;var t=0,i=Rt;try{var a=Ai;for(Rt=1;t<a.length;t++){var l=a[t];do l=l(!0);while(l!==null)}Ai=null,go=!1}catch(f){throw Ai!==null&&(Ai=Ai.slice(t+1)),ue(Ge,nr),f}finally{Rt=i,pc=!1}}return null}var us=[],ds=0,vo=null,_o=0,Gn=[],Wn=0,br=null,bi=1,Ci="";function Cr(t,i){us[ds++]=_o,us[ds++]=vo,vo=t,_o=i}function Jf(t,i,a){Gn[Wn++]=bi,Gn[Wn++]=Ci,Gn[Wn++]=br,br=t;var l=bi;t=Ci;var f=32-at(l)-1;l&=~(1<<f),a+=1;var p=32-at(i)+f;if(30<p){var E=f-f%5;p=(l&(1<<E)-1).toString(32),l>>=E,f-=E,bi=1<<32-at(i)+f|a<<f|l,Ci=p+t}else bi=1<<p|a<<f|l,Ci=t}function mc(t){t.return!==null&&(Cr(t,1),Jf(t,1,0))}function gc(t){for(;t===vo;)vo=us[--ds],us[ds]=null,_o=us[--ds],us[ds]=null;for(;t===br;)br=Gn[--Wn],Gn[Wn]=null,Ci=Gn[--Wn],Gn[Wn]=null,bi=Gn[--Wn],Gn[Wn]=null}var Un=null,Fn=null,Ot=!1,ti=null;function eh(t,i){var a=qn(5,null,null,0);a.elementType="DELETED",a.stateNode=i,a.return=t,i=t.deletions,i===null?(t.deletions=[a],t.flags|=16):i.push(a)}function th(t,i){switch(t.tag){case 5:var a=t.type;return i=i.nodeType!==1||a.toLowerCase()!==i.nodeName.toLowerCase()?null:i,i!==null?(t.stateNode=i,Un=t,Fn=Ji(i.firstChild),!0):!1;case 6:return i=t.pendingProps===""||i.nodeType!==3?null:i,i!==null?(t.stateNode=i,Un=t,Fn=null,!0):!1;case 13:return i=i.nodeType!==8?null:i,i!==null?(a=br!==null?{id:bi,overflow:Ci}:null,t.memoizedState={dehydrated:i,treeContext:a,retryLane:1073741824},a=qn(18,null,null,0),a.stateNode=i,a.return=t,t.child=a,Un=t,Fn=null,!0):!1;default:return!1}}function vc(t){return(t.mode&1)!==0&&(t.flags&128)===0}function _c(t){if(Ot){var i=Fn;if(i){var a=i;if(!th(t,i)){if(vc(t))throw Error(n(418));i=Ji(a.nextSibling);var l=Un;i&&th(t,i)?eh(l,a):(t.flags=t.flags&-4097|2,Ot=!1,Un=t)}}else{if(vc(t))throw Error(n(418));t.flags=t.flags&-4097|2,Ot=!1,Un=t}}}function nh(t){for(t=t.return;t!==null&&t.tag!==5&&t.tag!==3&&t.tag!==13;)t=t.return;Un=t}function xo(t){if(t!==Un)return!1;if(!Ot)return nh(t),Ot=!0,!1;var i;if((i=t.tag!==3)&&!(i=t.tag!==5)&&(i=t.type,i=i!=="head"&&i!=="body"&&!cc(t.type,t.memoizedProps)),i&&(i=Fn)){if(vc(t))throw ih(),Error(n(418));for(;i;)eh(t,i),i=Ji(i.nextSibling)}if(nh(t),t.tag===13){if(t=t.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(n(317));e:{for(t=t.nextSibling,i=0;t;){if(t.nodeType===8){var a=t.data;if(a==="/$"){if(i===0){Fn=Ji(t.nextSibling);break e}i--}else a!=="$"&&a!=="$!"&&a!=="$?"||i++}t=t.nextSibling}Fn=null}}else Fn=Un?Ji(t.stateNode.nextSibling):null;return!0}function ih(){for(var t=Fn;t;)t=Ji(t.nextSibling)}function fs(){Fn=Un=null,Ot=!1}function xc(t){ti===null?ti=[t]:ti.push(t)}var cv=b.ReactCurrentBatchConfig;function pa(t,i,a){if(t=a.ref,t!==null&&typeof t!="function"&&typeof t!="object"){if(a._owner){if(a=a._owner,a){if(a.tag!==1)throw Error(n(309));var l=a.stateNode}if(!l)throw Error(n(147,t));var f=l,p=""+t;return i!==null&&i.ref!==null&&typeof i.ref=="function"&&i.ref._stringRef===p?i.ref:(i=function(E){var F=f.refs;E===null?delete F[p]:F[p]=E},i._stringRef=p,i)}if(typeof t!="string")throw Error(n(284));if(!a._owner)throw Error(n(290,t))}return t}function yo(t,i){throw t=Object.prototype.toString.call(i),Error(n(31,t==="[object Object]"?"object with keys {"+Object.keys(i).join(", ")+"}":t))}function rh(t){var i=t._init;return i(t._payload)}function sh(t){function i(ee,X){if(t){var oe=ee.deletions;oe===null?(ee.deletions=[X],ee.flags|=16):oe.push(X)}}function a(ee,X){if(!t)return null;for(;X!==null;)i(ee,X),X=X.sibling;return null}function l(ee,X){for(ee=new Map;X!==null;)X.key!==null?ee.set(X.key,X):ee.set(X.index,X),X=X.sibling;return ee}function f(ee,X){return ee=ur(ee,X),ee.index=0,ee.sibling=null,ee}function p(ee,X,oe){return ee.index=oe,t?(oe=ee.alternate,oe!==null?(oe=oe.index,oe<X?(ee.flags|=2,X):oe):(ee.flags|=2,X)):(ee.flags|=1048576,X)}function E(ee){return t&&ee.alternate===null&&(ee.flags|=2),ee}function F(ee,X,oe,we){return X===null||X.tag!==6?(X=uu(oe,ee.mode,we),X.return=ee,X):(X=f(X,oe),X.return=ee,X)}function H(ee,X,oe,we){var $e=oe.type;return $e===U?xe(ee,X,oe.props.children,we,oe.key):X!==null&&(X.elementType===$e||typeof $e=="object"&&$e!==null&&$e.$$typeof===te&&rh($e)===X.type)?(we=f(X,oe.props),we.ref=pa(ee,X,oe),we.return=ee,we):(we=Wo(oe.type,oe.key,oe.props,null,ee.mode,we),we.ref=pa(ee,X,oe),we.return=ee,we)}function ce(ee,X,oe,we){return X===null||X.tag!==4||X.stateNode.containerInfo!==oe.containerInfo||X.stateNode.implementation!==oe.implementation?(X=du(oe,ee.mode,we),X.return=ee,X):(X=f(X,oe.children||[]),X.return=ee,X)}function xe(ee,X,oe,we,$e){return X===null||X.tag!==7?(X=Fr(oe,ee.mode,we,$e),X.return=ee,X):(X=f(X,oe),X.return=ee,X)}function Se(ee,X,oe){if(typeof X=="string"&&X!==""||typeof X=="number")return X=uu(""+X,ee.mode,oe),X.return=ee,X;if(typeof X=="object"&&X!==null){switch(X.$$typeof){case W:return oe=Wo(X.type,X.key,X.props,null,ee.mode,oe),oe.ref=pa(ee,null,X),oe.return=ee,oe;case O:return X=du(X,ee.mode,oe),X.return=ee,X;case te:var we=X._init;return Se(ee,we(X._payload),oe)}if(qe(X)||j(X))return X=Fr(X,ee.mode,oe,null),X.return=ee,X;yo(ee,X)}return null}function _e(ee,X,oe,we){var $e=X!==null?X.key:null;if(typeof oe=="string"&&oe!==""||typeof oe=="number")return $e!==null?null:F(ee,X,""+oe,we);if(typeof oe=="object"&&oe!==null){switch(oe.$$typeof){case W:return oe.key===$e?H(ee,X,oe,we):null;case O:return oe.key===$e?ce(ee,X,oe,we):null;case te:return $e=oe._init,_e(ee,X,$e(oe._payload),we)}if(qe(oe)||j(oe))return $e!==null?null:xe(ee,X,oe,we,null);yo(ee,oe)}return null}function Ie(ee,X,oe,we,$e){if(typeof we=="string"&&we!==""||typeof we=="number")return ee=ee.get(oe)||null,F(X,ee,""+we,$e);if(typeof we=="object"&&we!==null){switch(we.$$typeof){case W:return ee=ee.get(we.key===null?oe:we.key)||null,H(X,ee,we,$e);case O:return ee=ee.get(we.key===null?oe:we.key)||null,ce(X,ee,we,$e);case te:var Ze=we._init;return Ie(ee,X,oe,Ze(we._payload),$e)}if(qe(we)||j(we))return ee=ee.get(oe)||null,xe(X,ee,we,$e,null);yo(X,we)}return null}function He(ee,X,oe,we){for(var $e=null,Ze=null,Qe=X,nt=X=0,tn=null;Qe!==null&&nt<oe.length;nt++){Qe.index>nt?(tn=Qe,Qe=null):tn=Qe.sibling;var wt=_e(ee,Qe,oe[nt],we);if(wt===null){Qe===null&&(Qe=tn);break}t&&Qe&&wt.alternate===null&&i(ee,Qe),X=p(wt,X,nt),Ze===null?$e=wt:Ze.sibling=wt,Ze=wt,Qe=tn}if(nt===oe.length)return a(ee,Qe),Ot&&Cr(ee,nt),$e;if(Qe===null){for(;nt<oe.length;nt++)Qe=Se(ee,oe[nt],we),Qe!==null&&(X=p(Qe,X,nt),Ze===null?$e=Qe:Ze.sibling=Qe,Ze=Qe);return Ot&&Cr(ee,nt),$e}for(Qe=l(ee,Qe);nt<oe.length;nt++)tn=Ie(Qe,ee,nt,oe[nt],we),tn!==null&&(t&&tn.alternate!==null&&Qe.delete(tn.key===null?nt:tn.key),X=p(tn,X,nt),Ze===null?$e=tn:Ze.sibling=tn,Ze=tn);return t&&Qe.forEach(function(dr){return i(ee,dr)}),Ot&&Cr(ee,nt),$e}function We(ee,X,oe,we){var $e=j(oe);if(typeof $e!="function")throw Error(n(150));if(oe=$e.call(oe),oe==null)throw Error(n(151));for(var Ze=$e=null,Qe=X,nt=X=0,tn=null,wt=oe.next();Qe!==null&&!wt.done;nt++,wt=oe.next()){Qe.index>nt?(tn=Qe,Qe=null):tn=Qe.sibling;var dr=_e(ee,Qe,wt.value,we);if(dr===null){Qe===null&&(Qe=tn);break}t&&Qe&&dr.alternate===null&&i(ee,Qe),X=p(dr,X,nt),Ze===null?$e=dr:Ze.sibling=dr,Ze=dr,Qe=tn}if(wt.done)return a(ee,Qe),Ot&&Cr(ee,nt),$e;if(Qe===null){for(;!wt.done;nt++,wt=oe.next())wt=Se(ee,wt.value,we),wt!==null&&(X=p(wt,X,nt),Ze===null?$e=wt:Ze.sibling=wt,Ze=wt);return Ot&&Cr(ee,nt),$e}for(Qe=l(ee,Qe);!wt.done;nt++,wt=oe.next())wt=Ie(Qe,ee,nt,wt.value,we),wt!==null&&(t&&wt.alternate!==null&&Qe.delete(wt.key===null?nt:wt.key),X=p(wt,X,nt),Ze===null?$e=wt:Ze.sibling=wt,Ze=wt);return t&&Qe.forEach(function(Vv){return i(ee,Vv)}),Ot&&Cr(ee,nt),$e}function Gt(ee,X,oe,we){if(typeof oe=="object"&&oe!==null&&oe.type===U&&oe.key===null&&(oe=oe.props.children),typeof oe=="object"&&oe!==null){switch(oe.$$typeof){case W:e:{for(var $e=oe.key,Ze=X;Ze!==null;){if(Ze.key===$e){if($e=oe.type,$e===U){if(Ze.tag===7){a(ee,Ze.sibling),X=f(Ze,oe.props.children),X.return=ee,ee=X;break e}}else if(Ze.elementType===$e||typeof $e=="object"&&$e!==null&&$e.$$typeof===te&&rh($e)===Ze.type){a(ee,Ze.sibling),X=f(Ze,oe.props),X.ref=pa(ee,Ze,oe),X.return=ee,ee=X;break e}a(ee,Ze);break}else i(ee,Ze);Ze=Ze.sibling}oe.type===U?(X=Fr(oe.props.children,ee.mode,we,oe.key),X.return=ee,ee=X):(we=Wo(oe.type,oe.key,oe.props,null,ee.mode,we),we.ref=pa(ee,X,oe),we.return=ee,ee=we)}return E(ee);case O:e:{for(Ze=oe.key;X!==null;){if(X.key===Ze)if(X.tag===4&&X.stateNode.containerInfo===oe.containerInfo&&X.stateNode.implementation===oe.implementation){a(ee,X.sibling),X=f(X,oe.children||[]),X.return=ee,ee=X;break e}else{a(ee,X);break}else i(ee,X);X=X.sibling}X=du(oe,ee.mode,we),X.return=ee,ee=X}return E(ee);case te:return Ze=oe._init,Gt(ee,X,Ze(oe._payload),we)}if(qe(oe))return He(ee,X,oe,we);if(j(oe))return We(ee,X,oe,we);yo(ee,oe)}return typeof oe=="string"&&oe!==""||typeof oe=="number"?(oe=""+oe,X!==null&&X.tag===6?(a(ee,X.sibling),X=f(X,oe),X.return=ee,ee=X):(a(ee,X),X=uu(oe,ee.mode,we),X.return=ee,ee=X),E(ee)):a(ee,X)}return Gt}var hs=sh(!0),ah=sh(!1),So=er(null),Mo=null,ps=null,yc=null;function Sc(){yc=ps=Mo=null}function Mc(t){var i=So.current;Ft(So),t._currentValue=i}function Ec(t,i,a){for(;t!==null;){var l=t.alternate;if((t.childLanes&i)!==i?(t.childLanes|=i,l!==null&&(l.childLanes|=i)):l!==null&&(l.childLanes&i)!==i&&(l.childLanes|=i),t===a)break;t=t.return}}function ms(t,i){Mo=t,yc=ps=null,t=t.dependencies,t!==null&&t.firstContext!==null&&((t.lanes&i)!==0&&(bn=!0),t.firstContext=null)}function jn(t){var i=t._currentValue;if(yc!==t)if(t={context:t,memoizedValue:i,next:null},ps===null){if(Mo===null)throw Error(n(308));ps=t,Mo.dependencies={lanes:0,firstContext:t}}else ps=ps.next=t;return i}var Rr=null;function wc(t){Rr===null?Rr=[t]:Rr.push(t)}function oh(t,i,a,l){var f=i.interleaved;return f===null?(a.next=a,wc(i)):(a.next=f.next,f.next=a),i.interleaved=a,Ri(t,l)}function Ri(t,i){t.lanes|=i;var a=t.alternate;for(a!==null&&(a.lanes|=i),a=t,t=t.return;t!==null;)t.childLanes|=i,a=t.alternate,a!==null&&(a.childLanes|=i),a=t,t=t.return;return a.tag===3?a.stateNode:null}var ir=!1;function Tc(t){t.updateQueue={baseState:t.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,interleaved:null,lanes:0},effects:null}}function lh(t,i){t=t.updateQueue,i.updateQueue===t&&(i.updateQueue={baseState:t.baseState,firstBaseUpdate:t.firstBaseUpdate,lastBaseUpdate:t.lastBaseUpdate,shared:t.shared,effects:t.effects})}function Pi(t,i){return{eventTime:t,lane:i,tag:0,payload:null,callback:null,next:null}}function rr(t,i,a){var l=t.updateQueue;if(l===null)return null;if(l=l.shared,(St&2)!==0){var f=l.pending;return f===null?i.next=i:(i.next=f.next,f.next=i),l.pending=i,Ri(t,a)}return f=l.interleaved,f===null?(i.next=i,wc(l)):(i.next=f.next,f.next=i),l.interleaved=i,Ri(t,a)}function Eo(t,i,a){if(i=i.updateQueue,i!==null&&(i=i.shared,(a&4194240)!==0)){var l=i.lanes;l&=t.pendingLanes,a|=l,i.lanes=a,zl(t,a)}}function ch(t,i){var a=t.updateQueue,l=t.alternate;if(l!==null&&(l=l.updateQueue,a===l)){var f=null,p=null;if(a=a.firstBaseUpdate,a!==null){do{var E={eventTime:a.eventTime,lane:a.lane,tag:a.tag,payload:a.payload,callback:a.callback,next:null};p===null?f=p=E:p=p.next=E,a=a.next}while(a!==null);p===null?f=p=i:p=p.next=i}else f=p=i;a={baseState:l.baseState,firstBaseUpdate:f,lastBaseUpdate:p,shared:l.shared,effects:l.effects},t.updateQueue=a;return}t=a.lastBaseUpdate,t===null?a.firstBaseUpdate=i:t.next=i,a.lastBaseUpdate=i}function wo(t,i,a,l){var f=t.updateQueue;ir=!1;var p=f.firstBaseUpdate,E=f.lastBaseUpdate,F=f.shared.pending;if(F!==null){f.shared.pending=null;var H=F,ce=H.next;H.next=null,E===null?p=ce:E.next=ce,E=H;var xe=t.alternate;xe!==null&&(xe=xe.updateQueue,F=xe.lastBaseUpdate,F!==E&&(F===null?xe.firstBaseUpdate=ce:F.next=ce,xe.lastBaseUpdate=H))}if(p!==null){var Se=f.baseState;E=0,xe=ce=H=null,F=p;do{var _e=F.lane,Ie=F.eventTime;if((l&_e)===_e){xe!==null&&(xe=xe.next={eventTime:Ie,lane:0,tag:F.tag,payload:F.payload,callback:F.callback,next:null});e:{var He=t,We=F;switch(_e=i,Ie=a,We.tag){case 1:if(He=We.payload,typeof He=="function"){Se=He.call(Ie,Se,_e);break e}Se=He;break e;case 3:He.flags=He.flags&-65537|128;case 0:if(He=We.payload,_e=typeof He=="function"?He.call(Ie,Se,_e):He,_e==null)break e;Se=Q({},Se,_e);break e;case 2:ir=!0}}F.callback!==null&&F.lane!==0&&(t.flags|=64,_e=f.effects,_e===null?f.effects=[F]:_e.push(F))}else Ie={eventTime:Ie,lane:_e,tag:F.tag,payload:F.payload,callback:F.callback,next:null},xe===null?(ce=xe=Ie,H=Se):xe=xe.next=Ie,E|=_e;if(F=F.next,F===null){if(F=f.shared.pending,F===null)break;_e=F,F=_e.next,_e.next=null,f.lastBaseUpdate=_e,f.shared.pending=null}}while(!0);if(xe===null&&(H=Se),f.baseState=H,f.firstBaseUpdate=ce,f.lastBaseUpdate=xe,i=f.shared.interleaved,i!==null){f=i;do E|=f.lane,f=f.next;while(f!==i)}else p===null&&(f.shared.lanes=0);Lr|=E,t.lanes=E,t.memoizedState=Se}}function uh(t,i,a){if(t=i.effects,i.effects=null,t!==null)for(i=0;i<t.length;i++){var l=t[i],f=l.callback;if(f!==null){if(l.callback=null,l=a,typeof f!="function")throw Error(n(191,f));f.call(l)}}}var ma={},mi=er(ma),ga=er(ma),va=er(ma);function Pr(t){if(t===ma)throw Error(n(174));return t}function Ac(t,i){switch(Dt(va,i),Dt(ga,t),Dt(mi,ma),t=i.nodeType,t){case 9:case 11:i=(i=i.documentElement)?i.namespaceURI:Be(null,"");break;default:t=t===8?i.parentNode:i,i=t.namespaceURI||null,t=t.tagName,i=Be(i,t)}Ft(mi),Dt(mi,i)}function gs(){Ft(mi),Ft(ga),Ft(va)}function dh(t){Pr(va.current);var i=Pr(mi.current),a=Be(i,t.type);i!==a&&(Dt(ga,t),Dt(mi,a))}function bc(t){ga.current===t&&(Ft(mi),Ft(ga))}var kt=er(0);function To(t){for(var i=t;i!==null;){if(i.tag===13){var a=i.memoizedState;if(a!==null&&(a=a.dehydrated,a===null||a.data==="$?"||a.data==="$!"))return i}else if(i.tag===19&&i.memoizedProps.revealOrder!==void 0){if((i.flags&128)!==0)return i}else if(i.child!==null){i.child.return=i,i=i.child;continue}if(i===t)break;for(;i.sibling===null;){if(i.return===null||i.return===t)return null;i=i.return}i.sibling.return=i.return,i=i.sibling}return null}var Cc=[];function Rc(){for(var t=0;t<Cc.length;t++)Cc[t]._workInProgressVersionPrimary=null;Cc.length=0}var Ao=b.ReactCurrentDispatcher,Pc=b.ReactCurrentBatchConfig,Nr=0,zt=null,Yt=null,Jt=null,bo=!1,_a=!1,xa=0,uv=0;function dn(){throw Error(n(321))}function Nc(t,i){if(i===null)return!1;for(var a=0;a<i.length&&a<t.length;a++)if(!ei(t[a],i[a]))return!1;return!0}function Lc(t,i,a,l,f,p){if(Nr=p,zt=i,i.memoizedState=null,i.updateQueue=null,i.lanes=0,Ao.current=t===null||t.memoizedState===null?pv:mv,t=a(l,f),_a){p=0;do{if(_a=!1,xa=0,25<=p)throw Error(n(301));p+=1,Jt=Yt=null,i.updateQueue=null,Ao.current=gv,t=a(l,f)}while(_a)}if(Ao.current=Po,i=Yt!==null&&Yt.next!==null,Nr=0,Jt=Yt=zt=null,bo=!1,i)throw Error(n(300));return t}function Dc(){var t=xa!==0;return xa=0,t}function gi(){var t={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return Jt===null?zt.memoizedState=Jt=t:Jt=Jt.next=t,Jt}function Xn(){if(Yt===null){var t=zt.alternate;t=t!==null?t.memoizedState:null}else t=Yt.next;var i=Jt===null?zt.memoizedState:Jt.next;if(i!==null)Jt=i,Yt=t;else{if(t===null)throw Error(n(310));Yt=t,t={memoizedState:Yt.memoizedState,baseState:Yt.baseState,baseQueue:Yt.baseQueue,queue:Yt.queue,next:null},Jt===null?zt.memoizedState=Jt=t:Jt=Jt.next=t}return Jt}function ya(t,i){return typeof i=="function"?i(t):i}function Ic(t){var i=Xn(),a=i.queue;if(a===null)throw Error(n(311));a.lastRenderedReducer=t;var l=Yt,f=l.baseQueue,p=a.pending;if(p!==null){if(f!==null){var E=f.next;f.next=p.next,p.next=E}l.baseQueue=f=p,a.pending=null}if(f!==null){p=f.next,l=l.baseState;var F=E=null,H=null,ce=p;do{var xe=ce.lane;if((Nr&xe)===xe)H!==null&&(H=H.next={lane:0,action:ce.action,hasEagerState:ce.hasEagerState,eagerState:ce.eagerState,next:null}),l=ce.hasEagerState?ce.eagerState:t(l,ce.action);else{var Se={lane:xe,action:ce.action,hasEagerState:ce.hasEagerState,eagerState:ce.eagerState,next:null};H===null?(F=H=Se,E=l):H=H.next=Se,zt.lanes|=xe,Lr|=xe}ce=ce.next}while(ce!==null&&ce!==p);H===null?E=l:H.next=F,ei(l,i.memoizedState)||(bn=!0),i.memoizedState=l,i.baseState=E,i.baseQueue=H,a.lastRenderedState=l}if(t=a.interleaved,t!==null){f=t;do p=f.lane,zt.lanes|=p,Lr|=p,f=f.next;while(f!==t)}else f===null&&(a.lanes=0);return[i.memoizedState,a.dispatch]}function Uc(t){var i=Xn(),a=i.queue;if(a===null)throw Error(n(311));a.lastRenderedReducer=t;var l=a.dispatch,f=a.pending,p=i.memoizedState;if(f!==null){a.pending=null;var E=f=f.next;do p=t(p,E.action),E=E.next;while(E!==f);ei(p,i.memoizedState)||(bn=!0),i.memoizedState=p,i.baseQueue===null&&(i.baseState=p),a.lastRenderedState=p}return[p,l]}function fh(){}function hh(t,i){var a=zt,l=Xn(),f=i(),p=!ei(l.memoizedState,f);if(p&&(l.memoizedState=f,bn=!0),l=l.queue,Fc(gh.bind(null,a,l,t),[t]),l.getSnapshot!==i||p||Jt!==null&&Jt.memoizedState.tag&1){if(a.flags|=2048,Sa(9,mh.bind(null,a,l,f,i),void 0,null),en===null)throw Error(n(349));(Nr&30)!==0||ph(a,i,f)}return f}function ph(t,i,a){t.flags|=16384,t={getSnapshot:i,value:a},i=zt.updateQueue,i===null?(i={lastEffect:null,stores:null},zt.updateQueue=i,i.stores=[t]):(a=i.stores,a===null?i.stores=[t]:a.push(t))}function mh(t,i,a,l){i.value=a,i.getSnapshot=l,vh(i)&&_h(t)}function gh(t,i,a){return a(function(){vh(i)&&_h(t)})}function vh(t){var i=t.getSnapshot;t=t.value;try{var a=i();return!ei(t,a)}catch{return!0}}function _h(t){var i=Ri(t,1);i!==null&&si(i,t,1,-1)}function xh(t){var i=gi();return typeof t=="function"&&(t=t()),i.memoizedState=i.baseState=t,t={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:ya,lastRenderedState:t},i.queue=t,t=t.dispatch=hv.bind(null,zt,t),[i.memoizedState,t]}function Sa(t,i,a,l){return t={tag:t,create:i,destroy:a,deps:l,next:null},i=zt.updateQueue,i===null?(i={lastEffect:null,stores:null},zt.updateQueue=i,i.lastEffect=t.next=t):(a=i.lastEffect,a===null?i.lastEffect=t.next=t:(l=a.next,a.next=t,t.next=l,i.lastEffect=t)),t}function yh(){return Xn().memoizedState}function Co(t,i,a,l){var f=gi();zt.flags|=t,f.memoizedState=Sa(1|i,a,void 0,l===void 0?null:l)}function Ro(t,i,a,l){var f=Xn();l=l===void 0?null:l;var p=void 0;if(Yt!==null){var E=Yt.memoizedState;if(p=E.destroy,l!==null&&Nc(l,E.deps)){f.memoizedState=Sa(i,a,p,l);return}}zt.flags|=t,f.memoizedState=Sa(1|i,a,p,l)}function Sh(t,i){return Co(8390656,8,t,i)}function Fc(t,i){return Ro(2048,8,t,i)}function Mh(t,i){return Ro(4,2,t,i)}function Eh(t,i){return Ro(4,4,t,i)}function wh(t,i){if(typeof i=="function")return t=t(),i(t),function(){i(null)};if(i!=null)return t=t(),i.current=t,function(){i.current=null}}function Th(t,i,a){return a=a!=null?a.concat([t]):null,Ro(4,4,wh.bind(null,i,t),a)}function Oc(){}function Ah(t,i){var a=Xn();i=i===void 0?null:i;var l=a.memoizedState;return l!==null&&i!==null&&Nc(i,l[1])?l[0]:(a.memoizedState=[t,i],t)}function bh(t,i){var a=Xn();i=i===void 0?null:i;var l=a.memoizedState;return l!==null&&i!==null&&Nc(i,l[1])?l[0]:(t=t(),a.memoizedState=[t,i],t)}function Ch(t,i,a){return(Nr&21)===0?(t.baseState&&(t.baseState=!1,bn=!0),t.memoizedState=a):(ei(a,i)||(a=_n(),zt.lanes|=a,Lr|=a,t.baseState=!0),i)}function dv(t,i){var a=Rt;Rt=a!==0&&4>a?a:4,t(!0);var l=Pc.transition;Pc.transition={};try{t(!1),i()}finally{Rt=a,Pc.transition=l}}function Rh(){return Xn().memoizedState}function fv(t,i,a){var l=lr(t);if(a={lane:l,action:a,hasEagerState:!1,eagerState:null,next:null},Ph(t))Nh(i,a);else if(a=oh(t,i,a,l),a!==null){var f=yn();si(a,t,l,f),Lh(a,i,l)}}function hv(t,i,a){var l=lr(t),f={lane:l,action:a,hasEagerState:!1,eagerState:null,next:null};if(Ph(t))Nh(i,f);else{var p=t.alternate;if(t.lanes===0&&(p===null||p.lanes===0)&&(p=i.lastRenderedReducer,p!==null))try{var E=i.lastRenderedState,F=p(E,a);if(f.hasEagerState=!0,f.eagerState=F,ei(F,E)){var H=i.interleaved;H===null?(f.next=f,wc(i)):(f.next=H.next,H.next=f),i.interleaved=f;return}}catch{}finally{}a=oh(t,i,f,l),a!==null&&(f=yn(),si(a,t,l,f),Lh(a,i,l))}}function Ph(t){var i=t.alternate;return t===zt||i!==null&&i===zt}function Nh(t,i){_a=bo=!0;var a=t.pending;a===null?i.next=i:(i.next=a.next,a.next=i),t.pending=i}function Lh(t,i,a){if((a&4194240)!==0){var l=i.lanes;l&=t.pendingLanes,a|=l,i.lanes=a,zl(t,a)}}var Po={readContext:jn,useCallback:dn,useContext:dn,useEffect:dn,useImperativeHandle:dn,useInsertionEffect:dn,useLayoutEffect:dn,useMemo:dn,useReducer:dn,useRef:dn,useState:dn,useDebugValue:dn,useDeferredValue:dn,useTransition:dn,useMutableSource:dn,useSyncExternalStore:dn,useId:dn,unstable_isNewReconciler:!1},pv={readContext:jn,useCallback:function(t,i){return gi().memoizedState=[t,i===void 0?null:i],t},useContext:jn,useEffect:Sh,useImperativeHandle:function(t,i,a){return a=a!=null?a.concat([t]):null,Co(4194308,4,wh.bind(null,i,t),a)},useLayoutEffect:function(t,i){return Co(4194308,4,t,i)},useInsertionEffect:function(t,i){return Co(4,2,t,i)},useMemo:function(t,i){var a=gi();return i=i===void 0?null:i,t=t(),a.memoizedState=[t,i],t},useReducer:function(t,i,a){var l=gi();return i=a!==void 0?a(i):i,l.memoizedState=l.baseState=i,t={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:t,lastRenderedState:i},l.queue=t,t=t.dispatch=fv.bind(null,zt,t),[l.memoizedState,t]},useRef:function(t){var i=gi();return t={current:t},i.memoizedState=t},useState:xh,useDebugValue:Oc,useDeferredValue:function(t){return gi().memoizedState=t},useTransition:function(){var t=xh(!1),i=t[0];return t=dv.bind(null,t[1]),gi().memoizedState=t,[i,t]},useMutableSource:function(){},useSyncExternalStore:function(t,i,a){var l=zt,f=gi();if(Ot){if(a===void 0)throw Error(n(407));a=a()}else{if(a=i(),en===null)throw Error(n(349));(Nr&30)!==0||ph(l,i,a)}f.memoizedState=a;var p={value:a,getSnapshot:i};return f.queue=p,Sh(gh.bind(null,l,p,t),[t]),l.flags|=2048,Sa(9,mh.bind(null,l,p,a,i),void 0,null),a},useId:function(){var t=gi(),i=en.identifierPrefix;if(Ot){var a=Ci,l=bi;a=(l&~(1<<32-at(l)-1)).toString(32)+a,i=":"+i+"R"+a,a=xa++,0<a&&(i+="H"+a.toString(32)),i+=":"}else a=uv++,i=":"+i+"r"+a.toString(32)+":";return t.memoizedState=i},unstable_isNewReconciler:!1},mv={readContext:jn,useCallback:Ah,useContext:jn,useEffect:Fc,useImperativeHandle:Th,useInsertionEffect:Mh,useLayoutEffect:Eh,useMemo:bh,useReducer:Ic,useRef:yh,useState:function(){return Ic(ya)},useDebugValue:Oc,useDeferredValue:function(t){var i=Xn();return Ch(i,Yt.memoizedState,t)},useTransition:function(){var t=Ic(ya)[0],i=Xn().memoizedState;return[t,i]},useMutableSource:fh,useSyncExternalStore:hh,useId:Rh,unstable_isNewReconciler:!1},gv={readContext:jn,useCallback:Ah,useContext:jn,useEffect:Fc,useImperativeHandle:Th,useInsertionEffect:Mh,useLayoutEffect:Eh,useMemo:bh,useReducer:Uc,useRef:yh,useState:function(){return Uc(ya)},useDebugValue:Oc,useDeferredValue:function(t){var i=Xn();return Yt===null?i.memoizedState=t:Ch(i,Yt.memoizedState,t)},useTransition:function(){var t=Uc(ya)[0],i=Xn().memoizedState;return[t,i]},useMutableSource:fh,useSyncExternalStore:hh,useId:Rh,unstable_isNewReconciler:!1};function ni(t,i){if(t&&t.defaultProps){i=Q({},i),t=t.defaultProps;for(var a in t)i[a]===void 0&&(i[a]=t[a]);return i}return i}function kc(t,i,a,l){i=t.memoizedState,a=a(l,i),a=a==null?i:Q({},i,a),t.memoizedState=a,t.lanes===0&&(t.updateQueue.baseState=a)}var No={isMounted:function(t){return(t=t._reactInternals)?fi(t)===t:!1},enqueueSetState:function(t,i,a){t=t._reactInternals;var l=yn(),f=lr(t),p=Pi(l,f);p.payload=i,a!=null&&(p.callback=a),i=rr(t,p,f),i!==null&&(si(i,t,f,l),Eo(i,t,f))},enqueueReplaceState:function(t,i,a){t=t._reactInternals;var l=yn(),f=lr(t),p=Pi(l,f);p.tag=1,p.payload=i,a!=null&&(p.callback=a),i=rr(t,p,f),i!==null&&(si(i,t,f,l),Eo(i,t,f))},enqueueForceUpdate:function(t,i){t=t._reactInternals;var a=yn(),l=lr(t),f=Pi(a,l);f.tag=2,i!=null&&(f.callback=i),i=rr(t,f,l),i!==null&&(si(i,t,l,a),Eo(i,t,l))}};function Dh(t,i,a,l,f,p,E){return t=t.stateNode,typeof t.shouldComponentUpdate=="function"?t.shouldComponentUpdate(l,p,E):i.prototype&&i.prototype.isPureReactComponent?!oa(a,l)||!oa(f,p):!0}function Ih(t,i,a){var l=!1,f=tr,p=i.contextType;return typeof p=="object"&&p!==null?p=jn(p):(f=An(i)?Ar:un.current,l=i.contextTypes,p=(l=l!=null)?cs(t,f):tr),i=new i(a,p),t.memoizedState=i.state!==null&&i.state!==void 0?i.state:null,i.updater=No,t.stateNode=i,i._reactInternals=t,l&&(t=t.stateNode,t.__reactInternalMemoizedUnmaskedChildContext=f,t.__reactInternalMemoizedMaskedChildContext=p),i}function Uh(t,i,a,l){t=i.state,typeof i.componentWillReceiveProps=="function"&&i.componentWillReceiveProps(a,l),typeof i.UNSAFE_componentWillReceiveProps=="function"&&i.UNSAFE_componentWillReceiveProps(a,l),i.state!==t&&No.enqueueReplaceState(i,i.state,null)}function zc(t,i,a,l){var f=t.stateNode;f.props=a,f.state=t.memoizedState,f.refs={},Tc(t);var p=i.contextType;typeof p=="object"&&p!==null?f.context=jn(p):(p=An(i)?Ar:un.current,f.context=cs(t,p)),f.state=t.memoizedState,p=i.getDerivedStateFromProps,typeof p=="function"&&(kc(t,i,p,a),f.state=t.memoizedState),typeof i.getDerivedStateFromProps=="function"||typeof f.getSnapshotBeforeUpdate=="function"||typeof f.UNSAFE_componentWillMount!="function"&&typeof f.componentWillMount!="function"||(i=f.state,typeof f.componentWillMount=="function"&&f.componentWillMount(),typeof f.UNSAFE_componentWillMount=="function"&&f.UNSAFE_componentWillMount(),i!==f.state&&No.enqueueReplaceState(f,f.state,null),wo(t,a,f,l),f.state=t.memoizedState),typeof f.componentDidMount=="function"&&(t.flags|=4194308)}function vs(t,i){try{var a="",l=i;do a+=he(l),l=l.return;while(l);var f=a}catch(p){f=`
Error generating stack: `+p.message+`
`+p.stack}return{value:t,source:i,stack:f,digest:null}}function Bc(t,i,a){return{value:t,source:null,stack:a??null,digest:i??null}}function Hc(t,i){try{console.error(i.value)}catch(a){setTimeout(function(){throw a})}}var vv=typeof WeakMap=="function"?WeakMap:Map;function Fh(t,i,a){a=Pi(-1,a),a.tag=3,a.payload={element:null};var l=i.value;return a.callback=function(){ko||(ko=!0,nu=l),Hc(t,i)},a}function Oh(t,i,a){a=Pi(-1,a),a.tag=3;var l=t.type.getDerivedStateFromError;if(typeof l=="function"){var f=i.value;a.payload=function(){return l(f)},a.callback=function(){Hc(t,i)}}var p=t.stateNode;return p!==null&&typeof p.componentDidCatch=="function"&&(a.callback=function(){Hc(t,i),typeof l!="function"&&(ar===null?ar=new Set([this]):ar.add(this));var E=i.stack;this.componentDidCatch(i.value,{componentStack:E!==null?E:""})}),a}function kh(t,i,a){var l=t.pingCache;if(l===null){l=t.pingCache=new vv;var f=new Set;l.set(i,f)}else f=l.get(i),f===void 0&&(f=new Set,l.set(i,f));f.has(a)||(f.add(a),t=Nv.bind(null,t,i,a),i.then(t,t))}function zh(t){do{var i;if((i=t.tag===13)&&(i=t.memoizedState,i=i!==null?i.dehydrated!==null:!0),i)return t;t=t.return}while(t!==null);return null}function Bh(t,i,a,l,f){return(t.mode&1)===0?(t===i?t.flags|=65536:(t.flags|=128,a.flags|=131072,a.flags&=-52805,a.tag===1&&(a.alternate===null?a.tag=17:(i=Pi(-1,1),i.tag=2,rr(a,i,1))),a.lanes|=1),t):(t.flags|=65536,t.lanes=f,t)}var _v=b.ReactCurrentOwner,bn=!1;function xn(t,i,a,l){i.child=t===null?ah(i,null,a,l):hs(i,t.child,a,l)}function Hh(t,i,a,l,f){a=a.render;var p=i.ref;return ms(i,f),l=Lc(t,i,a,l,p,f),a=Dc(),t!==null&&!bn?(i.updateQueue=t.updateQueue,i.flags&=-2053,t.lanes&=~f,Ni(t,i,f)):(Ot&&a&&mc(i),i.flags|=1,xn(t,i,l,f),i.child)}function Vh(t,i,a,l,f){if(t===null){var p=a.type;return typeof p=="function"&&!cu(p)&&p.defaultProps===void 0&&a.compare===null&&a.defaultProps===void 0?(i.tag=15,i.type=p,Gh(t,i,p,l,f)):(t=Wo(a.type,null,l,i,i.mode,f),t.ref=i.ref,t.return=i,i.child=t)}if(p=t.child,(t.lanes&f)===0){var E=p.memoizedProps;if(a=a.compare,a=a!==null?a:oa,a(E,l)&&t.ref===i.ref)return Ni(t,i,f)}return i.flags|=1,t=ur(p,l),t.ref=i.ref,t.return=i,i.child=t}function Gh(t,i,a,l,f){if(t!==null){var p=t.memoizedProps;if(oa(p,l)&&t.ref===i.ref)if(bn=!1,i.pendingProps=l=p,(t.lanes&f)!==0)(t.flags&131072)!==0&&(bn=!0);else return i.lanes=t.lanes,Ni(t,i,f)}return Vc(t,i,a,l,f)}function Wh(t,i,a){var l=i.pendingProps,f=l.children,p=t!==null?t.memoizedState:null;if(l.mode==="hidden")if((i.mode&1)===0)i.memoizedState={baseLanes:0,cachePool:null,transitions:null},Dt(xs,On),On|=a;else{if((a&1073741824)===0)return t=p!==null?p.baseLanes|a:a,i.lanes=i.childLanes=1073741824,i.memoizedState={baseLanes:t,cachePool:null,transitions:null},i.updateQueue=null,Dt(xs,On),On|=t,null;i.memoizedState={baseLanes:0,cachePool:null,transitions:null},l=p!==null?p.baseLanes:a,Dt(xs,On),On|=l}else p!==null?(l=p.baseLanes|a,i.memoizedState=null):l=a,Dt(xs,On),On|=l;return xn(t,i,f,a),i.child}function jh(t,i){var a=i.ref;(t===null&&a!==null||t!==null&&t.ref!==a)&&(i.flags|=512,i.flags|=2097152)}function Vc(t,i,a,l,f){var p=An(a)?Ar:un.current;return p=cs(i,p),ms(i,f),a=Lc(t,i,a,l,p,f),l=Dc(),t!==null&&!bn?(i.updateQueue=t.updateQueue,i.flags&=-2053,t.lanes&=~f,Ni(t,i,f)):(Ot&&l&&mc(i),i.flags|=1,xn(t,i,a,f),i.child)}function Xh(t,i,a,l,f){if(An(a)){var p=!0;mo(i)}else p=!1;if(ms(i,f),i.stateNode===null)Do(t,i),Ih(i,a,l),zc(i,a,l,f),l=!0;else if(t===null){var E=i.stateNode,F=i.memoizedProps;E.props=F;var H=E.context,ce=a.contextType;typeof ce=="object"&&ce!==null?ce=jn(ce):(ce=An(a)?Ar:un.current,ce=cs(i,ce));var xe=a.getDerivedStateFromProps,Se=typeof xe=="function"||typeof E.getSnapshotBeforeUpdate=="function";Se||typeof E.UNSAFE_componentWillReceiveProps!="function"&&typeof E.componentWillReceiveProps!="function"||(F!==l||H!==ce)&&Uh(i,E,l,ce),ir=!1;var _e=i.memoizedState;E.state=_e,wo(i,l,E,f),H=i.memoizedState,F!==l||_e!==H||Tn.current||ir?(typeof xe=="function"&&(kc(i,a,xe,l),H=i.memoizedState),(F=ir||Dh(i,a,F,l,_e,H,ce))?(Se||typeof E.UNSAFE_componentWillMount!="function"&&typeof E.componentWillMount!="function"||(typeof E.componentWillMount=="function"&&E.componentWillMount(),typeof E.UNSAFE_componentWillMount=="function"&&E.UNSAFE_componentWillMount()),typeof E.componentDidMount=="function"&&(i.flags|=4194308)):(typeof E.componentDidMount=="function"&&(i.flags|=4194308),i.memoizedProps=l,i.memoizedState=H),E.props=l,E.state=H,E.context=ce,l=F):(typeof E.componentDidMount=="function"&&(i.flags|=4194308),l=!1)}else{E=i.stateNode,lh(t,i),F=i.memoizedProps,ce=i.type===i.elementType?F:ni(i.type,F),E.props=ce,Se=i.pendingProps,_e=E.context,H=a.contextType,typeof H=="object"&&H!==null?H=jn(H):(H=An(a)?Ar:un.current,H=cs(i,H));var Ie=a.getDerivedStateFromProps;(xe=typeof Ie=="function"||typeof E.getSnapshotBeforeUpdate=="function")||typeof E.UNSAFE_componentWillReceiveProps!="function"&&typeof E.componentWillReceiveProps!="function"||(F!==Se||_e!==H)&&Uh(i,E,l,H),ir=!1,_e=i.memoizedState,E.state=_e,wo(i,l,E,f);var He=i.memoizedState;F!==Se||_e!==He||Tn.current||ir?(typeof Ie=="function"&&(kc(i,a,Ie,l),He=i.memoizedState),(ce=ir||Dh(i,a,ce,l,_e,He,H)||!1)?(xe||typeof E.UNSAFE_componentWillUpdate!="function"&&typeof E.componentWillUpdate!="function"||(typeof E.componentWillUpdate=="function"&&E.componentWillUpdate(l,He,H),typeof E.UNSAFE_componentWillUpdate=="function"&&E.UNSAFE_componentWillUpdate(l,He,H)),typeof E.componentDidUpdate=="function"&&(i.flags|=4),typeof E.getSnapshotBeforeUpdate=="function"&&(i.flags|=1024)):(typeof E.componentDidUpdate!="function"||F===t.memoizedProps&&_e===t.memoizedState||(i.flags|=4),typeof E.getSnapshotBeforeUpdate!="function"||F===t.memoizedProps&&_e===t.memoizedState||(i.flags|=1024),i.memoizedProps=l,i.memoizedState=He),E.props=l,E.state=He,E.context=H,l=ce):(typeof E.componentDidUpdate!="function"||F===t.memoizedProps&&_e===t.memoizedState||(i.flags|=4),typeof E.getSnapshotBeforeUpdate!="function"||F===t.memoizedProps&&_e===t.memoizedState||(i.flags|=1024),l=!1)}return Gc(t,i,a,l,p,f)}function Gc(t,i,a,l,f,p){jh(t,i);var E=(i.flags&128)!==0;if(!l&&!E)return f&&Zf(i,a,!1),Ni(t,i,p);l=i.stateNode,_v.current=i;var F=E&&typeof a.getDerivedStateFromError!="function"?null:l.render();return i.flags|=1,t!==null&&E?(i.child=hs(i,t.child,null,p),i.child=hs(i,null,F,p)):xn(t,i,F,p),i.memoizedState=l.state,f&&Zf(i,a,!0),i.child}function $h(t){var i=t.stateNode;i.pendingContext?Yf(t,i.pendingContext,i.pendingContext!==i.context):i.context&&Yf(t,i.context,!1),Ac(t,i.containerInfo)}function qh(t,i,a,l,f){return fs(),xc(f),i.flags|=256,xn(t,i,a,l),i.child}var Wc={dehydrated:null,treeContext:null,retryLane:0};function jc(t){return{baseLanes:t,cachePool:null,transitions:null}}function Yh(t,i,a){var l=i.pendingProps,f=kt.current,p=!1,E=(i.flags&128)!==0,F;if((F=E)||(F=t!==null&&t.memoizedState===null?!1:(f&2)!==0),F?(p=!0,i.flags&=-129):(t===null||t.memoizedState!==null)&&(f|=1),Dt(kt,f&1),t===null)return _c(i),t=i.memoizedState,t!==null&&(t=t.dehydrated,t!==null)?((i.mode&1)===0?i.lanes=1:t.data==="$!"?i.lanes=8:i.lanes=1073741824,null):(E=l.children,t=l.fallback,p?(l=i.mode,p=i.child,E={mode:"hidden",children:E},(l&1)===0&&p!==null?(p.childLanes=0,p.pendingProps=E):p=jo(E,l,0,null),t=Fr(t,l,a,null),p.return=i,t.return=i,p.sibling=t,i.child=p,i.child.memoizedState=jc(a),i.memoizedState=Wc,t):Xc(i,E));if(f=t.memoizedState,f!==null&&(F=f.dehydrated,F!==null))return xv(t,i,E,l,F,f,a);if(p){p=l.fallback,E=i.mode,f=t.child,F=f.sibling;var H={mode:"hidden",children:l.children};return(E&1)===0&&i.child!==f?(l=i.child,l.childLanes=0,l.pendingProps=H,i.deletions=null):(l=ur(f,H),l.subtreeFlags=f.subtreeFlags&14680064),F!==null?p=ur(F,p):(p=Fr(p,E,a,null),p.flags|=2),p.return=i,l.return=i,l.sibling=p,i.child=l,l=p,p=i.child,E=t.child.memoizedState,E=E===null?jc(a):{baseLanes:E.baseLanes|a,cachePool:null,transitions:E.transitions},p.memoizedState=E,p.childLanes=t.childLanes&~a,i.memoizedState=Wc,l}return p=t.child,t=p.sibling,l=ur(p,{mode:"visible",children:l.children}),(i.mode&1)===0&&(l.lanes=a),l.return=i,l.sibling=null,t!==null&&(a=i.deletions,a===null?(i.deletions=[t],i.flags|=16):a.push(t)),i.child=l,i.memoizedState=null,l}function Xc(t,i){return i=jo({mode:"visible",children:i},t.mode,0,null),i.return=t,t.child=i}function Lo(t,i,a,l){return l!==null&&xc(l),hs(i,t.child,null,a),t=Xc(i,i.pendingProps.children),t.flags|=2,i.memoizedState=null,t}function xv(t,i,a,l,f,p,E){if(a)return i.flags&256?(i.flags&=-257,l=Bc(Error(n(422))),Lo(t,i,E,l)):i.memoizedState!==null?(i.child=t.child,i.flags|=128,null):(p=l.fallback,f=i.mode,l=jo({mode:"visible",children:l.children},f,0,null),p=Fr(p,f,E,null),p.flags|=2,l.return=i,p.return=i,l.sibling=p,i.child=l,(i.mode&1)!==0&&hs(i,t.child,null,E),i.child.memoizedState=jc(E),i.memoizedState=Wc,p);if((i.mode&1)===0)return Lo(t,i,E,null);if(f.data==="$!"){if(l=f.nextSibling&&f.nextSibling.dataset,l)var F=l.dgst;return l=F,p=Error(n(419)),l=Bc(p,l,void 0),Lo(t,i,E,l)}if(F=(E&t.childLanes)!==0,bn||F){if(l=en,l!==null){switch(E&-E){case 4:f=2;break;case 16:f=8;break;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:f=32;break;case 536870912:f=268435456;break;default:f=0}f=(f&(l.suspendedLanes|E))!==0?0:f,f!==0&&f!==p.retryLane&&(p.retryLane=f,Ri(t,f),si(l,t,f,-1))}return lu(),l=Bc(Error(n(421))),Lo(t,i,E,l)}return f.data==="$?"?(i.flags|=128,i.child=t.child,i=Lv.bind(null,t),f._reactRetry=i,null):(t=p.treeContext,Fn=Ji(f.nextSibling),Un=i,Ot=!0,ti=null,t!==null&&(Gn[Wn++]=bi,Gn[Wn++]=Ci,Gn[Wn++]=br,bi=t.id,Ci=t.overflow,br=i),i=Xc(i,l.children),i.flags|=4096,i)}function Kh(t,i,a){t.lanes|=i;var l=t.alternate;l!==null&&(l.lanes|=i),Ec(t.return,i,a)}function $c(t,i,a,l,f){var p=t.memoizedState;p===null?t.memoizedState={isBackwards:i,rendering:null,renderingStartTime:0,last:l,tail:a,tailMode:f}:(p.isBackwards=i,p.rendering=null,p.renderingStartTime=0,p.last=l,p.tail=a,p.tailMode=f)}function Zh(t,i,a){var l=i.pendingProps,f=l.revealOrder,p=l.tail;if(xn(t,i,l.children,a),l=kt.current,(l&2)!==0)l=l&1|2,i.flags|=128;else{if(t!==null&&(t.flags&128)!==0)e:for(t=i.child;t!==null;){if(t.tag===13)t.memoizedState!==null&&Kh(t,a,i);else if(t.tag===19)Kh(t,a,i);else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===i)break e;for(;t.sibling===null;){if(t.return===null||t.return===i)break e;t=t.return}t.sibling.return=t.return,t=t.sibling}l&=1}if(Dt(kt,l),(i.mode&1)===0)i.memoizedState=null;else switch(f){case"forwards":for(a=i.child,f=null;a!==null;)t=a.alternate,t!==null&&To(t)===null&&(f=a),a=a.sibling;a=f,a===null?(f=i.child,i.child=null):(f=a.sibling,a.sibling=null),$c(i,!1,f,a,p);break;case"backwards":for(a=null,f=i.child,i.child=null;f!==null;){if(t=f.alternate,t!==null&&To(t)===null){i.child=f;break}t=f.sibling,f.sibling=a,a=f,f=t}$c(i,!0,a,null,p);break;case"together":$c(i,!1,null,null,void 0);break;default:i.memoizedState=null}return i.child}function Do(t,i){(i.mode&1)===0&&t!==null&&(t.alternate=null,i.alternate=null,i.flags|=2)}function Ni(t,i,a){if(t!==null&&(i.dependencies=t.dependencies),Lr|=i.lanes,(a&i.childLanes)===0)return null;if(t!==null&&i.child!==t.child)throw Error(n(153));if(i.child!==null){for(t=i.child,a=ur(t,t.pendingProps),i.child=a,a.return=i;t.sibling!==null;)t=t.sibling,a=a.sibling=ur(t,t.pendingProps),a.return=i;a.sibling=null}return i.child}function yv(t,i,a){switch(i.tag){case 3:$h(i),fs();break;case 5:dh(i);break;case 1:An(i.type)&&mo(i);break;case 4:Ac(i,i.stateNode.containerInfo);break;case 10:var l=i.type._context,f=i.memoizedProps.value;Dt(So,l._currentValue),l._currentValue=f;break;case 13:if(l=i.memoizedState,l!==null)return l.dehydrated!==null?(Dt(kt,kt.current&1),i.flags|=128,null):(a&i.child.childLanes)!==0?Yh(t,i,a):(Dt(kt,kt.current&1),t=Ni(t,i,a),t!==null?t.sibling:null);Dt(kt,kt.current&1);break;case 19:if(l=(a&i.childLanes)!==0,(t.flags&128)!==0){if(l)return Zh(t,i,a);i.flags|=128}if(f=i.memoizedState,f!==null&&(f.rendering=null,f.tail=null,f.lastEffect=null),Dt(kt,kt.current),l)break;return null;case 22:case 23:return i.lanes=0,Wh(t,i,a)}return Ni(t,i,a)}var Qh,qc,Jh,ep;Qh=function(t,i){for(var a=i.child;a!==null;){if(a.tag===5||a.tag===6)t.appendChild(a.stateNode);else if(a.tag!==4&&a.child!==null){a.child.return=a,a=a.child;continue}if(a===i)break;for(;a.sibling===null;){if(a.return===null||a.return===i)return;a=a.return}a.sibling.return=a.return,a=a.sibling}},qc=function(){},Jh=function(t,i,a,l){var f=t.memoizedProps;if(f!==l){t=i.stateNode,Pr(mi.current);var p=null;switch(a){case"input":f=Y(t,f),l=Y(t,l),p=[];break;case"select":f=Q({},f,{value:void 0}),l=Q({},l,{value:void 0}),p=[];break;case"textarea":f=C(t,f),l=C(t,l),p=[];break;default:typeof f.onClick!="function"&&typeof l.onClick=="function"&&(t.onclick=fo)}ht(a,l);var E;a=null;for(ce in f)if(!l.hasOwnProperty(ce)&&f.hasOwnProperty(ce)&&f[ce]!=null)if(ce==="style"){var F=f[ce];for(E in F)F.hasOwnProperty(E)&&(a||(a={}),a[E]="")}else ce!=="dangerouslySetInnerHTML"&&ce!=="children"&&ce!=="suppressContentEditableWarning"&&ce!=="suppressHydrationWarning"&&ce!=="autoFocus"&&(o.hasOwnProperty(ce)?p||(p=[]):(p=p||[]).push(ce,null));for(ce in l){var H=l[ce];if(F=f!=null?f[ce]:void 0,l.hasOwnProperty(ce)&&H!==F&&(H!=null||F!=null))if(ce==="style")if(F){for(E in F)!F.hasOwnProperty(E)||H&&H.hasOwnProperty(E)||(a||(a={}),a[E]="");for(E in H)H.hasOwnProperty(E)&&F[E]!==H[E]&&(a||(a={}),a[E]=H[E])}else a||(p||(p=[]),p.push(ce,a)),a=H;else ce==="dangerouslySetInnerHTML"?(H=H?H.__html:void 0,F=F?F.__html:void 0,H!=null&&F!==H&&(p=p||[]).push(ce,H)):ce==="children"?typeof H!="string"&&typeof H!="number"||(p=p||[]).push(ce,""+H):ce!=="suppressContentEditableWarning"&&ce!=="suppressHydrationWarning"&&(o.hasOwnProperty(ce)?(H!=null&&ce==="onScroll"&&Ut("scroll",t),p||F===H||(p=[])):(p=p||[]).push(ce,H))}a&&(p=p||[]).push("style",a);var ce=p;(i.updateQueue=ce)&&(i.flags|=4)}},ep=function(t,i,a,l){a!==l&&(i.flags|=4)};function Ma(t,i){if(!Ot)switch(t.tailMode){case"hidden":i=t.tail;for(var a=null;i!==null;)i.alternate!==null&&(a=i),i=i.sibling;a===null?t.tail=null:a.sibling=null;break;case"collapsed":a=t.tail;for(var l=null;a!==null;)a.alternate!==null&&(l=a),a=a.sibling;l===null?i||t.tail===null?t.tail=null:t.tail.sibling=null:l.sibling=null}}function fn(t){var i=t.alternate!==null&&t.alternate.child===t.child,a=0,l=0;if(i)for(var f=t.child;f!==null;)a|=f.lanes|f.childLanes,l|=f.subtreeFlags&14680064,l|=f.flags&14680064,f.return=t,f=f.sibling;else for(f=t.child;f!==null;)a|=f.lanes|f.childLanes,l|=f.subtreeFlags,l|=f.flags,f.return=t,f=f.sibling;return t.subtreeFlags|=l,t.childLanes=a,i}function Sv(t,i,a){var l=i.pendingProps;switch(gc(i),i.tag){case 2:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return fn(i),null;case 1:return An(i.type)&&po(),fn(i),null;case 3:return l=i.stateNode,gs(),Ft(Tn),Ft(un),Rc(),l.pendingContext&&(l.context=l.pendingContext,l.pendingContext=null),(t===null||t.child===null)&&(xo(i)?i.flags|=4:t===null||t.memoizedState.isDehydrated&&(i.flags&256)===0||(i.flags|=1024,ti!==null&&(su(ti),ti=null))),qc(t,i),fn(i),null;case 5:bc(i);var f=Pr(va.current);if(a=i.type,t!==null&&i.stateNode!=null)Jh(t,i,a,l,f),t.ref!==i.ref&&(i.flags|=512,i.flags|=2097152);else{if(!l){if(i.stateNode===null)throw Error(n(166));return fn(i),null}if(t=Pr(mi.current),xo(i)){l=i.stateNode,a=i.type;var p=i.memoizedProps;switch(l[pi]=i,l[fa]=p,t=(i.mode&1)!==0,a){case"dialog":Ut("cancel",l),Ut("close",l);break;case"iframe":case"object":case"embed":Ut("load",l);break;case"video":case"audio":for(f=0;f<ca.length;f++)Ut(ca[f],l);break;case"source":Ut("error",l);break;case"img":case"image":case"link":Ut("error",l),Ut("load",l);break;case"details":Ut("toggle",l);break;case"input":rn(l,p),Ut("invalid",l);break;case"select":l._wrapperState={wasMultiple:!!p.multiple},Ut("invalid",l);break;case"textarea":G(l,p),Ut("invalid",l)}ht(a,p),f=null;for(var E in p)if(p.hasOwnProperty(E)){var F=p[E];E==="children"?typeof F=="string"?l.textContent!==F&&(p.suppressHydrationWarning!==!0&&uo(l.textContent,F,t),f=["children",F]):typeof F=="number"&&l.textContent!==""+F&&(p.suppressHydrationWarning!==!0&&uo(l.textContent,F,t),f=["children",""+F]):o.hasOwnProperty(E)&&F!=null&&E==="onScroll"&&Ut("scroll",l)}switch(a){case"input":mt(l),Ke(l,p,!0);break;case"textarea":mt(l),me(l);break;case"select":case"option":break;default:typeof p.onClick=="function"&&(l.onclick=fo)}l=f,i.updateQueue=l,l!==null&&(i.flags|=4)}else{E=f.nodeType===9?f:f.ownerDocument,t==="http://www.w3.org/1999/xhtml"&&(t=pe(a)),t==="http://www.w3.org/1999/xhtml"?a==="script"?(t=E.createElement("div"),t.innerHTML="<script><\/script>",t=t.removeChild(t.firstChild)):typeof l.is=="string"?t=E.createElement(a,{is:l.is}):(t=E.createElement(a),a==="select"&&(E=t,l.multiple?E.multiple=!0:l.size&&(E.size=l.size))):t=E.createElementNS(t,a),t[pi]=i,t[fa]=l,Qh(t,i,!1,!1),i.stateNode=t;e:{switch(E=rt(a,l),a){case"dialog":Ut("cancel",t),Ut("close",t),f=l;break;case"iframe":case"object":case"embed":Ut("load",t),f=l;break;case"video":case"audio":for(f=0;f<ca.length;f++)Ut(ca[f],t);f=l;break;case"source":Ut("error",t),f=l;break;case"img":case"image":case"link":Ut("error",t),Ut("load",t),f=l;break;case"details":Ut("toggle",t),f=l;break;case"input":rn(t,l),f=Y(t,l),Ut("invalid",t);break;case"option":f=l;break;case"select":t._wrapperState={wasMultiple:!!l.multiple},f=Q({},l,{value:void 0}),Ut("invalid",t);break;case"textarea":G(t,l),f=C(t,l),Ut("invalid",t);break;default:f=l}ht(a,f),F=f;for(p in F)if(F.hasOwnProperty(p)){var H=F[p];p==="style"?et(t,H):p==="dangerouslySetInnerHTML"?(H=H?H.__html:void 0,H!=null&&Ue(t,H)):p==="children"?typeof H=="string"?(a!=="textarea"||H!=="")&&dt(t,H):typeof H=="number"&&dt(t,""+H):p!=="suppressContentEditableWarning"&&p!=="suppressHydrationWarning"&&p!=="autoFocus"&&(o.hasOwnProperty(p)?H!=null&&p==="onScroll"&&Ut("scroll",t):H!=null&&L(t,p,H,E))}switch(a){case"input":mt(t),Ke(t,l,!1);break;case"textarea":mt(t),me(t);break;case"option":l.value!=null&&t.setAttribute("value",""+be(l.value));break;case"select":t.multiple=!!l.multiple,p=l.value,p!=null?D(t,!!l.multiple,p,!1):l.defaultValue!=null&&D(t,!!l.multiple,l.defaultValue,!0);break;default:typeof f.onClick=="function"&&(t.onclick=fo)}switch(a){case"button":case"input":case"select":case"textarea":l=!!l.autoFocus;break e;case"img":l=!0;break e;default:l=!1}}l&&(i.flags|=4)}i.ref!==null&&(i.flags|=512,i.flags|=2097152)}return fn(i),null;case 6:if(t&&i.stateNode!=null)ep(t,i,t.memoizedProps,l);else{if(typeof l!="string"&&i.stateNode===null)throw Error(n(166));if(a=Pr(va.current),Pr(mi.current),xo(i)){if(l=i.stateNode,a=i.memoizedProps,l[pi]=i,(p=l.nodeValue!==a)&&(t=Un,t!==null))switch(t.tag){case 3:uo(l.nodeValue,a,(t.mode&1)!==0);break;case 5:t.memoizedProps.suppressHydrationWarning!==!0&&uo(l.nodeValue,a,(t.mode&1)!==0)}p&&(i.flags|=4)}else l=(a.nodeType===9?a:a.ownerDocument).createTextNode(l),l[pi]=i,i.stateNode=l}return fn(i),null;case 13:if(Ft(kt),l=i.memoizedState,t===null||t.memoizedState!==null&&t.memoizedState.dehydrated!==null){if(Ot&&Fn!==null&&(i.mode&1)!==0&&(i.flags&128)===0)ih(),fs(),i.flags|=98560,p=!1;else if(p=xo(i),l!==null&&l.dehydrated!==null){if(t===null){if(!p)throw Error(n(318));if(p=i.memoizedState,p=p!==null?p.dehydrated:null,!p)throw Error(n(317));p[pi]=i}else fs(),(i.flags&128)===0&&(i.memoizedState=null),i.flags|=4;fn(i),p=!1}else ti!==null&&(su(ti),ti=null),p=!0;if(!p)return i.flags&65536?i:null}return(i.flags&128)!==0?(i.lanes=a,i):(l=l!==null,l!==(t!==null&&t.memoizedState!==null)&&l&&(i.child.flags|=8192,(i.mode&1)!==0&&(t===null||(kt.current&1)!==0?Kt===0&&(Kt=3):lu())),i.updateQueue!==null&&(i.flags|=4),fn(i),null);case 4:return gs(),qc(t,i),t===null&&ua(i.stateNode.containerInfo),fn(i),null;case 10:return Mc(i.type._context),fn(i),null;case 17:return An(i.type)&&po(),fn(i),null;case 19:if(Ft(kt),p=i.memoizedState,p===null)return fn(i),null;if(l=(i.flags&128)!==0,E=p.rendering,E===null)if(l)Ma(p,!1);else{if(Kt!==0||t!==null&&(t.flags&128)!==0)for(t=i.child;t!==null;){if(E=To(t),E!==null){for(i.flags|=128,Ma(p,!1),l=E.updateQueue,l!==null&&(i.updateQueue=l,i.flags|=4),i.subtreeFlags=0,l=a,a=i.child;a!==null;)p=a,t=l,p.flags&=14680066,E=p.alternate,E===null?(p.childLanes=0,p.lanes=t,p.child=null,p.subtreeFlags=0,p.memoizedProps=null,p.memoizedState=null,p.updateQueue=null,p.dependencies=null,p.stateNode=null):(p.childLanes=E.childLanes,p.lanes=E.lanes,p.child=E.child,p.subtreeFlags=0,p.deletions=null,p.memoizedProps=E.memoizedProps,p.memoizedState=E.memoizedState,p.updateQueue=E.updateQueue,p.type=E.type,t=E.dependencies,p.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext}),a=a.sibling;return Dt(kt,kt.current&1|2),i.child}t=t.sibling}p.tail!==null&&Ee()>ys&&(i.flags|=128,l=!0,Ma(p,!1),i.lanes=4194304)}else{if(!l)if(t=To(E),t!==null){if(i.flags|=128,l=!0,a=t.updateQueue,a!==null&&(i.updateQueue=a,i.flags|=4),Ma(p,!0),p.tail===null&&p.tailMode==="hidden"&&!E.alternate&&!Ot)return fn(i),null}else 2*Ee()-p.renderingStartTime>ys&&a!==1073741824&&(i.flags|=128,l=!0,Ma(p,!1),i.lanes=4194304);p.isBackwards?(E.sibling=i.child,i.child=E):(a=p.last,a!==null?a.sibling=E:i.child=E,p.last=E)}return p.tail!==null?(i=p.tail,p.rendering=i,p.tail=i.sibling,p.renderingStartTime=Ee(),i.sibling=null,a=kt.current,Dt(kt,l?a&1|2:a&1),i):(fn(i),null);case 22:case 23:return ou(),l=i.memoizedState!==null,t!==null&&t.memoizedState!==null!==l&&(i.flags|=8192),l&&(i.mode&1)!==0?(On&1073741824)!==0&&(fn(i),i.subtreeFlags&6&&(i.flags|=8192)):fn(i),null;case 24:return null;case 25:return null}throw Error(n(156,i.tag))}function Mv(t,i){switch(gc(i),i.tag){case 1:return An(i.type)&&po(),t=i.flags,t&65536?(i.flags=t&-65537|128,i):null;case 3:return gs(),Ft(Tn),Ft(un),Rc(),t=i.flags,(t&65536)!==0&&(t&128)===0?(i.flags=t&-65537|128,i):null;case 5:return bc(i),null;case 13:if(Ft(kt),t=i.memoizedState,t!==null&&t.dehydrated!==null){if(i.alternate===null)throw Error(n(340));fs()}return t=i.flags,t&65536?(i.flags=t&-65537|128,i):null;case 19:return Ft(kt),null;case 4:return gs(),null;case 10:return Mc(i.type._context),null;case 22:case 23:return ou(),null;case 24:return null;default:return null}}var Io=!1,hn=!1,Ev=typeof WeakSet=="function"?WeakSet:Set,Fe=null;function _s(t,i){var a=t.ref;if(a!==null)if(typeof a=="function")try{a(null)}catch(l){Ht(t,i,l)}else a.current=null}function Yc(t,i,a){try{a()}catch(l){Ht(t,i,l)}}var tp=!1;function wv(t,i){if(oc=Ja,t=Df(),Jl(t)){if("selectionStart"in t)var a={start:t.selectionStart,end:t.selectionEnd};else e:{a=(a=t.ownerDocument)&&a.defaultView||window;var l=a.getSelection&&a.getSelection();if(l&&l.rangeCount!==0){a=l.anchorNode;var f=l.anchorOffset,p=l.focusNode;l=l.focusOffset;try{a.nodeType,p.nodeType}catch{a=null;break e}var E=0,F=-1,H=-1,ce=0,xe=0,Se=t,_e=null;t:for(;;){for(var Ie;Se!==a||f!==0&&Se.nodeType!==3||(F=E+f),Se!==p||l!==0&&Se.nodeType!==3||(H=E+l),Se.nodeType===3&&(E+=Se.nodeValue.length),(Ie=Se.firstChild)!==null;)_e=Se,Se=Ie;for(;;){if(Se===t)break t;if(_e===a&&++ce===f&&(F=E),_e===p&&++xe===l&&(H=E),(Ie=Se.nextSibling)!==null)break;Se=_e,_e=Se.parentNode}Se=Ie}a=F===-1||H===-1?null:{start:F,end:H}}else a=null}a=a||{start:0,end:0}}else a=null;for(lc={focusedElem:t,selectionRange:a},Ja=!1,Fe=i;Fe!==null;)if(i=Fe,t=i.child,(i.subtreeFlags&1028)!==0&&t!==null)t.return=i,Fe=t;else for(;Fe!==null;){i=Fe;try{var He=i.alternate;if((i.flags&1024)!==0)switch(i.tag){case 0:case 11:case 15:break;case 1:if(He!==null){var We=He.memoizedProps,Gt=He.memoizedState,ee=i.stateNode,X=ee.getSnapshotBeforeUpdate(i.elementType===i.type?We:ni(i.type,We),Gt);ee.__reactInternalSnapshotBeforeUpdate=X}break;case 3:var oe=i.stateNode.containerInfo;oe.nodeType===1?oe.textContent="":oe.nodeType===9&&oe.documentElement&&oe.removeChild(oe.documentElement);break;case 5:case 6:case 4:case 17:break;default:throw Error(n(163))}}catch(we){Ht(i,i.return,we)}if(t=i.sibling,t!==null){t.return=i.return,Fe=t;break}Fe=i.return}return He=tp,tp=!1,He}function Ea(t,i,a){var l=i.updateQueue;if(l=l!==null?l.lastEffect:null,l!==null){var f=l=l.next;do{if((f.tag&t)===t){var p=f.destroy;f.destroy=void 0,p!==void 0&&Yc(i,a,p)}f=f.next}while(f!==l)}}function Uo(t,i){if(i=i.updateQueue,i=i!==null?i.lastEffect:null,i!==null){var a=i=i.next;do{if((a.tag&t)===t){var l=a.create;a.destroy=l()}a=a.next}while(a!==i)}}function Kc(t){var i=t.ref;if(i!==null){var a=t.stateNode;switch(t.tag){case 5:t=a;break;default:t=a}typeof i=="function"?i(t):i.current=t}}function np(t){var i=t.alternate;i!==null&&(t.alternate=null,np(i)),t.child=null,t.deletions=null,t.sibling=null,t.tag===5&&(i=t.stateNode,i!==null&&(delete i[pi],delete i[fa],delete i[fc],delete i[av],delete i[ov])),t.stateNode=null,t.return=null,t.dependencies=null,t.memoizedProps=null,t.memoizedState=null,t.pendingProps=null,t.stateNode=null,t.updateQueue=null}function ip(t){return t.tag===5||t.tag===3||t.tag===4}function rp(t){e:for(;;){for(;t.sibling===null;){if(t.return===null||ip(t.return))return null;t=t.return}for(t.sibling.return=t.return,t=t.sibling;t.tag!==5&&t.tag!==6&&t.tag!==18;){if(t.flags&2||t.child===null||t.tag===4)continue e;t.child.return=t,t=t.child}if(!(t.flags&2))return t.stateNode}}function Zc(t,i,a){var l=t.tag;if(l===5||l===6)t=t.stateNode,i?a.nodeType===8?a.parentNode.insertBefore(t,i):a.insertBefore(t,i):(a.nodeType===8?(i=a.parentNode,i.insertBefore(t,a)):(i=a,i.appendChild(t)),a=a._reactRootContainer,a!=null||i.onclick!==null||(i.onclick=fo));else if(l!==4&&(t=t.child,t!==null))for(Zc(t,i,a),t=t.sibling;t!==null;)Zc(t,i,a),t=t.sibling}function Qc(t,i,a){var l=t.tag;if(l===5||l===6)t=t.stateNode,i?a.insertBefore(t,i):a.appendChild(t);else if(l!==4&&(t=t.child,t!==null))for(Qc(t,i,a),t=t.sibling;t!==null;)Qc(t,i,a),t=t.sibling}var sn=null,ii=!1;function sr(t,i,a){for(a=a.child;a!==null;)sp(t,i,a),a=a.sibling}function sp(t,i,a){if(gt&&typeof gt.onCommitFiberUnmount=="function")try{gt.onCommitFiberUnmount(At,a)}catch{}switch(a.tag){case 5:hn||_s(a,i);case 6:var l=sn,f=ii;sn=null,sr(t,i,a),sn=l,ii=f,sn!==null&&(ii?(t=sn,a=a.stateNode,t.nodeType===8?t.parentNode.removeChild(a):t.removeChild(a)):sn.removeChild(a.stateNode));break;case 18:sn!==null&&(ii?(t=sn,a=a.stateNode,t.nodeType===8?dc(t.parentNode,a):t.nodeType===1&&dc(t,a),ta(t)):dc(sn,a.stateNode));break;case 4:l=sn,f=ii,sn=a.stateNode.containerInfo,ii=!0,sr(t,i,a),sn=l,ii=f;break;case 0:case 11:case 14:case 15:if(!hn&&(l=a.updateQueue,l!==null&&(l=l.lastEffect,l!==null))){f=l=l.next;do{var p=f,E=p.destroy;p=p.tag,E!==void 0&&((p&2)!==0||(p&4)!==0)&&Yc(a,i,E),f=f.next}while(f!==l)}sr(t,i,a);break;case 1:if(!hn&&(_s(a,i),l=a.stateNode,typeof l.componentWillUnmount=="function"))try{l.props=a.memoizedProps,l.state=a.memoizedState,l.componentWillUnmount()}catch(F){Ht(a,i,F)}sr(t,i,a);break;case 21:sr(t,i,a);break;case 22:a.mode&1?(hn=(l=hn)||a.memoizedState!==null,sr(t,i,a),hn=l):sr(t,i,a);break;default:sr(t,i,a)}}function ap(t){var i=t.updateQueue;if(i!==null){t.updateQueue=null;var a=t.stateNode;a===null&&(a=t.stateNode=new Ev),i.forEach(function(l){var f=Dv.bind(null,t,l);a.has(l)||(a.add(l),l.then(f,f))})}}function ri(t,i){var a=i.deletions;if(a!==null)for(var l=0;l<a.length;l++){var f=a[l];try{var p=t,E=i,F=E;e:for(;F!==null;){switch(F.tag){case 5:sn=F.stateNode,ii=!1;break e;case 3:sn=F.stateNode.containerInfo,ii=!0;break e;case 4:sn=F.stateNode.containerInfo,ii=!0;break e}F=F.return}if(sn===null)throw Error(n(160));sp(p,E,f),sn=null,ii=!1;var H=f.alternate;H!==null&&(H.return=null),f.return=null}catch(ce){Ht(f,i,ce)}}if(i.subtreeFlags&12854)for(i=i.child;i!==null;)op(i,t),i=i.sibling}function op(t,i){var a=t.alternate,l=t.flags;switch(t.tag){case 0:case 11:case 14:case 15:if(ri(i,t),vi(t),l&4){try{Ea(3,t,t.return),Uo(3,t)}catch(We){Ht(t,t.return,We)}try{Ea(5,t,t.return)}catch(We){Ht(t,t.return,We)}}break;case 1:ri(i,t),vi(t),l&512&&a!==null&&_s(a,a.return);break;case 5:if(ri(i,t),vi(t),l&512&&a!==null&&_s(a,a.return),t.flags&32){var f=t.stateNode;try{dt(f,"")}catch(We){Ht(t,t.return,We)}}if(l&4&&(f=t.stateNode,f!=null)){var p=t.memoizedProps,E=a!==null?a.memoizedProps:p,F=t.type,H=t.updateQueue;if(t.updateQueue=null,H!==null)try{F==="input"&&p.type==="radio"&&p.name!=null&&ut(f,p),rt(F,E);var ce=rt(F,p);for(E=0;E<H.length;E+=2){var xe=H[E],Se=H[E+1];xe==="style"?et(f,Se):xe==="dangerouslySetInnerHTML"?Ue(f,Se):xe==="children"?dt(f,Se):L(f,xe,Se,ce)}switch(F){case"input":lt(f,p);break;case"textarea":le(f,p);break;case"select":var _e=f._wrapperState.wasMultiple;f._wrapperState.wasMultiple=!!p.multiple;var Ie=p.value;Ie!=null?D(f,!!p.multiple,Ie,!1):_e!==!!p.multiple&&(p.defaultValue!=null?D(f,!!p.multiple,p.defaultValue,!0):D(f,!!p.multiple,p.multiple?[]:"",!1))}f[fa]=p}catch(We){Ht(t,t.return,We)}}break;case 6:if(ri(i,t),vi(t),l&4){if(t.stateNode===null)throw Error(n(162));f=t.stateNode,p=t.memoizedProps;try{f.nodeValue=p}catch(We){Ht(t,t.return,We)}}break;case 3:if(ri(i,t),vi(t),l&4&&a!==null&&a.memoizedState.isDehydrated)try{ta(i.containerInfo)}catch(We){Ht(t,t.return,We)}break;case 4:ri(i,t),vi(t);break;case 13:ri(i,t),vi(t),f=t.child,f.flags&8192&&(p=f.memoizedState!==null,f.stateNode.isHidden=p,!p||f.alternate!==null&&f.alternate.memoizedState!==null||(tu=Ee())),l&4&&ap(t);break;case 22:if(xe=a!==null&&a.memoizedState!==null,t.mode&1?(hn=(ce=hn)||xe,ri(i,t),hn=ce):ri(i,t),vi(t),l&8192){if(ce=t.memoizedState!==null,(t.stateNode.isHidden=ce)&&!xe&&(t.mode&1)!==0)for(Fe=t,xe=t.child;xe!==null;){for(Se=Fe=xe;Fe!==null;){switch(_e=Fe,Ie=_e.child,_e.tag){case 0:case 11:case 14:case 15:Ea(4,_e,_e.return);break;case 1:_s(_e,_e.return);var He=_e.stateNode;if(typeof He.componentWillUnmount=="function"){l=_e,a=_e.return;try{i=l,He.props=i.memoizedProps,He.state=i.memoizedState,He.componentWillUnmount()}catch(We){Ht(l,a,We)}}break;case 5:_s(_e,_e.return);break;case 22:if(_e.memoizedState!==null){up(Se);continue}}Ie!==null?(Ie.return=_e,Fe=Ie):up(Se)}xe=xe.sibling}e:for(xe=null,Se=t;;){if(Se.tag===5){if(xe===null){xe=Se;try{f=Se.stateNode,ce?(p=f.style,typeof p.setProperty=="function"?p.setProperty("display","none","important"):p.display="none"):(F=Se.stateNode,H=Se.memoizedProps.style,E=H!=null&&H.hasOwnProperty("display")?H.display:null,F.style.display=Je("display",E))}catch(We){Ht(t,t.return,We)}}}else if(Se.tag===6){if(xe===null)try{Se.stateNode.nodeValue=ce?"":Se.memoizedProps}catch(We){Ht(t,t.return,We)}}else if((Se.tag!==22&&Se.tag!==23||Se.memoizedState===null||Se===t)&&Se.child!==null){Se.child.return=Se,Se=Se.child;continue}if(Se===t)break e;for(;Se.sibling===null;){if(Se.return===null||Se.return===t)break e;xe===Se&&(xe=null),Se=Se.return}xe===Se&&(xe=null),Se.sibling.return=Se.return,Se=Se.sibling}}break;case 19:ri(i,t),vi(t),l&4&&ap(t);break;case 21:break;default:ri(i,t),vi(t)}}function vi(t){var i=t.flags;if(i&2){try{e:{for(var a=t.return;a!==null;){if(ip(a)){var l=a;break e}a=a.return}throw Error(n(160))}switch(l.tag){case 5:var f=l.stateNode;l.flags&32&&(dt(f,""),l.flags&=-33);var p=rp(t);Qc(t,p,f);break;case 3:case 4:var E=l.stateNode.containerInfo,F=rp(t);Zc(t,F,E);break;default:throw Error(n(161))}}catch(H){Ht(t,t.return,H)}t.flags&=-3}i&4096&&(t.flags&=-4097)}function Tv(t,i,a){Fe=t,lp(t)}function lp(t,i,a){for(var l=(t.mode&1)!==0;Fe!==null;){var f=Fe,p=f.child;if(f.tag===22&&l){var E=f.memoizedState!==null||Io;if(!E){var F=f.alternate,H=F!==null&&F.memoizedState!==null||hn;F=Io;var ce=hn;if(Io=E,(hn=H)&&!ce)for(Fe=f;Fe!==null;)E=Fe,H=E.child,E.tag===22&&E.memoizedState!==null?dp(f):H!==null?(H.return=E,Fe=H):dp(f);for(;p!==null;)Fe=p,lp(p),p=p.sibling;Fe=f,Io=F,hn=ce}cp(t)}else(f.subtreeFlags&8772)!==0&&p!==null?(p.return=f,Fe=p):cp(t)}}function cp(t){for(;Fe!==null;){var i=Fe;if((i.flags&8772)!==0){var a=i.alternate;try{if((i.flags&8772)!==0)switch(i.tag){case 0:case 11:case 15:hn||Uo(5,i);break;case 1:var l=i.stateNode;if(i.flags&4&&!hn)if(a===null)l.componentDidMount();else{var f=i.elementType===i.type?a.memoizedProps:ni(i.type,a.memoizedProps);l.componentDidUpdate(f,a.memoizedState,l.__reactInternalSnapshotBeforeUpdate)}var p=i.updateQueue;p!==null&&uh(i,p,l);break;case 3:var E=i.updateQueue;if(E!==null){if(a=null,i.child!==null)switch(i.child.tag){case 5:a=i.child.stateNode;break;case 1:a=i.child.stateNode}uh(i,E,a)}break;case 5:var F=i.stateNode;if(a===null&&i.flags&4){a=F;var H=i.memoizedProps;switch(i.type){case"button":case"input":case"select":case"textarea":H.autoFocus&&a.focus();break;case"img":H.src&&(a.src=H.src)}}break;case 6:break;case 4:break;case 12:break;case 13:if(i.memoizedState===null){var ce=i.alternate;if(ce!==null){var xe=ce.memoizedState;if(xe!==null){var Se=xe.dehydrated;Se!==null&&ta(Se)}}}break;case 19:case 17:case 21:case 22:case 23:case 25:break;default:throw Error(n(163))}hn||i.flags&512&&Kc(i)}catch(_e){Ht(i,i.return,_e)}}if(i===t){Fe=null;break}if(a=i.sibling,a!==null){a.return=i.return,Fe=a;break}Fe=i.return}}function up(t){for(;Fe!==null;){var i=Fe;if(i===t){Fe=null;break}var a=i.sibling;if(a!==null){a.return=i.return,Fe=a;break}Fe=i.return}}function dp(t){for(;Fe!==null;){var i=Fe;try{switch(i.tag){case 0:case 11:case 15:var a=i.return;try{Uo(4,i)}catch(H){Ht(i,a,H)}break;case 1:var l=i.stateNode;if(typeof l.componentDidMount=="function"){var f=i.return;try{l.componentDidMount()}catch(H){Ht(i,f,H)}}var p=i.return;try{Kc(i)}catch(H){Ht(i,p,H)}break;case 5:var E=i.return;try{Kc(i)}catch(H){Ht(i,E,H)}}}catch(H){Ht(i,i.return,H)}if(i===t){Fe=null;break}var F=i.sibling;if(F!==null){F.return=i.return,Fe=F;break}Fe=i.return}}var Av=Math.ceil,Fo=b.ReactCurrentDispatcher,Jc=b.ReactCurrentOwner,$n=b.ReactCurrentBatchConfig,St=0,en=null,Wt=null,an=0,On=0,xs=er(0),Kt=0,wa=null,Lr=0,Oo=0,eu=0,Ta=null,Cn=null,tu=0,ys=1/0,Li=null,ko=!1,nu=null,ar=null,zo=!1,or=null,Bo=0,Aa=0,iu=null,Ho=-1,Vo=0;function yn(){return(St&6)!==0?Ee():Ho!==-1?Ho:Ho=Ee()}function lr(t){return(t.mode&1)===0?1:(St&2)!==0&&an!==0?an&-an:cv.transition!==null?(Vo===0&&(Vo=_n()),Vo):(t=Rt,t!==0||(t=window.event,t=t===void 0?16:hf(t.type)),t)}function si(t,i,a,l){if(50<Aa)throw Aa=0,iu=null,Error(n(185));wn(t,a,l),((St&2)===0||t!==en)&&(t===en&&((St&2)===0&&(Oo|=a),Kt===4&&cr(t,an)),Rn(t,l),a===1&&St===0&&(i.mode&1)===0&&(ys=Ee()+500,go&&nr()))}function Rn(t,i){var a=t.callbackNode;Hn(t,i);var l=hi(t,t===en?an:0);if(l===0)a!==null&&de(a),t.callbackNode=null,t.callbackPriority=0;else if(i=l&-l,t.callbackPriority!==i){if(a!=null&&de(a),i===1)t.tag===0?lv(hp.bind(null,t)):Qf(hp.bind(null,t)),rv(function(){(St&6)===0&&nr()}),a=null;else{switch(sf(l)){case 1:a=Ge;break;case 4:a=tt;break;case 16:a=it;break;case 536870912:a=vt;break;default:a=it}a=Sp(a,fp.bind(null,t))}t.callbackPriority=i,t.callbackNode=a}}function fp(t,i){if(Ho=-1,Vo=0,(St&6)!==0)throw Error(n(327));var a=t.callbackNode;if(Ss()&&t.callbackNode!==a)return null;var l=hi(t,t===en?an:0);if(l===0)return null;if((l&30)!==0||(l&t.expiredLanes)!==0||i)i=Go(t,l);else{i=l;var f=St;St|=2;var p=mp();(en!==t||an!==i)&&(Li=null,ys=Ee()+500,Ir(t,i));do try{Rv();break}catch(F){pp(t,F)}while(!0);Sc(),Fo.current=p,St=f,Wt!==null?i=0:(en=null,an=0,i=Kt)}if(i!==0){if(i===2&&(f=wi(t),f!==0&&(l=f,i=ru(t,f))),i===1)throw a=wa,Ir(t,0),cr(t,l),Rn(t,Ee()),a;if(i===6)cr(t,l);else{if(f=t.current.alternate,(l&30)===0&&!bv(f)&&(i=Go(t,l),i===2&&(p=wi(t),p!==0&&(l=p,i=ru(t,p))),i===1))throw a=wa,Ir(t,0),cr(t,l),Rn(t,Ee()),a;switch(t.finishedWork=f,t.finishedLanes=l,i){case 0:case 1:throw Error(n(345));case 2:Ur(t,Cn,Li);break;case 3:if(cr(t,l),(l&130023424)===l&&(i=tu+500-Ee(),10<i)){if(hi(t,0)!==0)break;if(f=t.suspendedLanes,(f&l)!==l){yn(),t.pingedLanes|=t.suspendedLanes&f;break}t.timeoutHandle=uc(Ur.bind(null,t,Cn,Li),i);break}Ur(t,Cn,Li);break;case 4:if(cr(t,l),(l&4194240)===l)break;for(i=t.eventTimes,f=-1;0<l;){var E=31-at(l);p=1<<E,E=i[E],E>f&&(f=E),l&=~p}if(l=f,l=Ee()-l,l=(120>l?120:480>l?480:1080>l?1080:1920>l?1920:3e3>l?3e3:4320>l?4320:1960*Av(l/1960))-l,10<l){t.timeoutHandle=uc(Ur.bind(null,t,Cn,Li),l);break}Ur(t,Cn,Li);break;case 5:Ur(t,Cn,Li);break;default:throw Error(n(329))}}}return Rn(t,Ee()),t.callbackNode===a?fp.bind(null,t):null}function ru(t,i){var a=Ta;return t.current.memoizedState.isDehydrated&&(Ir(t,i).flags|=256),t=Go(t,i),t!==2&&(i=Cn,Cn=a,i!==null&&su(i)),t}function su(t){Cn===null?Cn=t:Cn.push.apply(Cn,t)}function bv(t){for(var i=t;;){if(i.flags&16384){var a=i.updateQueue;if(a!==null&&(a=a.stores,a!==null))for(var l=0;l<a.length;l++){var f=a[l],p=f.getSnapshot;f=f.value;try{if(!ei(p(),f))return!1}catch{return!1}}}if(a=i.child,i.subtreeFlags&16384&&a!==null)a.return=i,i=a;else{if(i===t)break;for(;i.sibling===null;){if(i.return===null||i.return===t)return!0;i=i.return}i.sibling.return=i.return,i=i.sibling}}return!0}function cr(t,i){for(i&=~eu,i&=~Oo,t.suspendedLanes|=i,t.pingedLanes&=~i,t=t.expirationTimes;0<i;){var a=31-at(i),l=1<<a;t[a]=-1,i&=~l}}function hp(t){if((St&6)!==0)throw Error(n(327));Ss();var i=hi(t,0);if((i&1)===0)return Rn(t,Ee()),null;var a=Go(t,i);if(t.tag!==0&&a===2){var l=wi(t);l!==0&&(i=l,a=ru(t,l))}if(a===1)throw a=wa,Ir(t,0),cr(t,i),Rn(t,Ee()),a;if(a===6)throw Error(n(345));return t.finishedWork=t.current.alternate,t.finishedLanes=i,Ur(t,Cn,Li),Rn(t,Ee()),null}function au(t,i){var a=St;St|=1;try{return t(i)}finally{St=a,St===0&&(ys=Ee()+500,go&&nr())}}function Dr(t){or!==null&&or.tag===0&&(St&6)===0&&Ss();var i=St;St|=1;var a=$n.transition,l=Rt;try{if($n.transition=null,Rt=1,t)return t()}finally{Rt=l,$n.transition=a,St=i,(St&6)===0&&nr()}}function ou(){On=xs.current,Ft(xs)}function Ir(t,i){t.finishedWork=null,t.finishedLanes=0;var a=t.timeoutHandle;if(a!==-1&&(t.timeoutHandle=-1,iv(a)),Wt!==null)for(a=Wt.return;a!==null;){var l=a;switch(gc(l),l.tag){case 1:l=l.type.childContextTypes,l!=null&&po();break;case 3:gs(),Ft(Tn),Ft(un),Rc();break;case 5:bc(l);break;case 4:gs();break;case 13:Ft(kt);break;case 19:Ft(kt);break;case 10:Mc(l.type._context);break;case 22:case 23:ou()}a=a.return}if(en=t,Wt=t=ur(t.current,null),an=On=i,Kt=0,wa=null,eu=Oo=Lr=0,Cn=Ta=null,Rr!==null){for(i=0;i<Rr.length;i++)if(a=Rr[i],l=a.interleaved,l!==null){a.interleaved=null;var f=l.next,p=a.pending;if(p!==null){var E=p.next;p.next=f,l.next=E}a.pending=l}Rr=null}return t}function pp(t,i){do{var a=Wt;try{if(Sc(),Ao.current=Po,bo){for(var l=zt.memoizedState;l!==null;){var f=l.queue;f!==null&&(f.pending=null),l=l.next}bo=!1}if(Nr=0,Jt=Yt=zt=null,_a=!1,xa=0,Jc.current=null,a===null||a.return===null){Kt=1,wa=i,Wt=null;break}e:{var p=t,E=a.return,F=a,H=i;if(i=an,F.flags|=32768,H!==null&&typeof H=="object"&&typeof H.then=="function"){var ce=H,xe=F,Se=xe.tag;if((xe.mode&1)===0&&(Se===0||Se===11||Se===15)){var _e=xe.alternate;_e?(xe.updateQueue=_e.updateQueue,xe.memoizedState=_e.memoizedState,xe.lanes=_e.lanes):(xe.updateQueue=null,xe.memoizedState=null)}var Ie=zh(E);if(Ie!==null){Ie.flags&=-257,Bh(Ie,E,F,p,i),Ie.mode&1&&kh(p,ce,i),i=Ie,H=ce;var He=i.updateQueue;if(He===null){var We=new Set;We.add(H),i.updateQueue=We}else He.add(H);break e}else{if((i&1)===0){kh(p,ce,i),lu();break e}H=Error(n(426))}}else if(Ot&&F.mode&1){var Gt=zh(E);if(Gt!==null){(Gt.flags&65536)===0&&(Gt.flags|=256),Bh(Gt,E,F,p,i),xc(vs(H,F));break e}}p=H=vs(H,F),Kt!==4&&(Kt=2),Ta===null?Ta=[p]:Ta.push(p),p=E;do{switch(p.tag){case 3:p.flags|=65536,i&=-i,p.lanes|=i;var ee=Fh(p,H,i);ch(p,ee);break e;case 1:F=H;var X=p.type,oe=p.stateNode;if((p.flags&128)===0&&(typeof X.getDerivedStateFromError=="function"||oe!==null&&typeof oe.componentDidCatch=="function"&&(ar===null||!ar.has(oe)))){p.flags|=65536,i&=-i,p.lanes|=i;var we=Oh(p,F,i);ch(p,we);break e}}p=p.return}while(p!==null)}vp(a)}catch($e){i=$e,Wt===a&&a!==null&&(Wt=a=a.return);continue}break}while(!0)}function mp(){var t=Fo.current;return Fo.current=Po,t===null?Po:t}function lu(){(Kt===0||Kt===3||Kt===2)&&(Kt=4),en===null||(Lr&268435455)===0&&(Oo&268435455)===0||cr(en,an)}function Go(t,i){var a=St;St|=2;var l=mp();(en!==t||an!==i)&&(Li=null,Ir(t,i));do try{Cv();break}catch(f){pp(t,f)}while(!0);if(Sc(),St=a,Fo.current=l,Wt!==null)throw Error(n(261));return en=null,an=0,Kt}function Cv(){for(;Wt!==null;)gp(Wt)}function Rv(){for(;Wt!==null&&!Z();)gp(Wt)}function gp(t){var i=yp(t.alternate,t,On);t.memoizedProps=t.pendingProps,i===null?vp(t):Wt=i,Jc.current=null}function vp(t){var i=t;do{var a=i.alternate;if(t=i.return,(i.flags&32768)===0){if(a=Sv(a,i,On),a!==null){Wt=a;return}}else{if(a=Mv(a,i),a!==null){a.flags&=32767,Wt=a;return}if(t!==null)t.flags|=32768,t.subtreeFlags=0,t.deletions=null;else{Kt=6,Wt=null;return}}if(i=i.sibling,i!==null){Wt=i;return}Wt=i=t}while(i!==null);Kt===0&&(Kt=5)}function Ur(t,i,a){var l=Rt,f=$n.transition;try{$n.transition=null,Rt=1,Pv(t,i,a,l)}finally{$n.transition=f,Rt=l}return null}function Pv(t,i,a,l){do Ss();while(or!==null);if((St&6)!==0)throw Error(n(327));a=t.finishedWork;var f=t.finishedLanes;if(a===null)return null;if(t.finishedWork=null,t.finishedLanes=0,a===t.current)throw Error(n(177));t.callbackNode=null,t.callbackPriority=0;var p=a.lanes|a.childLanes;if(Ka(t,p),t===en&&(Wt=en=null,an=0),(a.subtreeFlags&2064)===0&&(a.flags&2064)===0||zo||(zo=!0,Sp(it,function(){return Ss(),null})),p=(a.flags&15990)!==0,(a.subtreeFlags&15990)!==0||p){p=$n.transition,$n.transition=null;var E=Rt;Rt=1;var F=St;St|=4,Jc.current=null,wv(t,a),op(a,t),Kg(lc),Ja=!!oc,lc=oc=null,t.current=a,Tv(a),Ae(),St=F,Rt=E,$n.transition=p}else t.current=a;if(zo&&(zo=!1,or=t,Bo=f),p=t.pendingLanes,p===0&&(ar=null),ln(a.stateNode),Rn(t,Ee()),i!==null)for(l=t.onRecoverableError,a=0;a<i.length;a++)f=i[a],l(f.value,{componentStack:f.stack,digest:f.digest});if(ko)throw ko=!1,t=nu,nu=null,t;return(Bo&1)!==0&&t.tag!==0&&Ss(),p=t.pendingLanes,(p&1)!==0?t===iu?Aa++:(Aa=0,iu=t):Aa=0,nr(),null}function Ss(){if(or!==null){var t=sf(Bo),i=$n.transition,a=Rt;try{if($n.transition=null,Rt=16>t?16:t,or===null)var l=!1;else{if(t=or,or=null,Bo=0,(St&6)!==0)throw Error(n(331));var f=St;for(St|=4,Fe=t.current;Fe!==null;){var p=Fe,E=p.child;if((Fe.flags&16)!==0){var F=p.deletions;if(F!==null){for(var H=0;H<F.length;H++){var ce=F[H];for(Fe=ce;Fe!==null;){var xe=Fe;switch(xe.tag){case 0:case 11:case 15:Ea(8,xe,p)}var Se=xe.child;if(Se!==null)Se.return=xe,Fe=Se;else for(;Fe!==null;){xe=Fe;var _e=xe.sibling,Ie=xe.return;if(np(xe),xe===ce){Fe=null;break}if(_e!==null){_e.return=Ie,Fe=_e;break}Fe=Ie}}}var He=p.alternate;if(He!==null){var We=He.child;if(We!==null){He.child=null;do{var Gt=We.sibling;We.sibling=null,We=Gt}while(We!==null)}}Fe=p}}if((p.subtreeFlags&2064)!==0&&E!==null)E.return=p,Fe=E;else e:for(;Fe!==null;){if(p=Fe,(p.flags&2048)!==0)switch(p.tag){case 0:case 11:case 15:Ea(9,p,p.return)}var ee=p.sibling;if(ee!==null){ee.return=p.return,Fe=ee;break e}Fe=p.return}}var X=t.current;for(Fe=X;Fe!==null;){E=Fe;var oe=E.child;if((E.subtreeFlags&2064)!==0&&oe!==null)oe.return=E,Fe=oe;else e:for(E=X;Fe!==null;){if(F=Fe,(F.flags&2048)!==0)try{switch(F.tag){case 0:case 11:case 15:Uo(9,F)}}catch($e){Ht(F,F.return,$e)}if(F===E){Fe=null;break e}var we=F.sibling;if(we!==null){we.return=F.return,Fe=we;break e}Fe=F.return}}if(St=f,nr(),gt&&typeof gt.onPostCommitFiberRoot=="function")try{gt.onPostCommitFiberRoot(At,t)}catch{}l=!0}return l}finally{Rt=a,$n.transition=i}}return!1}function _p(t,i,a){i=vs(a,i),i=Fh(t,i,1),t=rr(t,i,1),i=yn(),t!==null&&(wn(t,1,i),Rn(t,i))}function Ht(t,i,a){if(t.tag===3)_p(t,t,a);else for(;i!==null;){if(i.tag===3){_p(i,t,a);break}else if(i.tag===1){var l=i.stateNode;if(typeof i.type.getDerivedStateFromError=="function"||typeof l.componentDidCatch=="function"&&(ar===null||!ar.has(l))){t=vs(a,t),t=Oh(i,t,1),i=rr(i,t,1),t=yn(),i!==null&&(wn(i,1,t),Rn(i,t));break}}i=i.return}}function Nv(t,i,a){var l=t.pingCache;l!==null&&l.delete(i),i=yn(),t.pingedLanes|=t.suspendedLanes&a,en===t&&(an&a)===a&&(Kt===4||Kt===3&&(an&130023424)===an&&500>Ee()-tu?Ir(t,0):eu|=a),Rn(t,i)}function xp(t,i){i===0&&((t.mode&1)===0?i=1:(i=Jn,Jn<<=1,(Jn&130023424)===0&&(Jn=4194304)));var a=yn();t=Ri(t,i),t!==null&&(wn(t,i,a),Rn(t,a))}function Lv(t){var i=t.memoizedState,a=0;i!==null&&(a=i.retryLane),xp(t,a)}function Dv(t,i){var a=0;switch(t.tag){case 13:var l=t.stateNode,f=t.memoizedState;f!==null&&(a=f.retryLane);break;case 19:l=t.stateNode;break;default:throw Error(n(314))}l!==null&&l.delete(i),xp(t,a)}var yp;yp=function(t,i,a){if(t!==null)if(t.memoizedProps!==i.pendingProps||Tn.current)bn=!0;else{if((t.lanes&a)===0&&(i.flags&128)===0)return bn=!1,yv(t,i,a);bn=(t.flags&131072)!==0}else bn=!1,Ot&&(i.flags&1048576)!==0&&Jf(i,_o,i.index);switch(i.lanes=0,i.tag){case 2:var l=i.type;Do(t,i),t=i.pendingProps;var f=cs(i,un.current);ms(i,a),f=Lc(null,i,l,t,f,a);var p=Dc();return i.flags|=1,typeof f=="object"&&f!==null&&typeof f.render=="function"&&f.$$typeof===void 0?(i.tag=1,i.memoizedState=null,i.updateQueue=null,An(l)?(p=!0,mo(i)):p=!1,i.memoizedState=f.state!==null&&f.state!==void 0?f.state:null,Tc(i),f.updater=No,i.stateNode=f,f._reactInternals=i,zc(i,l,t,a),i=Gc(null,i,l,!0,p,a)):(i.tag=0,Ot&&p&&mc(i),xn(null,i,f,a),i=i.child),i;case 16:l=i.elementType;e:{switch(Do(t,i),t=i.pendingProps,f=l._init,l=f(l._payload),i.type=l,f=i.tag=Uv(l),t=ni(l,t),f){case 0:i=Vc(null,i,l,t,a);break e;case 1:i=Xh(null,i,l,t,a);break e;case 11:i=Hh(null,i,l,t,a);break e;case 14:i=Vh(null,i,l,ni(l.type,t),a);break e}throw Error(n(306,l,""))}return i;case 0:return l=i.type,f=i.pendingProps,f=i.elementType===l?f:ni(l,f),Vc(t,i,l,f,a);case 1:return l=i.type,f=i.pendingProps,f=i.elementType===l?f:ni(l,f),Xh(t,i,l,f,a);case 3:e:{if($h(i),t===null)throw Error(n(387));l=i.pendingProps,p=i.memoizedState,f=p.element,lh(t,i),wo(i,l,null,a);var E=i.memoizedState;if(l=E.element,p.isDehydrated)if(p={element:l,isDehydrated:!1,cache:E.cache,pendingSuspenseBoundaries:E.pendingSuspenseBoundaries,transitions:E.transitions},i.updateQueue.baseState=p,i.memoizedState=p,i.flags&256){f=vs(Error(n(423)),i),i=qh(t,i,l,a,f);break e}else if(l!==f){f=vs(Error(n(424)),i),i=qh(t,i,l,a,f);break e}else for(Fn=Ji(i.stateNode.containerInfo.firstChild),Un=i,Ot=!0,ti=null,a=ah(i,null,l,a),i.child=a;a;)a.flags=a.flags&-3|4096,a=a.sibling;else{if(fs(),l===f){i=Ni(t,i,a);break e}xn(t,i,l,a)}i=i.child}return i;case 5:return dh(i),t===null&&_c(i),l=i.type,f=i.pendingProps,p=t!==null?t.memoizedProps:null,E=f.children,cc(l,f)?E=null:p!==null&&cc(l,p)&&(i.flags|=32),jh(t,i),xn(t,i,E,a),i.child;case 6:return t===null&&_c(i),null;case 13:return Yh(t,i,a);case 4:return Ac(i,i.stateNode.containerInfo),l=i.pendingProps,t===null?i.child=hs(i,null,l,a):xn(t,i,l,a),i.child;case 11:return l=i.type,f=i.pendingProps,f=i.elementType===l?f:ni(l,f),Hh(t,i,l,f,a);case 7:return xn(t,i,i.pendingProps,a),i.child;case 8:return xn(t,i,i.pendingProps.children,a),i.child;case 12:return xn(t,i,i.pendingProps.children,a),i.child;case 10:e:{if(l=i.type._context,f=i.pendingProps,p=i.memoizedProps,E=f.value,Dt(So,l._currentValue),l._currentValue=E,p!==null)if(ei(p.value,E)){if(p.children===f.children&&!Tn.current){i=Ni(t,i,a);break e}}else for(p=i.child,p!==null&&(p.return=i);p!==null;){var F=p.dependencies;if(F!==null){E=p.child;for(var H=F.firstContext;H!==null;){if(H.context===l){if(p.tag===1){H=Pi(-1,a&-a),H.tag=2;var ce=p.updateQueue;if(ce!==null){ce=ce.shared;var xe=ce.pending;xe===null?H.next=H:(H.next=xe.next,xe.next=H),ce.pending=H}}p.lanes|=a,H=p.alternate,H!==null&&(H.lanes|=a),Ec(p.return,a,i),F.lanes|=a;break}H=H.next}}else if(p.tag===10)E=p.type===i.type?null:p.child;else if(p.tag===18){if(E=p.return,E===null)throw Error(n(341));E.lanes|=a,F=E.alternate,F!==null&&(F.lanes|=a),Ec(E,a,i),E=p.sibling}else E=p.child;if(E!==null)E.return=p;else for(E=p;E!==null;){if(E===i){E=null;break}if(p=E.sibling,p!==null){p.return=E.return,E=p;break}E=E.return}p=E}xn(t,i,f.children,a),i=i.child}return i;case 9:return f=i.type,l=i.pendingProps.children,ms(i,a),f=jn(f),l=l(f),i.flags|=1,xn(t,i,l,a),i.child;case 14:return l=i.type,f=ni(l,i.pendingProps),f=ni(l.type,f),Vh(t,i,l,f,a);case 15:return Gh(t,i,i.type,i.pendingProps,a);case 17:return l=i.type,f=i.pendingProps,f=i.elementType===l?f:ni(l,f),Do(t,i),i.tag=1,An(l)?(t=!0,mo(i)):t=!1,ms(i,a),Ih(i,l,f),zc(i,l,f,a),Gc(null,i,l,!0,t,a);case 19:return Zh(t,i,a);case 22:return Wh(t,i,a)}throw Error(n(156,i.tag))};function Sp(t,i){return ue(t,i)}function Iv(t,i,a,l){this.tag=t,this.key=a,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.ref=null,this.pendingProps=i,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=l,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function qn(t,i,a,l){return new Iv(t,i,a,l)}function cu(t){return t=t.prototype,!(!t||!t.isReactComponent)}function Uv(t){if(typeof t=="function")return cu(t)?1:0;if(t!=null){if(t=t.$$typeof,t===V)return 11;if(t===ae)return 14}return 2}function ur(t,i){var a=t.alternate;return a===null?(a=qn(t.tag,i,t.key,t.mode),a.elementType=t.elementType,a.type=t.type,a.stateNode=t.stateNode,a.alternate=t,t.alternate=a):(a.pendingProps=i,a.type=t.type,a.flags=0,a.subtreeFlags=0,a.deletions=null),a.flags=t.flags&14680064,a.childLanes=t.childLanes,a.lanes=t.lanes,a.child=t.child,a.memoizedProps=t.memoizedProps,a.memoizedState=t.memoizedState,a.updateQueue=t.updateQueue,i=t.dependencies,a.dependencies=i===null?null:{lanes:i.lanes,firstContext:i.firstContext},a.sibling=t.sibling,a.index=t.index,a.ref=t.ref,a}function Wo(t,i,a,l,f,p){var E=2;if(l=t,typeof t=="function")cu(t)&&(E=1);else if(typeof t=="string")E=5;else e:switch(t){case U:return Fr(a.children,f,p,i);case z:E=8,f|=8;break;case P:return t=qn(12,a,i,f|2),t.elementType=P,t.lanes=p,t;case $:return t=qn(13,a,i,f),t.elementType=$,t.lanes=p,t;case se:return t=qn(19,a,i,f),t.elementType=se,t.lanes=p,t;case J:return jo(a,f,p,i);default:if(typeof t=="object"&&t!==null)switch(t.$$typeof){case A:E=10;break e;case B:E=9;break e;case V:E=11;break e;case ae:E=14;break e;case te:E=16,l=null;break e}throw Error(n(130,t==null?t:typeof t,""))}return i=qn(E,a,i,f),i.elementType=t,i.type=l,i.lanes=p,i}function Fr(t,i,a,l){return t=qn(7,t,l,i),t.lanes=a,t}function jo(t,i,a,l){return t=qn(22,t,l,i),t.elementType=J,t.lanes=a,t.stateNode={isHidden:!1},t}function uu(t,i,a){return t=qn(6,t,null,i),t.lanes=a,t}function du(t,i,a){return i=qn(4,t.children!==null?t.children:[],t.key,i),i.lanes=a,i.stateNode={containerInfo:t.containerInfo,pendingChildren:null,implementation:t.implementation},i}function Fv(t,i,a,l,f){this.tag=i,this.containerInfo=t,this.finishedWork=this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.pendingContext=this.context=null,this.callbackPriority=0,this.eventTimes=Vn(0),this.expirationTimes=Vn(-1),this.entangledLanes=this.finishedLanes=this.mutableReadLanes=this.expiredLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=Vn(0),this.identifierPrefix=l,this.onRecoverableError=f,this.mutableSourceEagerHydrationData=null}function fu(t,i,a,l,f,p,E,F,H){return t=new Fv(t,i,a,F,H),i===1?(i=1,p===!0&&(i|=8)):i=0,p=qn(3,null,null,i),t.current=p,p.stateNode=t,p.memoizedState={element:l,isDehydrated:a,cache:null,transitions:null,pendingSuspenseBoundaries:null},Tc(p),t}function Ov(t,i,a){var l=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:O,key:l==null?null:""+l,children:t,containerInfo:i,implementation:a}}function Mp(t){if(!t)return tr;t=t._reactInternals;e:{if(fi(t)!==t||t.tag!==1)throw Error(n(170));var i=t;do{switch(i.tag){case 3:i=i.stateNode.context;break e;case 1:if(An(i.type)){i=i.stateNode.__reactInternalMemoizedMergedChildContext;break e}}i=i.return}while(i!==null);throw Error(n(171))}if(t.tag===1){var a=t.type;if(An(a))return Kf(t,a,i)}return i}function Ep(t,i,a,l,f,p,E,F,H){return t=fu(a,l,!0,t,f,p,E,F,H),t.context=Mp(null),a=t.current,l=yn(),f=lr(a),p=Pi(l,f),p.callback=i??null,rr(a,p,f),t.current.lanes=f,wn(t,f,l),Rn(t,l),t}function Xo(t,i,a,l){var f=i.current,p=yn(),E=lr(f);return a=Mp(a),i.context===null?i.context=a:i.pendingContext=a,i=Pi(p,E),i.payload={element:t},l=l===void 0?null:l,l!==null&&(i.callback=l),t=rr(f,i,E),t!==null&&(si(t,f,E,p),Eo(t,f,E)),E}function $o(t){if(t=t.current,!t.child)return null;switch(t.child.tag){case 5:return t.child.stateNode;default:return t.child.stateNode}}function wp(t,i){if(t=t.memoizedState,t!==null&&t.dehydrated!==null){var a=t.retryLane;t.retryLane=a!==0&&a<i?a:i}}function hu(t,i){wp(t,i),(t=t.alternate)&&wp(t,i)}function kv(){return null}var Tp=typeof reportError=="function"?reportError:function(t){console.error(t)};function pu(t){this._internalRoot=t}qo.prototype.render=pu.prototype.render=function(t){var i=this._internalRoot;if(i===null)throw Error(n(409));Xo(t,i,null,null)},qo.prototype.unmount=pu.prototype.unmount=function(){var t=this._internalRoot;if(t!==null){this._internalRoot=null;var i=t.containerInfo;Dr(function(){Xo(null,t,null,null)}),i[Ti]=null}};function qo(t){this._internalRoot=t}qo.prototype.unstable_scheduleHydration=function(t){if(t){var i=lf();t={blockedOn:null,target:t,priority:i};for(var a=0;a<Ki.length&&i!==0&&i<Ki[a].priority;a++);Ki.splice(a,0,t),a===0&&df(t)}};function mu(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11)}function Yo(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11&&(t.nodeType!==8||t.nodeValue!==" react-mount-point-unstable "))}function Ap(){}function zv(t,i,a,l,f){if(f){if(typeof l=="function"){var p=l;l=function(){var ce=$o(E);p.call(ce)}}var E=Ep(i,l,t,0,null,!1,!1,"",Ap);return t._reactRootContainer=E,t[Ti]=E.current,ua(t.nodeType===8?t.parentNode:t),Dr(),E}for(;f=t.lastChild;)t.removeChild(f);if(typeof l=="function"){var F=l;l=function(){var ce=$o(H);F.call(ce)}}var H=fu(t,0,!1,null,null,!1,!1,"",Ap);return t._reactRootContainer=H,t[Ti]=H.current,ua(t.nodeType===8?t.parentNode:t),Dr(function(){Xo(i,H,a,l)}),H}function Ko(t,i,a,l,f){var p=a._reactRootContainer;if(p){var E=p;if(typeof f=="function"){var F=f;f=function(){var H=$o(E);F.call(H)}}Xo(i,E,t,f)}else E=zv(a,i,t,f,l);return $o(E)}af=function(t){switch(t.tag){case 3:var i=t.stateNode;if(i.current.memoizedState.isDehydrated){var a=qt(i.pendingLanes);a!==0&&(zl(i,a|1),Rn(i,Ee()),(St&6)===0&&(ys=Ee()+500,nr()))}break;case 13:Dr(function(){var l=Ri(t,1);if(l!==null){var f=yn();si(l,t,1,f)}}),hu(t,1)}},Bl=function(t){if(t.tag===13){var i=Ri(t,134217728);if(i!==null){var a=yn();si(i,t,134217728,a)}hu(t,134217728)}},of=function(t){if(t.tag===13){var i=lr(t),a=Ri(t,i);if(a!==null){var l=yn();si(a,t,i,l)}hu(t,i)}},lf=function(){return Rt},cf=function(t,i){var a=Rt;try{return Rt=t,i()}finally{Rt=a}},Pe=function(t,i,a){switch(i){case"input":if(lt(t,a),i=a.name,a.type==="radio"&&i!=null){for(a=t;a.parentNode;)a=a.parentNode;for(a=a.querySelectorAll("input[name="+JSON.stringify(""+i)+'][type="radio"]'),i=0;i<a.length;i++){var l=a[i];if(l!==t&&l.form===t.form){var f=ho(l);if(!f)throw Error(n(90));ft(l),lt(l,f)}}}break;case"textarea":le(t,a);break;case"select":i=a.value,i!=null&&D(t,!!a.multiple,i,!1)}},It=au,$t=Dr;var Bv={usingClientEntryPoint:!1,Events:[ha,os,ho,Le,st,au]},ba={findFiberByHostInstance:Tr,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"},Hv={bundleType:ba.bundleType,version:ba.version,rendererPackageName:ba.rendererPackageName,rendererConfig:ba.rendererConfig,overrideHookState:null,overrideHookStateDeletePath:null,overrideHookStateRenamePath:null,overrideProps:null,overridePropsDeletePath:null,overridePropsRenamePath:null,setErrorHandler:null,setSuspenseHandler:null,scheduleUpdate:null,currentDispatcherRef:b.ReactCurrentDispatcher,findHostInstanceByFiber:function(t){return t=R(t),t===null?null:t.stateNode},findFiberByHostInstance:ba.findFiberByHostInstance||kv,findHostInstancesForRefresh:null,scheduleRefresh:null,scheduleRoot:null,setRefreshHandler:null,getCurrentFiber:null,reconcilerVersion:"18.3.1-next-f1338f8080-20240426"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"){var Zo=__REACT_DEVTOOLS_GLOBAL_HOOK__;if(!Zo.isDisabled&&Zo.supportsFiber)try{At=Zo.inject(Hv),gt=Zo}catch{}}return Pn.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=Bv,Pn.createPortal=function(t,i){var a=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!mu(i))throw Error(n(200));return Ov(t,i,null,a)},Pn.createRoot=function(t,i){if(!mu(t))throw Error(n(299));var a=!1,l="",f=Tp;return i!=null&&(i.unstable_strictMode===!0&&(a=!0),i.identifierPrefix!==void 0&&(l=i.identifierPrefix),i.onRecoverableError!==void 0&&(f=i.onRecoverableError)),i=fu(t,1,!1,null,null,a,!1,l,f),t[Ti]=i.current,ua(t.nodeType===8?t.parentNode:t),new pu(i)},Pn.findDOMNode=function(t){if(t==null)return null;if(t.nodeType===1)return t;var i=t._reactInternals;if(i===void 0)throw typeof t.render=="function"?Error(n(188)):(t=Object.keys(t).join(","),Error(n(268,t)));return t=R(i),t=t===null?null:t.stateNode,t},Pn.flushSync=function(t){return Dr(t)},Pn.hydrate=function(t,i,a){if(!Yo(i))throw Error(n(200));return Ko(null,t,i,!0,a)},Pn.hydrateRoot=function(t,i,a){if(!mu(t))throw Error(n(405));var l=a!=null&&a.hydratedSources||null,f=!1,p="",E=Tp;if(a!=null&&(a.unstable_strictMode===!0&&(f=!0),a.identifierPrefix!==void 0&&(p=a.identifierPrefix),a.onRecoverableError!==void 0&&(E=a.onRecoverableError)),i=Ep(i,null,t,1,a??null,f,!1,p,E),t[Ti]=i.current,ua(t),l)for(t=0;t<l.length;t++)a=l[t],f=a._getVersion,f=f(a._source),i.mutableSourceEagerHydrationData==null?i.mutableSourceEagerHydrationData=[a,f]:i.mutableSourceEagerHydrationData.push(a,f);return new qo(i)},Pn.render=function(t,i,a){if(!Yo(i))throw Error(n(200));return Ko(null,t,i,!1,a)},Pn.unmountComponentAtNode=function(t){if(!Yo(t))throw Error(n(40));return t._reactRootContainer?(Dr(function(){Ko(null,null,t,!1,function(){t._reactRootContainer=null,t[Ti]=null})}),!0):!1},Pn.unstable_batchedUpdates=au,Pn.unstable_renderSubtreeIntoContainer=function(t,i,a,l){if(!Yo(a))throw Error(n(200));if(t==null||t._reactInternals===void 0)throw Error(n(38));return Ko(t,i,a,!1,l)},Pn.version="18.3.1-next-f1338f8080-20240426",Pn}var Ip;function Kv(){if(Ip)return _u.exports;Ip=1;function s(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(s)}catch(e){console.error(e)}}return s(),_u.exports=Yv(),_u.exports}var Up;function Zv(){if(Up)return Qo;Up=1;var s=Kv();return Qo.createRoot=s.createRoot,Qo.hydrateRoot=s.hydrateRoot,Qo}var Qv=Zv();const Jv=$m(Qv);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const e_=s=>s==null?void 0:s.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase();/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */function t_(s,e,n=[]){if(e==null)throw new Error("[lucide]: iconNode is required when icon name is used");return{name:e_(s),size:24,node:e,...n.length>0?{aliases:n}:{}}}/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const n_=s=>{let e="",n=!1;for(const r of s){if(r==="-"||r==="_"||r<=" "){n=e.length>0;continue}e.length===0?e+=r.toLowerCase():e+=n?r.toUpperCase():r,n=!1}return e};/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const i_=s=>{const e=n_(s);return e.charAt(0).toUpperCase()+e.slice(1)};/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const td=(...s)=>s.filter((e,n,r)=>!!e&&e.trim()!==""&&r.indexOf(e)===n).join(" ").trim();/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Or={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */function Su(s){return s!=null}function r_(s,e={}){var y,S;const n=e.attributeNames??{},r=w=>n[w]??w,o=s.size??s.width??Or.width,c=s.size??s.height??Or.height,u=((y=s.aliases)==null?void 0:y.filter(w=>typeof w=="string"&&w.trim()!=="").map(w=>`lucide-${w}`))??[],d=[...s.name?[`lucide-${s.name}`]:[],...u],h=((S=e.className)==null?void 0:S.split(" ").filter(Boolean))??[],m=e.includeDefaultClasses===!1?td(...h):td("lucide",...d,...h),g=e.absoluteStrokeWidth?Number(e.strokeWidth??Or["stroke-width"])*Number(s.size??s.width??Or.width)/Number(e.size??e.width??Or.width):e.strokeWidth??Or["stroke-width"];return["svg",{...Object.entries(Or).reduce((w,[T,_])=>(w[r(T)]=_,w),{}),..."color"in e&&e.color&&{[r("stroke")]:e.color},..."size"in e&&Su(e.size)&&{[r("width")]:e.size,[r("height")]:e.size},..."width"in e&&Su(e.width)&&{[r("width")]:e.width},..."height"in e&&Su(e.height)&&{[r("height")]:e.height},[r("stroke-width")]:g,...m&&{[r("class")]:m},[r("viewBox")]:`0 0 ${o} ${c}`,...e.hasA11yProp===!1?{[r("aria-hidden")]:"true"}:{},..."attributes"in e&&e.attributes},s.node.map(w=>{const[T,_,v]=w,N=e.nonScalingStroke?{[r("vector-effect")]:"non-scaling-stroke",..._}:_;return v?[T,N,v]:[T,N]})]}/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */function s_(s,e={}){return r_(s,{...e,attributeNames:{...e.attributeNames,class:"className","stroke-width":"strokeWidth","stroke-linecap":"strokeLinecap","stroke-linejoin":"strokeLinejoin","vector-effect":"vectorEffect"}})}/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const a_=s=>{for(const e in s)if(e.startsWith("aria-")||e==="role"||e==="title")return!0;return!1},o_=Ve.createContext({}),l_=()=>Ve.useContext(o_),c_=Ve.forwardRef(({color:s,size:e,width:n,height:r,strokeWidth:o,absoluteStrokeWidth:c,nonScalingStroke:u,className:d="",children:h,iconNode:m=[],icon:g={node:m,aliases:[],size:24},...x},y)=>{const{size:S=24,strokeWidth:w=2,absoluteStrokeWidth:T=!1,nonScalingStroke:_=!1,color:v="currentColor",className:N=""}=l_()??{},L=!!h||a_(x),[b,W,O=[]]=s_(g,{color:s??v,width:n??e??S,height:r??e??S,strokeWidth:o??w,absoluteStrokeWidth:c??T,nonScalingStroke:u??_,className:td(N,d),hasA11yProp:L,attributes:x});return Ve.createElement(b,{ref:y,...W},[...O.map(([U,z])=>Ve.createElement(U,z)),...Array.isArray(h)?h:[h]])});/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */function Ct(s,e=[],n=[]){const r=typeof s=="string"?t_(s,e,n):s,o=Ve.forwardRef(({className:c,...u},d)=>Ve.createElement(c_,{ref:d,icon:r,className:c,...u}));return r.name&&(o.displayName=i_(r.name)),o}/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const qm={name:"activity",size:24,node:[["path",{d:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",key:"169zse"}]]};qm.node;const u_=Ct(qm);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ym={name:"box",size:24,node:[["path",{d:"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",key:"hh9hay"}],["path",{d:"m3.3 7 8.7 5 8.7-5",key:"g66t2b"}],["path",{d:"M12 22V12",key:"d0xqtd"}]]};Ym.node;const Km=Ct(Ym);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Zm={name:"brain",size:24,node:[["path",{d:"M12 18V5",key:"adv99a"}],["path",{d:"M15 13a4.17 4.17 0 01-3-4 4.17 4.17 0 01-3 4",key:"5nuw1p"}],["path",{d:"M17.707 6.294A3 3 0 1012 5a3 3 0 10-5.707 1.294",key:"18ldcf"}],["path",{d:"M17.996 5.125a4 4 0 012.526 5.77",key:"1sdu8q"}],["path",{d:"M18 18a4 4 0 002-7.465",key:"7xqqvr"}],["path",{d:"M19.967 17.482a4 4 0 11-7.967.517 4 4 0 11-7.967-.517",key:"t46ysz"}],["path",{d:"M6 18a4 4 0 01-2-7.465",key:"1y2m15"}],["path",{d:"M6.004 5.125a4 4 0 00-2.526 5.77",key:"3cw1ss"}]]};Zm.node;const d_=Ct(Zm);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Qm={name:"check",size:24,node:[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]]};Qm.node;const f_=Ct(Qm);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Jm={name:"circle-check-big",size:24,node:[["path",{d:"M21.801 10A10 10 0 1 1 17 3.335",key:"yps3ct"}],["path",{d:"m9 11 3 3L22 4",key:"1pflzl"}]],aliases:["check-circle"]};Jm.node;const h_=Ct(Jm);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const e0={name:"circle-exclamation-point",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12",key:"1pkeuh"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16",key:"4dfq90"}]],aliases:["alert-circle","circle-alert"]};e0.node;const p_=Ct(e0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const t0={name:"columns-2",size:24,node:[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M12 3v18",key:"108xh3"}]],aliases:["columns"]};t0.node;const m_=Ct(t0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const n0={name:"compass",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z",key:"9ktpf1"}]]};n0.node;const i0=Ct(n0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const r0={name:"cpu",size:24,node:[["path",{d:"M12 20v2",key:"1lh1kg"}],["path",{d:"M12 2v2",key:"tus03m"}],["path",{d:"M17 20v2",key:"1rnc9c"}],["path",{d:"M17 2v2",key:"11trls"}],["path",{d:"M2 12h2",key:"1t8f8n"}],["path",{d:"M2 17h2",key:"7oei6x"}],["path",{d:"M2 7h2",key:"asdhe0"}],["path",{d:"M20 12h2",key:"1q8mjw"}],["path",{d:"M20 17h2",key:"1fpfkl"}],["path",{d:"M20 7h2",key:"1o8tra"}],["path",{d:"M7 20v2",key:"4gnj0m"}],["path",{d:"M7 2v2",key:"1i4yhu"}],["rect",{x:"4",y:"4",width:"16",height:"16",rx:"2",key:"1vbyd7"}],["rect",{x:"8",y:"8",width:"8",height:"8",rx:"1",key:"z9xiuo"}]]};r0.node;const s0=Ct(r0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const a0={name:"crosshair",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"22",x2:"18",y1:"12",y2:"12",key:"l9bcsi"}],["line",{x1:"6",x2:"2",y1:"12",y2:"12",key:"13hhkx"}],["line",{x1:"12",x2:"12",y1:"6",y2:"2",key:"10w3f3"}],["line",{x1:"12",x2:"12",y1:"22",y2:"18",key:"15g9kq"}]]};a0.node;const g_=Ct(a0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const o0={name:"eye",size:24,node:[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]};o0.node;const v_=Ct(o0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const l0={name:"gauge",size:24,node:[["path",{d:"m12 14 4-4",key:"9kzdfg"}],["path",{d:"M3.34 19a10 10 0 1 1 17.32 0",key:"19p75a"}]]};l0.node;const Fp=Ct(l0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const c0={name:"info",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 16v-4",key:"1dtifu"}],["path",{d:"M12 8h.01",key:"e9boi3"}]]};c0.node;const __=Ct(c0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const u0={name:"layers",size:24,node:[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",key:"zw3jo"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",key:"1wduqc"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",key:"kqbvx6"}]],aliases:["layers-3"]};u0.node;const d0=Ct(u0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const f0={name:"map",size:24,node:[["path",{d:"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z",key:"169xi5"}],["path",{d:"M15 5.764v15",key:"1pn4in"}],["path",{d:"M9 3.236v15",key:"1uimfh"}]]};f0.node;const Op=Ct(f0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h0={name:"navigation",size:24,node:[["polygon",{points:"3 11 22 2 13 21 11 13 3 11",key:"1ltx0t"}]]};h0.node;const x_=Ct(h0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const p0={name:"octagon-exclamation-point",size:24,node:[["path",{d:"M12 16h.01",key:"1drbdi"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z",key:"1fd625"}]],aliases:["alert-octagon","octagon-alert"]};p0.node;const kp=Ct(p0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const m0={name:"play",size:24,node:[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",key:"10ikf1"}]]};m0.node;const g0=Ct(m0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const v0={name:"refresh-cw",size:24,node:[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",key:"v9h5vc"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",key:"3uifl3"}],["path",{d:"M8 16H3v5",key:"1cv678"}]]};v0.node;const y_=Ct(v0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _0={name:"rotate-ccw",size:24,node:[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]]};_0.node;const S_=Ct(_0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const x0={name:"satellite",size:24,node:[["path",{d:"m13.5 6.5-3.148-3.148a1.205 1.205 0 0 0-1.704 0L6.352 5.648a1.205 1.205 0 0 0 0 1.704L9.5 10.5",key:"dzhfyz"}],["path",{d:"M16.5 7.5 19 5",key:"1ltcjm"}],["path",{d:"m17.5 10.5 3.148 3.148a1.205 1.205 0 0 1 0 1.704l-2.296 2.296a1.205 1.205 0 0 1-1.704 0L13.5 14.5",key:"nfoymv"}],["path",{d:"M9 21a6 6 0 0 0-6-6",key:"1iajcf"}],["path",{d:"M9.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l4.296-4.296a1.205 1.205 0 0 0 0-1.704l-2.296-2.296a1.205 1.205 0 0 0-1.704 0z",key:"nv9zqy"}]]};x0.node;const M_=Ct(x0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const y0={name:"shield-check",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]};y0.node;const E_=Ct(y0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const S0={name:"shield-exclamation-point",size:24,node:[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]],aliases:["shield-alert"]};S0.node;const zp=Ct(S0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const M0={name:"sliders-vertical",size:24,node:[["path",{d:"M10 8h4",key:"1sr2af"}],["path",{d:"M12 21v-9",key:"17s77i"}],["path",{d:"M12 8V3",key:"13r4qs"}],["path",{d:"M17 16h4",key:"h1uq16"}],["path",{d:"M19 12V3",key:"o1uvq1"}],["path",{d:"M19 21v-5",key:"qua636"}],["path",{d:"M3 14h4",key:"bcjad9"}],["path",{d:"M5 10V3",key:"cb8scm"}],["path",{d:"M5 21v-7",key:"1w1uti"}]],aliases:["sliders"]};M0.node;const w_=Ct(M0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const E0={name:"sparkles",size:24,node:[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",key:"1s2grr"}],["path",{d:"M20 2v4",key:"1rf3ol"}],["path",{d:"M22 4h-4",key:"gwowj6"}],["circle",{cx:"4",cy:"20",r:"2",key:"6kqj1y"}]],aliases:["stars"]};E0.node;const T_=Ct(E0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const w0={name:"target",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["circle",{cx:"12",cy:"12",r:"6",key:"1vlfrh"}],["circle",{cx:"12",cy:"12",r:"2",key:"1c9p78"}]]};w0.node;const A_=Ct(w0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const T0={name:"trending-up",size:24,node:[["path",{d:"M16 7h6v6",key:"box55l"}],["path",{d:"m22 7-8.5 8.5-5-5L2 17",key:"1t1m79"}]]};T0.node;const b_=Ct(T0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const A0={name:"triangle-exclamation-point",size:24,node:[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",key:"wmoenq"}],["path",{d:"M12 9v4",key:"juzpu7"}],["path",{d:"M12 17h.01",key:"p32p05"}]],aliases:["alert-triangle","triangle-alert"]};A0.node;const Cl=Ct(A0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b0={name:"upload",size:24,node:[["path",{d:"M12 3v12",key:"1x0j5s"}],["path",{d:"m17 8-5-5-5 5",key:"7q97r8"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}]]};b0.node;const Bp=Ct(b0);/**
 * @license lucide-react v1.72.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const C0={name:"x",size:24,node:[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]};C0.node;const C_=Ct(C0),R_=({status:s,roverCallsign:e,datasetCount:n})=>M.jsxs("header",{className:"bg-mars-800/80 backdrop-blur-md border-b border-mars-700/60 px-6 py-3.5 flex items-center justify-between sticky top-0 z-50",children:[M.jsxs("div",{className:"flex items-center space-x-4",children:[M.jsxs("div",{className:"relative flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-tr from-mars-500 to-amber-600 shadow-lg shadow-mars-500/20",children:[M.jsx(i0,{className:"w-6 h-6 text-white animate-spin-slow"}),M.jsx("span",{className:"absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-mars-900 animate-pulse"})]}),M.jsxs("div",{children:[M.jsxs("div",{className:"flex items-center space-x-2.5",children:[M.jsx("h1",{className:"text-lg font-bold tracking-wider text-white uppercase font-mono",children:"ODYSSEY"}),M.jsx("span",{className:"text-[11px] px-2 py-0.5 rounded font-mono bg-mars-700 text-mars-300 border border-mars-600",children:"MARS-09 TACTICAL"}),M.jsxs("span",{className:"text-[11px] px-2 py-0.5 rounded font-mono bg-emerald-950/80 text-emerald-400 border border-emerald-800 flex items-center space-x-1",children:[M.jsx("span",{className:"w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse"}),M.jsx("span",{children:s})]})]}),M.jsx("p",{className:"text-xs text-slate-400",children:"Autonomous Mars Rover Navigation & Planetary Terrain Intelligence Engine"})]})]}),M.jsxs("div",{className:"flex items-center space-x-6 text-xs font-mono",children:[M.jsxs("div",{className:"flex items-center space-x-2 text-slate-300",children:[M.jsx(M_,{className:"w-4 h-4 text-mars-400"}),M.jsxs("span",{children:["DATUM: ",M.jsx("strong",{className:"text-white",children:"IAU 2015 SPHEROID"})]})]}),M.jsxs("div",{className:"flex items-center space-x-2 text-slate-300",children:[M.jsx(u_,{className:"w-4 h-4 text-emerald-400"}),M.jsxs("span",{children:["ROVER: ",M.jsx("strong",{className:"text-white",children:e})]})]}),M.jsxs("div",{className:"flex items-center space-x-2 text-slate-300",children:[M.jsx(s0,{className:"w-4 h-4 text-cyan-400"}),M.jsxs("span",{children:["INGESTED: ",M.jsxs("strong",{className:"text-white",children:[n," LAYERS"]})]})]})]})]}),Zr="/api";async function P_(){const s=await fetch(`${Zr}/status`);if(!s.ok)throw new Error("Failed to fetch system status");return s.json()}async function N_(s){const e=await fetch(`${Zr}/terrains/${s}`,{method:"POST"});if(!e.ok)throw new Error(`Failed to load terrain preset: ${s}`);return e.json()}async function L_(){const s=await fetch(`${Zr}/samples`);if(!s.ok)throw new Error("Failed to fetch sample datasets");return s.json()}async function D_(s,e){const n=new FormData;n.append("file",s),n.append("file_type",e);const r=await fetch(`${Zr}/upload`,{method:"POST",body:n});if(!r.ok){const c=await r.json().catch(()=>({detail:"Upload failed"}));throw new Error(c.detail||"Upload failed")}return(await r.json()).data}async function I_(s,e){const n=new FormData;n.append("imagery_id",s),n.append("dem_id",e);const r=await fetch(`${Zr}/validate-compatibility`,{method:"POST",body:n});if(!r.ok){const c=await r.json().catch(()=>({detail:"Validation failed"}));throw new Error(c.detail||"Validation failed")}return(await r.json()).report}async function U_(s){const e=new FormData;e.append("dem_id",s);const n=await fetch(`${Zr}/analyze-terrain`,{method:"POST",body:e});if(!n.ok){const r=await n.json().catch(()=>({detail:"Terrain analysis failed"}));throw new Error(r.detail||"Terrain analysis failed")}return n.json()}async function Mu(s,e,n,r,o){const c=new FormData;c.append("dem_id",s),c.append("start_r",e.toString()),c.append("start_c",n.toString()),c.append("goal_r",r.toString()),c.append("goal_c",o.toString());const u=await fetch(`${Zr}/plan-path`,{method:"POST",body:c});if(!u.ok){const d=await u.json().catch(()=>({detail:"Path planning failed"}));throw new Error(d.detail||"Path planning failed")}return u.json()}const F_=({imageryRecord:s,demRecord:e,demPrimaryRecord:n,demOffsetRecord:r,onSelectImagery:o,onSelectDem:c,onLoadSamples:u,isLoading:d,activeTerrainId:h="jezero",onSelectTerrain:m})=>{var _,v,N;const[g,x]=Ve.useState(null),[y,S]=Ve.useState(null),w=[{id:"jezero",name:"Jezero Crater",icon:"🔴",tag:"Delta"},{id:"olympus",name:"Olympus Mons",icon:"🌋",tag:"Caldera"},{id:"valles",name:"Valles Marineris",icon:"🏜️",tag:"Canyon"},{id:"gale",name:"Gale / Mt Sharp",icon:"⛰️",tag:"Strata"},{id:"dunes",name:"Noctis Dunes",icon:"〰️",tag:"Mesas"},{id:"chaos",name:"Hydaspis Chaos",icon:"🕸️",tag:"Polygons"},{id:"korolev",name:"Korolev Ice",icon:"🧊",tag:"Ice Dome"},{id:"rille",name:"Elysium Rille",icon:"🔥",tag:"Lava Tube"}],T=async(L,b)=>{var O;const W=(O=L.target.files)==null?void 0:O[0];if(W){x(b),S(null);try{const U=await D_(W,b);b==="imagery"?o(U):c(U)}catch(U){S(U.message||"Failed to upload raster.")}finally{x(null)}}};return M.jsxs("div",{className:"bg-mars-800/60 border border-mars-700/60 rounded-xl p-4 flex flex-col space-y-4",children:[M.jsxs("div",{className:"flex items-center justify-between border-b border-mars-700/50 pb-3",children:[M.jsxs("div",{className:"flex items-center space-x-2",children:[M.jsx(d0,{className:"w-4 h-4 text-mars-400"}),M.jsx("h2",{className:"text-sm font-semibold tracking-wide text-white uppercase font-mono",children:"Planetary Data Ingestion"})]}),M.jsxs("button",{onClick:u,disabled:d,className:"flex items-center space-x-1.5 text-xs font-mono px-2.5 py-1 rounded bg-mars-700 hover:bg-mars-600 text-slate-200 border border-mars-600 transition",children:[M.jsx(y_,{className:`w-3 h-3 ${d?"animate-spin":""}`}),M.jsx("span",{children:"Reset Samples"})]})]}),m&&M.jsxs("div",{className:"space-y-1.5",children:[M.jsxs("div",{className:"flex items-center justify-between text-[10px] font-mono text-slate-400",children:[M.jsx("span",{children:"MARTIAN TERRAIN PRESETS:"}),M.jsx("span",{className:"text-cyan-400 font-semibold",children:(_=w.find(L=>L.id===h))==null?void 0:_.name})]}),M.jsx("div",{className:"grid grid-cols-4 gap-1.5 font-mono text-[10px]",children:w.map(L=>{const b=h===L.id;return M.jsxs("button",{onClick:()=>m(L.id),disabled:d,className:`flex flex-col items-center justify-center p-1.5 rounded-lg border transition text-center ${b?"bg-mars-600/90 text-white border-cyan-400 shadow-md shadow-cyan-950/40 ring-1 ring-cyan-400/40":"bg-mars-900/80 text-slate-400 border-mars-700/60 hover:bg-mars-800 hover:text-slate-200"}`,title:`${L.name} (${L.tag})`,children:[M.jsx("span",{className:"text-sm leading-none mb-0.5",children:L.icon}),M.jsx("span",{className:"truncate w-full font-bold text-[9px] leading-tight",children:L.name.split(" ")[0]}),M.jsx("span",{className:"text-[8px] text-slate-500 leading-none",children:L.tag})]},L.id)})})]}),y&&M.jsxs("div",{className:"bg-red-950/60 border border-red-800/80 rounded-lg p-3 text-xs text-red-300 flex items-start space-x-2",children:[M.jsx(Cl,{className:"w-4 h-4 text-red-400 flex-shrink-0 mt-0.5"}),M.jsx("span",{children:y})]}),M.jsxs("div",{className:"bg-mars-900/70 border border-mars-700/40 rounded-lg p-3 space-y-2.5",children:[M.jsxs("div",{className:"flex items-center justify-between",children:[M.jsxs("div",{className:"flex items-center space-x-2",children:[M.jsx("span",{className:"w-2 h-2 rounded-full bg-cyan-400"}),M.jsx("span",{className:"text-xs font-mono font-medium text-slate-200",children:"OPTICAL IMAGERY (HiRISE/CTX)"})]}),M.jsxs("label",{className:"cursor-pointer text-[11px] font-mono px-2.5 py-1 rounded bg-mars-700 hover:bg-mars-600 text-cyan-300 border border-cyan-800/50 flex items-center space-x-1 transition",children:[M.jsx(Bp,{className:"w-3 h-3"}),M.jsx("span",{children:g==="imagery"?"Ingesting...":"Upload GeoTIFF"}),M.jsx("input",{type:"file",accept:".tif,.tiff,.geotiff",className:"hidden",onChange:L=>T(L,"imagery"),disabled:g!==null})]})]}),s?M.jsxs("div",{className:"grid grid-cols-2 gap-2 text-[11px] font-mono bg-black/40 rounded p-2 border border-mars-700/30",children:[M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"File: "}),M.jsx("span",{className:"text-white truncate block",children:s.filename})]}),M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"Dims: "}),M.jsxs("span",{className:"text-cyan-300",children:[s.metadata.width," × ",s.metadata.height," px (",s.metadata.bands,"b)"]})]}),M.jsxs("div",{className:"col-span-2",children:[M.jsx("span",{className:"text-slate-400",children:"CRS: "}),M.jsx("span",{className:"text-amber-300 truncate block",children:s.metadata.crs_name})]}),M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"Resolution: "}),M.jsxs("span",{className:"text-slate-200",children:[s.metadata.resolution_x.toFixed(2)," m/px"]})]}),M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"NoData: "}),M.jsx("span",{className:"text-slate-200",children:s.metadata.nodata??"None"})]})]}):M.jsx("div",{className:"text-xs text-slate-500 italic py-2 text-center",children:"No optical imagery loaded"})]}),M.jsxs("div",{className:"bg-mars-900/70 border border-mars-700/40 rounded-lg p-3 space-y-2.5",children:[M.jsxs("div",{className:"flex items-center justify-between",children:[M.jsxs("div",{className:"flex items-center space-x-2",children:[M.jsx("span",{className:"w-2 h-2 rounded-full bg-amber-400"}),M.jsx("span",{className:"text-xs font-mono font-medium text-slate-200",children:"DIGITAL ELEVATION MODEL (DEM)"})]}),M.jsxs("div",{className:"flex items-center space-x-2",children:[r&&n&&M.jsx("button",{onClick:()=>c((e==null?void 0:e.id)===r.id?n:r),className:`text-[10px] font-mono px-2 py-0.5 rounded border transition ${(e==null?void 0:e.id)===r.id?"bg-amber-950 text-amber-300 border-amber-600 font-bold":"bg-mars-700/70 hover:bg-mars-600 text-amber-300 border-amber-800/40"}`,title:(e==null?void 0:e.id)===r.id?"Click to restore aligned Primary Jezero DEM":"Click to test Offset DEM and observe incompatibility warning",children:(e==null?void 0:e.id)===r.id?"← Primary DEM":"Test Offset DEM"}),M.jsxs("label",{className:"cursor-pointer text-[11px] font-mono px-2.5 py-1 rounded bg-mars-700 hover:bg-mars-600 text-amber-300 border border-amber-800/50 flex items-center space-x-1 transition",children:[M.jsx(Bp,{className:"w-3 h-3"}),M.jsx("span",{children:g==="dem"?"Ingesting...":"Upload GeoTIFF"}),M.jsx("input",{type:"file",accept:".tif,.tiff,.geotiff",className:"hidden",onChange:L=>T(L,"dem"),disabled:g!==null})]})]})]}),e?M.jsxs("div",{className:"grid grid-cols-2 gap-2 text-[11px] font-mono bg-black/40 rounded p-2 border border-mars-700/30",children:[M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"File: "}),M.jsx("span",{className:"text-white truncate block",children:e.filename})]}),M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"Dims: "}),M.jsxs("span",{className:"text-amber-300",children:[e.metadata.width," × ",e.metadata.height," px"]})]}),M.jsxs("div",{className:"col-span-2",children:[M.jsx("span",{className:"text-slate-400",children:"CRS: "}),M.jsx("span",{className:"text-amber-300 truncate block",children:e.metadata.crs_name})]}),M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"Resolution: "}),M.jsxs("span",{className:"text-slate-200",children:[e.metadata.resolution_x.toFixed(2)," m/px"]})]}),M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"Elevation: "}),M.jsxs("span",{className:"text-emerald-400",children:[(v=e.metadata.min_val)==null?void 0:v.toFixed(0),"m to ",(N=e.metadata.max_val)==null?void 0:N.toFixed(0),"m"]})]})]}):M.jsx("div",{className:"text-xs text-slate-500 italic py-2 text-center",children:"No elevation DEM loaded"})]})]})},O_=({report:s,isValidating:e})=>{if(e)return M.jsxs("div",{className:"bg-mars-800/60 border border-mars-700/60 rounded-xl p-4 flex items-center justify-center space-x-3 text-slate-400 text-xs font-mono",children:[M.jsx("span",{className:"w-4 h-4 border-2 border-mars-500 border-t-transparent rounded-full animate-spin"}),M.jsx("span",{children:"Evaluating planetary spatial compatibility & CRS alignment..."})]});if(!s)return M.jsx("div",{className:"bg-mars-800/60 border border-mars-700/60 rounded-xl p-4 text-center text-xs font-mono text-slate-500",children:"Load both Imagery and DEM rasters to run spatial compatibility inspection."});const{is_compatible:n,crs_match:r,overlap_metrics:o,resolution_ratio:c,warnings:u,errors:d,recommendations:h}=s;return M.jsxs("div",{className:`border rounded-xl p-4 space-y-3.5 transition ${n?"bg-mars-800/60 border-emerald-800/60":"bg-red-950/40 border-red-800/70"}`,children:[M.jsxs("div",{className:"flex items-center justify-between border-b border-mars-700/50 pb-2.5",children:[M.jsxs("div",{className:"flex items-center space-x-2",children:[n?M.jsx(E_,{className:"w-5 h-5 text-emerald-400"}):M.jsx(zp,{className:"w-5 h-5 text-red-400"}),M.jsx("h3",{className:"text-xs font-mono font-bold uppercase tracking-wider text-white",children:"Spatial Compatibility Verification"})]}),M.jsx("span",{className:`text-[11px] font-mono px-2.5 py-0.5 rounded font-bold ${n?"bg-emerald-950 text-emerald-300 border border-emerald-800":"bg-red-950 text-red-300 border border-red-800"}`,children:n?"VALIDATED COMPATIBLE":"INCOMPATIBILITY DETECTED"})]}),M.jsxs("div",{className:"grid grid-cols-3 gap-2 text-[11px] font-mono",children:[M.jsxs("div",{className:"bg-black/40 rounded p-2 border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400 block text-[10px]",children:"CRS ALIGNMENT"}),M.jsxs("div",{className:"flex items-center space-x-1.5 mt-0.5",children:[r?M.jsx(f_,{className:"w-3.5 h-3.5 text-emerald-400"}):M.jsx(C_,{className:"w-3.5 h-3.5 text-amber-400"}),M.jsx("span",{className:r?"text-emerald-300":"text-amber-300",children:r?"Matched":"Reprojection Req."})]})]}),M.jsxs("div",{className:"bg-black/40 rounded p-2 border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400 block text-[10px]",children:"SPATIAL OVERLAP"}),M.jsxs("span",{className:"text-cyan-300 font-bold block mt-0.5",children:[o.imagery_coverage_pct,"% / ",o.dem_coverage_pct,"%"]})]}),M.jsxs("div",{className:"bg-black/40 rounded p-2 border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400 block text-[10px]",children:"RESOLUTION RATIO"}),M.jsxs("span",{className:"text-slate-200 block mt-0.5",children:[c.toFixed(2),"x (DEM/Img)"]})]})]}),M.jsxs("div",{className:"space-y-1",children:[M.jsxs("div",{className:"flex justify-between text-[10px] font-mono text-slate-400",children:[M.jsx("span",{children:"Imagery Spatial Footprint Covered by DEM:"}),M.jsxs("span",{className:"text-cyan-400",children:[o.imagery_coverage_pct,"%"]})]}),M.jsx("div",{className:"w-full bg-mars-950 rounded-full h-1.5 overflow-hidden border border-mars-700/40",children:M.jsx("div",{className:`h-full transition-all duration-500 ${o.imagery_coverage_pct>80?"bg-emerald-500":o.imagery_coverage_pct>20?"bg-amber-500":"bg-red-500"}`,style:{width:`${Math.min(100,o.imagery_coverage_pct)}%`}})})]}),d.length>0&&M.jsx("div",{className:"space-y-1",children:d.map((m,g)=>M.jsxs("div",{className:"text-[11px] font-mono text-red-300 flex items-start space-x-1.5 bg-red-950/60 p-2 rounded border border-red-900/60",children:[M.jsx(zp,{className:"w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5"}),M.jsx("span",{children:m})]},g))}),u.length>0&&M.jsx("div",{className:"space-y-1",children:u.map((m,g)=>M.jsxs("div",{className:"text-[11px] font-mono text-amber-300 flex items-start space-x-1.5 bg-amber-950/40 p-2 rounded border border-amber-900/40",children:[M.jsx(Cl,{className:"w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5"}),M.jsx("span",{children:m})]},g))}),h.length>0&&M.jsx("div",{className:"space-y-1",children:h.map((m,g)=>M.jsxs("div",{className:"text-[11px] font-mono text-cyan-300 flex items-start space-x-1.5 bg-cyan-950/30 p-2 rounded border border-cyan-900/40",children:[M.jsx(__,{className:"w-3.5 h-3.5 text-cyan-400 flex-shrink-0 mt-0.5"}),M.jsxs("span",{children:["Rec: ",m]})]},g))})]})},k_=[{icon:"🟩",hazard:"Minimal",label:"Safe Bedrock"},{icon:"🟨",hazard:"Moderate",label:"Loose Sand / Dune"},{icon:"🟪",hazard:"Elevated",label:"Rocky Field / Boulders"},{icon:"🟥",hazard:"Lethal",label:"Steep Hazard / Cliff"},{icon:"⬛",hazard:"Unknown",label:"Shadow / Dropout"}],z_=({segmentationResult:s,isSegmenting:e,error:n,mcSamples:r,onMcSamplesChange:o,onRunSegmentation:c,canRun:u,activeLayer:d,onSelectLayer:h})=>{var w;const m=(s==null?void 0:s.class_distributions)??[],g=(s==null?void 0:s.inference_latency_ms)??null,x=(s==null?void 0:s.parameter_count)??null,y=m.filter(T=>T.class_id>=3).reduce((T,_)=>T+_.coverage_pct,0),S=((w=m.find(T=>T.class_id===0))==null?void 0:w.coverage_pct)??0;return M.jsxs("div",{className:"bg-mars-800/60 border border-mars-700/60 rounded-xl p-4 space-y-4",children:[M.jsxs("div",{className:"flex items-center justify-between border-b border-mars-700/50 pb-3",children:[M.jsxs("div",{className:"flex items-center space-x-2",children:[M.jsx(d_,{className:"w-4 h-4 text-violet-400"}),M.jsx("h2",{className:"text-xs font-mono font-bold uppercase tracking-wider text-white",children:"AI Terrain Segmentation"}),M.jsx("span",{className:"text-[10px] px-1.5 py-0.5 rounded bg-violet-950 text-violet-300 border border-violet-800 font-mono",children:"MC-DROPOUT"})]}),x&&M.jsxs("span",{className:"text-[10px] font-mono text-slate-400 flex items-center space-x-1",children:[M.jsx(s0,{className:"w-3 h-3"}),M.jsxs("span",{children:[(x/1e3).toFixed(0),"K params"]})]})]}),M.jsxs("div",{className:"bg-black/40 rounded-lg p-2.5 border border-mars-700/30 text-[10px] font-mono space-y-1",children:[M.jsx("div",{className:"text-slate-400 font-semibold uppercase tracking-wide mb-1.5",children:"Multi-Modal U-Net Architecture"}),M.jsxs("div",{className:"grid grid-cols-2 gap-x-4 gap-y-0.5 text-slate-300",children:[M.jsxs("span",{children:["Inputs: ",M.jsx("strong",{className:"text-cyan-400",children:"6 channels"})]}),M.jsxs("span",{children:["Classes: ",M.jsx("strong",{className:"text-violet-400",children:"5 semantic"})]}),M.jsx("span",{className:"col-span-2 text-slate-400",children:"R, G, B + DEM height + Slope + TRI"})]})]}),M.jsxs("div",{className:"space-y-2.5",children:[M.jsxs("div",{className:"flex items-center justify-between text-xs font-mono",children:[M.jsx("span",{className:"text-slate-400",children:"MC Dropout Passes:"}),M.jsxs("div",{className:"flex items-center space-x-2",children:[M.jsx("input",{type:"range",min:3,max:15,step:1,value:r,onChange:T=>o(Number(T.target.value)),className:"w-20 accent-violet-500 cursor-pointer h-1.5 bg-mars-700 rounded-lg"}),M.jsx("span",{className:"text-violet-300 w-5",children:r})]})]}),M.jsx("button",{onClick:c,disabled:!u,className:`w-full py-2.5 rounded-lg font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition border ${u?"bg-gradient-to-r from-violet-700 to-indigo-700 hover:from-violet-600 hover:to-indigo-600 text-white border-violet-500/50 shadow-lg shadow-violet-950":"bg-mars-800 text-slate-500 border-mars-700 cursor-not-allowed"}`,children:e?M.jsxs(M.Fragment,{children:[M.jsx("span",{className:"w-3.5 h-3.5 border-2 border-violet-300 border-t-transparent rounded-full animate-spin"}),M.jsx("span",{children:"Running MC Dropout Inference..."})]}):M.jsxs(M.Fragment,{children:[M.jsx(g0,{className:"w-3.5 h-3.5 fill-current"}),M.jsx("span",{children:"Run Terrain Segmentation"})]})}),n&&M.jsxs("div",{className:"text-[10px] font-mono text-red-400 flex items-start space-x-1.5 bg-red-950/40 p-2 rounded border border-red-800/40",children:[M.jsx(Cl,{className:"w-3.5 h-3.5 flex-shrink-0 mt-0.5"}),M.jsx("span",{children:n})]}),!u&&!e&&!n&&M.jsxs("div",{className:"text-[10px] font-mono text-amber-400 flex items-center space-x-1.5 bg-amber-950/40 p-2 rounded border border-amber-800/40",children:[M.jsx(Cl,{className:"w-3.5 h-3.5 flex-shrink-0"}),M.jsx("span",{children:"Load both Imagery and DEM datasets to enable segmentation"})]})]}),s&&M.jsxs("div",{className:"space-y-2",children:[M.jsxs("div",{className:"flex items-center justify-between text-[10px] font-mono text-slate-400 bg-black/40 rounded px-2 py-1 border border-mars-700/30",children:[M.jsxs("span",{className:"flex items-center space-x-1",children:[M.jsx(Fp,{className:"w-3 h-3"}),M.jsx("span",{children:"Inference Latency"})]}),M.jsxs("span",{className:`font-bold ${g<500?"text-emerald-400":g<1500?"text-amber-400":"text-red-400"}`,children:[g.toFixed(0)," ms"]})]}),h&&M.jsxs("div",{className:"flex items-center space-x-1 bg-mars-950/80 rounded-lg p-0.5 border border-mars-700/40 text-xs font-mono",children:[M.jsxs("button",{onClick:()=>h("segmentation"),className:`flex-1 px-2 py-1.5 rounded flex items-center justify-center space-x-1.5 transition ${d==="segmentation"?"bg-violet-800 text-white font-bold ring-1 ring-violet-500":"text-slate-400 hover:text-slate-200"}`,children:[M.jsx(d0,{className:"w-3 h-3 text-violet-400"}),M.jsx("span",{children:"AI Seg Map"})]}),M.jsxs("button",{onClick:()=>h("uncertainty"),className:`flex-1 px-2 py-1.5 rounded flex items-center justify-center space-x-1.5 transition ${d==="uncertainty"?"bg-cyan-900 text-white font-bold ring-1 ring-cyan-500":"text-slate-400 hover:text-slate-200"}`,children:[M.jsx(Fp,{className:"w-3 h-3 text-cyan-400"}),M.jsx("span",{children:"Epistemic σ²"})]})]})]}),m.length>0&&M.jsxs("div",{className:"space-y-2",children:[M.jsxs("div",{className:"flex items-center justify-between text-[10px] font-mono text-slate-400 pb-1 border-b border-mars-700/40",children:[M.jsx("span",{className:"font-semibold uppercase tracking-wide",children:"Terrain Class Coverage"}),M.jsxs("span",{className:`${y>30?"text-red-400":y>15?"text-amber-400":"text-emerald-400"}`,children:[y.toFixed(1),"% hazardous"]})]}),m.map(T=>{const _=k_[T.class_id]??{hazard:"Unknown",label:T.class_name},v=`rgb(${T.color_rgb[0]}, ${T.color_rgb[1]}, ${T.color_rgb[2]})`;return M.jsxs("div",{className:"space-y-0.5",children:[M.jsxs("div",{className:"flex justify-between items-center text-[10px] font-mono",children:[M.jsxs("div",{className:"flex items-center space-x-1.5",children:[M.jsx("span",{className:"w-2.5 h-2.5 rounded-sm flex-shrink-0",style:{backgroundColor:v}}),M.jsx("span",{className:"text-slate-300",children:T.class_name}),M.jsx("span",{className:`px-1.5 py-0 rounded text-[9px] ${_.hazard==="Lethal"?"bg-red-950 text-red-400":_.hazard==="Unknown"?"bg-slate-800 text-slate-400":_.hazard==="Elevated"?"bg-orange-950 text-orange-400":_.hazard==="Moderate"?"bg-amber-950 text-amber-400":"bg-emerald-950 text-emerald-400"} border border-opacity-30`,children:_.hazard})]}),M.jsxs("span",{className:"text-white font-bold",children:[T.coverage_pct.toFixed(1),"%"]})]}),M.jsx("div",{className:"w-full bg-mars-950 rounded-full h-1 overflow-hidden border border-mars-700/30",children:M.jsx("div",{className:"h-full rounded-full transition-all duration-700",style:{width:`${Math.min(100,T.coverage_pct)}%`,backgroundColor:v}})})]},T.class_id)}),M.jsxs("div",{className:"mt-2 bg-black/40 rounded-lg p-2.5 border border-mars-700/30",children:[M.jsxs("div",{className:"flex justify-between items-center text-[11px] font-mono",children:[M.jsx("span",{className:"text-slate-400",children:"Safe Traversability Index"}),M.jsxs("span",{className:`text-xl font-bold ${S>60?"text-emerald-400":S>35?"text-amber-400":"text-red-400"}`,children:[S.toFixed(0),"%"]})]}),M.jsx("div",{className:"w-full bg-mars-950 rounded-full h-2 overflow-hidden mt-1.5 border border-mars-700/40",children:M.jsx("div",{className:"h-full rounded-full bg-gradient-to-r from-emerald-700 to-emerald-400 transition-all duration-700",style:{width:`${S}%`}})})]})]})]})},B_=({imageryUrl:s,demColormapUrl:e,slopeUrl:n,costmapUrl:r,segmentationUrl:o,uncertaintyUrl:c,activeLayer:u,onSelectLayer:d,pathCoords:h,exploredNodes:m,scienceTargets:g,startCoords:x,goalCoords:y,onSetStart:S,onSetGoal:w,ThreeDViewer:T})=>{var k;const[_,v]=Ve.useState("imagery"),N=u??_,L=d??v,[b,W]=Ve.useState("split"),[O,U]=Ve.useState("goal"),[z,P]=Ve.useState(null),[A,B]=Ve.useState(!1),V=Ve.useRef(null),$=[{key:"imagery",label:"Optical",url:s,color:"text-cyan-300"},{key:"dem",label:"DEM",url:e,color:"text-amber-300"},{key:"slope",label:"Slope",url:n,color:"text-rose-300"},{key:"costmap",label:"Costmap",url:r,color:"text-emerald-300"},{key:"segmentation",label:"AI Seg",url:o,color:"text-violet-300"},{key:"uncertainty",label:"Uncertainty σ²",url:c,color:"text-cyan-300"}],se=((k=$.find(j=>j.key===N))==null?void 0:k.url)||s||e,ae=j=>{if(!V.current)return;const Q=V.current.getBoundingClientRect(),I=Math.round((j.clientX-Q.left)/Q.width*512),ie=Math.round((j.clientY-Q.top)/Q.height*512),Te=[Math.max(0,Math.min(511,ie)),Math.max(0,Math.min(511,I))];O==="start"?S(Te):w(Te)},te=j=>{if(!V.current)return;const Q=V.current.getBoundingClientRect(),I=Math.round((j.clientX-Q.left)/Q.width*512),ie=Math.round((j.clientY-Q.top)/Q.height*512);P({x:Math.max(0,Math.min(511,I)),y:Math.max(0,Math.min(511,ie))})},J=j=>({x:j[1]/512*100,y:j[0]/512*100});return M.jsxs("div",{className:"flex flex-col h-full space-y-3",children:[M.jsxs("div",{className:"bg-mars-800/60 border border-mars-700/60 rounded-xl px-3 py-2 flex items-center justify-between gap-2 flex-wrap",children:[M.jsx("div",{className:"flex items-center space-x-1 bg-mars-950/80 rounded-lg p-0.5 border border-mars-700/50 text-[11px] font-mono",children:$.map(j=>M.jsx("button",{onClick:()=>j.url&&L(j.key),disabled:!j.url,title:j.url?`Switch to ${j.label} layer`:"Layer not yet generated",className:`px-2 py-0.5 rounded whitespace-nowrap transition ${N===j.key&&j.url?`bg-mars-700 ${j.color} font-bold ring-1 ring-mars-500`:j.url?"text-slate-400 hover:text-slate-200 hover:bg-mars-800/50":"text-slate-600 cursor-not-allowed opacity-40"}`,children:j.label},j.key))}),M.jsxs("div",{className:"flex items-center space-x-1.5 text-[11px] font-mono",children:[M.jsx("span",{className:"text-slate-500 text-[10px] hidden sm:inline",children:"Click to set:"}),M.jsxs("button",{onClick:()=>U("start"),className:`px-2 py-0.5 rounded border flex items-center space-x-1 transition text-[11px] ${O==="start"?"bg-emerald-950 text-emerald-300 border-emerald-700 font-bold ring-1 ring-emerald-500":"bg-mars-900 text-slate-400 border-mars-700 hover:border-mars-500"}`,children:[M.jsx(x_,{className:"w-3 h-3 text-emerald-400"}),M.jsx("span",{children:"Start"})]}),M.jsxs("button",{onClick:()=>U("goal"),className:`px-2 py-0.5 rounded border flex items-center space-x-1 transition text-[11px] ${O==="goal"?"bg-cyan-950 text-cyan-300 border-cyan-700 font-bold ring-1 ring-cyan-500":"bg-mars-900 text-slate-400 border-mars-700 hover:border-mars-500"}`,children:[M.jsx(A_,{className:"w-3 h-3 text-cyan-400"}),M.jsx("span",{children:"Goal"})]})]}),M.jsx("div",{className:"flex items-center space-x-1 bg-mars-950/80 rounded-lg p-0.5 border border-mars-700/50 text-[11px] font-mono",children:["split","2d","3d"].map(j=>M.jsxs("button",{onClick:()=>W(j),className:`px-2 py-0.5 rounded flex items-center space-x-1 transition ${b===j?"bg-mars-700 text-white font-bold":"text-slate-400 hover:text-slate-200"}`,children:[j==="split"?M.jsx(m_,{className:"w-3 h-3"}):j==="2d"?M.jsx(Op,{className:"w-3 h-3"}):M.jsx(Km,{className:"w-3 h-3"}),M.jsx("span",{children:j==="split"?"Split":j.toUpperCase()})]},j))})]}),M.jsxs("div",{className:`grid gap-3 flex-1 ${b==="split"?"grid-cols-1 md:grid-cols-2":"grid-cols-1"}`,children:[(b==="split"||b==="2d")&&M.jsxs("div",{className:"bg-mars-900 rounded-xl border border-mars-700/60 overflow-hidden flex flex-col min-h-[480px]",children:[M.jsxs("div",{className:"bg-mars-800/80 px-4 py-2 border-b border-mars-700/50 flex items-center justify-between text-xs font-mono",children:[M.jsxs("div",{className:"flex items-center space-x-2 text-slate-300",children:[M.jsx(Op,{className:"w-4 h-4 text-cyan-400"}),M.jsx("span",{className:"font-semibold text-white",children:"2D TACTICAL ORBITAL MAP"}),M.jsx("span",{className:"text-[10px] text-cyan-400 bg-cyan-950/70 px-1.5 py-0.5 rounded border border-cyan-800/60 uppercase",children:N})]}),M.jsxs("span",{className:"text-[10px] text-slate-400",children:["Mode: ",M.jsx("strong",{className:O==="start"?"text-emerald-400":"text-cyan-400",children:O.toUpperCase()})]})]}),M.jsxs("div",{className:"relative flex-1 bg-black select-none flex items-center justify-center overflow-hidden p-2",children:[se?M.jsxs("div",{ref:V,onClick:ae,onMouseMove:te,onMouseLeave:()=>P(null),className:"relative w-full h-full max-w-[550px] max-h-[550px] aspect-square mx-auto cursor-crosshair border border-mars-800",children:[M.jsx("img",{src:se,alt:"Martian terrain layer",className:"w-full h-full object-contain pointer-events-none select-none",onLoad:()=>B(!1),onError:()=>B(!0)},se),A&&M.jsxs("div",{className:"absolute inset-0 bg-mars-950/80 flex flex-col items-center justify-center p-4 text-center space-y-1.5 text-xs font-mono text-amber-300",children:[M.jsx("span",{children:"⚠️ Rendering layer preview..."}),M.jsx("span",{className:"text-[10px] text-slate-400",children:"Communicating with backend raster server"})]}),M.jsxs("svg",{className:"absolute inset-0 w-full h-full pointer-events-none",viewBox:"0 0 100 100",preserveAspectRatio:"none",children:[m&&m.map((j,Q)=>{const I=J(j);return M.jsx("circle",{cx:I.x,cy:I.y,r:"0.5",fill:"#34d399",opacity:"0.25"},Q)}),h.length>1&&M.jsx("polyline",{points:h.map(j=>`${J(j).x},${J(j).y}`).join(" "),fill:"none",stroke:"#10b981",strokeWidth:"1.2",strokeLinecap:"round",strokeLinejoin:"round",className:"filter drop-shadow-[0_0_4px_#10b981]"}),x&&(()=>{const j=J(x);return M.jsxs("g",{transform:`translate(${j.x},${j.y})`,children:[M.jsx("circle",{r:"2.4",fill:"#10b981",stroke:"#fff",strokeWidth:"0.6"}),M.jsx("circle",{r:"4.5",fill:"none",stroke:"#10b981",strokeWidth:"0.5",strokeDasharray:"1.5 1.5"}),M.jsx("text",{y:"-3.5",fontSize:"2.8",fill:"#10b981",textAnchor:"middle",fontWeight:"bold",children:"ROVER"})]})})(),y&&(()=>{const j=J(y);return M.jsxs("g",{transform:`translate(${j.x},${j.y})`,children:[M.jsx("circle",{r:"2.4",fill:"#00d2ff",stroke:"#fff",strokeWidth:"0.6"}),M.jsx("circle",{r:"4.5",fill:"none",stroke:"#00d2ff",strokeWidth:"0.5",strokeDasharray:"1.5 1.5"}),M.jsx("text",{y:"-3.5",fontSize:"2.8",fill:"#00d2ff",textAnchor:"middle",fontWeight:"bold",children:"GOAL"})]})})(),g.map(j=>{const Q=J(j.coords_pixel);return M.jsxs("g",{transform:`translate(${Q.x},${Q.y})`,onClick:I=>{I.stopPropagation(),w(j.coords_pixel)},className:"cursor-pointer pointer-events-auto hover:opacity-80",children:[M.jsx("polygon",{points:"0,-3.2 3.2,2.2 -3.2,2.2",fill:"#f59e0b",stroke:"#fff",strokeWidth:"0.4"}),M.jsx("text",{y:"5.0",fontSize:"2.2",fill:"#f59e0b",textAnchor:"middle",fontWeight:"bold",children:j.id.split("-").pop()})]},j.id)})]})]}):M.jsxs("div",{className:"flex flex-col items-center space-y-2 text-slate-600",children:[M.jsx(v_,{className:"w-10 h-10"}),M.jsx("span",{className:"text-xs font-mono",children:"No terrain raster loaded"})]}),M.jsxs("div",{className:"absolute bottom-2 left-2 bg-mars-950/90 backdrop-blur border border-mars-700/50 rounded px-2.5 py-1 text-[10px] font-mono text-slate-300 flex items-center space-x-3 pointer-events-none",children:[M.jsxs("span",{className:"flex items-center space-x-1",children:[M.jsx(g_,{className:"w-3 h-3 text-mars-400"}),M.jsxs("span",{children:["X:",(z==null?void 0:z.x)??"--"," Y:",(z==null?void 0:z.y)??"--"]})]}),M.jsx("span",{className:"text-slate-500",children:"|"}),M.jsxs("span",{className:"text-emerald-400",children:["R:[",x[0],",",x[1],"]"]}),M.jsxs("span",{className:"text-cyan-400",children:["G:[",y[0],",",y[1],"]"]})]})]})]}),(b==="split"||b==="3d")&&M.jsx("div",{className:"min-h-[480px] flex flex-col",children:T})]})]})};/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const Wd="170",H_=0,Hp=1,V_=2,R0=1,P0=2,ki=3,Sr=0,Dn=1,zi=2,xr=0,ks=1,Vp=2,Gp=3,Wp=4,G_=5,Xr=100,W_=101,j_=102,X_=103,$_=104,q_=200,Y_=201,K_=202,Z_=203,nd=204,id=205,Q_=206,J_=207,ex=208,tx=209,nx=210,ix=211,rx=212,sx=213,ax=214,rd=0,sd=1,ad=2,Hs=3,od=4,ld=5,cd=6,ud=7,N0=0,ox=1,lx=2,yr=0,cx=1,ux=2,dx=3,fx=4,hx=5,px=6,mx=7,L0=300,Vs=301,Gs=302,dd=303,fd=304,Il=306,hd=1e3,Bi=1001,pd=1002,di=1003,gx=1004,Jo=1005,xi=1006,Eu=1007,qr=1008,Wi=1009,D0=1010,I0=1011,ka=1012,jd=1013,Yr=1014,Hi=1015,Ba=1016,Xd=1017,$d=1018,Ws=1020,U0=35902,F0=1021,O0=1022,ui=1023,k0=1024,z0=1025,zs=1026,js=1027,B0=1028,qd=1029,H0=1030,Yd=1031,Kd=1033,Ml=33776,El=33777,wl=33778,Tl=33779,md=35840,gd=35841,vd=35842,_d=35843,xd=36196,yd=37492,Sd=37496,Md=37808,Ed=37809,wd=37810,Td=37811,Ad=37812,bd=37813,Cd=37814,Rd=37815,Pd=37816,Nd=37817,Ld=37818,Dd=37819,Id=37820,Ud=37821,Al=36492,Fd=36494,Od=36495,V0=36283,kd=36284,zd=36285,Bd=36286,vx=3200,_x=3201,G0=0,xx=1,_r="",Kn="srgb",$s="srgb-linear",Ul="linear",Nt="srgb",Ms=7680,jp=519,yx=512,Sx=513,Mx=514,W0=515,Ex=516,wx=517,Tx=518,Ax=519,Xp=35044,$p="300 es",Vi=2e3,Rl=2001;class qs{addEventListener(e,n){this._listeners===void 0&&(this._listeners={});const r=this._listeners;r[e]===void 0&&(r[e]=[]),r[e].indexOf(n)===-1&&r[e].push(n)}hasEventListener(e,n){if(this._listeners===void 0)return!1;const r=this._listeners;return r[e]!==void 0&&r[e].indexOf(n)!==-1}removeEventListener(e,n){if(this._listeners===void 0)return;const o=this._listeners[e];if(o!==void 0){const c=o.indexOf(n);c!==-1&&o.splice(c,1)}}dispatchEvent(e){if(this._listeners===void 0)return;const r=this._listeners[e.type];if(r!==void 0){e.target=this;const o=r.slice(0);for(let c=0,u=o.length;c<u;c++)o[c].call(this,e);e.target=null}}}const pn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],wu=Math.PI/180,Hd=180/Math.PI;function Ha(){const s=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0,r=Math.random()*4294967295|0;return(pn[s&255]+pn[s>>8&255]+pn[s>>16&255]+pn[s>>24&255]+"-"+pn[e&255]+pn[e>>8&255]+"-"+pn[e>>16&15|64]+pn[e>>24&255]+"-"+pn[n&63|128]+pn[n>>8&255]+"-"+pn[n>>16&255]+pn[n>>24&255]+pn[r&255]+pn[r>>8&255]+pn[r>>16&255]+pn[r>>24&255]).toLowerCase()}function Ln(s,e,n){return Math.max(e,Math.min(n,s))}function bx(s,e){return(s%e+e)%e}function Tu(s,e,n){return(1-n)*s+n*e}function Ra(s,e){switch(e.constructor){case Float32Array:return s;case Uint32Array:return s/4294967295;case Uint16Array:return s/65535;case Uint8Array:return s/255;case Int32Array:return Math.max(s/2147483647,-1);case Int16Array:return Math.max(s/32767,-1);case Int8Array:return Math.max(s/127,-1);default:throw new Error("Invalid component type.")}}function Nn(s,e){switch(e.constructor){case Float32Array:return s;case Uint32Array:return Math.round(s*4294967295);case Uint16Array:return Math.round(s*65535);case Uint8Array:return Math.round(s*255);case Int32Array:return Math.round(s*2147483647);case Int16Array:return Math.round(s*32767);case Int8Array:return Math.round(s*127);default:throw new Error("Invalid component type.")}}class xt{constructor(e=0,n=0){xt.prototype.isVector2=!0,this.x=e,this.y=n}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,n){return this.x=e,this.y=n,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,n){switch(e){case 0:this.x=n;break;case 1:this.y=n;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,n){return this.x=e.x+n.x,this.y=e.y+n.y,this}addScaledVector(e,n){return this.x+=e.x*n,this.y+=e.y*n,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,n){return this.x=e.x-n.x,this.y=e.y-n.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const n=this.x,r=this.y,o=e.elements;return this.x=o[0]*n+o[3]*r+o[6],this.y=o[1]*n+o[4]*r+o[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,n){return this.x=Math.max(e.x,Math.min(n.x,this.x)),this.y=Math.max(e.y,Math.min(n.y,this.y)),this}clampScalar(e,n){return this.x=Math.max(e,Math.min(n,this.x)),this.y=Math.max(e,Math.min(n,this.y)),this}clampLength(e,n){const r=this.length();return this.divideScalar(r||1).multiplyScalar(Math.max(e,Math.min(n,r)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const n=Math.sqrt(this.lengthSq()*e.lengthSq());if(n===0)return Math.PI/2;const r=this.dot(e)/n;return Math.acos(Ln(r,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const n=this.x-e.x,r=this.y-e.y;return n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,n){return this.x+=(e.x-this.x)*n,this.y+=(e.y-this.y)*n,this}lerpVectors(e,n,r){return this.x=e.x+(n.x-e.x)*r,this.y=e.y+(n.y-e.y)*r,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,n=0){return this.x=e[n],this.y=e[n+1],this}toArray(e=[],n=0){return e[n]=this.x,e[n+1]=this.y,e}fromBufferAttribute(e,n){return this.x=e.getX(n),this.y=e.getY(n),this}rotateAround(e,n){const r=Math.cos(n),o=Math.sin(n),c=this.x-e.x,u=this.y-e.y;return this.x=c*r-u*o+e.x,this.y=c*o+u*r+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class ot{constructor(e,n,r,o,c,u,d,h,m){ot.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,n,r,o,c,u,d,h,m)}set(e,n,r,o,c,u,d,h,m){const g=this.elements;return g[0]=e,g[1]=o,g[2]=d,g[3]=n,g[4]=c,g[5]=h,g[6]=r,g[7]=u,g[8]=m,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const n=this.elements,r=e.elements;return n[0]=r[0],n[1]=r[1],n[2]=r[2],n[3]=r[3],n[4]=r[4],n[5]=r[5],n[6]=r[6],n[7]=r[7],n[8]=r[8],this}extractBasis(e,n,r){return e.setFromMatrix3Column(this,0),n.setFromMatrix3Column(this,1),r.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const n=e.elements;return this.set(n[0],n[4],n[8],n[1],n[5],n[9],n[2],n[6],n[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,n){const r=e.elements,o=n.elements,c=this.elements,u=r[0],d=r[3],h=r[6],m=r[1],g=r[4],x=r[7],y=r[2],S=r[5],w=r[8],T=o[0],_=o[3],v=o[6],N=o[1],L=o[4],b=o[7],W=o[2],O=o[5],U=o[8];return c[0]=u*T+d*N+h*W,c[3]=u*_+d*L+h*O,c[6]=u*v+d*b+h*U,c[1]=m*T+g*N+x*W,c[4]=m*_+g*L+x*O,c[7]=m*v+g*b+x*U,c[2]=y*T+S*N+w*W,c[5]=y*_+S*L+w*O,c[8]=y*v+S*b+w*U,this}multiplyScalar(e){const n=this.elements;return n[0]*=e,n[3]*=e,n[6]*=e,n[1]*=e,n[4]*=e,n[7]*=e,n[2]*=e,n[5]*=e,n[8]*=e,this}determinant(){const e=this.elements,n=e[0],r=e[1],o=e[2],c=e[3],u=e[4],d=e[5],h=e[6],m=e[7],g=e[8];return n*u*g-n*d*m-r*c*g+r*d*h+o*c*m-o*u*h}invert(){const e=this.elements,n=e[0],r=e[1],o=e[2],c=e[3],u=e[4],d=e[5],h=e[6],m=e[7],g=e[8],x=g*u-d*m,y=d*h-g*c,S=m*c-u*h,w=n*x+r*y+o*S;if(w===0)return this.set(0,0,0,0,0,0,0,0,0);const T=1/w;return e[0]=x*T,e[1]=(o*m-g*r)*T,e[2]=(d*r-o*u)*T,e[3]=y*T,e[4]=(g*n-o*h)*T,e[5]=(o*c-d*n)*T,e[6]=S*T,e[7]=(r*h-m*n)*T,e[8]=(u*n-r*c)*T,this}transpose(){let e;const n=this.elements;return e=n[1],n[1]=n[3],n[3]=e,e=n[2],n[2]=n[6],n[6]=e,e=n[5],n[5]=n[7],n[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const n=this.elements;return e[0]=n[0],e[1]=n[3],e[2]=n[6],e[3]=n[1],e[4]=n[4],e[5]=n[7],e[6]=n[2],e[7]=n[5],e[8]=n[8],this}setUvTransform(e,n,r,o,c,u,d){const h=Math.cos(c),m=Math.sin(c);return this.set(r*h,r*m,-r*(h*u+m*d)+u+e,-o*m,o*h,-o*(-m*u+h*d)+d+n,0,0,1),this}scale(e,n){return this.premultiply(Au.makeScale(e,n)),this}rotate(e){return this.premultiply(Au.makeRotation(-e)),this}translate(e,n){return this.premultiply(Au.makeTranslation(e,n)),this}makeTranslation(e,n){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,n,0,0,1),this}makeRotation(e){const n=Math.cos(e),r=Math.sin(e);return this.set(n,-r,0,r,n,0,0,0,1),this}makeScale(e,n){return this.set(e,0,0,0,n,0,0,0,1),this}equals(e){const n=this.elements,r=e.elements;for(let o=0;o<9;o++)if(n[o]!==r[o])return!1;return!0}fromArray(e,n=0){for(let r=0;r<9;r++)this.elements[r]=e[r+n];return this}toArray(e=[],n=0){const r=this.elements;return e[n]=r[0],e[n+1]=r[1],e[n+2]=r[2],e[n+3]=r[3],e[n+4]=r[4],e[n+5]=r[5],e[n+6]=r[6],e[n+7]=r[7],e[n+8]=r[8],e}clone(){return new this.constructor().fromArray(this.elements)}}const Au=new ot;function j0(s){for(let e=s.length-1;e>=0;--e)if(s[e]>=65535)return!0;return!1}function za(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function Cx(){const s=za("canvas");return s.style.display="block",s}const qp={};function Fa(s){s in qp||(qp[s]=!0,console.warn(s))}function Rx(s,e,n){return new Promise(function(r,o){function c(){switch(s.clientWaitSync(e,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:o();break;case s.TIMEOUT_EXPIRED:setTimeout(c,n);break;default:r()}}setTimeout(c,n)})}function Px(s){const e=s.elements;e[2]=.5*e[2]+.5*e[3],e[6]=.5*e[6]+.5*e[7],e[10]=.5*e[10]+.5*e[11],e[14]=.5*e[14]+.5*e[15]}function Nx(s){const e=s.elements;e[11]===-1?(e[10]=-e[10]-1,e[14]=-e[14]):(e[10]=-e[10],e[14]=-e[14]+1)}const Mt={enabled:!0,workingColorSpace:$s,spaces:{},convert:function(s,e,n){return this.enabled===!1||e===n||!e||!n||(this.spaces[e].transfer===Nt&&(s.r=Gi(s.r),s.g=Gi(s.g),s.b=Gi(s.b)),this.spaces[e].primaries!==this.spaces[n].primaries&&(s.applyMatrix3(this.spaces[e].toXYZ),s.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===Nt&&(s.r=Bs(s.r),s.g=Bs(s.g),s.b=Bs(s.b))),s},fromWorkingColorSpace:function(s,e){return this.convert(s,this.workingColorSpace,e)},toWorkingColorSpace:function(s,e){return this.convert(s,e,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===_r?Ul:this.spaces[s].transfer},getLuminanceCoefficients:function(s,e=this.workingColorSpace){return s.fromArray(this.spaces[e].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,e,n){return s.copy(this.spaces[e].toXYZ).multiply(this.spaces[n].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}};function Gi(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Bs(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}const Yp=[.64,.33,.3,.6,.15,.06],Kp=[.2126,.7152,.0722],Zp=[.3127,.329],Qp=new ot().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Jp=new ot().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);Mt.define({[$s]:{primaries:Yp,whitePoint:Zp,transfer:Ul,toXYZ:Qp,fromXYZ:Jp,luminanceCoefficients:Kp,workingColorSpaceConfig:{unpackColorSpace:Kn},outputColorSpaceConfig:{drawingBufferColorSpace:Kn}},[Kn]:{primaries:Yp,whitePoint:Zp,transfer:Nt,toXYZ:Qp,fromXYZ:Jp,luminanceCoefficients:Kp,outputColorSpaceConfig:{drawingBufferColorSpace:Kn}}});let Es;class Lx{static getDataURL(e){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Es===void 0&&(Es=za("canvas")),Es.width=e.width,Es.height=e.height;const r=Es.getContext("2d");e instanceof ImageData?r.putImageData(e,0,0):r.drawImage(e,0,0,e.width,e.height),n=Es}return n.width>2048||n.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",e),n.toDataURL("image/jpeg",.6)):n.toDataURL("image/png")}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const n=za("canvas");n.width=e.width,n.height=e.height;const r=n.getContext("2d");r.drawImage(e,0,0,e.width,e.height);const o=r.getImageData(0,0,e.width,e.height),c=o.data;for(let u=0;u<c.length;u++)c[u]=Gi(c[u]/255)*255;return r.putImageData(o,0,0),n}else if(e.data){const n=e.data.slice(0);for(let r=0;r<n.length;r++)n instanceof Uint8Array||n instanceof Uint8ClampedArray?n[r]=Math.floor(Gi(n[r]/255)*255):n[r]=Gi(n[r]);return{data:n,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let Dx=0;class X0{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Dx++}),this.uuid=Ha(),this.data=e,this.dataReady=!0,this.version=0}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const n=e===void 0||typeof e=="string";if(!n&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const r={uuid:this.uuid,url:""},o=this.data;if(o!==null){let c;if(Array.isArray(o)){c=[];for(let u=0,d=o.length;u<d;u++)o[u].isDataTexture?c.push(bu(o[u].image)):c.push(bu(o[u]))}else c=bu(o);r.url=c}return n||(e.images[this.uuid]=r),r}}function bu(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Lx.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let Ix=0;class Mn extends qs{constructor(e=Mn.DEFAULT_IMAGE,n=Mn.DEFAULT_MAPPING,r=Bi,o=Bi,c=xi,u=qr,d=ui,h=Wi,m=Mn.DEFAULT_ANISOTROPY,g=_r){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Ix++}),this.uuid=Ha(),this.name="",this.source=new X0(e),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=o,this.magFilter=c,this.minFilter=u,this.anisotropy=m,this.format=d,this.internalFormat=null,this.type=h,this.offset=new xt(0,0),this.repeat=new xt(1,1),this.center=new xt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ot,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=g,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}toJSON(e){const n=e===void 0||typeof e=="string";if(!n&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const r={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(r.userData=this.userData),n||(e.textures[this.uuid]=r),r}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==L0)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case hd:e.x=e.x-Math.floor(e.x);break;case Bi:e.x=e.x<0?0:1;break;case pd:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case hd:e.y=e.y-Math.floor(e.y);break;case Bi:e.y=e.y<0?0:1;break;case pd:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}Mn.DEFAULT_IMAGE=null;Mn.DEFAULT_MAPPING=L0;Mn.DEFAULT_ANISOTROPY=1;class Vt{constructor(e=0,n=0,r=0,o=1){Vt.prototype.isVector4=!0,this.x=e,this.y=n,this.z=r,this.w=o}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,n,r,o){return this.x=e,this.y=n,this.z=r,this.w=o,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,n){switch(e){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;case 3:this.w=n;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,n){return this.x=e.x+n.x,this.y=e.y+n.y,this.z=e.z+n.z,this.w=e.w+n.w,this}addScaledVector(e,n){return this.x+=e.x*n,this.y+=e.y*n,this.z+=e.z*n,this.w+=e.w*n,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,n){return this.x=e.x-n.x,this.y=e.y-n.y,this.z=e.z-n.z,this.w=e.w-n.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const n=this.x,r=this.y,o=this.z,c=this.w,u=e.elements;return this.x=u[0]*n+u[4]*r+u[8]*o+u[12]*c,this.y=u[1]*n+u[5]*r+u[9]*o+u[13]*c,this.z=u[2]*n+u[6]*r+u[10]*o+u[14]*c,this.w=u[3]*n+u[7]*r+u[11]*o+u[15]*c,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const n=Math.sqrt(1-e.w*e.w);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let n,r,o,c;const h=e.elements,m=h[0],g=h[4],x=h[8],y=h[1],S=h[5],w=h[9],T=h[2],_=h[6],v=h[10];if(Math.abs(g-y)<.01&&Math.abs(x-T)<.01&&Math.abs(w-_)<.01){if(Math.abs(g+y)<.1&&Math.abs(x+T)<.1&&Math.abs(w+_)<.1&&Math.abs(m+S+v-3)<.1)return this.set(1,0,0,0),this;n=Math.PI;const L=(m+1)/2,b=(S+1)/2,W=(v+1)/2,O=(g+y)/4,U=(x+T)/4,z=(w+_)/4;return L>b&&L>W?L<.01?(r=0,o=.707106781,c=.707106781):(r=Math.sqrt(L),o=O/r,c=U/r):b>W?b<.01?(r=.707106781,o=0,c=.707106781):(o=Math.sqrt(b),r=O/o,c=z/o):W<.01?(r=.707106781,o=.707106781,c=0):(c=Math.sqrt(W),r=U/c,o=z/c),this.set(r,o,c,n),this}let N=Math.sqrt((_-w)*(_-w)+(x-T)*(x-T)+(y-g)*(y-g));return Math.abs(N)<.001&&(N=1),this.x=(_-w)/N,this.y=(x-T)/N,this.z=(y-g)/N,this.w=Math.acos((m+S+v-1)/2),this}setFromMatrixPosition(e){const n=e.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this.w=n[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,n){return this.x=Math.max(e.x,Math.min(n.x,this.x)),this.y=Math.max(e.y,Math.min(n.y,this.y)),this.z=Math.max(e.z,Math.min(n.z,this.z)),this.w=Math.max(e.w,Math.min(n.w,this.w)),this}clampScalar(e,n){return this.x=Math.max(e,Math.min(n,this.x)),this.y=Math.max(e,Math.min(n,this.y)),this.z=Math.max(e,Math.min(n,this.z)),this.w=Math.max(e,Math.min(n,this.w)),this}clampLength(e,n){const r=this.length();return this.divideScalar(r||1).multiplyScalar(Math.max(e,Math.min(n,r)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,n){return this.x+=(e.x-this.x)*n,this.y+=(e.y-this.y)*n,this.z+=(e.z-this.z)*n,this.w+=(e.w-this.w)*n,this}lerpVectors(e,n,r){return this.x=e.x+(n.x-e.x)*r,this.y=e.y+(n.y-e.y)*r,this.z=e.z+(n.z-e.z)*r,this.w=e.w+(n.w-e.w)*r,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,n=0){return this.x=e[n],this.y=e[n+1],this.z=e[n+2],this.w=e[n+3],this}toArray(e=[],n=0){return e[n]=this.x,e[n+1]=this.y,e[n+2]=this.z,e[n+3]=this.w,e}fromBufferAttribute(e,n){return this.x=e.getX(n),this.y=e.getY(n),this.z=e.getZ(n),this.w=e.getW(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class Ux extends qs{constructor(e=1,n=1,r={}){super(),this.isRenderTarget=!0,this.width=e,this.height=n,this.depth=1,this.scissor=new Vt(0,0,e,n),this.scissorTest=!1,this.viewport=new Vt(0,0,e,n);const o={width:e,height:n,depth:1};r=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:xi,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},r);const c=new Mn(o,r.mapping,r.wrapS,r.wrapT,r.magFilter,r.minFilter,r.format,r.type,r.anisotropy,r.colorSpace);c.flipY=!1,c.generateMipmaps=r.generateMipmaps,c.internalFormat=r.internalFormat,this.textures=[];const u=r.count;for(let d=0;d<u;d++)this.textures[d]=c.clone(),this.textures[d].isRenderTargetTexture=!0;this.depthBuffer=r.depthBuffer,this.stencilBuffer=r.stencilBuffer,this.resolveDepthBuffer=r.resolveDepthBuffer,this.resolveStencilBuffer=r.resolveStencilBuffer,this.depthTexture=r.depthTexture,this.samples=r.samples}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}setSize(e,n,r=1){if(this.width!==e||this.height!==n||this.depth!==r){this.width=e,this.height=n,this.depth=r;for(let o=0,c=this.textures.length;o<c;o++)this.textures[o].image.width=e,this.textures[o].image.height=n,this.textures[o].image.depth=r;this.dispose()}this.viewport.set(0,0,e,n),this.scissor.set(0,0,e,n)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let r=0,o=e.textures.length;r<o;r++)this.textures[r]=e.textures[r].clone(),this.textures[r].isRenderTargetTexture=!0;const n=Object.assign({},e.texture.image);return this.texture.source=new X0(n),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Kr extends Ux{constructor(e=1,n=1,r={}){super(e,n,r),this.isWebGLRenderTarget=!0}}class $0 extends Mn{constructor(e=null,n=1,r=1,o=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:n,height:r,depth:o},this.magFilter=di,this.minFilter=di,this.wrapR=Bi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class Fx extends Mn{constructor(e=null,n=1,r=1,o=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:n,height:r,depth:o},this.magFilter=di,this.minFilter=di,this.wrapR=Bi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Va{constructor(e=0,n=0,r=0,o=1){this.isQuaternion=!0,this._x=e,this._y=n,this._z=r,this._w=o}static slerpFlat(e,n,r,o,c,u,d){let h=r[o+0],m=r[o+1],g=r[o+2],x=r[o+3];const y=c[u+0],S=c[u+1],w=c[u+2],T=c[u+3];if(d===0){e[n+0]=h,e[n+1]=m,e[n+2]=g,e[n+3]=x;return}if(d===1){e[n+0]=y,e[n+1]=S,e[n+2]=w,e[n+3]=T;return}if(x!==T||h!==y||m!==S||g!==w){let _=1-d;const v=h*y+m*S+g*w+x*T,N=v>=0?1:-1,L=1-v*v;if(L>Number.EPSILON){const W=Math.sqrt(L),O=Math.atan2(W,v*N);_=Math.sin(_*O)/W,d=Math.sin(d*O)/W}const b=d*N;if(h=h*_+y*b,m=m*_+S*b,g=g*_+w*b,x=x*_+T*b,_===1-d){const W=1/Math.sqrt(h*h+m*m+g*g+x*x);h*=W,m*=W,g*=W,x*=W}}e[n]=h,e[n+1]=m,e[n+2]=g,e[n+3]=x}static multiplyQuaternionsFlat(e,n,r,o,c,u){const d=r[o],h=r[o+1],m=r[o+2],g=r[o+3],x=c[u],y=c[u+1],S=c[u+2],w=c[u+3];return e[n]=d*w+g*x+h*S-m*y,e[n+1]=h*w+g*y+m*x-d*S,e[n+2]=m*w+g*S+d*y-h*x,e[n+3]=g*w-d*x-h*y-m*S,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,n,r,o){return this._x=e,this._y=n,this._z=r,this._w=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,n=!0){const r=e._x,o=e._y,c=e._z,u=e._order,d=Math.cos,h=Math.sin,m=d(r/2),g=d(o/2),x=d(c/2),y=h(r/2),S=h(o/2),w=h(c/2);switch(u){case"XYZ":this._x=y*g*x+m*S*w,this._y=m*S*x-y*g*w,this._z=m*g*w+y*S*x,this._w=m*g*x-y*S*w;break;case"YXZ":this._x=y*g*x+m*S*w,this._y=m*S*x-y*g*w,this._z=m*g*w-y*S*x,this._w=m*g*x+y*S*w;break;case"ZXY":this._x=y*g*x-m*S*w,this._y=m*S*x+y*g*w,this._z=m*g*w+y*S*x,this._w=m*g*x-y*S*w;break;case"ZYX":this._x=y*g*x-m*S*w,this._y=m*S*x+y*g*w,this._z=m*g*w-y*S*x,this._w=m*g*x+y*S*w;break;case"YZX":this._x=y*g*x+m*S*w,this._y=m*S*x+y*g*w,this._z=m*g*w-y*S*x,this._w=m*g*x-y*S*w;break;case"XZY":this._x=y*g*x-m*S*w,this._y=m*S*x-y*g*w,this._z=m*g*w+y*S*x,this._w=m*g*x+y*S*w;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+u)}return n===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,n){const r=n/2,o=Math.sin(r);return this._x=e.x*o,this._y=e.y*o,this._z=e.z*o,this._w=Math.cos(r),this._onChangeCallback(),this}setFromRotationMatrix(e){const n=e.elements,r=n[0],o=n[4],c=n[8],u=n[1],d=n[5],h=n[9],m=n[2],g=n[6],x=n[10],y=r+d+x;if(y>0){const S=.5/Math.sqrt(y+1);this._w=.25/S,this._x=(g-h)*S,this._y=(c-m)*S,this._z=(u-o)*S}else if(r>d&&r>x){const S=2*Math.sqrt(1+r-d-x);this._w=(g-h)/S,this._x=.25*S,this._y=(o+u)/S,this._z=(c+m)/S}else if(d>x){const S=2*Math.sqrt(1+d-r-x);this._w=(c-m)/S,this._x=(o+u)/S,this._y=.25*S,this._z=(h+g)/S}else{const S=2*Math.sqrt(1+x-r-d);this._w=(u-o)/S,this._x=(c+m)/S,this._y=(h+g)/S,this._z=.25*S}return this._onChangeCallback(),this}setFromUnitVectors(e,n){let r=e.dot(n)+1;return r<Number.EPSILON?(r=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=r):(this._x=0,this._y=-e.z,this._z=e.y,this._w=r)):(this._x=e.y*n.z-e.z*n.y,this._y=e.z*n.x-e.x*n.z,this._z=e.x*n.y-e.y*n.x,this._w=r),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Ln(this.dot(e),-1,1)))}rotateTowards(e,n){const r=this.angleTo(e);if(r===0)return this;const o=Math.min(1,n/r);return this.slerp(e,o),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,n){const r=e._x,o=e._y,c=e._z,u=e._w,d=n._x,h=n._y,m=n._z,g=n._w;return this._x=r*g+u*d+o*m-c*h,this._y=o*g+u*h+c*d-r*m,this._z=c*g+u*m+r*h-o*d,this._w=u*g-r*d-o*h-c*m,this._onChangeCallback(),this}slerp(e,n){if(n===0)return this;if(n===1)return this.copy(e);const r=this._x,o=this._y,c=this._z,u=this._w;let d=u*e._w+r*e._x+o*e._y+c*e._z;if(d<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,d=-d):this.copy(e),d>=1)return this._w=u,this._x=r,this._y=o,this._z=c,this;const h=1-d*d;if(h<=Number.EPSILON){const S=1-n;return this._w=S*u+n*this._w,this._x=S*r+n*this._x,this._y=S*o+n*this._y,this._z=S*c+n*this._z,this.normalize(),this}const m=Math.sqrt(h),g=Math.atan2(m,d),x=Math.sin((1-n)*g)/m,y=Math.sin(n*g)/m;return this._w=u*x+this._w*y,this._x=r*x+this._x*y,this._y=o*x+this._y*y,this._z=c*x+this._z*y,this._onChangeCallback(),this}slerpQuaternions(e,n,r){return this.copy(e).slerp(n,r)}random(){const e=2*Math.PI*Math.random(),n=2*Math.PI*Math.random(),r=Math.random(),o=Math.sqrt(1-r),c=Math.sqrt(r);return this.set(o*Math.sin(e),o*Math.cos(e),c*Math.sin(n),c*Math.cos(n))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,n=0){return this._x=e[n],this._y=e[n+1],this._z=e[n+2],this._w=e[n+3],this._onChangeCallback(),this}toArray(e=[],n=0){return e[n]=this._x,e[n+1]=this._y,e[n+2]=this._z,e[n+3]=this._w,e}fromBufferAttribute(e,n){return this._x=e.getX(n),this._y=e.getY(n),this._z=e.getZ(n),this._w=e.getW(n),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class re{constructor(e=0,n=0,r=0){re.prototype.isVector3=!0,this.x=e,this.y=n,this.z=r}set(e,n,r){return r===void 0&&(r=this.z),this.x=e,this.y=n,this.z=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,n){switch(e){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,n){return this.x=e.x+n.x,this.y=e.y+n.y,this.z=e.z+n.z,this}addScaledVector(e,n){return this.x+=e.x*n,this.y+=e.y*n,this.z+=e.z*n,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,n){return this.x=e.x-n.x,this.y=e.y-n.y,this.z=e.z-n.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,n){return this.x=e.x*n.x,this.y=e.y*n.y,this.z=e.z*n.z,this}applyEuler(e){return this.applyQuaternion(em.setFromEuler(e))}applyAxisAngle(e,n){return this.applyQuaternion(em.setFromAxisAngle(e,n))}applyMatrix3(e){const n=this.x,r=this.y,o=this.z,c=e.elements;return this.x=c[0]*n+c[3]*r+c[6]*o,this.y=c[1]*n+c[4]*r+c[7]*o,this.z=c[2]*n+c[5]*r+c[8]*o,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const n=this.x,r=this.y,o=this.z,c=e.elements,u=1/(c[3]*n+c[7]*r+c[11]*o+c[15]);return this.x=(c[0]*n+c[4]*r+c[8]*o+c[12])*u,this.y=(c[1]*n+c[5]*r+c[9]*o+c[13])*u,this.z=(c[2]*n+c[6]*r+c[10]*o+c[14])*u,this}applyQuaternion(e){const n=this.x,r=this.y,o=this.z,c=e.x,u=e.y,d=e.z,h=e.w,m=2*(u*o-d*r),g=2*(d*n-c*o),x=2*(c*r-u*n);return this.x=n+h*m+u*x-d*g,this.y=r+h*g+d*m-c*x,this.z=o+h*x+c*g-u*m,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const n=this.x,r=this.y,o=this.z,c=e.elements;return this.x=c[0]*n+c[4]*r+c[8]*o,this.y=c[1]*n+c[5]*r+c[9]*o,this.z=c[2]*n+c[6]*r+c[10]*o,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,n){return this.x=Math.max(e.x,Math.min(n.x,this.x)),this.y=Math.max(e.y,Math.min(n.y,this.y)),this.z=Math.max(e.z,Math.min(n.z,this.z)),this}clampScalar(e,n){return this.x=Math.max(e,Math.min(n,this.x)),this.y=Math.max(e,Math.min(n,this.y)),this.z=Math.max(e,Math.min(n,this.z)),this}clampLength(e,n){const r=this.length();return this.divideScalar(r||1).multiplyScalar(Math.max(e,Math.min(n,r)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,n){return this.x+=(e.x-this.x)*n,this.y+=(e.y-this.y)*n,this.z+=(e.z-this.z)*n,this}lerpVectors(e,n,r){return this.x=e.x+(n.x-e.x)*r,this.y=e.y+(n.y-e.y)*r,this.z=e.z+(n.z-e.z)*r,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,n){const r=e.x,o=e.y,c=e.z,u=n.x,d=n.y,h=n.z;return this.x=o*h-c*d,this.y=c*u-r*h,this.z=r*d-o*u,this}projectOnVector(e){const n=e.lengthSq();if(n===0)return this.set(0,0,0);const r=e.dot(this)/n;return this.copy(e).multiplyScalar(r)}projectOnPlane(e){return Cu.copy(this).projectOnVector(e),this.sub(Cu)}reflect(e){return this.sub(Cu.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const n=Math.sqrt(this.lengthSq()*e.lengthSq());if(n===0)return Math.PI/2;const r=this.dot(e)/n;return Math.acos(Ln(r,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const n=this.x-e.x,r=this.y-e.y,o=this.z-e.z;return n*n+r*r+o*o}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,n,r){const o=Math.sin(n)*e;return this.x=o*Math.sin(r),this.y=Math.cos(n)*e,this.z=o*Math.cos(r),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,n,r){return this.x=e*Math.sin(n),this.y=r,this.z=e*Math.cos(n),this}setFromMatrixPosition(e){const n=e.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this}setFromMatrixScale(e){const n=this.setFromMatrixColumn(e,0).length(),r=this.setFromMatrixColumn(e,1).length(),o=this.setFromMatrixColumn(e,2).length();return this.x=n,this.y=r,this.z=o,this}setFromMatrixColumn(e,n){return this.fromArray(e.elements,n*4)}setFromMatrix3Column(e,n){return this.fromArray(e.elements,n*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,n=0){return this.x=e[n],this.y=e[n+1],this.z=e[n+2],this}toArray(e=[],n=0){return e[n]=this.x,e[n+1]=this.y,e[n+2]=this.z,e}fromBufferAttribute(e,n){return this.x=e.getX(n),this.y=e.getY(n),this.z=e.getZ(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,n=Math.random()*2-1,r=Math.sqrt(1-n*n);return this.x=r*Math.cos(e),this.y=n,this.z=r*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const Cu=new re,em=new Va;class Ga{constructor(e=new re(1/0,1/0,1/0),n=new re(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=n}set(e,n){return this.min.copy(e),this.max.copy(n),this}setFromArray(e){this.makeEmpty();for(let n=0,r=e.length;n<r;n+=3)this.expandByPoint(ai.fromArray(e,n));return this}setFromBufferAttribute(e){this.makeEmpty();for(let n=0,r=e.count;n<r;n++)this.expandByPoint(ai.fromBufferAttribute(e,n));return this}setFromPoints(e){this.makeEmpty();for(let n=0,r=e.length;n<r;n++)this.expandByPoint(e[n]);return this}setFromCenterAndSize(e,n){const r=ai.copy(n).multiplyScalar(.5);return this.min.copy(e).sub(r),this.max.copy(e).add(r),this}setFromObject(e,n=!1){return this.makeEmpty(),this.expandByObject(e,n)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,n=!1){e.updateWorldMatrix(!1,!1);const r=e.geometry;if(r!==void 0){const c=r.getAttribute("position");if(n===!0&&c!==void 0&&e.isInstancedMesh!==!0)for(let u=0,d=c.count;u<d;u++)e.isMesh===!0?e.getVertexPosition(u,ai):ai.fromBufferAttribute(c,u),ai.applyMatrix4(e.matrixWorld),this.expandByPoint(ai);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),el.copy(e.boundingBox)):(r.boundingBox===null&&r.computeBoundingBox(),el.copy(r.boundingBox)),el.applyMatrix4(e.matrixWorld),this.union(el)}const o=e.children;for(let c=0,u=o.length;c<u;c++)this.expandByObject(o[c],n);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,n){return n.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,ai),ai.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let n,r;return e.normal.x>0?(n=e.normal.x*this.min.x,r=e.normal.x*this.max.x):(n=e.normal.x*this.max.x,r=e.normal.x*this.min.x),e.normal.y>0?(n+=e.normal.y*this.min.y,r+=e.normal.y*this.max.y):(n+=e.normal.y*this.max.y,r+=e.normal.y*this.min.y),e.normal.z>0?(n+=e.normal.z*this.min.z,r+=e.normal.z*this.max.z):(n+=e.normal.z*this.max.z,r+=e.normal.z*this.min.z),n<=-e.constant&&r>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Pa),tl.subVectors(this.max,Pa),ws.subVectors(e.a,Pa),Ts.subVectors(e.b,Pa),As.subVectors(e.c,Pa),fr.subVectors(Ts,ws),hr.subVectors(As,Ts),kr.subVectors(ws,As);let n=[0,-fr.z,fr.y,0,-hr.z,hr.y,0,-kr.z,kr.y,fr.z,0,-fr.x,hr.z,0,-hr.x,kr.z,0,-kr.x,-fr.y,fr.x,0,-hr.y,hr.x,0,-kr.y,kr.x,0];return!Ru(n,ws,Ts,As,tl)||(n=[1,0,0,0,1,0,0,0,1],!Ru(n,ws,Ts,As,tl))?!1:(nl.crossVectors(fr,hr),n=[nl.x,nl.y,nl.z],Ru(n,ws,Ts,As,tl))}clampPoint(e,n){return n.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ai).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(ai).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Di[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Di[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Di[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Di[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Di[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Di[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Di[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Di[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Di),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}}const Di=[new re,new re,new re,new re,new re,new re,new re,new re],ai=new re,el=new Ga,ws=new re,Ts=new re,As=new re,fr=new re,hr=new re,kr=new re,Pa=new re,tl=new re,nl=new re,zr=new re;function Ru(s,e,n,r,o){for(let c=0,u=s.length-3;c<=u;c+=3){zr.fromArray(s,c);const d=o.x*Math.abs(zr.x)+o.y*Math.abs(zr.y)+o.z*Math.abs(zr.z),h=e.dot(zr),m=n.dot(zr),g=r.dot(zr);if(Math.max(-Math.max(h,m,g),Math.min(h,m,g))>d)return!1}return!0}const Ox=new Ga,Na=new re,Pu=new re;class Fl{constructor(e=new re,n=-1){this.isSphere=!0,this.center=e,this.radius=n}set(e,n){return this.center.copy(e),this.radius=n,this}setFromPoints(e,n){const r=this.center;n!==void 0?r.copy(n):Ox.setFromPoints(e).getCenter(r);let o=0;for(let c=0,u=e.length;c<u;c++)o=Math.max(o,r.distanceToSquared(e[c]));return this.radius=Math.sqrt(o),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const n=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=n*n}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,n){const r=this.center.distanceToSquared(e);return n.copy(e),r>this.radius*this.radius&&(n.sub(this.center).normalize(),n.multiplyScalar(this.radius).add(this.center)),n}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Na.subVectors(e,this.center);const n=Na.lengthSq();if(n>this.radius*this.radius){const r=Math.sqrt(n),o=(r-this.radius)*.5;this.center.addScaledVector(Na,o/r),this.radius+=o}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Pu.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Na.copy(e.center).add(Pu)),this.expandByPoint(Na.copy(e.center).sub(Pu))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}}const Ii=new re,Nu=new re,il=new re,pr=new re,Lu=new re,rl=new re,Du=new re;class q0{constructor(e=new re,n=new re(0,0,-1)){this.origin=e,this.direction=n}set(e,n){return this.origin.copy(e),this.direction.copy(n),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,n){return n.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Ii)),this}closestPointToPoint(e,n){n.subVectors(e,this.origin);const r=n.dot(this.direction);return r<0?n.copy(this.origin):n.copy(this.origin).addScaledVector(this.direction,r)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const n=Ii.subVectors(e,this.origin).dot(this.direction);return n<0?this.origin.distanceToSquared(e):(Ii.copy(this.origin).addScaledVector(this.direction,n),Ii.distanceToSquared(e))}distanceSqToSegment(e,n,r,o){Nu.copy(e).add(n).multiplyScalar(.5),il.copy(n).sub(e).normalize(),pr.copy(this.origin).sub(Nu);const c=e.distanceTo(n)*.5,u=-this.direction.dot(il),d=pr.dot(this.direction),h=-pr.dot(il),m=pr.lengthSq(),g=Math.abs(1-u*u);let x,y,S,w;if(g>0)if(x=u*h-d,y=u*d-h,w=c*g,x>=0)if(y>=-w)if(y<=w){const T=1/g;x*=T,y*=T,S=x*(x+u*y+2*d)+y*(u*x+y+2*h)+m}else y=c,x=Math.max(0,-(u*y+d)),S=-x*x+y*(y+2*h)+m;else y=-c,x=Math.max(0,-(u*y+d)),S=-x*x+y*(y+2*h)+m;else y<=-w?(x=Math.max(0,-(-u*c+d)),y=x>0?-c:Math.min(Math.max(-c,-h),c),S=-x*x+y*(y+2*h)+m):y<=w?(x=0,y=Math.min(Math.max(-c,-h),c),S=y*(y+2*h)+m):(x=Math.max(0,-(u*c+d)),y=x>0?c:Math.min(Math.max(-c,-h),c),S=-x*x+y*(y+2*h)+m);else y=u>0?-c:c,x=Math.max(0,-(u*y+d)),S=-x*x+y*(y+2*h)+m;return r&&r.copy(this.origin).addScaledVector(this.direction,x),o&&o.copy(Nu).addScaledVector(il,y),S}intersectSphere(e,n){Ii.subVectors(e.center,this.origin);const r=Ii.dot(this.direction),o=Ii.dot(Ii)-r*r,c=e.radius*e.radius;if(o>c)return null;const u=Math.sqrt(c-o),d=r-u,h=r+u;return h<0?null:d<0?this.at(h,n):this.at(d,n)}intersectsSphere(e){return this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const n=e.normal.dot(this.direction);if(n===0)return e.distanceToPoint(this.origin)===0?0:null;const r=-(this.origin.dot(e.normal)+e.constant)/n;return r>=0?r:null}intersectPlane(e,n){const r=this.distanceToPlane(e);return r===null?null:this.at(r,n)}intersectsPlane(e){const n=e.distanceToPoint(this.origin);return n===0||e.normal.dot(this.direction)*n<0}intersectBox(e,n){let r,o,c,u,d,h;const m=1/this.direction.x,g=1/this.direction.y,x=1/this.direction.z,y=this.origin;return m>=0?(r=(e.min.x-y.x)*m,o=(e.max.x-y.x)*m):(r=(e.max.x-y.x)*m,o=(e.min.x-y.x)*m),g>=0?(c=(e.min.y-y.y)*g,u=(e.max.y-y.y)*g):(c=(e.max.y-y.y)*g,u=(e.min.y-y.y)*g),r>u||c>o||((c>r||isNaN(r))&&(r=c),(u<o||isNaN(o))&&(o=u),x>=0?(d=(e.min.z-y.z)*x,h=(e.max.z-y.z)*x):(d=(e.max.z-y.z)*x,h=(e.min.z-y.z)*x),r>h||d>o)||((d>r||r!==r)&&(r=d),(h<o||o!==o)&&(o=h),o<0)?null:this.at(r>=0?r:o,n)}intersectsBox(e){return this.intersectBox(e,Ii)!==null}intersectTriangle(e,n,r,o,c){Lu.subVectors(n,e),rl.subVectors(r,e),Du.crossVectors(Lu,rl);let u=this.direction.dot(Du),d;if(u>0){if(o)return null;d=1}else if(u<0)d=-1,u=-u;else return null;pr.subVectors(this.origin,e);const h=d*this.direction.dot(rl.crossVectors(pr,rl));if(h<0)return null;const m=d*this.direction.dot(Lu.cross(pr));if(m<0||h+m>u)return null;const g=-d*pr.dot(Du);return g<0?null:this.at(g/u,c)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class Bt{constructor(e,n,r,o,c,u,d,h,m,g,x,y,S,w,T,_){Bt.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,n,r,o,c,u,d,h,m,g,x,y,S,w,T,_)}set(e,n,r,o,c,u,d,h,m,g,x,y,S,w,T,_){const v=this.elements;return v[0]=e,v[4]=n,v[8]=r,v[12]=o,v[1]=c,v[5]=u,v[9]=d,v[13]=h,v[2]=m,v[6]=g,v[10]=x,v[14]=y,v[3]=S,v[7]=w,v[11]=T,v[15]=_,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Bt().fromArray(this.elements)}copy(e){const n=this.elements,r=e.elements;return n[0]=r[0],n[1]=r[1],n[2]=r[2],n[3]=r[3],n[4]=r[4],n[5]=r[5],n[6]=r[6],n[7]=r[7],n[8]=r[8],n[9]=r[9],n[10]=r[10],n[11]=r[11],n[12]=r[12],n[13]=r[13],n[14]=r[14],n[15]=r[15],this}copyPosition(e){const n=this.elements,r=e.elements;return n[12]=r[12],n[13]=r[13],n[14]=r[14],this}setFromMatrix3(e){const n=e.elements;return this.set(n[0],n[3],n[6],0,n[1],n[4],n[7],0,n[2],n[5],n[8],0,0,0,0,1),this}extractBasis(e,n,r){return e.setFromMatrixColumn(this,0),n.setFromMatrixColumn(this,1),r.setFromMatrixColumn(this,2),this}makeBasis(e,n,r){return this.set(e.x,n.x,r.x,0,e.y,n.y,r.y,0,e.z,n.z,r.z,0,0,0,0,1),this}extractRotation(e){const n=this.elements,r=e.elements,o=1/bs.setFromMatrixColumn(e,0).length(),c=1/bs.setFromMatrixColumn(e,1).length(),u=1/bs.setFromMatrixColumn(e,2).length();return n[0]=r[0]*o,n[1]=r[1]*o,n[2]=r[2]*o,n[3]=0,n[4]=r[4]*c,n[5]=r[5]*c,n[6]=r[6]*c,n[7]=0,n[8]=r[8]*u,n[9]=r[9]*u,n[10]=r[10]*u,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromEuler(e){const n=this.elements,r=e.x,o=e.y,c=e.z,u=Math.cos(r),d=Math.sin(r),h=Math.cos(o),m=Math.sin(o),g=Math.cos(c),x=Math.sin(c);if(e.order==="XYZ"){const y=u*g,S=u*x,w=d*g,T=d*x;n[0]=h*g,n[4]=-h*x,n[8]=m,n[1]=S+w*m,n[5]=y-T*m,n[9]=-d*h,n[2]=T-y*m,n[6]=w+S*m,n[10]=u*h}else if(e.order==="YXZ"){const y=h*g,S=h*x,w=m*g,T=m*x;n[0]=y+T*d,n[4]=w*d-S,n[8]=u*m,n[1]=u*x,n[5]=u*g,n[9]=-d,n[2]=S*d-w,n[6]=T+y*d,n[10]=u*h}else if(e.order==="ZXY"){const y=h*g,S=h*x,w=m*g,T=m*x;n[0]=y-T*d,n[4]=-u*x,n[8]=w+S*d,n[1]=S+w*d,n[5]=u*g,n[9]=T-y*d,n[2]=-u*m,n[6]=d,n[10]=u*h}else if(e.order==="ZYX"){const y=u*g,S=u*x,w=d*g,T=d*x;n[0]=h*g,n[4]=w*m-S,n[8]=y*m+T,n[1]=h*x,n[5]=T*m+y,n[9]=S*m-w,n[2]=-m,n[6]=d*h,n[10]=u*h}else if(e.order==="YZX"){const y=u*h,S=u*m,w=d*h,T=d*m;n[0]=h*g,n[4]=T-y*x,n[8]=w*x+S,n[1]=x,n[5]=u*g,n[9]=-d*g,n[2]=-m*g,n[6]=S*x+w,n[10]=y-T*x}else if(e.order==="XZY"){const y=u*h,S=u*m,w=d*h,T=d*m;n[0]=h*g,n[4]=-x,n[8]=m*g,n[1]=y*x+T,n[5]=u*g,n[9]=S*x-w,n[2]=w*x-S,n[6]=d*g,n[10]=T*x+y}return n[3]=0,n[7]=0,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromQuaternion(e){return this.compose(kx,e,zx)}lookAt(e,n,r){const o=this.elements;return kn.subVectors(e,n),kn.lengthSq()===0&&(kn.z=1),kn.normalize(),mr.crossVectors(r,kn),mr.lengthSq()===0&&(Math.abs(r.z)===1?kn.x+=1e-4:kn.z+=1e-4,kn.normalize(),mr.crossVectors(r,kn)),mr.normalize(),sl.crossVectors(kn,mr),o[0]=mr.x,o[4]=sl.x,o[8]=kn.x,o[1]=mr.y,o[5]=sl.y,o[9]=kn.y,o[2]=mr.z,o[6]=sl.z,o[10]=kn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,n){const r=e.elements,o=n.elements,c=this.elements,u=r[0],d=r[4],h=r[8],m=r[12],g=r[1],x=r[5],y=r[9],S=r[13],w=r[2],T=r[6],_=r[10],v=r[14],N=r[3],L=r[7],b=r[11],W=r[15],O=o[0],U=o[4],z=o[8],P=o[12],A=o[1],B=o[5],V=o[9],$=o[13],se=o[2],ae=o[6],te=o[10],J=o[14],k=o[3],j=o[7],Q=o[11],I=o[15];return c[0]=u*O+d*A+h*se+m*k,c[4]=u*U+d*B+h*ae+m*j,c[8]=u*z+d*V+h*te+m*Q,c[12]=u*P+d*$+h*J+m*I,c[1]=g*O+x*A+y*se+S*k,c[5]=g*U+x*B+y*ae+S*j,c[9]=g*z+x*V+y*te+S*Q,c[13]=g*P+x*$+y*J+S*I,c[2]=w*O+T*A+_*se+v*k,c[6]=w*U+T*B+_*ae+v*j,c[10]=w*z+T*V+_*te+v*Q,c[14]=w*P+T*$+_*J+v*I,c[3]=N*O+L*A+b*se+W*k,c[7]=N*U+L*B+b*ae+W*j,c[11]=N*z+L*V+b*te+W*Q,c[15]=N*P+L*$+b*J+W*I,this}multiplyScalar(e){const n=this.elements;return n[0]*=e,n[4]*=e,n[8]*=e,n[12]*=e,n[1]*=e,n[5]*=e,n[9]*=e,n[13]*=e,n[2]*=e,n[6]*=e,n[10]*=e,n[14]*=e,n[3]*=e,n[7]*=e,n[11]*=e,n[15]*=e,this}determinant(){const e=this.elements,n=e[0],r=e[4],o=e[8],c=e[12],u=e[1],d=e[5],h=e[9],m=e[13],g=e[2],x=e[6],y=e[10],S=e[14],w=e[3],T=e[7],_=e[11],v=e[15];return w*(+c*h*x-o*m*x-c*d*y+r*m*y+o*d*S-r*h*S)+T*(+n*h*S-n*m*y+c*u*y-o*u*S+o*m*g-c*h*g)+_*(+n*m*x-n*d*S-c*u*x+r*u*S+c*d*g-r*m*g)+v*(-o*d*g-n*h*x+n*d*y+o*u*x-r*u*y+r*h*g)}transpose(){const e=this.elements;let n;return n=e[1],e[1]=e[4],e[4]=n,n=e[2],e[2]=e[8],e[8]=n,n=e[6],e[6]=e[9],e[9]=n,n=e[3],e[3]=e[12],e[12]=n,n=e[7],e[7]=e[13],e[13]=n,n=e[11],e[11]=e[14],e[14]=n,this}setPosition(e,n,r){const o=this.elements;return e.isVector3?(o[12]=e.x,o[13]=e.y,o[14]=e.z):(o[12]=e,o[13]=n,o[14]=r),this}invert(){const e=this.elements,n=e[0],r=e[1],o=e[2],c=e[3],u=e[4],d=e[5],h=e[6],m=e[7],g=e[8],x=e[9],y=e[10],S=e[11],w=e[12],T=e[13],_=e[14],v=e[15],N=x*_*m-T*y*m+T*h*S-d*_*S-x*h*v+d*y*v,L=w*y*m-g*_*m-w*h*S+u*_*S+g*h*v-u*y*v,b=g*T*m-w*x*m+w*d*S-u*T*S-g*d*v+u*x*v,W=w*x*h-g*T*h-w*d*y+u*T*y+g*d*_-u*x*_,O=n*N+r*L+o*b+c*W;if(O===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const U=1/O;return e[0]=N*U,e[1]=(T*y*c-x*_*c-T*o*S+r*_*S+x*o*v-r*y*v)*U,e[2]=(d*_*c-T*h*c+T*o*m-r*_*m-d*o*v+r*h*v)*U,e[3]=(x*h*c-d*y*c-x*o*m+r*y*m+d*o*S-r*h*S)*U,e[4]=L*U,e[5]=(g*_*c-w*y*c+w*o*S-n*_*S-g*o*v+n*y*v)*U,e[6]=(w*h*c-u*_*c-w*o*m+n*_*m+u*o*v-n*h*v)*U,e[7]=(u*y*c-g*h*c+g*o*m-n*y*m-u*o*S+n*h*S)*U,e[8]=b*U,e[9]=(w*x*c-g*T*c-w*r*S+n*T*S+g*r*v-n*x*v)*U,e[10]=(u*T*c-w*d*c+w*r*m-n*T*m-u*r*v+n*d*v)*U,e[11]=(g*d*c-u*x*c-g*r*m+n*x*m+u*r*S-n*d*S)*U,e[12]=W*U,e[13]=(g*T*o-w*x*o+w*r*y-n*T*y-g*r*_+n*x*_)*U,e[14]=(w*d*o-u*T*o-w*r*h+n*T*h+u*r*_-n*d*_)*U,e[15]=(u*x*o-g*d*o+g*r*h-n*x*h-u*r*y+n*d*y)*U,this}scale(e){const n=this.elements,r=e.x,o=e.y,c=e.z;return n[0]*=r,n[4]*=o,n[8]*=c,n[1]*=r,n[5]*=o,n[9]*=c,n[2]*=r,n[6]*=o,n[10]*=c,n[3]*=r,n[7]*=o,n[11]*=c,this}getMaxScaleOnAxis(){const e=this.elements,n=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],r=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],o=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(n,r,o))}makeTranslation(e,n,r){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,n,0,0,1,r,0,0,0,1),this}makeRotationX(e){const n=Math.cos(e),r=Math.sin(e);return this.set(1,0,0,0,0,n,-r,0,0,r,n,0,0,0,0,1),this}makeRotationY(e){const n=Math.cos(e),r=Math.sin(e);return this.set(n,0,r,0,0,1,0,0,-r,0,n,0,0,0,0,1),this}makeRotationZ(e){const n=Math.cos(e),r=Math.sin(e);return this.set(n,-r,0,0,r,n,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,n){const r=Math.cos(n),o=Math.sin(n),c=1-r,u=e.x,d=e.y,h=e.z,m=c*u,g=c*d;return this.set(m*u+r,m*d-o*h,m*h+o*d,0,m*d+o*h,g*d+r,g*h-o*u,0,m*h-o*d,g*h+o*u,c*h*h+r,0,0,0,0,1),this}makeScale(e,n,r){return this.set(e,0,0,0,0,n,0,0,0,0,r,0,0,0,0,1),this}makeShear(e,n,r,o,c,u){return this.set(1,r,c,0,e,1,u,0,n,o,1,0,0,0,0,1),this}compose(e,n,r){const o=this.elements,c=n._x,u=n._y,d=n._z,h=n._w,m=c+c,g=u+u,x=d+d,y=c*m,S=c*g,w=c*x,T=u*g,_=u*x,v=d*x,N=h*m,L=h*g,b=h*x,W=r.x,O=r.y,U=r.z;return o[0]=(1-(T+v))*W,o[1]=(S+b)*W,o[2]=(w-L)*W,o[3]=0,o[4]=(S-b)*O,o[5]=(1-(y+v))*O,o[6]=(_+N)*O,o[7]=0,o[8]=(w+L)*U,o[9]=(_-N)*U,o[10]=(1-(y+T))*U,o[11]=0,o[12]=e.x,o[13]=e.y,o[14]=e.z,o[15]=1,this}decompose(e,n,r){const o=this.elements;let c=bs.set(o[0],o[1],o[2]).length();const u=bs.set(o[4],o[5],o[6]).length(),d=bs.set(o[8],o[9],o[10]).length();this.determinant()<0&&(c=-c),e.x=o[12],e.y=o[13],e.z=o[14],oi.copy(this);const m=1/c,g=1/u,x=1/d;return oi.elements[0]*=m,oi.elements[1]*=m,oi.elements[2]*=m,oi.elements[4]*=g,oi.elements[5]*=g,oi.elements[6]*=g,oi.elements[8]*=x,oi.elements[9]*=x,oi.elements[10]*=x,n.setFromRotationMatrix(oi),r.x=c,r.y=u,r.z=d,this}makePerspective(e,n,r,o,c,u,d=Vi){const h=this.elements,m=2*c/(n-e),g=2*c/(r-o),x=(n+e)/(n-e),y=(r+o)/(r-o);let S,w;if(d===Vi)S=-(u+c)/(u-c),w=-2*u*c/(u-c);else if(d===Rl)S=-u/(u-c),w=-u*c/(u-c);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+d);return h[0]=m,h[4]=0,h[8]=x,h[12]=0,h[1]=0,h[5]=g,h[9]=y,h[13]=0,h[2]=0,h[6]=0,h[10]=S,h[14]=w,h[3]=0,h[7]=0,h[11]=-1,h[15]=0,this}makeOrthographic(e,n,r,o,c,u,d=Vi){const h=this.elements,m=1/(n-e),g=1/(r-o),x=1/(u-c),y=(n+e)*m,S=(r+o)*g;let w,T;if(d===Vi)w=(u+c)*x,T=-2*x;else if(d===Rl)w=c*x,T=-1*x;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+d);return h[0]=2*m,h[4]=0,h[8]=0,h[12]=-y,h[1]=0,h[5]=2*g,h[9]=0,h[13]=-S,h[2]=0,h[6]=0,h[10]=T,h[14]=-w,h[3]=0,h[7]=0,h[11]=0,h[15]=1,this}equals(e){const n=this.elements,r=e.elements;for(let o=0;o<16;o++)if(n[o]!==r[o])return!1;return!0}fromArray(e,n=0){for(let r=0;r<16;r++)this.elements[r]=e[r+n];return this}toArray(e=[],n=0){const r=this.elements;return e[n]=r[0],e[n+1]=r[1],e[n+2]=r[2],e[n+3]=r[3],e[n+4]=r[4],e[n+5]=r[5],e[n+6]=r[6],e[n+7]=r[7],e[n+8]=r[8],e[n+9]=r[9],e[n+10]=r[10],e[n+11]=r[11],e[n+12]=r[12],e[n+13]=r[13],e[n+14]=r[14],e[n+15]=r[15],e}}const bs=new re,oi=new Bt,kx=new re(0,0,0),zx=new re(1,1,1),mr=new re,sl=new re,kn=new re,tm=new Bt,nm=new Va;class Si{constructor(e=0,n=0,r=0,o=Si.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=n,this._z=r,this._order=o}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,n,r,o=this._order){return this._x=e,this._y=n,this._z=r,this._order=o,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,n=this._order,r=!0){const o=e.elements,c=o[0],u=o[4],d=o[8],h=o[1],m=o[5],g=o[9],x=o[2],y=o[6],S=o[10];switch(n){case"XYZ":this._y=Math.asin(Ln(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(-g,S),this._z=Math.atan2(-u,c)):(this._x=Math.atan2(y,m),this._z=0);break;case"YXZ":this._x=Math.asin(-Ln(g,-1,1)),Math.abs(g)<.9999999?(this._y=Math.atan2(d,S),this._z=Math.atan2(h,m)):(this._y=Math.atan2(-x,c),this._z=0);break;case"ZXY":this._x=Math.asin(Ln(y,-1,1)),Math.abs(y)<.9999999?(this._y=Math.atan2(-x,S),this._z=Math.atan2(-u,m)):(this._y=0,this._z=Math.atan2(h,c));break;case"ZYX":this._y=Math.asin(-Ln(x,-1,1)),Math.abs(x)<.9999999?(this._x=Math.atan2(y,S),this._z=Math.atan2(h,c)):(this._x=0,this._z=Math.atan2(-u,m));break;case"YZX":this._z=Math.asin(Ln(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(-g,m),this._y=Math.atan2(-x,c)):(this._x=0,this._y=Math.atan2(d,S));break;case"XZY":this._z=Math.asin(-Ln(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(y,m),this._y=Math.atan2(d,c)):(this._x=Math.atan2(-g,S),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+n)}return this._order=n,r===!0&&this._onChangeCallback(),this}setFromQuaternion(e,n,r){return tm.makeRotationFromQuaternion(e),this.setFromRotationMatrix(tm,n,r)}setFromVector3(e,n=this._order){return this.set(e.x,e.y,e.z,n)}reorder(e){return nm.setFromEuler(this),this.setFromQuaternion(nm,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],n=0){return e[n]=this._x,e[n+1]=this._y,e[n+2]=this._z,e[n+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Si.DEFAULT_ORDER="XYZ";class Y0{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let Bx=0;const im=new re,Cs=new Va,Ui=new Bt,al=new re,La=new re,Hx=new re,Vx=new Va,rm=new re(1,0,0),sm=new re(0,1,0),am=new re(0,0,1),om={type:"added"},Gx={type:"removed"},Rs={type:"childadded",child:null},Iu={type:"childremoved",child:null};class on extends qs{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Bx++}),this.uuid=Ha(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=on.DEFAULT_UP.clone();const e=new re,n=new Si,r=new Va,o=new re(1,1,1);function c(){r.setFromEuler(n,!1)}function u(){n.setFromQuaternion(r,void 0,!1)}n._onChange(c),r._onChange(u),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:o},modelViewMatrix:{value:new Bt},normalMatrix:{value:new ot}}),this.matrix=new Bt,this.matrixWorld=new Bt,this.matrixAutoUpdate=on.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=on.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Y0,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,n){this.quaternion.setFromAxisAngle(e,n)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,n){return Cs.setFromAxisAngle(e,n),this.quaternion.multiply(Cs),this}rotateOnWorldAxis(e,n){return Cs.setFromAxisAngle(e,n),this.quaternion.premultiply(Cs),this}rotateX(e){return this.rotateOnAxis(rm,e)}rotateY(e){return this.rotateOnAxis(sm,e)}rotateZ(e){return this.rotateOnAxis(am,e)}translateOnAxis(e,n){return im.copy(e).applyQuaternion(this.quaternion),this.position.add(im.multiplyScalar(n)),this}translateX(e){return this.translateOnAxis(rm,e)}translateY(e){return this.translateOnAxis(sm,e)}translateZ(e){return this.translateOnAxis(am,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Ui.copy(this.matrixWorld).invert())}lookAt(e,n,r){e.isVector3?al.copy(e):al.set(e,n,r);const o=this.parent;this.updateWorldMatrix(!0,!1),La.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Ui.lookAt(La,al,this.up):Ui.lookAt(al,La,this.up),this.quaternion.setFromRotationMatrix(Ui),o&&(Ui.extractRotation(o.matrixWorld),Cs.setFromRotationMatrix(Ui),this.quaternion.premultiply(Cs.invert()))}add(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.add(arguments[n]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(om),Rs.child=e,this.dispatchEvent(Rs),Rs.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let r=0;r<arguments.length;r++)this.remove(arguments[r]);return this}const n=this.children.indexOf(e);return n!==-1&&(e.parent=null,this.children.splice(n,1),e.dispatchEvent(Gx),Iu.child=e,this.dispatchEvent(Iu),Iu.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Ui.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Ui.multiply(e.parent.matrixWorld)),e.applyMatrix4(Ui),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(om),Rs.child=e,this.dispatchEvent(Rs),Rs.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,n){if(this[e]===n)return this;for(let r=0,o=this.children.length;r<o;r++){const u=this.children[r].getObjectByProperty(e,n);if(u!==void 0)return u}}getObjectsByProperty(e,n,r=[]){this[e]===n&&r.push(this);const o=this.children;for(let c=0,u=o.length;c<u;c++)o[c].getObjectsByProperty(e,n,r);return r}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(La,e,Hx),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(La,Vx,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const n=this.matrixWorld.elements;return e.set(n[8],n[9],n[10]).normalize()}raycast(){}traverse(e){e(this);const n=this.children;for(let r=0,o=n.length;r<o;r++)n[r].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const n=this.children;for(let r=0,o=n.length;r<o;r++)n[r].traverseVisible(e)}traverseAncestors(e){const n=this.parent;n!==null&&(e(n),n.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const n=this.children;for(let r=0,o=n.length;r<o;r++)n[r].updateMatrixWorld(e)}updateWorldMatrix(e,n){const r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),n===!0){const o=this.children;for(let c=0,u=o.length;c<u;c++)o[c].updateWorldMatrix(!1,!0)}}toJSON(e){const n=e===void 0||typeof e=="string",r={};n&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},r.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const o={};o.uuid=this.uuid,o.type=this.type,this.name!==""&&(o.name=this.name),this.castShadow===!0&&(o.castShadow=!0),this.receiveShadow===!0&&(o.receiveShadow=!0),this.visible===!1&&(o.visible=!1),this.frustumCulled===!1&&(o.frustumCulled=!1),this.renderOrder!==0&&(o.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(o.userData=this.userData),o.layers=this.layers.mask,o.matrix=this.matrix.toArray(),o.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(o.matrixAutoUpdate=!1),this.isInstancedMesh&&(o.type="InstancedMesh",o.count=this.count,o.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(o.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(o.type="BatchedMesh",o.perObjectFrustumCulled=this.perObjectFrustumCulled,o.sortObjects=this.sortObjects,o.drawRanges=this._drawRanges,o.reservedRanges=this._reservedRanges,o.visibility=this._visibility,o.active=this._active,o.bounds=this._bounds.map(d=>({boxInitialized:d.boxInitialized,boxMin:d.box.min.toArray(),boxMax:d.box.max.toArray(),sphereInitialized:d.sphereInitialized,sphereRadius:d.sphere.radius,sphereCenter:d.sphere.center.toArray()})),o.maxInstanceCount=this._maxInstanceCount,o.maxVertexCount=this._maxVertexCount,o.maxIndexCount=this._maxIndexCount,o.geometryInitialized=this._geometryInitialized,o.geometryCount=this._geometryCount,o.matricesTexture=this._matricesTexture.toJSON(e),this._colorsTexture!==null&&(o.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(o.boundingSphere={center:o.boundingSphere.center.toArray(),radius:o.boundingSphere.radius}),this.boundingBox!==null&&(o.boundingBox={min:o.boundingBox.min.toArray(),max:o.boundingBox.max.toArray()}));function c(d,h){return d[h.uuid]===void 0&&(d[h.uuid]=h.toJSON(e)),h.uuid}if(this.isScene)this.background&&(this.background.isColor?o.background=this.background.toJSON():this.background.isTexture&&(o.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(o.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){o.geometry=c(e.geometries,this.geometry);const d=this.geometry.parameters;if(d!==void 0&&d.shapes!==void 0){const h=d.shapes;if(Array.isArray(h))for(let m=0,g=h.length;m<g;m++){const x=h[m];c(e.shapes,x)}else c(e.shapes,h)}}if(this.isSkinnedMesh&&(o.bindMode=this.bindMode,o.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(c(e.skeletons,this.skeleton),o.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const d=[];for(let h=0,m=this.material.length;h<m;h++)d.push(c(e.materials,this.material[h]));o.material=d}else o.material=c(e.materials,this.material);if(this.children.length>0){o.children=[];for(let d=0;d<this.children.length;d++)o.children.push(this.children[d].toJSON(e).object)}if(this.animations.length>0){o.animations=[];for(let d=0;d<this.animations.length;d++){const h=this.animations[d];o.animations.push(c(e.animations,h))}}if(n){const d=u(e.geometries),h=u(e.materials),m=u(e.textures),g=u(e.images),x=u(e.shapes),y=u(e.skeletons),S=u(e.animations),w=u(e.nodes);d.length>0&&(r.geometries=d),h.length>0&&(r.materials=h),m.length>0&&(r.textures=m),g.length>0&&(r.images=g),x.length>0&&(r.shapes=x),y.length>0&&(r.skeletons=y),S.length>0&&(r.animations=S),w.length>0&&(r.nodes=w)}return r.object=o,r;function u(d){const h=[];for(const m in d){const g=d[m];delete g.metadata,h.push(g)}return h}}clone(e){return new this.constructor().copy(this,e)}copy(e,n=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),n===!0)for(let r=0;r<e.children.length;r++){const o=e.children[r];this.add(o.clone())}return this}}on.DEFAULT_UP=new re(0,1,0);on.DEFAULT_MATRIX_AUTO_UPDATE=!0;on.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const li=new re,Fi=new re,Uu=new re,Oi=new re,Ps=new re,Ns=new re,lm=new re,Fu=new re,Ou=new re,ku=new re,zu=new Vt,Bu=new Vt,Hu=new Vt;class ci{constructor(e=new re,n=new re,r=new re){this.a=e,this.b=n,this.c=r}static getNormal(e,n,r,o){o.subVectors(r,n),li.subVectors(e,n),o.cross(li);const c=o.lengthSq();return c>0?o.multiplyScalar(1/Math.sqrt(c)):o.set(0,0,0)}static getBarycoord(e,n,r,o,c){li.subVectors(o,n),Fi.subVectors(r,n),Uu.subVectors(e,n);const u=li.dot(li),d=li.dot(Fi),h=li.dot(Uu),m=Fi.dot(Fi),g=Fi.dot(Uu),x=u*m-d*d;if(x===0)return c.set(0,0,0),null;const y=1/x,S=(m*h-d*g)*y,w=(u*g-d*h)*y;return c.set(1-S-w,w,S)}static containsPoint(e,n,r,o){return this.getBarycoord(e,n,r,o,Oi)===null?!1:Oi.x>=0&&Oi.y>=0&&Oi.x+Oi.y<=1}static getInterpolation(e,n,r,o,c,u,d,h){return this.getBarycoord(e,n,r,o,Oi)===null?(h.x=0,h.y=0,"z"in h&&(h.z=0),"w"in h&&(h.w=0),null):(h.setScalar(0),h.addScaledVector(c,Oi.x),h.addScaledVector(u,Oi.y),h.addScaledVector(d,Oi.z),h)}static getInterpolatedAttribute(e,n,r,o,c,u){return zu.setScalar(0),Bu.setScalar(0),Hu.setScalar(0),zu.fromBufferAttribute(e,n),Bu.fromBufferAttribute(e,r),Hu.fromBufferAttribute(e,o),u.setScalar(0),u.addScaledVector(zu,c.x),u.addScaledVector(Bu,c.y),u.addScaledVector(Hu,c.z),u}static isFrontFacing(e,n,r,o){return li.subVectors(r,n),Fi.subVectors(e,n),li.cross(Fi).dot(o)<0}set(e,n,r){return this.a.copy(e),this.b.copy(n),this.c.copy(r),this}setFromPointsAndIndices(e,n,r,o){return this.a.copy(e[n]),this.b.copy(e[r]),this.c.copy(e[o]),this}setFromAttributeAndIndices(e,n,r,o){return this.a.fromBufferAttribute(e,n),this.b.fromBufferAttribute(e,r),this.c.fromBufferAttribute(e,o),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return li.subVectors(this.c,this.b),Fi.subVectors(this.a,this.b),li.cross(Fi).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return ci.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,n){return ci.getBarycoord(e,this.a,this.b,this.c,n)}getInterpolation(e,n,r,o,c){return ci.getInterpolation(e,this.a,this.b,this.c,n,r,o,c)}containsPoint(e){return ci.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return ci.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,n){const r=this.a,o=this.b,c=this.c;let u,d;Ps.subVectors(o,r),Ns.subVectors(c,r),Fu.subVectors(e,r);const h=Ps.dot(Fu),m=Ns.dot(Fu);if(h<=0&&m<=0)return n.copy(r);Ou.subVectors(e,o);const g=Ps.dot(Ou),x=Ns.dot(Ou);if(g>=0&&x<=g)return n.copy(o);const y=h*x-g*m;if(y<=0&&h>=0&&g<=0)return u=h/(h-g),n.copy(r).addScaledVector(Ps,u);ku.subVectors(e,c);const S=Ps.dot(ku),w=Ns.dot(ku);if(w>=0&&S<=w)return n.copy(c);const T=S*m-h*w;if(T<=0&&m>=0&&w<=0)return d=m/(m-w),n.copy(r).addScaledVector(Ns,d);const _=g*w-S*x;if(_<=0&&x-g>=0&&S-w>=0)return lm.subVectors(c,o),d=(x-g)/(x-g+(S-w)),n.copy(o).addScaledVector(lm,d);const v=1/(_+T+y);return u=T*v,d=y*v,n.copy(r).addScaledVector(Ps,u).addScaledVector(Ns,d)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}const K0={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},gr={h:0,s:0,l:0},ol={h:0,s:0,l:0};function Vu(s,e,n){return n<0&&(n+=1),n>1&&(n-=1),n<1/6?s+(e-s)*6*n:n<1/2?e:n<2/3?s+(e-s)*6*(2/3-n):s}class _t{constructor(e,n,r){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,n,r)}set(e,n,r){if(n===void 0&&r===void 0){const o=e;o&&o.isColor?this.copy(o):typeof o=="number"?this.setHex(o):typeof o=="string"&&this.setStyle(o)}else this.setRGB(e,n,r);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,n=Kn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Mt.toWorkingColorSpace(this,n),this}setRGB(e,n,r,o=Mt.workingColorSpace){return this.r=e,this.g=n,this.b=r,Mt.toWorkingColorSpace(this,o),this}setHSL(e,n,r,o=Mt.workingColorSpace){if(e=bx(e,1),n=Ln(n,0,1),r=Ln(r,0,1),n===0)this.r=this.g=this.b=r;else{const c=r<=.5?r*(1+n):r+n-r*n,u=2*r-c;this.r=Vu(u,c,e+1/3),this.g=Vu(u,c,e),this.b=Vu(u,c,e-1/3)}return Mt.toWorkingColorSpace(this,o),this}setStyle(e,n=Kn){function r(c){c!==void 0&&parseFloat(c)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let o;if(o=/^(\w+)\(([^\)]*)\)/.exec(e)){let c;const u=o[1],d=o[2];switch(u){case"rgb":case"rgba":if(c=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(d))return r(c[4]),this.setRGB(Math.min(255,parseInt(c[1],10))/255,Math.min(255,parseInt(c[2],10))/255,Math.min(255,parseInt(c[3],10))/255,n);if(c=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(d))return r(c[4]),this.setRGB(Math.min(100,parseInt(c[1],10))/100,Math.min(100,parseInt(c[2],10))/100,Math.min(100,parseInt(c[3],10))/100,n);break;case"hsl":case"hsla":if(c=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(d))return r(c[4]),this.setHSL(parseFloat(c[1])/360,parseFloat(c[2])/100,parseFloat(c[3])/100,n);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(o=/^\#([A-Fa-f\d]+)$/.exec(e)){const c=o[1],u=c.length;if(u===3)return this.setRGB(parseInt(c.charAt(0),16)/15,parseInt(c.charAt(1),16)/15,parseInt(c.charAt(2),16)/15,n);if(u===6)return this.setHex(parseInt(c,16),n);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,n);return this}setColorName(e,n=Kn){const r=K0[e.toLowerCase()];return r!==void 0?this.setHex(r,n):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Gi(e.r),this.g=Gi(e.g),this.b=Gi(e.b),this}copyLinearToSRGB(e){return this.r=Bs(e.r),this.g=Bs(e.g),this.b=Bs(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Kn){return Mt.fromWorkingColorSpace(mn.copy(this),e),Math.round(Ln(mn.r*255,0,255))*65536+Math.round(Ln(mn.g*255,0,255))*256+Math.round(Ln(mn.b*255,0,255))}getHexString(e=Kn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,n=Mt.workingColorSpace){Mt.fromWorkingColorSpace(mn.copy(this),n);const r=mn.r,o=mn.g,c=mn.b,u=Math.max(r,o,c),d=Math.min(r,o,c);let h,m;const g=(d+u)/2;if(d===u)h=0,m=0;else{const x=u-d;switch(m=g<=.5?x/(u+d):x/(2-u-d),u){case r:h=(o-c)/x+(o<c?6:0);break;case o:h=(c-r)/x+2;break;case c:h=(r-o)/x+4;break}h/=6}return e.h=h,e.s=m,e.l=g,e}getRGB(e,n=Mt.workingColorSpace){return Mt.fromWorkingColorSpace(mn.copy(this),n),e.r=mn.r,e.g=mn.g,e.b=mn.b,e}getStyle(e=Kn){Mt.fromWorkingColorSpace(mn.copy(this),e);const n=mn.r,r=mn.g,o=mn.b;return e!==Kn?`color(${e} ${n.toFixed(3)} ${r.toFixed(3)} ${o.toFixed(3)})`:`rgb(${Math.round(n*255)},${Math.round(r*255)},${Math.round(o*255)})`}offsetHSL(e,n,r){return this.getHSL(gr),this.setHSL(gr.h+e,gr.s+n,gr.l+r)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,n){return this.r=e.r+n.r,this.g=e.g+n.g,this.b=e.b+n.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,n){return this.r+=(e.r-this.r)*n,this.g+=(e.g-this.g)*n,this.b+=(e.b-this.b)*n,this}lerpColors(e,n,r){return this.r=e.r+(n.r-e.r)*r,this.g=e.g+(n.g-e.g)*r,this.b=e.b+(n.b-e.b)*r,this}lerpHSL(e,n){this.getHSL(gr),e.getHSL(ol);const r=Tu(gr.h,ol.h,n),o=Tu(gr.s,ol.s,n),c=Tu(gr.l,ol.l,n);return this.setHSL(r,o,c),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const n=this.r,r=this.g,o=this.b,c=e.elements;return this.r=c[0]*n+c[3]*r+c[6]*o,this.g=c[1]*n+c[4]*r+c[7]*o,this.b=c[2]*n+c[5]*r+c[8]*o,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,n=0){return this.r=e[n],this.g=e[n+1],this.b=e[n+2],this}toArray(e=[],n=0){return e[n]=this.r,e[n+1]=this.g,e[n+2]=this.b,e}fromBufferAttribute(e,n){return this.r=e.getX(n),this.g=e.getY(n),this.b=e.getZ(n),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const mn=new _t;_t.NAMES=K0;let Wx=0;class Ys extends qs{static get type(){return"Material"}get type(){return this.constructor.type}set type(e){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Wx++}),this.uuid=Ha(),this.name="",this.blending=ks,this.side=Sr,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=nd,this.blendDst=id,this.blendEquation=Xr,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new _t(0,0,0),this.blendAlpha=0,this.depthFunc=Hs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=jp,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ms,this.stencilZFail=Ms,this.stencilZPass=Ms,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const n in e){const r=e[n];if(r===void 0){console.warn(`THREE.Material: parameter '${n}' has value of undefined.`);continue}const o=this[n];if(o===void 0){console.warn(`THREE.Material: '${n}' is not a property of THREE.${this.type}.`);continue}o&&o.isColor?o.set(r):o&&o.isVector3&&r&&r.isVector3?o.copy(r):this[n]=r}}toJSON(e){const n=e===void 0||typeof e=="string";n&&(e={textures:{},images:{}});const r={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};r.uuid=this.uuid,r.type=this.type,this.name!==""&&(r.name=this.name),this.color&&this.color.isColor&&(r.color=this.color.getHex()),this.roughness!==void 0&&(r.roughness=this.roughness),this.metalness!==void 0&&(r.metalness=this.metalness),this.sheen!==void 0&&(r.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(r.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(r.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(r.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(r.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(r.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(r.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(r.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(r.shininess=this.shininess),this.clearcoat!==void 0&&(r.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(r.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(r.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(r.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(r.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,r.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(r.dispersion=this.dispersion),this.iridescence!==void 0&&(r.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(r.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(r.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(r.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(r.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(r.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(r.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(r.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(r.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(r.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(r.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(r.lightMap=this.lightMap.toJSON(e).uuid,r.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(r.aoMap=this.aoMap.toJSON(e).uuid,r.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(r.bumpMap=this.bumpMap.toJSON(e).uuid,r.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(r.normalMap=this.normalMap.toJSON(e).uuid,r.normalMapType=this.normalMapType,r.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(r.displacementMap=this.displacementMap.toJSON(e).uuid,r.displacementScale=this.displacementScale,r.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(r.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(r.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(r.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(r.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(r.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(r.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(r.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(r.combine=this.combine)),this.envMapRotation!==void 0&&(r.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(r.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(r.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(r.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(r.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(r.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(r.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(r.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(r.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(r.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(r.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(r.size=this.size),this.shadowSide!==null&&(r.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(r.sizeAttenuation=this.sizeAttenuation),this.blending!==ks&&(r.blending=this.blending),this.side!==Sr&&(r.side=this.side),this.vertexColors===!0&&(r.vertexColors=!0),this.opacity<1&&(r.opacity=this.opacity),this.transparent===!0&&(r.transparent=!0),this.blendSrc!==nd&&(r.blendSrc=this.blendSrc),this.blendDst!==id&&(r.blendDst=this.blendDst),this.blendEquation!==Xr&&(r.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(r.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(r.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(r.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(r.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(r.blendAlpha=this.blendAlpha),this.depthFunc!==Hs&&(r.depthFunc=this.depthFunc),this.depthTest===!1&&(r.depthTest=this.depthTest),this.depthWrite===!1&&(r.depthWrite=this.depthWrite),this.colorWrite===!1&&(r.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(r.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==jp&&(r.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(r.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(r.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Ms&&(r.stencilFail=this.stencilFail),this.stencilZFail!==Ms&&(r.stencilZFail=this.stencilZFail),this.stencilZPass!==Ms&&(r.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(r.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(r.rotation=this.rotation),this.polygonOffset===!0&&(r.polygonOffset=!0),this.polygonOffsetFactor!==0&&(r.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(r.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(r.linewidth=this.linewidth),this.dashSize!==void 0&&(r.dashSize=this.dashSize),this.gapSize!==void 0&&(r.gapSize=this.gapSize),this.scale!==void 0&&(r.scale=this.scale),this.dithering===!0&&(r.dithering=!0),this.alphaTest>0&&(r.alphaTest=this.alphaTest),this.alphaHash===!0&&(r.alphaHash=!0),this.alphaToCoverage===!0&&(r.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(r.premultipliedAlpha=!0),this.forceSinglePass===!0&&(r.forceSinglePass=!0),this.wireframe===!0&&(r.wireframe=!0),this.wireframeLinewidth>1&&(r.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(r.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(r.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(r.flatShading=!0),this.visible===!1&&(r.visible=!1),this.toneMapped===!1&&(r.toneMapped=!1),this.fog===!1&&(r.fog=!1),Object.keys(this.userData).length>0&&(r.userData=this.userData);function o(c){const u=[];for(const d in c){const h=c[d];delete h.metadata,u.push(h)}return u}if(n){const c=o(e.textures),u=o(e.images);c.length>0&&(r.textures=c),u.length>0&&(r.images=u)}return r}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const n=e.clippingPlanes;let r=null;if(n!==null){const o=n.length;r=new Array(o);for(let c=0;c!==o;++c)r[c]=n[c].clone()}return this.clippingPlanes=r,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}}class Pl extends Ys{static get type(){return"MeshBasicMaterial"}constructor(e){super(),this.isMeshBasicMaterial=!0,this.color=new _t(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Si,this.combine=N0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const jt=new re,ll=new xt;class yi{constructor(e,n,r=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=e,this.itemSize=n,this.count=e!==void 0?e.length/n:0,this.normalized=r,this.usage=Xp,this.updateRanges=[],this.gpuType=Hi,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,n){this.updateRanges.push({start:e,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,n,r){e*=this.itemSize,r*=n.itemSize;for(let o=0,c=this.itemSize;o<c;o++)this.array[e+o]=n.array[r+o];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let n=0,r=this.count;n<r;n++)ll.fromBufferAttribute(this,n),ll.applyMatrix3(e),this.setXY(n,ll.x,ll.y);else if(this.itemSize===3)for(let n=0,r=this.count;n<r;n++)jt.fromBufferAttribute(this,n),jt.applyMatrix3(e),this.setXYZ(n,jt.x,jt.y,jt.z);return this}applyMatrix4(e){for(let n=0,r=this.count;n<r;n++)jt.fromBufferAttribute(this,n),jt.applyMatrix4(e),this.setXYZ(n,jt.x,jt.y,jt.z);return this}applyNormalMatrix(e){for(let n=0,r=this.count;n<r;n++)jt.fromBufferAttribute(this,n),jt.applyNormalMatrix(e),this.setXYZ(n,jt.x,jt.y,jt.z);return this}transformDirection(e){for(let n=0,r=this.count;n<r;n++)jt.fromBufferAttribute(this,n),jt.transformDirection(e),this.setXYZ(n,jt.x,jt.y,jt.z);return this}set(e,n=0){return this.array.set(e,n),this}getComponent(e,n){let r=this.array[e*this.itemSize+n];return this.normalized&&(r=Ra(r,this.array)),r}setComponent(e,n,r){return this.normalized&&(r=Nn(r,this.array)),this.array[e*this.itemSize+n]=r,this}getX(e){let n=this.array[e*this.itemSize];return this.normalized&&(n=Ra(n,this.array)),n}setX(e,n){return this.normalized&&(n=Nn(n,this.array)),this.array[e*this.itemSize]=n,this}getY(e){let n=this.array[e*this.itemSize+1];return this.normalized&&(n=Ra(n,this.array)),n}setY(e,n){return this.normalized&&(n=Nn(n,this.array)),this.array[e*this.itemSize+1]=n,this}getZ(e){let n=this.array[e*this.itemSize+2];return this.normalized&&(n=Ra(n,this.array)),n}setZ(e,n){return this.normalized&&(n=Nn(n,this.array)),this.array[e*this.itemSize+2]=n,this}getW(e){let n=this.array[e*this.itemSize+3];return this.normalized&&(n=Ra(n,this.array)),n}setW(e,n){return this.normalized&&(n=Nn(n,this.array)),this.array[e*this.itemSize+3]=n,this}setXY(e,n,r){return e*=this.itemSize,this.normalized&&(n=Nn(n,this.array),r=Nn(r,this.array)),this.array[e+0]=n,this.array[e+1]=r,this}setXYZ(e,n,r,o){return e*=this.itemSize,this.normalized&&(n=Nn(n,this.array),r=Nn(r,this.array),o=Nn(o,this.array)),this.array[e+0]=n,this.array[e+1]=r,this.array[e+2]=o,this}setXYZW(e,n,r,o,c){return e*=this.itemSize,this.normalized&&(n=Nn(n,this.array),r=Nn(r,this.array),o=Nn(o,this.array),c=Nn(c,this.array)),this.array[e+0]=n,this.array[e+1]=r,this.array[e+2]=o,this.array[e+3]=c,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==Xp&&(e.usage=this.usage),e}}class Z0 extends yi{constructor(e,n,r){super(new Uint16Array(e),n,r)}}class Q0 extends yi{constructor(e,n,r){super(new Uint32Array(e),n,r)}}class Xt extends yi{constructor(e,n,r){super(new Float32Array(e),n,r)}}let jx=0;const Yn=new Bt,Gu=new on,Ls=new re,zn=new Ga,Da=new Ga,nn=new re;class Bn extends qs{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:jx++}),this.uuid=Ha(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(j0(e)?Q0:Z0)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,n){return this.attributes[e]=n,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,n,r=0){this.groups.push({start:e,count:n,materialIndex:r})}clearGroups(){this.groups=[]}setDrawRange(e,n){this.drawRange.start=e,this.drawRange.count=n}applyMatrix4(e){const n=this.attributes.position;n!==void 0&&(n.applyMatrix4(e),n.needsUpdate=!0);const r=this.attributes.normal;if(r!==void 0){const c=new ot().getNormalMatrix(e);r.applyNormalMatrix(c),r.needsUpdate=!0}const o=this.attributes.tangent;return o!==void 0&&(o.transformDirection(e),o.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return Yn.makeRotationFromQuaternion(e),this.applyMatrix4(Yn),this}rotateX(e){return Yn.makeRotationX(e),this.applyMatrix4(Yn),this}rotateY(e){return Yn.makeRotationY(e),this.applyMatrix4(Yn),this}rotateZ(e){return Yn.makeRotationZ(e),this.applyMatrix4(Yn),this}translate(e,n,r){return Yn.makeTranslation(e,n,r),this.applyMatrix4(Yn),this}scale(e,n,r){return Yn.makeScale(e,n,r),this.applyMatrix4(Yn),this}lookAt(e){return Gu.lookAt(e),Gu.updateMatrix(),this.applyMatrix4(Gu.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ls).negate(),this.translate(Ls.x,Ls.y,Ls.z),this}setFromPoints(e){const n=this.getAttribute("position");if(n===void 0){const r=[];for(let o=0,c=e.length;o<c;o++){const u=e[o];r.push(u.x,u.y,u.z||0)}this.setAttribute("position",new Xt(r,3))}else{for(let r=0,o=n.count;r<o;r++){const c=e[r];n.setXYZ(r,c.x,c.y,c.z||0)}e.length>n.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),n.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ga);const e=this.attributes.position,n=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new re(-1/0,-1/0,-1/0),new re(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),n)for(let r=0,o=n.length;r<o;r++){const c=n[r];zn.setFromBufferAttribute(c),this.morphTargetsRelative?(nn.addVectors(this.boundingBox.min,zn.min),this.boundingBox.expandByPoint(nn),nn.addVectors(this.boundingBox.max,zn.max),this.boundingBox.expandByPoint(nn)):(this.boundingBox.expandByPoint(zn.min),this.boundingBox.expandByPoint(zn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Fl);const e=this.attributes.position,n=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new re,1/0);return}if(e){const r=this.boundingSphere.center;if(zn.setFromBufferAttribute(e),n)for(let c=0,u=n.length;c<u;c++){const d=n[c];Da.setFromBufferAttribute(d),this.morphTargetsRelative?(nn.addVectors(zn.min,Da.min),zn.expandByPoint(nn),nn.addVectors(zn.max,Da.max),zn.expandByPoint(nn)):(zn.expandByPoint(Da.min),zn.expandByPoint(Da.max))}zn.getCenter(r);let o=0;for(let c=0,u=e.count;c<u;c++)nn.fromBufferAttribute(e,c),o=Math.max(o,r.distanceToSquared(nn));if(n)for(let c=0,u=n.length;c<u;c++){const d=n[c],h=this.morphTargetsRelative;for(let m=0,g=d.count;m<g;m++)nn.fromBufferAttribute(d,m),h&&(Ls.fromBufferAttribute(e,m),nn.add(Ls)),o=Math.max(o,r.distanceToSquared(nn))}this.boundingSphere.radius=Math.sqrt(o),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,n=this.attributes;if(e===null||n.position===void 0||n.normal===void 0||n.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const r=n.position,o=n.normal,c=n.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new yi(new Float32Array(4*r.count),4));const u=this.getAttribute("tangent"),d=[],h=[];for(let z=0;z<r.count;z++)d[z]=new re,h[z]=new re;const m=new re,g=new re,x=new re,y=new xt,S=new xt,w=new xt,T=new re,_=new re;function v(z,P,A){m.fromBufferAttribute(r,z),g.fromBufferAttribute(r,P),x.fromBufferAttribute(r,A),y.fromBufferAttribute(c,z),S.fromBufferAttribute(c,P),w.fromBufferAttribute(c,A),g.sub(m),x.sub(m),S.sub(y),w.sub(y);const B=1/(S.x*w.y-w.x*S.y);isFinite(B)&&(T.copy(g).multiplyScalar(w.y).addScaledVector(x,-S.y).multiplyScalar(B),_.copy(x).multiplyScalar(S.x).addScaledVector(g,-w.x).multiplyScalar(B),d[z].add(T),d[P].add(T),d[A].add(T),h[z].add(_),h[P].add(_),h[A].add(_))}let N=this.groups;N.length===0&&(N=[{start:0,count:e.count}]);for(let z=0,P=N.length;z<P;++z){const A=N[z],B=A.start,V=A.count;for(let $=B,se=B+V;$<se;$+=3)v(e.getX($+0),e.getX($+1),e.getX($+2))}const L=new re,b=new re,W=new re,O=new re;function U(z){W.fromBufferAttribute(o,z),O.copy(W);const P=d[z];L.copy(P),L.sub(W.multiplyScalar(W.dot(P))).normalize(),b.crossVectors(O,P);const B=b.dot(h[z])<0?-1:1;u.setXYZW(z,L.x,L.y,L.z,B)}for(let z=0,P=N.length;z<P;++z){const A=N[z],B=A.start,V=A.count;for(let $=B,se=B+V;$<se;$+=3)U(e.getX($+0)),U(e.getX($+1)),U(e.getX($+2))}}computeVertexNormals(){const e=this.index,n=this.getAttribute("position");if(n!==void 0){let r=this.getAttribute("normal");if(r===void 0)r=new yi(new Float32Array(n.count*3),3),this.setAttribute("normal",r);else for(let y=0,S=r.count;y<S;y++)r.setXYZ(y,0,0,0);const o=new re,c=new re,u=new re,d=new re,h=new re,m=new re,g=new re,x=new re;if(e)for(let y=0,S=e.count;y<S;y+=3){const w=e.getX(y+0),T=e.getX(y+1),_=e.getX(y+2);o.fromBufferAttribute(n,w),c.fromBufferAttribute(n,T),u.fromBufferAttribute(n,_),g.subVectors(u,c),x.subVectors(o,c),g.cross(x),d.fromBufferAttribute(r,w),h.fromBufferAttribute(r,T),m.fromBufferAttribute(r,_),d.add(g),h.add(g),m.add(g),r.setXYZ(w,d.x,d.y,d.z),r.setXYZ(T,h.x,h.y,h.z),r.setXYZ(_,m.x,m.y,m.z)}else for(let y=0,S=n.count;y<S;y+=3)o.fromBufferAttribute(n,y+0),c.fromBufferAttribute(n,y+1),u.fromBufferAttribute(n,y+2),g.subVectors(u,c),x.subVectors(o,c),g.cross(x),r.setXYZ(y+0,g.x,g.y,g.z),r.setXYZ(y+1,g.x,g.y,g.z),r.setXYZ(y+2,g.x,g.y,g.z);this.normalizeNormals(),r.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let n=0,r=e.count;n<r;n++)nn.fromBufferAttribute(e,n),nn.normalize(),e.setXYZ(n,nn.x,nn.y,nn.z)}toNonIndexed(){function e(d,h){const m=d.array,g=d.itemSize,x=d.normalized,y=new m.constructor(h.length*g);let S=0,w=0;for(let T=0,_=h.length;T<_;T++){d.isInterleavedBufferAttribute?S=h[T]*d.data.stride+d.offset:S=h[T]*g;for(let v=0;v<g;v++)y[w++]=m[S++]}return new yi(y,g,x)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const n=new Bn,r=this.index.array,o=this.attributes;for(const d in o){const h=o[d],m=e(h,r);n.setAttribute(d,m)}const c=this.morphAttributes;for(const d in c){const h=[],m=c[d];for(let g=0,x=m.length;g<x;g++){const y=m[g],S=e(y,r);h.push(S)}n.morphAttributes[d]=h}n.morphTargetsRelative=this.morphTargetsRelative;const u=this.groups;for(let d=0,h=u.length;d<h;d++){const m=u[d];n.addGroup(m.start,m.count,m.materialIndex)}return n}toJSON(){const e={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){const h=this.parameters;for(const m in h)h[m]!==void 0&&(e[m]=h[m]);return e}e.data={attributes:{}};const n=this.index;n!==null&&(e.data.index={type:n.array.constructor.name,array:Array.prototype.slice.call(n.array)});const r=this.attributes;for(const h in r){const m=r[h];e.data.attributes[h]=m.toJSON(e.data)}const o={};let c=!1;for(const h in this.morphAttributes){const m=this.morphAttributes[h],g=[];for(let x=0,y=m.length;x<y;x++){const S=m[x];g.push(S.toJSON(e.data))}g.length>0&&(o[h]=g,c=!0)}c&&(e.data.morphAttributes=o,e.data.morphTargetsRelative=this.morphTargetsRelative);const u=this.groups;u.length>0&&(e.data.groups=JSON.parse(JSON.stringify(u)));const d=this.boundingSphere;return d!==null&&(e.data.boundingSphere={center:d.center.toArray(),radius:d.radius}),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const n={};this.name=e.name;const r=e.index;r!==null&&this.setIndex(r.clone(n));const o=e.attributes;for(const m in o){const g=o[m];this.setAttribute(m,g.clone(n))}const c=e.morphAttributes;for(const m in c){const g=[],x=c[m];for(let y=0,S=x.length;y<S;y++)g.push(x[y].clone(n));this.morphAttributes[m]=g}this.morphTargetsRelative=e.morphTargetsRelative;const u=e.groups;for(let m=0,g=u.length;m<g;m++){const x=u[m];this.addGroup(x.start,x.count,x.materialIndex)}const d=e.boundingBox;d!==null&&(this.boundingBox=d.clone());const h=e.boundingSphere;return h!==null&&(this.boundingSphere=h.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const cm=new Bt,Br=new q0,cl=new Fl,um=new re,ul=new re,dl=new re,fl=new re,Wu=new re,hl=new re,dm=new re,pl=new re;class gn extends on{constructor(e=new Bn,n=new Pl){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=n,this.updateMorphTargets()}copy(e,n){return super.copy(e,n),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const n=this.geometry.morphAttributes,r=Object.keys(n);if(r.length>0){const o=n[r[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let c=0,u=o.length;c<u;c++){const d=o[c].name||String(c);this.morphTargetInfluences.push(0),this.morphTargetDictionary[d]=c}}}}getVertexPosition(e,n){const r=this.geometry,o=r.attributes.position,c=r.morphAttributes.position,u=r.morphTargetsRelative;n.fromBufferAttribute(o,e);const d=this.morphTargetInfluences;if(c&&d){hl.set(0,0,0);for(let h=0,m=c.length;h<m;h++){const g=d[h],x=c[h];g!==0&&(Wu.fromBufferAttribute(x,e),u?hl.addScaledVector(Wu,g):hl.addScaledVector(Wu.sub(n),g))}n.add(hl)}return n}raycast(e,n){const r=this.geometry,o=this.material,c=this.matrixWorld;o!==void 0&&(r.boundingSphere===null&&r.computeBoundingSphere(),cl.copy(r.boundingSphere),cl.applyMatrix4(c),Br.copy(e.ray).recast(e.near),!(cl.containsPoint(Br.origin)===!1&&(Br.intersectSphere(cl,um)===null||Br.origin.distanceToSquared(um)>(e.far-e.near)**2))&&(cm.copy(c).invert(),Br.copy(e.ray).applyMatrix4(cm),!(r.boundingBox!==null&&Br.intersectsBox(r.boundingBox)===!1)&&this._computeIntersections(e,n,Br)))}_computeIntersections(e,n,r){let o;const c=this.geometry,u=this.material,d=c.index,h=c.attributes.position,m=c.attributes.uv,g=c.attributes.uv1,x=c.attributes.normal,y=c.groups,S=c.drawRange;if(d!==null)if(Array.isArray(u))for(let w=0,T=y.length;w<T;w++){const _=y[w],v=u[_.materialIndex],N=Math.max(_.start,S.start),L=Math.min(d.count,Math.min(_.start+_.count,S.start+S.count));for(let b=N,W=L;b<W;b+=3){const O=d.getX(b),U=d.getX(b+1),z=d.getX(b+2);o=ml(this,v,e,r,m,g,x,O,U,z),o&&(o.faceIndex=Math.floor(b/3),o.face.materialIndex=_.materialIndex,n.push(o))}}else{const w=Math.max(0,S.start),T=Math.min(d.count,S.start+S.count);for(let _=w,v=T;_<v;_+=3){const N=d.getX(_),L=d.getX(_+1),b=d.getX(_+2);o=ml(this,u,e,r,m,g,x,N,L,b),o&&(o.faceIndex=Math.floor(_/3),n.push(o))}}else if(h!==void 0)if(Array.isArray(u))for(let w=0,T=y.length;w<T;w++){const _=y[w],v=u[_.materialIndex],N=Math.max(_.start,S.start),L=Math.min(h.count,Math.min(_.start+_.count,S.start+S.count));for(let b=N,W=L;b<W;b+=3){const O=b,U=b+1,z=b+2;o=ml(this,v,e,r,m,g,x,O,U,z),o&&(o.faceIndex=Math.floor(b/3),o.face.materialIndex=_.materialIndex,n.push(o))}}else{const w=Math.max(0,S.start),T=Math.min(h.count,S.start+S.count);for(let _=w,v=T;_<v;_+=3){const N=_,L=_+1,b=_+2;o=ml(this,u,e,r,m,g,x,N,L,b),o&&(o.faceIndex=Math.floor(_/3),n.push(o))}}}}function Xx(s,e,n,r,o,c,u,d){let h;if(e.side===Dn?h=r.intersectTriangle(u,c,o,!0,d):h=r.intersectTriangle(o,c,u,e.side===Sr,d),h===null)return null;pl.copy(d),pl.applyMatrix4(s.matrixWorld);const m=n.ray.origin.distanceTo(pl);return m<n.near||m>n.far?null:{distance:m,point:pl.clone(),object:s}}function ml(s,e,n,r,o,c,u,d,h,m){s.getVertexPosition(d,ul),s.getVertexPosition(h,dl),s.getVertexPosition(m,fl);const g=Xx(s,e,n,r,ul,dl,fl,dm);if(g){const x=new re;ci.getBarycoord(dm,ul,dl,fl,x),o&&(g.uv=ci.getInterpolatedAttribute(o,d,h,m,x,new xt)),c&&(g.uv1=ci.getInterpolatedAttribute(c,d,h,m,x,new xt)),u&&(g.normal=ci.getInterpolatedAttribute(u,d,h,m,x,new re),g.normal.dot(r.direction)>0&&g.normal.multiplyScalar(-1));const y={a:d,b:h,c:m,normal:new re,materialIndex:0};ci.getNormal(ul,dl,fl,y.normal),g.face=y,g.barycoord=x}return g}class Wa extends Bn{constructor(e=1,n=1,r=1,o=1,c=1,u=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:n,depth:r,widthSegments:o,heightSegments:c,depthSegments:u};const d=this;o=Math.floor(o),c=Math.floor(c),u=Math.floor(u);const h=[],m=[],g=[],x=[];let y=0,S=0;w("z","y","x",-1,-1,r,n,e,u,c,0),w("z","y","x",1,-1,r,n,-e,u,c,1),w("x","z","y",1,1,e,r,n,o,u,2),w("x","z","y",1,-1,e,r,-n,o,u,3),w("x","y","z",1,-1,e,n,r,o,c,4),w("x","y","z",-1,-1,e,n,-r,o,c,5),this.setIndex(h),this.setAttribute("position",new Xt(m,3)),this.setAttribute("normal",new Xt(g,3)),this.setAttribute("uv",new Xt(x,2));function w(T,_,v,N,L,b,W,O,U,z,P){const A=b/U,B=W/z,V=b/2,$=W/2,se=O/2,ae=U+1,te=z+1;let J=0,k=0;const j=new re;for(let Q=0;Q<te;Q++){const I=Q*B-$;for(let ie=0;ie<ae;ie++){const Te=ie*A-V;j[T]=Te*N,j[_]=I*L,j[v]=se,m.push(j.x,j.y,j.z),j[T]=0,j[_]=0,j[v]=O>0?1:-1,g.push(j.x,j.y,j.z),x.push(ie/U),x.push(1-Q/z),J+=1}}for(let Q=0;Q<z;Q++)for(let I=0;I<U;I++){const ie=y+I+ae*Q,Te=y+I+ae*(Q+1),ne=y+(I+1)+ae*(Q+1),he=y+(I+1)+ae*Q;h.push(ie,Te,he),h.push(Te,ne,he),k+=6}d.addGroup(S,k,P),S+=k,y+=J}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Wa(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}function Xs(s){const e={};for(const n in s){e[n]={};for(const r in s[n]){const o=s[n][r];o&&(o.isColor||o.isMatrix3||o.isMatrix4||o.isVector2||o.isVector3||o.isVector4||o.isTexture||o.isQuaternion)?o.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[n][r]=null):e[n][r]=o.clone():Array.isArray(o)?e[n][r]=o.slice():e[n][r]=o}}return e}function Sn(s){const e={};for(let n=0;n<s.length;n++){const r=Xs(s[n]);for(const o in r)e[o]=r[o]}return e}function $x(s){const e=[];for(let n=0;n<s.length;n++)e.push(s[n].clone());return e}function J0(s){const e=s.getRenderTarget();return e===null?s.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:Mt.workingColorSpace}const qx={clone:Xs,merge:Sn};var Yx=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Kx=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class Mr extends Ys{static get type(){return"ShaderMaterial"}constructor(e){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Yx,this.fragmentShader=Kx,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Xs(e.uniforms),this.uniformsGroups=$x(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){const n=super.toJSON(e);n.glslVersion=this.glslVersion,n.uniforms={};for(const o in this.uniforms){const u=this.uniforms[o].value;u&&u.isTexture?n.uniforms[o]={type:"t",value:u.toJSON(e).uuid}:u&&u.isColor?n.uniforms[o]={type:"c",value:u.getHex()}:u&&u.isVector2?n.uniforms[o]={type:"v2",value:u.toArray()}:u&&u.isVector3?n.uniforms[o]={type:"v3",value:u.toArray()}:u&&u.isVector4?n.uniforms[o]={type:"v4",value:u.toArray()}:u&&u.isMatrix3?n.uniforms[o]={type:"m3",value:u.toArray()}:u&&u.isMatrix4?n.uniforms[o]={type:"m4",value:u.toArray()}:n.uniforms[o]={value:u}}Object.keys(this.defines).length>0&&(n.defines=this.defines),n.vertexShader=this.vertexShader,n.fragmentShader=this.fragmentShader,n.lights=this.lights,n.clipping=this.clipping;const r={};for(const o in this.extensions)this.extensions[o]===!0&&(r[o]=!0);return Object.keys(r).length>0&&(n.extensions=r),n}}class eg extends on{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Bt,this.projectionMatrix=new Bt,this.projectionMatrixInverse=new Bt,this.coordinateSystem=Vi}copy(e,n){return super.copy(e,n),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,n){super.updateWorldMatrix(e,n),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const vr=new re,fm=new xt,hm=new xt;class Zn extends eg{constructor(e=50,n=1,r=.1,o=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=r,this.far=o,this.focus=10,this.aspect=n,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,n){return super.copy(e,n),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const n=.5*this.getFilmHeight()/e;this.fov=Hd*2*Math.atan(n),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(wu*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Hd*2*Math.atan(Math.tan(wu*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,n,r){vr.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(vr.x,vr.y).multiplyScalar(-e/vr.z),vr.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),r.set(vr.x,vr.y).multiplyScalar(-e/vr.z)}getViewSize(e,n){return this.getViewBounds(e,fm,hm),n.subVectors(hm,fm)}setViewOffset(e,n,r,o,c,u){this.aspect=e/n,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=n,this.view.offsetX=r,this.view.offsetY=o,this.view.width=c,this.view.height=u,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let n=e*Math.tan(wu*.5*this.fov)/this.zoom,r=2*n,o=this.aspect*r,c=-.5*o;const u=this.view;if(this.view!==null&&this.view.enabled){const h=u.fullWidth,m=u.fullHeight;c+=u.offsetX*o/h,n-=u.offsetY*r/m,o*=u.width/h,r*=u.height/m}const d=this.filmOffset;d!==0&&(c+=e*d/this.getFilmWidth()),this.projectionMatrix.makePerspective(c,c+o,n,n-r,e,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const n=super.toJSON(e);return n.object.fov=this.fov,n.object.zoom=this.zoom,n.object.near=this.near,n.object.far=this.far,n.object.focus=this.focus,n.object.aspect=this.aspect,this.view!==null&&(n.object.view=Object.assign({},this.view)),n.object.filmGauge=this.filmGauge,n.object.filmOffset=this.filmOffset,n}}const Ds=-90,Is=1;class Zx extends on{constructor(e,n,r){super(),this.type="CubeCamera",this.renderTarget=r,this.coordinateSystem=null,this.activeMipmapLevel=0;const o=new Zn(Ds,Is,e,n);o.layers=this.layers,this.add(o);const c=new Zn(Ds,Is,e,n);c.layers=this.layers,this.add(c);const u=new Zn(Ds,Is,e,n);u.layers=this.layers,this.add(u);const d=new Zn(Ds,Is,e,n);d.layers=this.layers,this.add(d);const h=new Zn(Ds,Is,e,n);h.layers=this.layers,this.add(h);const m=new Zn(Ds,Is,e,n);m.layers=this.layers,this.add(m)}updateCoordinateSystem(){const e=this.coordinateSystem,n=this.children.concat(),[r,o,c,u,d,h]=n;for(const m of n)this.remove(m);if(e===Vi)r.up.set(0,1,0),r.lookAt(1,0,0),o.up.set(0,1,0),o.lookAt(-1,0,0),c.up.set(0,0,-1),c.lookAt(0,1,0),u.up.set(0,0,1),u.lookAt(0,-1,0),d.up.set(0,1,0),d.lookAt(0,0,1),h.up.set(0,1,0),h.lookAt(0,0,-1);else if(e===Rl)r.up.set(0,-1,0),r.lookAt(-1,0,0),o.up.set(0,-1,0),o.lookAt(1,0,0),c.up.set(0,0,1),c.lookAt(0,1,0),u.up.set(0,0,-1),u.lookAt(0,-1,0),d.up.set(0,-1,0),d.lookAt(0,0,1),h.up.set(0,-1,0),h.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const m of n)this.add(m),m.updateMatrixWorld()}update(e,n){this.parent===null&&this.updateMatrixWorld();const{renderTarget:r,activeMipmapLevel:o}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[c,u,d,h,m,g]=this.children,x=e.getRenderTarget(),y=e.getActiveCubeFace(),S=e.getActiveMipmapLevel(),w=e.xr.enabled;e.xr.enabled=!1;const T=r.texture.generateMipmaps;r.texture.generateMipmaps=!1,e.setRenderTarget(r,0,o),e.render(n,c),e.setRenderTarget(r,1,o),e.render(n,u),e.setRenderTarget(r,2,o),e.render(n,d),e.setRenderTarget(r,3,o),e.render(n,h),e.setRenderTarget(r,4,o),e.render(n,m),r.texture.generateMipmaps=T,e.setRenderTarget(r,5,o),e.render(n,g),e.setRenderTarget(x,y,S),e.xr.enabled=w,r.texture.needsPMREMUpdate=!0}}class tg extends Mn{constructor(e,n,r,o,c,u,d,h,m,g){e=e!==void 0?e:[],n=n!==void 0?n:Vs,super(e,n,r,o,c,u,d,h,m,g),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class Qx extends Kr{constructor(e=1,n={}){super(e,e,n),this.isWebGLCubeRenderTarget=!0;const r={width:e,height:e,depth:1},o=[r,r,r,r,r,r];this.texture=new tg(o,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=n.generateMipmaps!==void 0?n.generateMipmaps:!1,this.texture.minFilter=n.minFilter!==void 0?n.minFilter:xi}fromEquirectangularTexture(e,n){this.texture.type=n.type,this.texture.colorSpace=n.colorSpace,this.texture.generateMipmaps=n.generateMipmaps,this.texture.minFilter=n.minFilter,this.texture.magFilter=n.magFilter;const r={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},o=new Wa(5,5,5),c=new Mr({name:"CubemapFromEquirect",uniforms:Xs(r.uniforms),vertexShader:r.vertexShader,fragmentShader:r.fragmentShader,side:Dn,blending:xr});c.uniforms.tEquirect.value=n;const u=new gn(o,c),d=n.minFilter;return n.minFilter===qr&&(n.minFilter=xi),new Zx(1,10,this).update(e,u),n.minFilter=d,u.geometry.dispose(),u.material.dispose(),this}clear(e,n,r,o){const c=e.getRenderTarget();for(let u=0;u<6;u++)e.setRenderTarget(this,u),e.clear(n,r,o);e.setRenderTarget(c)}}const ju=new re,Jx=new re,ey=new ot;class Wr{constructor(e=new re(1,0,0),n=0){this.isPlane=!0,this.normal=e,this.constant=n}set(e,n){return this.normal.copy(e),this.constant=n,this}setComponents(e,n,r,o){return this.normal.set(e,n,r),this.constant=o,this}setFromNormalAndCoplanarPoint(e,n){return this.normal.copy(e),this.constant=-n.dot(this.normal),this}setFromCoplanarPoints(e,n,r){const o=ju.subVectors(r,n).cross(Jx.subVectors(e,n)).normalize();return this.setFromNormalAndCoplanarPoint(o,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,n){return n.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,n){const r=e.delta(ju),o=this.normal.dot(r);if(o===0)return this.distanceToPoint(e.start)===0?n.copy(e.start):null;const c=-(e.start.dot(this.normal)+this.constant)/o;return c<0||c>1?null:n.copy(e.start).addScaledVector(r,c)}intersectsLine(e){const n=this.distanceToPoint(e.start),r=this.distanceToPoint(e.end);return n<0&&r>0||r<0&&n>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,n){const r=n||ey.getNormalMatrix(e),o=this.coplanarPoint(ju).applyMatrix4(e),c=this.normal.applyMatrix3(r).normalize();return this.constant=-o.dot(c),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Hr=new Fl,gl=new re;class Zd{constructor(e=new Wr,n=new Wr,r=new Wr,o=new Wr,c=new Wr,u=new Wr){this.planes=[e,n,r,o,c,u]}set(e,n,r,o,c,u){const d=this.planes;return d[0].copy(e),d[1].copy(n),d[2].copy(r),d[3].copy(o),d[4].copy(c),d[5].copy(u),this}copy(e){const n=this.planes;for(let r=0;r<6;r++)n[r].copy(e.planes[r]);return this}setFromProjectionMatrix(e,n=Vi){const r=this.planes,o=e.elements,c=o[0],u=o[1],d=o[2],h=o[3],m=o[4],g=o[5],x=o[6],y=o[7],S=o[8],w=o[9],T=o[10],_=o[11],v=o[12],N=o[13],L=o[14],b=o[15];if(r[0].setComponents(h-c,y-m,_-S,b-v).normalize(),r[1].setComponents(h+c,y+m,_+S,b+v).normalize(),r[2].setComponents(h+u,y+g,_+w,b+N).normalize(),r[3].setComponents(h-u,y-g,_-w,b-N).normalize(),r[4].setComponents(h-d,y-x,_-T,b-L).normalize(),n===Vi)r[5].setComponents(h+d,y+x,_+T,b+L).normalize();else if(n===Rl)r[5].setComponents(d,x,T,L).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+n);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Hr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const n=e.geometry;n.boundingSphere===null&&n.computeBoundingSphere(),Hr.copy(n.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Hr)}intersectsSprite(e){return Hr.center.set(0,0,0),Hr.radius=.7071067811865476,Hr.applyMatrix4(e.matrixWorld),this.intersectsSphere(Hr)}intersectsSphere(e){const n=this.planes,r=e.center,o=-e.radius;for(let c=0;c<6;c++)if(n[c].distanceToPoint(r)<o)return!1;return!0}intersectsBox(e){const n=this.planes;for(let r=0;r<6;r++){const o=n[r];if(gl.x=o.normal.x>0?e.max.x:e.min.x,gl.y=o.normal.y>0?e.max.y:e.min.y,gl.z=o.normal.z>0?e.max.z:e.min.z,o.distanceToPoint(gl)<0)return!1}return!0}containsPoint(e){const n=this.planes;for(let r=0;r<6;r++)if(n[r].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function ng(){let s=null,e=!1,n=null,r=null;function o(c,u){n(c,u),r=s.requestAnimationFrame(o)}return{start:function(){e!==!0&&n!==null&&(r=s.requestAnimationFrame(o),e=!0)},stop:function(){s.cancelAnimationFrame(r),e=!1},setAnimationLoop:function(c){n=c},setContext:function(c){s=c}}}function ty(s){const e=new WeakMap;function n(d,h){const m=d.array,g=d.usage,x=m.byteLength,y=s.createBuffer();s.bindBuffer(h,y),s.bufferData(h,m,g),d.onUploadCallback();let S;if(m instanceof Float32Array)S=s.FLOAT;else if(m instanceof Uint16Array)d.isFloat16BufferAttribute?S=s.HALF_FLOAT:S=s.UNSIGNED_SHORT;else if(m instanceof Int16Array)S=s.SHORT;else if(m instanceof Uint32Array)S=s.UNSIGNED_INT;else if(m instanceof Int32Array)S=s.INT;else if(m instanceof Int8Array)S=s.BYTE;else if(m instanceof Uint8Array)S=s.UNSIGNED_BYTE;else if(m instanceof Uint8ClampedArray)S=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+m);return{buffer:y,type:S,bytesPerElement:m.BYTES_PER_ELEMENT,version:d.version,size:x}}function r(d,h,m){const g=h.array,x=h.updateRanges;if(s.bindBuffer(m,d),x.length===0)s.bufferSubData(m,0,g);else{x.sort((S,w)=>S.start-w.start);let y=0;for(let S=1;S<x.length;S++){const w=x[y],T=x[S];T.start<=w.start+w.count+1?w.count=Math.max(w.count,T.start+T.count-w.start):(++y,x[y]=T)}x.length=y+1;for(let S=0,w=x.length;S<w;S++){const T=x[S];s.bufferSubData(m,T.start*g.BYTES_PER_ELEMENT,g,T.start,T.count)}h.clearUpdateRanges()}h.onUploadCallback()}function o(d){return d.isInterleavedBufferAttribute&&(d=d.data),e.get(d)}function c(d){d.isInterleavedBufferAttribute&&(d=d.data);const h=e.get(d);h&&(s.deleteBuffer(h.buffer),e.delete(d))}function u(d,h){if(d.isInterleavedBufferAttribute&&(d=d.data),d.isGLBufferAttribute){const g=e.get(d);(!g||g.version<d.version)&&e.set(d,{buffer:d.buffer,type:d.type,bytesPerElement:d.elementSize,version:d.version});return}const m=e.get(d);if(m===void 0)e.set(d,n(d,h));else if(m.version<d.version){if(m.size!==d.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");r(m.buffer,d,h),m.version=d.version}}return{get:o,remove:c,update:u}}class ja extends Bn{constructor(e=1,n=1,r=1,o=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:n,widthSegments:r,heightSegments:o};const c=e/2,u=n/2,d=Math.floor(r),h=Math.floor(o),m=d+1,g=h+1,x=e/d,y=n/h,S=[],w=[],T=[],_=[];for(let v=0;v<g;v++){const N=v*y-u;for(let L=0;L<m;L++){const b=L*x-c;w.push(b,-N,0),T.push(0,0,1),_.push(L/d),_.push(1-v/h)}}for(let v=0;v<h;v++)for(let N=0;N<d;N++){const L=N+m*v,b=N+m*(v+1),W=N+1+m*(v+1),O=N+1+m*v;S.push(L,b,O),S.push(b,W,O)}this.setIndex(S),this.setAttribute("position",new Xt(w,3)),this.setAttribute("normal",new Xt(T,3)),this.setAttribute("uv",new Xt(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ja(e.width,e.height,e.widthSegments,e.heightSegments)}}var ny=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,iy=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,ry=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,sy=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,ay=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,oy=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,ly=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,cy=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,uy=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,dy=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,fy=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,hy=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,py=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,my=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,gy=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,vy=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,_y=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,xy=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,yy=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Sy=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,My=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Ey=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,wy=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Ty=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Ay=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,by=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Cy=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Ry=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Py=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Ny=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Ly="gl_FragColor = linearToOutputTexel( gl_FragColor );",Dy=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Iy=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,Uy=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Fy=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Oy=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,ky=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,zy=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,By=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Hy=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Vy=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Gy=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Wy=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,jy=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Xy=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,$y=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,qy=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,Yy=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Ky=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Zy=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Qy=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Jy=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,eS=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,tS=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,nS=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,iS=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,rS=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,sS=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,aS=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,oS=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,lS=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,cS=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,uS=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,dS=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,fS=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,hS=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,pS=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,mS=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,gS=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,vS=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,_S=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,xS=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,yS=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,SS=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,MS=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ES=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,wS=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,TS=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,AS=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,bS=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,CS=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,RS=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,PS=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,NS=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,LS=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,DS=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,IS=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,US=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,FS=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,OS=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,kS=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,zS=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,BS=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,HS=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,VS=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,GS=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,WS=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,jS=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,XS=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,$S=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,qS=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,YS=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,KS=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
		
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
		
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		
		#else
		
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,ZS=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,QS=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,JS=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,eM=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const tM=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,nM=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,iM=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,rM=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,sM=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,aM=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,oM=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,lM=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,cM=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,uM=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,dM=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,fM=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,hM=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,pM=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,mM=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,gM=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,vM=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,_M=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,xM=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,yM=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,SM=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,MM=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,EM=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,wM=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,TM=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,AM=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,bM=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,CM=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,RM=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,PM=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,NM=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,LM=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,DM=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,IM=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,ct={alphahash_fragment:ny,alphahash_pars_fragment:iy,alphamap_fragment:ry,alphamap_pars_fragment:sy,alphatest_fragment:ay,alphatest_pars_fragment:oy,aomap_fragment:ly,aomap_pars_fragment:cy,batching_pars_vertex:uy,batching_vertex:dy,begin_vertex:fy,beginnormal_vertex:hy,bsdfs:py,iridescence_fragment:my,bumpmap_pars_fragment:gy,clipping_planes_fragment:vy,clipping_planes_pars_fragment:_y,clipping_planes_pars_vertex:xy,clipping_planes_vertex:yy,color_fragment:Sy,color_pars_fragment:My,color_pars_vertex:Ey,color_vertex:wy,common:Ty,cube_uv_reflection_fragment:Ay,defaultnormal_vertex:by,displacementmap_pars_vertex:Cy,displacementmap_vertex:Ry,emissivemap_fragment:Py,emissivemap_pars_fragment:Ny,colorspace_fragment:Ly,colorspace_pars_fragment:Dy,envmap_fragment:Iy,envmap_common_pars_fragment:Uy,envmap_pars_fragment:Fy,envmap_pars_vertex:Oy,envmap_physical_pars_fragment:qy,envmap_vertex:ky,fog_vertex:zy,fog_pars_vertex:By,fog_fragment:Hy,fog_pars_fragment:Vy,gradientmap_pars_fragment:Gy,lightmap_pars_fragment:Wy,lights_lambert_fragment:jy,lights_lambert_pars_fragment:Xy,lights_pars_begin:$y,lights_toon_fragment:Yy,lights_toon_pars_fragment:Ky,lights_phong_fragment:Zy,lights_phong_pars_fragment:Qy,lights_physical_fragment:Jy,lights_physical_pars_fragment:eS,lights_fragment_begin:tS,lights_fragment_maps:nS,lights_fragment_end:iS,logdepthbuf_fragment:rS,logdepthbuf_pars_fragment:sS,logdepthbuf_pars_vertex:aS,logdepthbuf_vertex:oS,map_fragment:lS,map_pars_fragment:cS,map_particle_fragment:uS,map_particle_pars_fragment:dS,metalnessmap_fragment:fS,metalnessmap_pars_fragment:hS,morphinstance_vertex:pS,morphcolor_vertex:mS,morphnormal_vertex:gS,morphtarget_pars_vertex:vS,morphtarget_vertex:_S,normal_fragment_begin:xS,normal_fragment_maps:yS,normal_pars_fragment:SS,normal_pars_vertex:MS,normal_vertex:ES,normalmap_pars_fragment:wS,clearcoat_normal_fragment_begin:TS,clearcoat_normal_fragment_maps:AS,clearcoat_pars_fragment:bS,iridescence_pars_fragment:CS,opaque_fragment:RS,packing:PS,premultiplied_alpha_fragment:NS,project_vertex:LS,dithering_fragment:DS,dithering_pars_fragment:IS,roughnessmap_fragment:US,roughnessmap_pars_fragment:FS,shadowmap_pars_fragment:OS,shadowmap_pars_vertex:kS,shadowmap_vertex:zS,shadowmask_pars_fragment:BS,skinbase_vertex:HS,skinning_pars_vertex:VS,skinning_vertex:GS,skinnormal_vertex:WS,specularmap_fragment:jS,specularmap_pars_fragment:XS,tonemapping_fragment:$S,tonemapping_pars_fragment:qS,transmission_fragment:YS,transmission_pars_fragment:KS,uv_pars_fragment:ZS,uv_pars_vertex:QS,uv_vertex:JS,worldpos_vertex:eM,background_vert:tM,background_frag:nM,backgroundCube_vert:iM,backgroundCube_frag:rM,cube_vert:sM,cube_frag:aM,depth_vert:oM,depth_frag:lM,distanceRGBA_vert:cM,distanceRGBA_frag:uM,equirect_vert:dM,equirect_frag:fM,linedashed_vert:hM,linedashed_frag:pM,meshbasic_vert:mM,meshbasic_frag:gM,meshlambert_vert:vM,meshlambert_frag:_M,meshmatcap_vert:xM,meshmatcap_frag:yM,meshnormal_vert:SM,meshnormal_frag:MM,meshphong_vert:EM,meshphong_frag:wM,meshphysical_vert:TM,meshphysical_frag:AM,meshtoon_vert:bM,meshtoon_frag:CM,points_vert:RM,points_frag:PM,shadow_vert:NM,shadow_frag:LM,sprite_vert:DM,sprite_frag:IM},Ne={common:{diffuse:{value:new _t(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ot},alphaMap:{value:null},alphaMapTransform:{value:new ot},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ot}},envmap:{envMap:{value:null},envMapRotation:{value:new ot},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ot}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ot}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ot},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ot},normalScale:{value:new xt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ot},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ot}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ot}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ot}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new _t(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new _t(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ot},alphaTest:{value:0},uvTransform:{value:new ot}},sprite:{diffuse:{value:new _t(16777215)},opacity:{value:1},center:{value:new xt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ot},alphaMap:{value:null},alphaMapTransform:{value:new ot},alphaTest:{value:0}}},_i={basic:{uniforms:Sn([Ne.common,Ne.specularmap,Ne.envmap,Ne.aomap,Ne.lightmap,Ne.fog]),vertexShader:ct.meshbasic_vert,fragmentShader:ct.meshbasic_frag},lambert:{uniforms:Sn([Ne.common,Ne.specularmap,Ne.envmap,Ne.aomap,Ne.lightmap,Ne.emissivemap,Ne.bumpmap,Ne.normalmap,Ne.displacementmap,Ne.fog,Ne.lights,{emissive:{value:new _t(0)}}]),vertexShader:ct.meshlambert_vert,fragmentShader:ct.meshlambert_frag},phong:{uniforms:Sn([Ne.common,Ne.specularmap,Ne.envmap,Ne.aomap,Ne.lightmap,Ne.emissivemap,Ne.bumpmap,Ne.normalmap,Ne.displacementmap,Ne.fog,Ne.lights,{emissive:{value:new _t(0)},specular:{value:new _t(1118481)},shininess:{value:30}}]),vertexShader:ct.meshphong_vert,fragmentShader:ct.meshphong_frag},standard:{uniforms:Sn([Ne.common,Ne.envmap,Ne.aomap,Ne.lightmap,Ne.emissivemap,Ne.bumpmap,Ne.normalmap,Ne.displacementmap,Ne.roughnessmap,Ne.metalnessmap,Ne.fog,Ne.lights,{emissive:{value:new _t(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ct.meshphysical_vert,fragmentShader:ct.meshphysical_frag},toon:{uniforms:Sn([Ne.common,Ne.aomap,Ne.lightmap,Ne.emissivemap,Ne.bumpmap,Ne.normalmap,Ne.displacementmap,Ne.gradientmap,Ne.fog,Ne.lights,{emissive:{value:new _t(0)}}]),vertexShader:ct.meshtoon_vert,fragmentShader:ct.meshtoon_frag},matcap:{uniforms:Sn([Ne.common,Ne.bumpmap,Ne.normalmap,Ne.displacementmap,Ne.fog,{matcap:{value:null}}]),vertexShader:ct.meshmatcap_vert,fragmentShader:ct.meshmatcap_frag},points:{uniforms:Sn([Ne.points,Ne.fog]),vertexShader:ct.points_vert,fragmentShader:ct.points_frag},dashed:{uniforms:Sn([Ne.common,Ne.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ct.linedashed_vert,fragmentShader:ct.linedashed_frag},depth:{uniforms:Sn([Ne.common,Ne.displacementmap]),vertexShader:ct.depth_vert,fragmentShader:ct.depth_frag},normal:{uniforms:Sn([Ne.common,Ne.bumpmap,Ne.normalmap,Ne.displacementmap,{opacity:{value:1}}]),vertexShader:ct.meshnormal_vert,fragmentShader:ct.meshnormal_frag},sprite:{uniforms:Sn([Ne.sprite,Ne.fog]),vertexShader:ct.sprite_vert,fragmentShader:ct.sprite_frag},background:{uniforms:{uvTransform:{value:new ot},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ct.background_vert,fragmentShader:ct.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ot}},vertexShader:ct.backgroundCube_vert,fragmentShader:ct.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ct.cube_vert,fragmentShader:ct.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ct.equirect_vert,fragmentShader:ct.equirect_frag},distanceRGBA:{uniforms:Sn([Ne.common,Ne.displacementmap,{referencePosition:{value:new re},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ct.distanceRGBA_vert,fragmentShader:ct.distanceRGBA_frag},shadow:{uniforms:Sn([Ne.lights,Ne.fog,{color:{value:new _t(0)},opacity:{value:1}}]),vertexShader:ct.shadow_vert,fragmentShader:ct.shadow_frag}};_i.physical={uniforms:Sn([_i.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ot},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ot},clearcoatNormalScale:{value:new xt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ot},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ot},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ot},sheen:{value:0},sheenColor:{value:new _t(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ot},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ot},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ot},transmissionSamplerSize:{value:new xt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ot},attenuationDistance:{value:0},attenuationColor:{value:new _t(0)},specularColor:{value:new _t(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ot},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ot},anisotropyVector:{value:new xt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ot}}]),vertexShader:ct.meshphysical_vert,fragmentShader:ct.meshphysical_frag};const vl={r:0,b:0,g:0},Vr=new Si,UM=new Bt;function FM(s,e,n,r,o,c,u){const d=new _t(0);let h=c===!0?0:1,m,g,x=null,y=0,S=null;function w(N){let L=N.isScene===!0?N.background:null;return L&&L.isTexture&&(L=(N.backgroundBlurriness>0?n:e).get(L)),L}function T(N){let L=!1;const b=w(N);b===null?v(d,h):b&&b.isColor&&(v(b,1),L=!0);const W=s.xr.getEnvironmentBlendMode();W==="additive"?r.buffers.color.setClear(0,0,0,1,u):W==="alpha-blend"&&r.buffers.color.setClear(0,0,0,0,u),(s.autoClear||L)&&(r.buffers.depth.setTest(!0),r.buffers.depth.setMask(!0),r.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function _(N,L){const b=w(L);b&&(b.isCubeTexture||b.mapping===Il)?(g===void 0&&(g=new gn(new Wa(1,1,1),new Mr({name:"BackgroundCubeMaterial",uniforms:Xs(_i.backgroundCube.uniforms),vertexShader:_i.backgroundCube.vertexShader,fragmentShader:_i.backgroundCube.fragmentShader,side:Dn,depthTest:!1,depthWrite:!1,fog:!1})),g.geometry.deleteAttribute("normal"),g.geometry.deleteAttribute("uv"),g.onBeforeRender=function(W,O,U){this.matrixWorld.copyPosition(U.matrixWorld)},Object.defineProperty(g.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),o.update(g)),Vr.copy(L.backgroundRotation),Vr.x*=-1,Vr.y*=-1,Vr.z*=-1,b.isCubeTexture&&b.isRenderTargetTexture===!1&&(Vr.y*=-1,Vr.z*=-1),g.material.uniforms.envMap.value=b,g.material.uniforms.flipEnvMap.value=b.isCubeTexture&&b.isRenderTargetTexture===!1?-1:1,g.material.uniforms.backgroundBlurriness.value=L.backgroundBlurriness,g.material.uniforms.backgroundIntensity.value=L.backgroundIntensity,g.material.uniforms.backgroundRotation.value.setFromMatrix4(UM.makeRotationFromEuler(Vr)),g.material.toneMapped=Mt.getTransfer(b.colorSpace)!==Nt,(x!==b||y!==b.version||S!==s.toneMapping)&&(g.material.needsUpdate=!0,x=b,y=b.version,S=s.toneMapping),g.layers.enableAll(),N.unshift(g,g.geometry,g.material,0,0,null)):b&&b.isTexture&&(m===void 0&&(m=new gn(new ja(2,2),new Mr({name:"BackgroundMaterial",uniforms:Xs(_i.background.uniforms),vertexShader:_i.background.vertexShader,fragmentShader:_i.background.fragmentShader,side:Sr,depthTest:!1,depthWrite:!1,fog:!1})),m.geometry.deleteAttribute("normal"),Object.defineProperty(m.material,"map",{get:function(){return this.uniforms.t2D.value}}),o.update(m)),m.material.uniforms.t2D.value=b,m.material.uniforms.backgroundIntensity.value=L.backgroundIntensity,m.material.toneMapped=Mt.getTransfer(b.colorSpace)!==Nt,b.matrixAutoUpdate===!0&&b.updateMatrix(),m.material.uniforms.uvTransform.value.copy(b.matrix),(x!==b||y!==b.version||S!==s.toneMapping)&&(m.material.needsUpdate=!0,x=b,y=b.version,S=s.toneMapping),m.layers.enableAll(),N.unshift(m,m.geometry,m.material,0,0,null))}function v(N,L){N.getRGB(vl,J0(s)),r.buffers.color.setClear(vl.r,vl.g,vl.b,L,u)}return{getClearColor:function(){return d},setClearColor:function(N,L=1){d.set(N),h=L,v(d,h)},getClearAlpha:function(){return h},setClearAlpha:function(N){h=N,v(d,h)},render:T,addToRenderList:_}}function OM(s,e){const n=s.getParameter(s.MAX_VERTEX_ATTRIBS),r={},o=y(null);let c=o,u=!1;function d(A,B,V,$,se){let ae=!1;const te=x($,V,B);c!==te&&(c=te,m(c.object)),ae=S(A,$,V,se),ae&&w(A,$,V,se),se!==null&&e.update(se,s.ELEMENT_ARRAY_BUFFER),(ae||u)&&(u=!1,b(A,B,V,$),se!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,e.get(se).buffer))}function h(){return s.createVertexArray()}function m(A){return s.bindVertexArray(A)}function g(A){return s.deleteVertexArray(A)}function x(A,B,V){const $=V.wireframe===!0;let se=r[A.id];se===void 0&&(se={},r[A.id]=se);let ae=se[B.id];ae===void 0&&(ae={},se[B.id]=ae);let te=ae[$];return te===void 0&&(te=y(h()),ae[$]=te),te}function y(A){const B=[],V=[],$=[];for(let se=0;se<n;se++)B[se]=0,V[se]=0,$[se]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:B,enabledAttributes:V,attributeDivisors:$,object:A,attributes:{},index:null}}function S(A,B,V,$){const se=c.attributes,ae=B.attributes;let te=0;const J=V.getAttributes();for(const k in J)if(J[k].location>=0){const Q=se[k];let I=ae[k];if(I===void 0&&(k==="instanceMatrix"&&A.instanceMatrix&&(I=A.instanceMatrix),k==="instanceColor"&&A.instanceColor&&(I=A.instanceColor)),Q===void 0||Q.attribute!==I||I&&Q.data!==I.data)return!0;te++}return c.attributesNum!==te||c.index!==$}function w(A,B,V,$){const se={},ae=B.attributes;let te=0;const J=V.getAttributes();for(const k in J)if(J[k].location>=0){let Q=ae[k];Q===void 0&&(k==="instanceMatrix"&&A.instanceMatrix&&(Q=A.instanceMatrix),k==="instanceColor"&&A.instanceColor&&(Q=A.instanceColor));const I={};I.attribute=Q,Q&&Q.data&&(I.data=Q.data),se[k]=I,te++}c.attributes=se,c.attributesNum=te,c.index=$}function T(){const A=c.newAttributes;for(let B=0,V=A.length;B<V;B++)A[B]=0}function _(A){v(A,0)}function v(A,B){const V=c.newAttributes,$=c.enabledAttributes,se=c.attributeDivisors;V[A]=1,$[A]===0&&(s.enableVertexAttribArray(A),$[A]=1),se[A]!==B&&(s.vertexAttribDivisor(A,B),se[A]=B)}function N(){const A=c.newAttributes,B=c.enabledAttributes;for(let V=0,$=B.length;V<$;V++)B[V]!==A[V]&&(s.disableVertexAttribArray(V),B[V]=0)}function L(A,B,V,$,se,ae,te){te===!0?s.vertexAttribIPointer(A,B,V,se,ae):s.vertexAttribPointer(A,B,V,$,se,ae)}function b(A,B,V,$){T();const se=$.attributes,ae=V.getAttributes(),te=B.defaultAttributeValues;for(const J in ae){const k=ae[J];if(k.location>=0){let j=se[J];if(j===void 0&&(J==="instanceMatrix"&&A.instanceMatrix&&(j=A.instanceMatrix),J==="instanceColor"&&A.instanceColor&&(j=A.instanceColor)),j!==void 0){const Q=j.normalized,I=j.itemSize,ie=e.get(j);if(ie===void 0)continue;const Te=ie.buffer,ne=ie.type,he=ie.bytesPerElement,ye=ne===s.INT||ne===s.UNSIGNED_INT||j.gpuType===jd;if(j.isInterleavedBufferAttribute){const ve=j.data,be=ve.stride,Ce=j.offset;if(ve.isInstancedInterleavedBuffer){for(let ze=0;ze<k.locationSize;ze++)v(k.location+ze,ve.meshPerAttribute);A.isInstancedMesh!==!0&&$._maxInstanceCount===void 0&&($._maxInstanceCount=ve.meshPerAttribute*ve.count)}else for(let ze=0;ze<k.locationSize;ze++)_(k.location+ze);s.bindBuffer(s.ARRAY_BUFFER,Te);for(let ze=0;ze<k.locationSize;ze++)L(k.location+ze,I/k.locationSize,ne,Q,be*he,(Ce+I/k.locationSize*ze)*he,ye)}else{if(j.isInstancedBufferAttribute){for(let ve=0;ve<k.locationSize;ve++)v(k.location+ve,j.meshPerAttribute);A.isInstancedMesh!==!0&&$._maxInstanceCount===void 0&&($._maxInstanceCount=j.meshPerAttribute*j.count)}else for(let ve=0;ve<k.locationSize;ve++)_(k.location+ve);s.bindBuffer(s.ARRAY_BUFFER,Te);for(let ve=0;ve<k.locationSize;ve++)L(k.location+ve,I/k.locationSize,ne,Q,I*he,I/k.locationSize*ve*he,ye)}}else if(te!==void 0){const Q=te[J];if(Q!==void 0)switch(Q.length){case 2:s.vertexAttrib2fv(k.location,Q);break;case 3:s.vertexAttrib3fv(k.location,Q);break;case 4:s.vertexAttrib4fv(k.location,Q);break;default:s.vertexAttrib1fv(k.location,Q)}}}}N()}function W(){z();for(const A in r){const B=r[A];for(const V in B){const $=B[V];for(const se in $)g($[se].object),delete $[se];delete B[V]}delete r[A]}}function O(A){if(r[A.id]===void 0)return;const B=r[A.id];for(const V in B){const $=B[V];for(const se in $)g($[se].object),delete $[se];delete B[V]}delete r[A.id]}function U(A){for(const B in r){const V=r[B];if(V[A.id]===void 0)continue;const $=V[A.id];for(const se in $)g($[se].object),delete $[se];delete V[A.id]}}function z(){P(),u=!0,c!==o&&(c=o,m(c.object))}function P(){o.geometry=null,o.program=null,o.wireframe=!1}return{setup:d,reset:z,resetDefaultState:P,dispose:W,releaseStatesOfGeometry:O,releaseStatesOfProgram:U,initAttributes:T,enableAttribute:_,disableUnusedAttributes:N}}function kM(s,e,n){let r;function o(m){r=m}function c(m,g){s.drawArrays(r,m,g),n.update(g,r,1)}function u(m,g,x){x!==0&&(s.drawArraysInstanced(r,m,g,x),n.update(g,r,x))}function d(m,g,x){if(x===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(r,m,0,g,0,x);let S=0;for(let w=0;w<x;w++)S+=g[w];n.update(S,r,1)}function h(m,g,x,y){if(x===0)return;const S=e.get("WEBGL_multi_draw");if(S===null)for(let w=0;w<m.length;w++)u(m[w],g[w],y[w]);else{S.multiDrawArraysInstancedWEBGL(r,m,0,g,0,y,0,x);let w=0;for(let T=0;T<x;T++)w+=g[T]*y[T];n.update(w,r,1)}}this.setMode=o,this.render=c,this.renderInstances=u,this.renderMultiDraw=d,this.renderMultiDrawInstances=h}function zM(s,e,n,r){let o;function c(){if(o!==void 0)return o;if(e.has("EXT_texture_filter_anisotropic")===!0){const U=e.get("EXT_texture_filter_anisotropic");o=s.getParameter(U.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else o=0;return o}function u(U){return!(U!==ui&&r.convert(U)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function d(U){const z=U===Ba&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(U!==Wi&&r.convert(U)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE)&&U!==Hi&&!z)}function h(U){if(U==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";U="mediump"}return U==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let m=n.precision!==void 0?n.precision:"highp";const g=h(m);g!==m&&(console.warn("THREE.WebGLRenderer:",m,"not supported, using",g,"instead."),m=g);const x=n.logarithmicDepthBuffer===!0,y=n.reverseDepthBuffer===!0&&e.has("EXT_clip_control"),S=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),w=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),T=s.getParameter(s.MAX_TEXTURE_SIZE),_=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),v=s.getParameter(s.MAX_VERTEX_ATTRIBS),N=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),L=s.getParameter(s.MAX_VARYING_VECTORS),b=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),W=w>0,O=s.getParameter(s.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:c,getMaxPrecision:h,textureFormatReadable:u,textureTypeReadable:d,precision:m,logarithmicDepthBuffer:x,reverseDepthBuffer:y,maxTextures:S,maxVertexTextures:w,maxTextureSize:T,maxCubemapSize:_,maxAttributes:v,maxVertexUniforms:N,maxVaryings:L,maxFragmentUniforms:b,vertexTextures:W,maxSamples:O}}function BM(s){const e=this;let n=null,r=0,o=!1,c=!1;const u=new Wr,d=new ot,h={value:null,needsUpdate:!1};this.uniform=h,this.numPlanes=0,this.numIntersection=0,this.init=function(x,y){const S=x.length!==0||y||r!==0||o;return o=y,r=x.length,S},this.beginShadows=function(){c=!0,g(null)},this.endShadows=function(){c=!1},this.setGlobalState=function(x,y){n=g(x,y,0)},this.setState=function(x,y,S){const w=x.clippingPlanes,T=x.clipIntersection,_=x.clipShadows,v=s.get(x);if(!o||w===null||w.length===0||c&&!_)c?g(null):m();else{const N=c?0:r,L=N*4;let b=v.clippingState||null;h.value=b,b=g(w,y,L,S);for(let W=0;W!==L;++W)b[W]=n[W];v.clippingState=b,this.numIntersection=T?this.numPlanes:0,this.numPlanes+=N}};function m(){h.value!==n&&(h.value=n,h.needsUpdate=r>0),e.numPlanes=r,e.numIntersection=0}function g(x,y,S,w){const T=x!==null?x.length:0;let _=null;if(T!==0){if(_=h.value,w!==!0||_===null){const v=S+T*4,N=y.matrixWorldInverse;d.getNormalMatrix(N),(_===null||_.length<v)&&(_=new Float32Array(v));for(let L=0,b=S;L!==T;++L,b+=4)u.copy(x[L]).applyMatrix4(N,d),u.normal.toArray(_,b),_[b+3]=u.constant}h.value=_,h.needsUpdate=!0}return e.numPlanes=T,e.numIntersection=0,_}}function HM(s){let e=new WeakMap;function n(u,d){return d===dd?u.mapping=Vs:d===fd&&(u.mapping=Gs),u}function r(u){if(u&&u.isTexture){const d=u.mapping;if(d===dd||d===fd)if(e.has(u)){const h=e.get(u).texture;return n(h,u.mapping)}else{const h=u.image;if(h&&h.height>0){const m=new Qx(h.height);return m.fromEquirectangularTexture(s,u),e.set(u,m),u.addEventListener("dispose",o),n(m.texture,u.mapping)}else return null}}return u}function o(u){const d=u.target;d.removeEventListener("dispose",o);const h=e.get(d);h!==void 0&&(e.delete(d),h.dispose())}function c(){e=new WeakMap}return{get:r,dispose:c}}class ig extends eg{constructor(e=-1,n=1,r=1,o=-1,c=.1,u=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=n,this.top=r,this.bottom=o,this.near=c,this.far=u,this.updateProjectionMatrix()}copy(e,n){return super.copy(e,n),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,n,r,o,c,u){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=n,this.view.offsetX=r,this.view.offsetY=o,this.view.width=c,this.view.height=u,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),n=(this.top-this.bottom)/(2*this.zoom),r=(this.right+this.left)/2,o=(this.top+this.bottom)/2;let c=r-e,u=r+e,d=o+n,h=o-n;if(this.view!==null&&this.view.enabled){const m=(this.right-this.left)/this.view.fullWidth/this.zoom,g=(this.top-this.bottom)/this.view.fullHeight/this.zoom;c+=m*this.view.offsetX,u=c+m*this.view.width,d-=g*this.view.offsetY,h=d-g*this.view.height}this.projectionMatrix.makeOrthographic(c,u,d,h,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const n=super.toJSON(e);return n.object.zoom=this.zoom,n.object.left=this.left,n.object.right=this.right,n.object.top=this.top,n.object.bottom=this.bottom,n.object.near=this.near,n.object.far=this.far,this.view!==null&&(n.object.view=Object.assign({},this.view)),n}}const Fs=4,pm=[.125,.215,.35,.446,.526,.582],$r=20,Xu=new ig,mm=new _t;let $u=null,qu=0,Yu=0,Ku=!1;const jr=(1+Math.sqrt(5))/2,Us=1/jr,gm=[new re(-jr,Us,0),new re(jr,Us,0),new re(-Us,0,jr),new re(Us,0,jr),new re(0,jr,-Us),new re(0,jr,Us),new re(-1,1,-1),new re(1,1,-1),new re(-1,1,1),new re(1,1,1)];class vm{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,n=0,r=.1,o=100){$u=this._renderer.getRenderTarget(),qu=this._renderer.getActiveCubeFace(),Yu=this._renderer.getActiveMipmapLevel(),Ku=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);const c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(e,r,o,c),n>0&&this._blur(c,0,0,n),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(e,n=null){return this._fromTexture(e,n)}fromCubemap(e,n=null){return this._fromTexture(e,n)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=ym(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=xm(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget($u,qu,Yu),this._renderer.xr.enabled=Ku,e.scissorTest=!1,_l(e,0,0,e.width,e.height)}_fromTexture(e,n){e.mapping===Vs||e.mapping===Gs?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),$u=this._renderer.getRenderTarget(),qu=this._renderer.getActiveCubeFace(),Yu=this._renderer.getActiveMipmapLevel(),Ku=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const r=n||this._allocateTargets();return this._textureToCubeUV(e,r),this._applyPMREM(r),this._cleanup(r),r}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),n=4*this._cubeSize,r={magFilter:xi,minFilter:xi,generateMipmaps:!1,type:Ba,format:ui,colorSpace:$s,depthBuffer:!1},o=_m(e,n,r);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==n){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=_m(e,n,r);const{_lodMax:c}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=VM(c)),this._blurMaterial=GM(c,e,n)}return o}_compileMaterial(e){const n=new gn(this._lodPlanes[0],e);this._renderer.compile(n,Xu)}_sceneToCubeUV(e,n,r,o){const d=new Zn(90,1,n,r),h=[1,-1,1,1,1,1],m=[1,1,1,-1,-1,-1],g=this._renderer,x=g.autoClear,y=g.toneMapping;g.getClearColor(mm),g.toneMapping=yr,g.autoClear=!1;const S=new Pl({name:"PMREM.Background",side:Dn,depthWrite:!1,depthTest:!1}),w=new gn(new Wa,S);let T=!1;const _=e.background;_?_.isColor&&(S.color.copy(_),e.background=null,T=!0):(S.color.copy(mm),T=!0);for(let v=0;v<6;v++){const N=v%3;N===0?(d.up.set(0,h[v],0),d.lookAt(m[v],0,0)):N===1?(d.up.set(0,0,h[v]),d.lookAt(0,m[v],0)):(d.up.set(0,h[v],0),d.lookAt(0,0,m[v]));const L=this._cubeSize;_l(o,N*L,v>2?L:0,L,L),g.setRenderTarget(o),T&&g.render(w,d),g.render(e,d)}w.geometry.dispose(),w.material.dispose(),g.toneMapping=y,g.autoClear=x,e.background=_}_textureToCubeUV(e,n){const r=this._renderer,o=e.mapping===Vs||e.mapping===Gs;o?(this._cubemapMaterial===null&&(this._cubemapMaterial=ym()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=xm());const c=o?this._cubemapMaterial:this._equirectMaterial,u=new gn(this._lodPlanes[0],c),d=c.uniforms;d.envMap.value=e;const h=this._cubeSize;_l(n,0,0,3*h,2*h),r.setRenderTarget(n),r.render(u,Xu)}_applyPMREM(e){const n=this._renderer,r=n.autoClear;n.autoClear=!1;const o=this._lodPlanes.length;for(let c=1;c<o;c++){const u=Math.sqrt(this._sigmas[c]*this._sigmas[c]-this._sigmas[c-1]*this._sigmas[c-1]),d=gm[(o-c-1)%gm.length];this._blur(e,c-1,c,u,d)}n.autoClear=r}_blur(e,n,r,o,c){const u=this._pingPongRenderTarget;this._halfBlur(e,u,n,r,o,"latitudinal",c),this._halfBlur(u,e,r,r,o,"longitudinal",c)}_halfBlur(e,n,r,o,c,u,d){const h=this._renderer,m=this._blurMaterial;u!=="latitudinal"&&u!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const g=3,x=new gn(this._lodPlanes[o],m),y=m.uniforms,S=this._sizeLods[r]-1,w=isFinite(c)?Math.PI/(2*S):2*Math.PI/(2*$r-1),T=c/w,_=isFinite(c)?1+Math.floor(g*T):$r;_>$r&&console.warn(`sigmaRadians, ${c}, is too large and will clip, as it requested ${_} samples when the maximum is set to ${$r}`);const v=[];let N=0;for(let U=0;U<$r;++U){const z=U/T,P=Math.exp(-z*z/2);v.push(P),U===0?N+=P:U<_&&(N+=2*P)}for(let U=0;U<v.length;U++)v[U]=v[U]/N;y.envMap.value=e.texture,y.samples.value=_,y.weights.value=v,y.latitudinal.value=u==="latitudinal",d&&(y.poleAxis.value=d);const{_lodMax:L}=this;y.dTheta.value=w,y.mipInt.value=L-r;const b=this._sizeLods[o],W=3*b*(o>L-Fs?o-L+Fs:0),O=4*(this._cubeSize-b);_l(n,W,O,3*b,2*b),h.setRenderTarget(n),h.render(x,Xu)}}function VM(s){const e=[],n=[],r=[];let o=s;const c=s-Fs+1+pm.length;for(let u=0;u<c;u++){const d=Math.pow(2,o);n.push(d);let h=1/d;u>s-Fs?h=pm[u-s+Fs-1]:u===0&&(h=0),r.push(h);const m=1/(d-2),g=-m,x=1+m,y=[g,g,x,g,x,x,g,g,x,x,g,x],S=6,w=6,T=3,_=2,v=1,N=new Float32Array(T*w*S),L=new Float32Array(_*w*S),b=new Float32Array(v*w*S);for(let O=0;O<S;O++){const U=O%3*2/3-1,z=O>2?0:-1,P=[U,z,0,U+2/3,z,0,U+2/3,z+1,0,U,z,0,U+2/3,z+1,0,U,z+1,0];N.set(P,T*w*O),L.set(y,_*w*O);const A=[O,O,O,O,O,O];b.set(A,v*w*O)}const W=new Bn;W.setAttribute("position",new yi(N,T)),W.setAttribute("uv",new yi(L,_)),W.setAttribute("faceIndex",new yi(b,v)),e.push(W),o>Fs&&o--}return{lodPlanes:e,sizeLods:n,sigmas:r}}function _m(s,e,n){const r=new Kr(s,e,n);return r.texture.mapping=Il,r.texture.name="PMREM.cubeUv",r.scissorTest=!0,r}function _l(s,e,n,r,o){s.viewport.set(e,n,r,o),s.scissor.set(e,n,r,o)}function GM(s,e,n){const r=new Float32Array($r),o=new re(0,1,0);return new Mr({name:"SphericalGaussianBlur",defines:{n:$r,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:r},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:o}},vertexShader:Qd(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:xr,depthTest:!1,depthWrite:!1})}function xm(){return new Mr({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Qd(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:xr,depthTest:!1,depthWrite:!1})}function ym(){return new Mr({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Qd(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:xr,depthTest:!1,depthWrite:!1})}function Qd(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function WM(s){let e=new WeakMap,n=null;function r(d){if(d&&d.isTexture){const h=d.mapping,m=h===dd||h===fd,g=h===Vs||h===Gs;if(m||g){let x=e.get(d);const y=x!==void 0?x.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==y)return n===null&&(n=new vm(s)),x=m?n.fromEquirectangular(d,x):n.fromCubemap(d,x),x.texture.pmremVersion=d.pmremVersion,e.set(d,x),x.texture;if(x!==void 0)return x.texture;{const S=d.image;return m&&S&&S.height>0||g&&S&&o(S)?(n===null&&(n=new vm(s)),x=m?n.fromEquirectangular(d):n.fromCubemap(d),x.texture.pmremVersion=d.pmremVersion,e.set(d,x),d.addEventListener("dispose",c),x.texture):null}}}return d}function o(d){let h=0;const m=6;for(let g=0;g<m;g++)d[g]!==void 0&&h++;return h===m}function c(d){const h=d.target;h.removeEventListener("dispose",c);const m=e.get(h);m!==void 0&&(e.delete(h),m.dispose())}function u(){e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:r,dispose:u}}function jM(s){const e={};function n(r){if(e[r]!==void 0)return e[r];let o;switch(r){case"WEBGL_depth_texture":o=s.getExtension("WEBGL_depth_texture")||s.getExtension("MOZ_WEBGL_depth_texture")||s.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":o=s.getExtension("EXT_texture_filter_anisotropic")||s.getExtension("MOZ_EXT_texture_filter_anisotropic")||s.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":o=s.getExtension("WEBGL_compressed_texture_s3tc")||s.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":o=s.getExtension("WEBGL_compressed_texture_pvrtc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:o=s.getExtension(r)}return e[r]=o,o}return{has:function(r){return n(r)!==null},init:function(){n("EXT_color_buffer_float"),n("WEBGL_clip_cull_distance"),n("OES_texture_float_linear"),n("EXT_color_buffer_half_float"),n("WEBGL_multisampled_render_to_texture"),n("WEBGL_render_shared_exponent")},get:function(r){const o=n(r);return o===null&&Fa("THREE.WebGLRenderer: "+r+" extension not supported."),o}}}function XM(s,e,n,r){const o={},c=new WeakMap;function u(x){const y=x.target;y.index!==null&&e.remove(y.index);for(const w in y.attributes)e.remove(y.attributes[w]);for(const w in y.morphAttributes){const T=y.morphAttributes[w];for(let _=0,v=T.length;_<v;_++)e.remove(T[_])}y.removeEventListener("dispose",u),delete o[y.id];const S=c.get(y);S&&(e.remove(S),c.delete(y)),r.releaseStatesOfGeometry(y),y.isInstancedBufferGeometry===!0&&delete y._maxInstanceCount,n.memory.geometries--}function d(x,y){return o[y.id]===!0||(y.addEventListener("dispose",u),o[y.id]=!0,n.memory.geometries++),y}function h(x){const y=x.attributes;for(const w in y)e.update(y[w],s.ARRAY_BUFFER);const S=x.morphAttributes;for(const w in S){const T=S[w];for(let _=0,v=T.length;_<v;_++)e.update(T[_],s.ARRAY_BUFFER)}}function m(x){const y=[],S=x.index,w=x.attributes.position;let T=0;if(S!==null){const N=S.array;T=S.version;for(let L=0,b=N.length;L<b;L+=3){const W=N[L+0],O=N[L+1],U=N[L+2];y.push(W,O,O,U,U,W)}}else if(w!==void 0){const N=w.array;T=w.version;for(let L=0,b=N.length/3-1;L<b;L+=3){const W=L+0,O=L+1,U=L+2;y.push(W,O,O,U,U,W)}}else return;const _=new(j0(y)?Q0:Z0)(y,1);_.version=T;const v=c.get(x);v&&e.remove(v),c.set(x,_)}function g(x){const y=c.get(x);if(y){const S=x.index;S!==null&&y.version<S.version&&m(x)}else m(x);return c.get(x)}return{get:d,update:h,getWireframeAttribute:g}}function $M(s,e,n){let r;function o(y){r=y}let c,u;function d(y){c=y.type,u=y.bytesPerElement}function h(y,S){s.drawElements(r,S,c,y*u),n.update(S,r,1)}function m(y,S,w){w!==0&&(s.drawElementsInstanced(r,S,c,y*u,w),n.update(S,r,w))}function g(y,S,w){if(w===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(r,S,0,c,y,0,w);let _=0;for(let v=0;v<w;v++)_+=S[v];n.update(_,r,1)}function x(y,S,w,T){if(w===0)return;const _=e.get("WEBGL_multi_draw");if(_===null)for(let v=0;v<y.length;v++)m(y[v]/u,S[v],T[v]);else{_.multiDrawElementsInstancedWEBGL(r,S,0,c,y,0,T,0,w);let v=0;for(let N=0;N<w;N++)v+=S[N]*T[N];n.update(v,r,1)}}this.setMode=o,this.setIndex=d,this.render=h,this.renderInstances=m,this.renderMultiDraw=g,this.renderMultiDrawInstances=x}function qM(s){const e={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(c,u,d){switch(n.calls++,u){case s.TRIANGLES:n.triangles+=d*(c/3);break;case s.LINES:n.lines+=d*(c/2);break;case s.LINE_STRIP:n.lines+=d*(c-1);break;case s.LINE_LOOP:n.lines+=d*c;break;case s.POINTS:n.points+=d*c;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",u);break}}function o(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:e,render:n,programs:null,autoReset:!0,reset:o,update:r}}function YM(s,e,n){const r=new WeakMap,o=new Vt;function c(u,d,h){const m=u.morphTargetInfluences,g=d.morphAttributes.position||d.morphAttributes.normal||d.morphAttributes.color,x=g!==void 0?g.length:0;let y=r.get(d);if(y===void 0||y.count!==x){let A=function(){z.dispose(),r.delete(d),d.removeEventListener("dispose",A)};var S=A;y!==void 0&&y.texture.dispose();const w=d.morphAttributes.position!==void 0,T=d.morphAttributes.normal!==void 0,_=d.morphAttributes.color!==void 0,v=d.morphAttributes.position||[],N=d.morphAttributes.normal||[],L=d.morphAttributes.color||[];let b=0;w===!0&&(b=1),T===!0&&(b=2),_===!0&&(b=3);let W=d.attributes.position.count*b,O=1;W>e.maxTextureSize&&(O=Math.ceil(W/e.maxTextureSize),W=e.maxTextureSize);const U=new Float32Array(W*O*4*x),z=new $0(U,W,O,x);z.type=Hi,z.needsUpdate=!0;const P=b*4;for(let B=0;B<x;B++){const V=v[B],$=N[B],se=L[B],ae=W*O*4*B;for(let te=0;te<V.count;te++){const J=te*P;w===!0&&(o.fromBufferAttribute(V,te),U[ae+J+0]=o.x,U[ae+J+1]=o.y,U[ae+J+2]=o.z,U[ae+J+3]=0),T===!0&&(o.fromBufferAttribute($,te),U[ae+J+4]=o.x,U[ae+J+5]=o.y,U[ae+J+6]=o.z,U[ae+J+7]=0),_===!0&&(o.fromBufferAttribute(se,te),U[ae+J+8]=o.x,U[ae+J+9]=o.y,U[ae+J+10]=o.z,U[ae+J+11]=se.itemSize===4?o.w:1)}}y={count:x,texture:z,size:new xt(W,O)},r.set(d,y),d.addEventListener("dispose",A)}if(u.isInstancedMesh===!0&&u.morphTexture!==null)h.getUniforms().setValue(s,"morphTexture",u.morphTexture,n);else{let w=0;for(let _=0;_<m.length;_++)w+=m[_];const T=d.morphTargetsRelative?1:1-w;h.getUniforms().setValue(s,"morphTargetBaseInfluence",T),h.getUniforms().setValue(s,"morphTargetInfluences",m)}h.getUniforms().setValue(s,"morphTargetsTexture",y.texture,n),h.getUniforms().setValue(s,"morphTargetsTextureSize",y.size)}return{update:c}}function KM(s,e,n,r){let o=new WeakMap;function c(h){const m=r.render.frame,g=h.geometry,x=e.get(h,g);if(o.get(x)!==m&&(e.update(x),o.set(x,m)),h.isInstancedMesh&&(h.hasEventListener("dispose",d)===!1&&h.addEventListener("dispose",d),o.get(h)!==m&&(n.update(h.instanceMatrix,s.ARRAY_BUFFER),h.instanceColor!==null&&n.update(h.instanceColor,s.ARRAY_BUFFER),o.set(h,m))),h.isSkinnedMesh){const y=h.skeleton;o.get(y)!==m&&(y.update(),o.set(y,m))}return x}function u(){o=new WeakMap}function d(h){const m=h.target;m.removeEventListener("dispose",d),n.remove(m.instanceMatrix),m.instanceColor!==null&&n.remove(m.instanceColor)}return{update:c,dispose:u}}class rg extends Mn{constructor(e,n,r,o,c,u,d,h,m,g=zs){if(g!==zs&&g!==js)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");r===void 0&&g===zs&&(r=Yr),r===void 0&&g===js&&(r=Ws),super(null,o,c,u,d,h,g,r,m),this.isDepthTexture=!0,this.image={width:e,height:n},this.magFilter=d!==void 0?d:di,this.minFilter=h!==void 0?h:di,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.compareFunction=e.compareFunction,this}toJSON(e){const n=super.toJSON(e);return this.compareFunction!==null&&(n.compareFunction=this.compareFunction),n}}const sg=new Mn,Sm=new rg(1,1),ag=new $0,og=new Fx,lg=new tg,Mm=[],Em=[],wm=new Float32Array(16),Tm=new Float32Array(9),Am=new Float32Array(4);function Ks(s,e,n){const r=s[0];if(r<=0||r>0)return s;const o=e*n;let c=Mm[o];if(c===void 0&&(c=new Float32Array(o),Mm[o]=c),e!==0){r.toArray(c,0);for(let u=1,d=0;u!==e;++u)d+=n,s[u].toArray(c,d)}return c}function Zt(s,e){if(s.length!==e.length)return!1;for(let n=0,r=s.length;n<r;n++)if(s[n]!==e[n])return!1;return!0}function Qt(s,e){for(let n=0,r=e.length;n<r;n++)s[n]=e[n]}function Ol(s,e){let n=Em[e];n===void 0&&(n=new Int32Array(e),Em[e]=n);for(let r=0;r!==e;++r)n[r]=s.allocateTextureUnit();return n}function ZM(s,e){const n=this.cache;n[0]!==e&&(s.uniform1f(this.addr,e),n[0]=e)}function QM(s,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y)&&(s.uniform2f(this.addr,e.x,e.y),n[0]=e.x,n[1]=e.y);else{if(Zt(n,e))return;s.uniform2fv(this.addr,e),Qt(n,e)}}function JM(s,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z)&&(s.uniform3f(this.addr,e.x,e.y,e.z),n[0]=e.x,n[1]=e.y,n[2]=e.z);else if(e.r!==void 0)(n[0]!==e.r||n[1]!==e.g||n[2]!==e.b)&&(s.uniform3f(this.addr,e.r,e.g,e.b),n[0]=e.r,n[1]=e.g,n[2]=e.b);else{if(Zt(n,e))return;s.uniform3fv(this.addr,e),Qt(n,e)}}function e1(s,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z||n[3]!==e.w)&&(s.uniform4f(this.addr,e.x,e.y,e.z,e.w),n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.w);else{if(Zt(n,e))return;s.uniform4fv(this.addr,e),Qt(n,e)}}function t1(s,e){const n=this.cache,r=e.elements;if(r===void 0){if(Zt(n,e))return;s.uniformMatrix2fv(this.addr,!1,e),Qt(n,e)}else{if(Zt(n,r))return;Am.set(r),s.uniformMatrix2fv(this.addr,!1,Am),Qt(n,r)}}function n1(s,e){const n=this.cache,r=e.elements;if(r===void 0){if(Zt(n,e))return;s.uniformMatrix3fv(this.addr,!1,e),Qt(n,e)}else{if(Zt(n,r))return;Tm.set(r),s.uniformMatrix3fv(this.addr,!1,Tm),Qt(n,r)}}function i1(s,e){const n=this.cache,r=e.elements;if(r===void 0){if(Zt(n,e))return;s.uniformMatrix4fv(this.addr,!1,e),Qt(n,e)}else{if(Zt(n,r))return;wm.set(r),s.uniformMatrix4fv(this.addr,!1,wm),Qt(n,r)}}function r1(s,e){const n=this.cache;n[0]!==e&&(s.uniform1i(this.addr,e),n[0]=e)}function s1(s,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y)&&(s.uniform2i(this.addr,e.x,e.y),n[0]=e.x,n[1]=e.y);else{if(Zt(n,e))return;s.uniform2iv(this.addr,e),Qt(n,e)}}function a1(s,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z)&&(s.uniform3i(this.addr,e.x,e.y,e.z),n[0]=e.x,n[1]=e.y,n[2]=e.z);else{if(Zt(n,e))return;s.uniform3iv(this.addr,e),Qt(n,e)}}function o1(s,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z||n[3]!==e.w)&&(s.uniform4i(this.addr,e.x,e.y,e.z,e.w),n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.w);else{if(Zt(n,e))return;s.uniform4iv(this.addr,e),Qt(n,e)}}function l1(s,e){const n=this.cache;n[0]!==e&&(s.uniform1ui(this.addr,e),n[0]=e)}function c1(s,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y)&&(s.uniform2ui(this.addr,e.x,e.y),n[0]=e.x,n[1]=e.y);else{if(Zt(n,e))return;s.uniform2uiv(this.addr,e),Qt(n,e)}}function u1(s,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z)&&(s.uniform3ui(this.addr,e.x,e.y,e.z),n[0]=e.x,n[1]=e.y,n[2]=e.z);else{if(Zt(n,e))return;s.uniform3uiv(this.addr,e),Qt(n,e)}}function d1(s,e){const n=this.cache;if(e.x!==void 0)(n[0]!==e.x||n[1]!==e.y||n[2]!==e.z||n[3]!==e.w)&&(s.uniform4ui(this.addr,e.x,e.y,e.z,e.w),n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.w);else{if(Zt(n,e))return;s.uniform4uiv(this.addr,e),Qt(n,e)}}function f1(s,e,n){const r=this.cache,o=n.allocateTextureUnit();r[0]!==o&&(s.uniform1i(this.addr,o),r[0]=o);let c;this.type===s.SAMPLER_2D_SHADOW?(Sm.compareFunction=W0,c=Sm):c=sg,n.setTexture2D(e||c,o)}function h1(s,e,n){const r=this.cache,o=n.allocateTextureUnit();r[0]!==o&&(s.uniform1i(this.addr,o),r[0]=o),n.setTexture3D(e||og,o)}function p1(s,e,n){const r=this.cache,o=n.allocateTextureUnit();r[0]!==o&&(s.uniform1i(this.addr,o),r[0]=o),n.setTextureCube(e||lg,o)}function m1(s,e,n){const r=this.cache,o=n.allocateTextureUnit();r[0]!==o&&(s.uniform1i(this.addr,o),r[0]=o),n.setTexture2DArray(e||ag,o)}function g1(s){switch(s){case 5126:return ZM;case 35664:return QM;case 35665:return JM;case 35666:return e1;case 35674:return t1;case 35675:return n1;case 35676:return i1;case 5124:case 35670:return r1;case 35667:case 35671:return s1;case 35668:case 35672:return a1;case 35669:case 35673:return o1;case 5125:return l1;case 36294:return c1;case 36295:return u1;case 36296:return d1;case 35678:case 36198:case 36298:case 36306:case 35682:return f1;case 35679:case 36299:case 36307:return h1;case 35680:case 36300:case 36308:case 36293:return p1;case 36289:case 36303:case 36311:case 36292:return m1}}function v1(s,e){s.uniform1fv(this.addr,e)}function _1(s,e){const n=Ks(e,this.size,2);s.uniform2fv(this.addr,n)}function x1(s,e){const n=Ks(e,this.size,3);s.uniform3fv(this.addr,n)}function y1(s,e){const n=Ks(e,this.size,4);s.uniform4fv(this.addr,n)}function S1(s,e){const n=Ks(e,this.size,4);s.uniformMatrix2fv(this.addr,!1,n)}function M1(s,e){const n=Ks(e,this.size,9);s.uniformMatrix3fv(this.addr,!1,n)}function E1(s,e){const n=Ks(e,this.size,16);s.uniformMatrix4fv(this.addr,!1,n)}function w1(s,e){s.uniform1iv(this.addr,e)}function T1(s,e){s.uniform2iv(this.addr,e)}function A1(s,e){s.uniform3iv(this.addr,e)}function b1(s,e){s.uniform4iv(this.addr,e)}function C1(s,e){s.uniform1uiv(this.addr,e)}function R1(s,e){s.uniform2uiv(this.addr,e)}function P1(s,e){s.uniform3uiv(this.addr,e)}function N1(s,e){s.uniform4uiv(this.addr,e)}function L1(s,e,n){const r=this.cache,o=e.length,c=Ol(n,o);Zt(r,c)||(s.uniform1iv(this.addr,c),Qt(r,c));for(let u=0;u!==o;++u)n.setTexture2D(e[u]||sg,c[u])}function D1(s,e,n){const r=this.cache,o=e.length,c=Ol(n,o);Zt(r,c)||(s.uniform1iv(this.addr,c),Qt(r,c));for(let u=0;u!==o;++u)n.setTexture3D(e[u]||og,c[u])}function I1(s,e,n){const r=this.cache,o=e.length,c=Ol(n,o);Zt(r,c)||(s.uniform1iv(this.addr,c),Qt(r,c));for(let u=0;u!==o;++u)n.setTextureCube(e[u]||lg,c[u])}function U1(s,e,n){const r=this.cache,o=e.length,c=Ol(n,o);Zt(r,c)||(s.uniform1iv(this.addr,c),Qt(r,c));for(let u=0;u!==o;++u)n.setTexture2DArray(e[u]||ag,c[u])}function F1(s){switch(s){case 5126:return v1;case 35664:return _1;case 35665:return x1;case 35666:return y1;case 35674:return S1;case 35675:return M1;case 35676:return E1;case 5124:case 35670:return w1;case 35667:case 35671:return T1;case 35668:case 35672:return A1;case 35669:case 35673:return b1;case 5125:return C1;case 36294:return R1;case 36295:return P1;case 36296:return N1;case 35678:case 36198:case 36298:case 36306:case 35682:return L1;case 35679:case 36299:case 36307:return D1;case 35680:case 36300:case 36308:case 36293:return I1;case 36289:case 36303:case 36311:case 36292:return U1}}class O1{constructor(e,n,r){this.id=e,this.addr=r,this.cache=[],this.type=n.type,this.setValue=g1(n.type)}}class k1{constructor(e,n,r){this.id=e,this.addr=r,this.cache=[],this.type=n.type,this.size=n.size,this.setValue=F1(n.type)}}class z1{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,n,r){const o=this.seq;for(let c=0,u=o.length;c!==u;++c){const d=o[c];d.setValue(e,n[d.id],r)}}}const Zu=/(\w+)(\])?(\[|\.)?/g;function bm(s,e){s.seq.push(e),s.map[e.id]=e}function B1(s,e,n){const r=s.name,o=r.length;for(Zu.lastIndex=0;;){const c=Zu.exec(r),u=Zu.lastIndex;let d=c[1];const h=c[2]==="]",m=c[3];if(h&&(d=d|0),m===void 0||m==="["&&u+2===o){bm(n,m===void 0?new O1(d,s,e):new k1(d,s,e));break}else{let x=n.map[d];x===void 0&&(x=new z1(d),bm(n,x)),n=x}}}class bl{constructor(e,n){this.seq=[],this.map={};const r=e.getProgramParameter(n,e.ACTIVE_UNIFORMS);for(let o=0;o<r;++o){const c=e.getActiveUniform(n,o),u=e.getUniformLocation(n,c.name);B1(c,u,this)}}setValue(e,n,r,o){const c=this.map[n];c!==void 0&&c.setValue(e,r,o)}setOptional(e,n,r){const o=n[r];o!==void 0&&this.setValue(e,r,o)}static upload(e,n,r,o){for(let c=0,u=n.length;c!==u;++c){const d=n[c],h=r[d.id];h.needsUpdate!==!1&&d.setValue(e,h.value,o)}}static seqWithValue(e,n){const r=[];for(let o=0,c=e.length;o!==c;++o){const u=e[o];u.id in n&&r.push(u)}return r}}function Cm(s,e,n){const r=s.createShader(e);return s.shaderSource(r,n),s.compileShader(r),r}const H1=37297;let V1=0;function G1(s,e){const n=s.split(`
`),r=[],o=Math.max(e-6,0),c=Math.min(e+6,n.length);for(let u=o;u<c;u++){const d=u+1;r.push(`${d===e?">":" "} ${d}: ${n[u]}`)}return r.join(`
`)}const Rm=new ot;function W1(s){Mt._getMatrix(Rm,Mt.workingColorSpace,s);const e=`mat3( ${Rm.elements.map(n=>n.toFixed(4))} )`;switch(Mt.getTransfer(s)){case Ul:return[e,"LinearTransferOETF"];case Nt:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",s),[e,"LinearTransferOETF"]}}function Pm(s,e,n){const r=s.getShaderParameter(e,s.COMPILE_STATUS),o=s.getShaderInfoLog(e).trim();if(r&&o==="")return"";const c=/ERROR: 0:(\d+)/.exec(o);if(c){const u=parseInt(c[1]);return n.toUpperCase()+`

`+o+`

`+G1(s.getShaderSource(e),u)}else return o}function j1(s,e){const n=W1(e);return[`vec4 ${s}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,"}"].join(`
`)}function X1(s,e){let n;switch(e){case cx:n="Linear";break;case ux:n="Reinhard";break;case dx:n="Cineon";break;case fx:n="ACESFilmic";break;case px:n="AgX";break;case mx:n="Neutral";break;case hx:n="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),n="Linear"}return"vec3 "+s+"( vec3 color ) { return "+n+"ToneMapping( color ); }"}const xl=new re;function $1(){Mt.getLuminanceCoefficients(xl);const s=xl.x.toFixed(4),e=xl.y.toFixed(4),n=xl.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${e}, ${n} );`,"	return dot( weights, rgb );","}"].join(`
`)}function q1(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Oa).join(`
`)}function Y1(s){const e=[];for(const n in s){const r=s[n];r!==!1&&e.push("#define "+n+" "+r)}return e.join(`
`)}function K1(s,e){const n={},r=s.getProgramParameter(e,s.ACTIVE_ATTRIBUTES);for(let o=0;o<r;o++){const c=s.getActiveAttrib(e,o),u=c.name;let d=1;c.type===s.FLOAT_MAT2&&(d=2),c.type===s.FLOAT_MAT3&&(d=3),c.type===s.FLOAT_MAT4&&(d=4),n[u]={type:c.type,location:s.getAttribLocation(e,u),locationSize:d}}return n}function Oa(s){return s!==""}function Nm(s,e){const n=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return s.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function Lm(s,e){return s.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const Z1=/^[ \t]*#include +<([\w\d./]+)>/gm;function Vd(s){return s.replace(Z1,J1)}const Q1=new Map;function J1(s,e){let n=ct[e];if(n===void 0){const r=Q1.get(e);if(r!==void 0)n=ct[r],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,r);else throw new Error("Can not resolve #include <"+e+">")}return Vd(n)}const eE=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Dm(s){return s.replace(eE,tE)}function tE(s,e,n,r){let o="";for(let c=parseInt(e);c<parseInt(n);c++)o+=r.replace(/\[\s*i\s*\]/g,"[ "+c+" ]").replace(/UNROLLED_LOOP_INDEX/g,c);return o}function Im(s){let e=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?e+=`
#define HIGH_PRECISION`:s.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function nE(s){let e="SHADOWMAP_TYPE_BASIC";return s.shadowMapType===R0?e="SHADOWMAP_TYPE_PCF":s.shadowMapType===P0?e="SHADOWMAP_TYPE_PCF_SOFT":s.shadowMapType===ki&&(e="SHADOWMAP_TYPE_VSM"),e}function iE(s){let e="ENVMAP_TYPE_CUBE";if(s.envMap)switch(s.envMapMode){case Vs:case Gs:e="ENVMAP_TYPE_CUBE";break;case Il:e="ENVMAP_TYPE_CUBE_UV";break}return e}function rE(s){let e="ENVMAP_MODE_REFLECTION";if(s.envMap)switch(s.envMapMode){case Gs:e="ENVMAP_MODE_REFRACTION";break}return e}function sE(s){let e="ENVMAP_BLENDING_NONE";if(s.envMap)switch(s.combine){case N0:e="ENVMAP_BLENDING_MULTIPLY";break;case ox:e="ENVMAP_BLENDING_MIX";break;case lx:e="ENVMAP_BLENDING_ADD";break}return e}function aE(s){const e=s.envMapCubeUVHeight;if(e===null)return null;const n=Math.log2(e)-2,r=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,n),112)),texelHeight:r,maxMip:n}}function oE(s,e,n,r){const o=s.getContext(),c=n.defines;let u=n.vertexShader,d=n.fragmentShader;const h=nE(n),m=iE(n),g=rE(n),x=sE(n),y=aE(n),S=q1(n),w=Y1(c),T=o.createProgram();let _,v,N=n.glslVersion?"#version "+n.glslVersion+`
`:"";n.isRawShaderMaterial?(_=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,w].filter(Oa).join(`
`),_.length>0&&(_+=`
`),v=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,w].filter(Oa).join(`
`),v.length>0&&(v+=`
`)):(_=[Im(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,w,n.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",n.batching?"#define USE_BATCHING":"",n.batchingColor?"#define USE_BATCHING_COLOR":"",n.instancing?"#define USE_INSTANCING":"",n.instancingColor?"#define USE_INSTANCING_COLOR":"",n.instancingMorph?"#define USE_INSTANCING_MORPH":"",n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+g:"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.displacementMap?"#define USE_DISPLACEMENTMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.mapUv?"#define MAP_UV "+n.mapUv:"",n.alphaMapUv?"#define ALPHAMAP_UV "+n.alphaMapUv:"",n.lightMapUv?"#define LIGHTMAP_UV "+n.lightMapUv:"",n.aoMapUv?"#define AOMAP_UV "+n.aoMapUv:"",n.emissiveMapUv?"#define EMISSIVEMAP_UV "+n.emissiveMapUv:"",n.bumpMapUv?"#define BUMPMAP_UV "+n.bumpMapUv:"",n.normalMapUv?"#define NORMALMAP_UV "+n.normalMapUv:"",n.displacementMapUv?"#define DISPLACEMENTMAP_UV "+n.displacementMapUv:"",n.metalnessMapUv?"#define METALNESSMAP_UV "+n.metalnessMapUv:"",n.roughnessMapUv?"#define ROUGHNESSMAP_UV "+n.roughnessMapUv:"",n.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+n.anisotropyMapUv:"",n.clearcoatMapUv?"#define CLEARCOATMAP_UV "+n.clearcoatMapUv:"",n.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+n.clearcoatNormalMapUv:"",n.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+n.clearcoatRoughnessMapUv:"",n.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+n.iridescenceMapUv:"",n.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+n.iridescenceThicknessMapUv:"",n.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+n.sheenColorMapUv:"",n.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+n.sheenRoughnessMapUv:"",n.specularMapUv?"#define SPECULARMAP_UV "+n.specularMapUv:"",n.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+n.specularColorMapUv:"",n.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+n.specularIntensityMapUv:"",n.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+n.transmissionMapUv:"",n.thicknessMapUv?"#define THICKNESSMAP_UV "+n.thicknessMapUv:"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.flatShading?"#define FLAT_SHADED":"",n.skinning?"#define USE_SKINNING":"",n.morphTargets?"#define USE_MORPHTARGETS":"",n.morphNormals&&n.flatShading===!1?"#define USE_MORPHNORMALS":"",n.morphColors?"#define USE_MORPHCOLORS":"",n.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+n.morphTextureStride:"",n.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+n.morphTargetsCount:"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+h:"",n.sizeAttenuation?"#define USE_SIZEATTENUATION":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Oa).join(`
`),v=[Im(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,w,n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",n.map?"#define USE_MAP":"",n.matcap?"#define USE_MATCAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+m:"",n.envMap?"#define "+g:"",n.envMap?"#define "+x:"",y?"#define CUBEUV_TEXEL_WIDTH "+y.texelWidth:"",y?"#define CUBEUV_TEXEL_HEIGHT "+y.texelHeight:"",y?"#define CUBEUV_MAX_MIP "+y.maxMip+".0":"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoat?"#define USE_CLEARCOAT":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.dispersion?"#define USE_DISPERSION":"",n.iridescence?"#define USE_IRIDESCENCE":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaTest?"#define USE_ALPHATEST":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.sheen?"#define USE_SHEEN":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors||n.instancingColor||n.batchingColor?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.gradientMap?"#define USE_GRADIENTMAP":"",n.flatShading?"#define FLAT_SHADED":"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+h:"",n.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",n.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",n.toneMapping!==yr?"#define TONE_MAPPING":"",n.toneMapping!==yr?ct.tonemapping_pars_fragment:"",n.toneMapping!==yr?X1("toneMapping",n.toneMapping):"",n.dithering?"#define DITHERING":"",n.opaque?"#define OPAQUE":"",ct.colorspace_pars_fragment,j1("linearToOutputTexel",n.outputColorSpace),$1(),n.useDepthPacking?"#define DEPTH_PACKING "+n.depthPacking:"",`
`].filter(Oa).join(`
`)),u=Vd(u),u=Nm(u,n),u=Lm(u,n),d=Vd(d),d=Nm(d,n),d=Lm(d,n),u=Dm(u),d=Dm(d),n.isRawShaderMaterial!==!0&&(N=`#version 300 es
`,_=[S,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,v=["#define varying in",n.glslVersion===$p?"":"layout(location = 0) out highp vec4 pc_fragColor;",n.glslVersion===$p?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+v);const L=N+_+u,b=N+v+d,W=Cm(o,o.VERTEX_SHADER,L),O=Cm(o,o.FRAGMENT_SHADER,b);o.attachShader(T,W),o.attachShader(T,O),n.index0AttributeName!==void 0?o.bindAttribLocation(T,0,n.index0AttributeName):n.morphTargets===!0&&o.bindAttribLocation(T,0,"position"),o.linkProgram(T);function U(B){if(s.debug.checkShaderErrors){const V=o.getProgramInfoLog(T).trim(),$=o.getShaderInfoLog(W).trim(),se=o.getShaderInfoLog(O).trim();let ae=!0,te=!0;if(o.getProgramParameter(T,o.LINK_STATUS)===!1)if(ae=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(o,T,W,O);else{const J=Pm(o,W,"vertex"),k=Pm(o,O,"fragment");console.error("THREE.WebGLProgram: Shader Error "+o.getError()+" - VALIDATE_STATUS "+o.getProgramParameter(T,o.VALIDATE_STATUS)+`

Material Name: `+B.name+`
Material Type: `+B.type+`

Program Info Log: `+V+`
`+J+`
`+k)}else V!==""?console.warn("THREE.WebGLProgram: Program Info Log:",V):($===""||se==="")&&(te=!1);te&&(B.diagnostics={runnable:ae,programLog:V,vertexShader:{log:$,prefix:_},fragmentShader:{log:se,prefix:v}})}o.deleteShader(W),o.deleteShader(O),z=new bl(o,T),P=K1(o,T)}let z;this.getUniforms=function(){return z===void 0&&U(this),z};let P;this.getAttributes=function(){return P===void 0&&U(this),P};let A=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return A===!1&&(A=o.getProgramParameter(T,H1)),A},this.destroy=function(){r.releaseStatesOfProgram(this),o.deleteProgram(T),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=V1++,this.cacheKey=e,this.usedTimes=1,this.program=T,this.vertexShader=W,this.fragmentShader=O,this}let lE=0;class cE{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const n=e.vertexShader,r=e.fragmentShader,o=this._getShaderStage(n),c=this._getShaderStage(r),u=this._getShaderCacheForMaterial(e);return u.has(o)===!1&&(u.add(o),o.usedTimes++),u.has(c)===!1&&(u.add(c),c.usedTimes++),this}remove(e){const n=this.materialCache.get(e);for(const r of n)r.usedTimes--,r.usedTimes===0&&this.shaderCache.delete(r.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const n=this.materialCache;let r=n.get(e);return r===void 0&&(r=new Set,n.set(e,r)),r}_getShaderStage(e){const n=this.shaderCache;let r=n.get(e);return r===void 0&&(r=new uE(e),n.set(e,r)),r}}class uE{constructor(e){this.id=lE++,this.code=e,this.usedTimes=0}}function dE(s,e,n,r,o,c,u){const d=new Y0,h=new cE,m=new Set,g=[],x=o.logarithmicDepthBuffer,y=o.vertexTextures;let S=o.precision;const w={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function T(P){return m.add(P),P===0?"uv":`uv${P}`}function _(P,A,B,V,$){const se=V.fog,ae=$.geometry,te=P.isMeshStandardMaterial?V.environment:null,J=(P.isMeshStandardMaterial?n:e).get(P.envMap||te),k=J&&J.mapping===Il?J.image.height:null,j=w[P.type];P.precision!==null&&(S=o.getMaxPrecision(P.precision),S!==P.precision&&console.warn("THREE.WebGLProgram.getParameters:",P.precision,"not supported, using",S,"instead."));const Q=ae.morphAttributes.position||ae.morphAttributes.normal||ae.morphAttributes.color,I=Q!==void 0?Q.length:0;let ie=0;ae.morphAttributes.position!==void 0&&(ie=1),ae.morphAttributes.normal!==void 0&&(ie=2),ae.morphAttributes.color!==void 0&&(ie=3);let Te,ne,he,ye;if(j){const yt=_i[j];Te=yt.vertexShader,ne=yt.fragmentShader}else Te=P.vertexShader,ne=P.fragmentShader,h.update(P),he=h.getVertexShaderID(P),ye=h.getFragmentShaderID(P);const ve=s.getRenderTarget(),be=s.state.buffers.depth.getReversed(),Ce=$.isInstancedMesh===!0,ze=$.isBatchedMesh===!0,mt=!!P.map,ft=!!P.matcap,Pt=!!J,Y=!!P.aoMap,rn=!!P.lightMap,ut=!!P.bumpMap,lt=!!P.normalMap,Ke=!!P.displacementMap,Tt=!!P.emissiveMap,qe=!!P.metalnessMap,D=!!P.roughnessMap,C=P.anisotropy>0,G=P.clearcoat>0,le=P.dispersion>0,me=P.iridescence>0,pe=P.sheen>0,Be=P.transmission>0,Re=C&&!!P.anisotropyMap,Ue=G&&!!P.clearcoatMap,dt=G&&!!P.clearcoatNormalMap,Me=G&&!!P.clearcoatRoughnessMap,Oe=me&&!!P.iridescenceMap,Je=me&&!!P.iridescenceThicknessMap,et=pe&&!!P.sheenColorMap,ke=pe&&!!P.sheenRoughnessMap,ht=!!P.specularMap,rt=!!P.specularColorMap,bt=!!P.specularIntensityMap,q=Be&&!!P.transmissionMap,Pe=Be&&!!P.thicknessMap,fe=!!P.gradientMap,ge=!!P.alphaMap,De=P.alphaTest>0,Le=!!P.alphaHash,st=!!P.extensions;let It=yr;P.toneMapped&&(ve===null||ve.isXRRenderTarget===!0)&&(It=s.toneMapping);const $t={shaderID:j,shaderType:P.type,shaderName:P.name,vertexShader:Te,fragmentShader:ne,defines:P.defines,customVertexShaderID:he,customFragmentShaderID:ye,isRawShaderMaterial:P.isRawShaderMaterial===!0,glslVersion:P.glslVersion,precision:S,batching:ze,batchingColor:ze&&$._colorsTexture!==null,instancing:Ce,instancingColor:Ce&&$.instanceColor!==null,instancingMorph:Ce&&$.morphTexture!==null,supportsVertexTextures:y,outputColorSpace:ve===null?s.outputColorSpace:ve.isXRRenderTarget===!0?ve.texture.colorSpace:$s,alphaToCoverage:!!P.alphaToCoverage,map:mt,matcap:ft,envMap:Pt,envMapMode:Pt&&J.mapping,envMapCubeUVHeight:k,aoMap:Y,lightMap:rn,bumpMap:ut,normalMap:lt,displacementMap:y&&Ke,emissiveMap:Tt,normalMapObjectSpace:lt&&P.normalMapType===xx,normalMapTangentSpace:lt&&P.normalMapType===G0,metalnessMap:qe,roughnessMap:D,anisotropy:C,anisotropyMap:Re,clearcoat:G,clearcoatMap:Ue,clearcoatNormalMap:dt,clearcoatRoughnessMap:Me,dispersion:le,iridescence:me,iridescenceMap:Oe,iridescenceThicknessMap:Je,sheen:pe,sheenColorMap:et,sheenRoughnessMap:ke,specularMap:ht,specularColorMap:rt,specularIntensityMap:bt,transmission:Be,transmissionMap:q,thicknessMap:Pe,gradientMap:fe,opaque:P.transparent===!1&&P.blending===ks&&P.alphaToCoverage===!1,alphaMap:ge,alphaTest:De,alphaHash:Le,combine:P.combine,mapUv:mt&&T(P.map.channel),aoMapUv:Y&&T(P.aoMap.channel),lightMapUv:rn&&T(P.lightMap.channel),bumpMapUv:ut&&T(P.bumpMap.channel),normalMapUv:lt&&T(P.normalMap.channel),displacementMapUv:Ke&&T(P.displacementMap.channel),emissiveMapUv:Tt&&T(P.emissiveMap.channel),metalnessMapUv:qe&&T(P.metalnessMap.channel),roughnessMapUv:D&&T(P.roughnessMap.channel),anisotropyMapUv:Re&&T(P.anisotropyMap.channel),clearcoatMapUv:Ue&&T(P.clearcoatMap.channel),clearcoatNormalMapUv:dt&&T(P.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Me&&T(P.clearcoatRoughnessMap.channel),iridescenceMapUv:Oe&&T(P.iridescenceMap.channel),iridescenceThicknessMapUv:Je&&T(P.iridescenceThicknessMap.channel),sheenColorMapUv:et&&T(P.sheenColorMap.channel),sheenRoughnessMapUv:ke&&T(P.sheenRoughnessMap.channel),specularMapUv:ht&&T(P.specularMap.channel),specularColorMapUv:rt&&T(P.specularColorMap.channel),specularIntensityMapUv:bt&&T(P.specularIntensityMap.channel),transmissionMapUv:q&&T(P.transmissionMap.channel),thicknessMapUv:Pe&&T(P.thicknessMap.channel),alphaMapUv:ge&&T(P.alphaMap.channel),vertexTangents:!!ae.attributes.tangent&&(lt||C),vertexColors:P.vertexColors,vertexAlphas:P.vertexColors===!0&&!!ae.attributes.color&&ae.attributes.color.itemSize===4,pointsUvs:$.isPoints===!0&&!!ae.attributes.uv&&(mt||ge),fog:!!se,useFog:P.fog===!0,fogExp2:!!se&&se.isFogExp2,flatShading:P.flatShading===!0,sizeAttenuation:P.sizeAttenuation===!0,logarithmicDepthBuffer:x,reverseDepthBuffer:be,skinning:$.isSkinnedMesh===!0,morphTargets:ae.morphAttributes.position!==void 0,morphNormals:ae.morphAttributes.normal!==void 0,morphColors:ae.morphAttributes.color!==void 0,morphTargetsCount:I,morphTextureStride:ie,numDirLights:A.directional.length,numPointLights:A.point.length,numSpotLights:A.spot.length,numSpotLightMaps:A.spotLightMap.length,numRectAreaLights:A.rectArea.length,numHemiLights:A.hemi.length,numDirLightShadows:A.directionalShadowMap.length,numPointLightShadows:A.pointShadowMap.length,numSpotLightShadows:A.spotShadowMap.length,numSpotLightShadowsWithMaps:A.numSpotLightShadowsWithMaps,numLightProbes:A.numLightProbes,numClippingPlanes:u.numPlanes,numClipIntersection:u.numIntersection,dithering:P.dithering,shadowMapEnabled:s.shadowMap.enabled&&B.length>0,shadowMapType:s.shadowMap.type,toneMapping:It,decodeVideoTexture:mt&&P.map.isVideoTexture===!0&&Mt.getTransfer(P.map.colorSpace)===Nt,decodeVideoTextureEmissive:Tt&&P.emissiveMap.isVideoTexture===!0&&Mt.getTransfer(P.emissiveMap.colorSpace)===Nt,premultipliedAlpha:P.premultipliedAlpha,doubleSided:P.side===zi,flipSided:P.side===Dn,useDepthPacking:P.depthPacking>=0,depthPacking:P.depthPacking||0,index0AttributeName:P.index0AttributeName,extensionClipCullDistance:st&&P.extensions.clipCullDistance===!0&&r.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(st&&P.extensions.multiDraw===!0||ze)&&r.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:r.has("KHR_parallel_shader_compile"),customProgramCacheKey:P.customProgramCacheKey()};return $t.vertexUv1s=m.has(1),$t.vertexUv2s=m.has(2),$t.vertexUv3s=m.has(3),m.clear(),$t}function v(P){const A=[];if(P.shaderID?A.push(P.shaderID):(A.push(P.customVertexShaderID),A.push(P.customFragmentShaderID)),P.defines!==void 0)for(const B in P.defines)A.push(B),A.push(P.defines[B]);return P.isRawShaderMaterial===!1&&(N(A,P),L(A,P),A.push(s.outputColorSpace)),A.push(P.customProgramCacheKey),A.join()}function N(P,A){P.push(A.precision),P.push(A.outputColorSpace),P.push(A.envMapMode),P.push(A.envMapCubeUVHeight),P.push(A.mapUv),P.push(A.alphaMapUv),P.push(A.lightMapUv),P.push(A.aoMapUv),P.push(A.bumpMapUv),P.push(A.normalMapUv),P.push(A.displacementMapUv),P.push(A.emissiveMapUv),P.push(A.metalnessMapUv),P.push(A.roughnessMapUv),P.push(A.anisotropyMapUv),P.push(A.clearcoatMapUv),P.push(A.clearcoatNormalMapUv),P.push(A.clearcoatRoughnessMapUv),P.push(A.iridescenceMapUv),P.push(A.iridescenceThicknessMapUv),P.push(A.sheenColorMapUv),P.push(A.sheenRoughnessMapUv),P.push(A.specularMapUv),P.push(A.specularColorMapUv),P.push(A.specularIntensityMapUv),P.push(A.transmissionMapUv),P.push(A.thicknessMapUv),P.push(A.combine),P.push(A.fogExp2),P.push(A.sizeAttenuation),P.push(A.morphTargetsCount),P.push(A.morphAttributeCount),P.push(A.numDirLights),P.push(A.numPointLights),P.push(A.numSpotLights),P.push(A.numSpotLightMaps),P.push(A.numHemiLights),P.push(A.numRectAreaLights),P.push(A.numDirLightShadows),P.push(A.numPointLightShadows),P.push(A.numSpotLightShadows),P.push(A.numSpotLightShadowsWithMaps),P.push(A.numLightProbes),P.push(A.shadowMapType),P.push(A.toneMapping),P.push(A.numClippingPlanes),P.push(A.numClipIntersection),P.push(A.depthPacking)}function L(P,A){d.disableAll(),A.supportsVertexTextures&&d.enable(0),A.instancing&&d.enable(1),A.instancingColor&&d.enable(2),A.instancingMorph&&d.enable(3),A.matcap&&d.enable(4),A.envMap&&d.enable(5),A.normalMapObjectSpace&&d.enable(6),A.normalMapTangentSpace&&d.enable(7),A.clearcoat&&d.enable(8),A.iridescence&&d.enable(9),A.alphaTest&&d.enable(10),A.vertexColors&&d.enable(11),A.vertexAlphas&&d.enable(12),A.vertexUv1s&&d.enable(13),A.vertexUv2s&&d.enable(14),A.vertexUv3s&&d.enable(15),A.vertexTangents&&d.enable(16),A.anisotropy&&d.enable(17),A.alphaHash&&d.enable(18),A.batching&&d.enable(19),A.dispersion&&d.enable(20),A.batchingColor&&d.enable(21),P.push(d.mask),d.disableAll(),A.fog&&d.enable(0),A.useFog&&d.enable(1),A.flatShading&&d.enable(2),A.logarithmicDepthBuffer&&d.enable(3),A.reverseDepthBuffer&&d.enable(4),A.skinning&&d.enable(5),A.morphTargets&&d.enable(6),A.morphNormals&&d.enable(7),A.morphColors&&d.enable(8),A.premultipliedAlpha&&d.enable(9),A.shadowMapEnabled&&d.enable(10),A.doubleSided&&d.enable(11),A.flipSided&&d.enable(12),A.useDepthPacking&&d.enable(13),A.dithering&&d.enable(14),A.transmission&&d.enable(15),A.sheen&&d.enable(16),A.opaque&&d.enable(17),A.pointsUvs&&d.enable(18),A.decodeVideoTexture&&d.enable(19),A.decodeVideoTextureEmissive&&d.enable(20),A.alphaToCoverage&&d.enable(21),P.push(d.mask)}function b(P){const A=w[P.type];let B;if(A){const V=_i[A];B=qx.clone(V.uniforms)}else B=P.uniforms;return B}function W(P,A){let B;for(let V=0,$=g.length;V<$;V++){const se=g[V];if(se.cacheKey===A){B=se,++B.usedTimes;break}}return B===void 0&&(B=new oE(s,A,P,c),g.push(B)),B}function O(P){if(--P.usedTimes===0){const A=g.indexOf(P);g[A]=g[g.length-1],g.pop(),P.destroy()}}function U(P){h.remove(P)}function z(){h.dispose()}return{getParameters:_,getProgramCacheKey:v,getUniforms:b,acquireProgram:W,releaseProgram:O,releaseShaderCache:U,programs:g,dispose:z}}function fE(){let s=new WeakMap;function e(u){return s.has(u)}function n(u){let d=s.get(u);return d===void 0&&(d={},s.set(u,d)),d}function r(u){s.delete(u)}function o(u,d,h){s.get(u)[d]=h}function c(){s=new WeakMap}return{has:e,get:n,remove:r,update:o,dispose:c}}function hE(s,e){return s.groupOrder!==e.groupOrder?s.groupOrder-e.groupOrder:s.renderOrder!==e.renderOrder?s.renderOrder-e.renderOrder:s.material.id!==e.material.id?s.material.id-e.material.id:s.z!==e.z?s.z-e.z:s.id-e.id}function Um(s,e){return s.groupOrder!==e.groupOrder?s.groupOrder-e.groupOrder:s.renderOrder!==e.renderOrder?s.renderOrder-e.renderOrder:s.z!==e.z?e.z-s.z:s.id-e.id}function Fm(){const s=[];let e=0;const n=[],r=[],o=[];function c(){e=0,n.length=0,r.length=0,o.length=0}function u(x,y,S,w,T,_){let v=s[e];return v===void 0?(v={id:x.id,object:x,geometry:y,material:S,groupOrder:w,renderOrder:x.renderOrder,z:T,group:_},s[e]=v):(v.id=x.id,v.object=x,v.geometry=y,v.material=S,v.groupOrder=w,v.renderOrder=x.renderOrder,v.z=T,v.group=_),e++,v}function d(x,y,S,w,T,_){const v=u(x,y,S,w,T,_);S.transmission>0?r.push(v):S.transparent===!0?o.push(v):n.push(v)}function h(x,y,S,w,T,_){const v=u(x,y,S,w,T,_);S.transmission>0?r.unshift(v):S.transparent===!0?o.unshift(v):n.unshift(v)}function m(x,y){n.length>1&&n.sort(x||hE),r.length>1&&r.sort(y||Um),o.length>1&&o.sort(y||Um)}function g(){for(let x=e,y=s.length;x<y;x++){const S=s[x];if(S.id===null)break;S.id=null,S.object=null,S.geometry=null,S.material=null,S.group=null}}return{opaque:n,transmissive:r,transparent:o,init:c,push:d,unshift:h,finish:g,sort:m}}function pE(){let s=new WeakMap;function e(r,o){const c=s.get(r);let u;return c===void 0?(u=new Fm,s.set(r,[u])):o>=c.length?(u=new Fm,c.push(u)):u=c[o],u}function n(){s=new WeakMap}return{get:e,dispose:n}}function mE(){const s={};return{get:function(e){if(s[e.id]!==void 0)return s[e.id];let n;switch(e.type){case"DirectionalLight":n={direction:new re,color:new _t};break;case"SpotLight":n={position:new re,direction:new re,color:new _t,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":n={position:new re,color:new _t,distance:0,decay:0};break;case"HemisphereLight":n={direction:new re,skyColor:new _t,groundColor:new _t};break;case"RectAreaLight":n={color:new _t,position:new re,halfWidth:new re,halfHeight:new re};break}return s[e.id]=n,n}}}function gE(){const s={};return{get:function(e){if(s[e.id]!==void 0)return s[e.id];let n;switch(e.type){case"DirectionalLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new xt};break;case"SpotLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new xt};break;case"PointLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new xt,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[e.id]=n,n}}}let vE=0;function _E(s,e){return(e.castShadow?2:0)-(s.castShadow?2:0)+(e.map?1:0)-(s.map?1:0)}function xE(s){const e=new mE,n=gE(),r={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let m=0;m<9;m++)r.probe.push(new re);const o=new re,c=new Bt,u=new Bt;function d(m){let g=0,x=0,y=0;for(let P=0;P<9;P++)r.probe[P].set(0,0,0);let S=0,w=0,T=0,_=0,v=0,N=0,L=0,b=0,W=0,O=0,U=0;m.sort(_E);for(let P=0,A=m.length;P<A;P++){const B=m[P],V=B.color,$=B.intensity,se=B.distance,ae=B.shadow&&B.shadow.map?B.shadow.map.texture:null;if(B.isAmbientLight)g+=V.r*$,x+=V.g*$,y+=V.b*$;else if(B.isLightProbe){for(let te=0;te<9;te++)r.probe[te].addScaledVector(B.sh.coefficients[te],$);U++}else if(B.isDirectionalLight){const te=e.get(B);if(te.color.copy(B.color).multiplyScalar(B.intensity),B.castShadow){const J=B.shadow,k=n.get(B);k.shadowIntensity=J.intensity,k.shadowBias=J.bias,k.shadowNormalBias=J.normalBias,k.shadowRadius=J.radius,k.shadowMapSize=J.mapSize,r.directionalShadow[S]=k,r.directionalShadowMap[S]=ae,r.directionalShadowMatrix[S]=B.shadow.matrix,N++}r.directional[S]=te,S++}else if(B.isSpotLight){const te=e.get(B);te.position.setFromMatrixPosition(B.matrixWorld),te.color.copy(V).multiplyScalar($),te.distance=se,te.coneCos=Math.cos(B.angle),te.penumbraCos=Math.cos(B.angle*(1-B.penumbra)),te.decay=B.decay,r.spot[T]=te;const J=B.shadow;if(B.map&&(r.spotLightMap[W]=B.map,W++,J.updateMatrices(B),B.castShadow&&O++),r.spotLightMatrix[T]=J.matrix,B.castShadow){const k=n.get(B);k.shadowIntensity=J.intensity,k.shadowBias=J.bias,k.shadowNormalBias=J.normalBias,k.shadowRadius=J.radius,k.shadowMapSize=J.mapSize,r.spotShadow[T]=k,r.spotShadowMap[T]=ae,b++}T++}else if(B.isRectAreaLight){const te=e.get(B);te.color.copy(V).multiplyScalar($),te.halfWidth.set(B.width*.5,0,0),te.halfHeight.set(0,B.height*.5,0),r.rectArea[_]=te,_++}else if(B.isPointLight){const te=e.get(B);if(te.color.copy(B.color).multiplyScalar(B.intensity),te.distance=B.distance,te.decay=B.decay,B.castShadow){const J=B.shadow,k=n.get(B);k.shadowIntensity=J.intensity,k.shadowBias=J.bias,k.shadowNormalBias=J.normalBias,k.shadowRadius=J.radius,k.shadowMapSize=J.mapSize,k.shadowCameraNear=J.camera.near,k.shadowCameraFar=J.camera.far,r.pointShadow[w]=k,r.pointShadowMap[w]=ae,r.pointShadowMatrix[w]=B.shadow.matrix,L++}r.point[w]=te,w++}else if(B.isHemisphereLight){const te=e.get(B);te.skyColor.copy(B.color).multiplyScalar($),te.groundColor.copy(B.groundColor).multiplyScalar($),r.hemi[v]=te,v++}}_>0&&(s.has("OES_texture_float_linear")===!0?(r.rectAreaLTC1=Ne.LTC_FLOAT_1,r.rectAreaLTC2=Ne.LTC_FLOAT_2):(r.rectAreaLTC1=Ne.LTC_HALF_1,r.rectAreaLTC2=Ne.LTC_HALF_2)),r.ambient[0]=g,r.ambient[1]=x,r.ambient[2]=y;const z=r.hash;(z.directionalLength!==S||z.pointLength!==w||z.spotLength!==T||z.rectAreaLength!==_||z.hemiLength!==v||z.numDirectionalShadows!==N||z.numPointShadows!==L||z.numSpotShadows!==b||z.numSpotMaps!==W||z.numLightProbes!==U)&&(r.directional.length=S,r.spot.length=T,r.rectArea.length=_,r.point.length=w,r.hemi.length=v,r.directionalShadow.length=N,r.directionalShadowMap.length=N,r.pointShadow.length=L,r.pointShadowMap.length=L,r.spotShadow.length=b,r.spotShadowMap.length=b,r.directionalShadowMatrix.length=N,r.pointShadowMatrix.length=L,r.spotLightMatrix.length=b+W-O,r.spotLightMap.length=W,r.numSpotLightShadowsWithMaps=O,r.numLightProbes=U,z.directionalLength=S,z.pointLength=w,z.spotLength=T,z.rectAreaLength=_,z.hemiLength=v,z.numDirectionalShadows=N,z.numPointShadows=L,z.numSpotShadows=b,z.numSpotMaps=W,z.numLightProbes=U,r.version=vE++)}function h(m,g){let x=0,y=0,S=0,w=0,T=0;const _=g.matrixWorldInverse;for(let v=0,N=m.length;v<N;v++){const L=m[v];if(L.isDirectionalLight){const b=r.directional[x];b.direction.setFromMatrixPosition(L.matrixWorld),o.setFromMatrixPosition(L.target.matrixWorld),b.direction.sub(o),b.direction.transformDirection(_),x++}else if(L.isSpotLight){const b=r.spot[S];b.position.setFromMatrixPosition(L.matrixWorld),b.position.applyMatrix4(_),b.direction.setFromMatrixPosition(L.matrixWorld),o.setFromMatrixPosition(L.target.matrixWorld),b.direction.sub(o),b.direction.transformDirection(_),S++}else if(L.isRectAreaLight){const b=r.rectArea[w];b.position.setFromMatrixPosition(L.matrixWorld),b.position.applyMatrix4(_),u.identity(),c.copy(L.matrixWorld),c.premultiply(_),u.extractRotation(c),b.halfWidth.set(L.width*.5,0,0),b.halfHeight.set(0,L.height*.5,0),b.halfWidth.applyMatrix4(u),b.halfHeight.applyMatrix4(u),w++}else if(L.isPointLight){const b=r.point[y];b.position.setFromMatrixPosition(L.matrixWorld),b.position.applyMatrix4(_),y++}else if(L.isHemisphereLight){const b=r.hemi[T];b.direction.setFromMatrixPosition(L.matrixWorld),b.direction.transformDirection(_),T++}}}return{setup:d,setupView:h,state:r}}function Om(s){const e=new xE(s),n=[],r=[];function o(g){m.camera=g,n.length=0,r.length=0}function c(g){n.push(g)}function u(g){r.push(g)}function d(){e.setup(n)}function h(g){e.setupView(n,g)}const m={lightsArray:n,shadowsArray:r,camera:null,lights:e,transmissionRenderTarget:{}};return{init:o,state:m,setupLights:d,setupLightsView:h,pushLight:c,pushShadow:u}}function yE(s){let e=new WeakMap;function n(o,c=0){const u=e.get(o);let d;return u===void 0?(d=new Om(s),e.set(o,[d])):c>=u.length?(d=new Om(s),u.push(d)):d=u[c],d}function r(){e=new WeakMap}return{get:n,dispose:r}}class SE extends Ys{static get type(){return"MeshDepthMaterial"}constructor(e){super(),this.isMeshDepthMaterial=!0,this.depthPacking=vx,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class ME extends Ys{static get type(){return"MeshDistanceMaterial"}constructor(e){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}const EE=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,wE=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function TE(s,e,n){let r=new Zd;const o=new xt,c=new xt,u=new Vt,d=new SE({depthPacking:_x}),h=new ME,m={},g=n.maxTextureSize,x={[Sr]:Dn,[Dn]:Sr,[zi]:zi},y=new Mr({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new xt},radius:{value:4}},vertexShader:EE,fragmentShader:wE}),S=y.clone();S.defines.HORIZONTAL_PASS=1;const w=new Bn;w.setAttribute("position",new yi(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const T=new gn(w,y),_=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=R0;let v=this.type;this.render=function(O,U,z){if(_.enabled===!1||_.autoUpdate===!1&&_.needsUpdate===!1||O.length===0)return;const P=s.getRenderTarget(),A=s.getActiveCubeFace(),B=s.getActiveMipmapLevel(),V=s.state;V.setBlending(xr),V.buffers.color.setClear(1,1,1,1),V.buffers.depth.setTest(!0),V.setScissorTest(!1);const $=v!==ki&&this.type===ki,se=v===ki&&this.type!==ki;for(let ae=0,te=O.length;ae<te;ae++){const J=O[ae],k=J.shadow;if(k===void 0){console.warn("THREE.WebGLShadowMap:",J,"has no shadow.");continue}if(k.autoUpdate===!1&&k.needsUpdate===!1)continue;o.copy(k.mapSize);const j=k.getFrameExtents();if(o.multiply(j),c.copy(k.mapSize),(o.x>g||o.y>g)&&(o.x>g&&(c.x=Math.floor(g/j.x),o.x=c.x*j.x,k.mapSize.x=c.x),o.y>g&&(c.y=Math.floor(g/j.y),o.y=c.y*j.y,k.mapSize.y=c.y)),k.map===null||$===!0||se===!0){const I=this.type!==ki?{minFilter:di,magFilter:di}:{};k.map!==null&&k.map.dispose(),k.map=new Kr(o.x,o.y,I),k.map.texture.name=J.name+".shadowMap",k.camera.updateProjectionMatrix()}s.setRenderTarget(k.map),s.clear();const Q=k.getViewportCount();for(let I=0;I<Q;I++){const ie=k.getViewport(I);u.set(c.x*ie.x,c.y*ie.y,c.x*ie.z,c.y*ie.w),V.viewport(u),k.updateMatrices(J,I),r=k.getFrustum(),b(U,z,k.camera,J,this.type)}k.isPointLightShadow!==!0&&this.type===ki&&N(k,z),k.needsUpdate=!1}v=this.type,_.needsUpdate=!1,s.setRenderTarget(P,A,B)};function N(O,U){const z=e.update(T);y.defines.VSM_SAMPLES!==O.blurSamples&&(y.defines.VSM_SAMPLES=O.blurSamples,S.defines.VSM_SAMPLES=O.blurSamples,y.needsUpdate=!0,S.needsUpdate=!0),O.mapPass===null&&(O.mapPass=new Kr(o.x,o.y)),y.uniforms.shadow_pass.value=O.map.texture,y.uniforms.resolution.value=O.mapSize,y.uniforms.radius.value=O.radius,s.setRenderTarget(O.mapPass),s.clear(),s.renderBufferDirect(U,null,z,y,T,null),S.uniforms.shadow_pass.value=O.mapPass.texture,S.uniforms.resolution.value=O.mapSize,S.uniforms.radius.value=O.radius,s.setRenderTarget(O.map),s.clear(),s.renderBufferDirect(U,null,z,S,T,null)}function L(O,U,z,P){let A=null;const B=z.isPointLight===!0?O.customDistanceMaterial:O.customDepthMaterial;if(B!==void 0)A=B;else if(A=z.isPointLight===!0?h:d,s.localClippingEnabled&&U.clipShadows===!0&&Array.isArray(U.clippingPlanes)&&U.clippingPlanes.length!==0||U.displacementMap&&U.displacementScale!==0||U.alphaMap&&U.alphaTest>0||U.map&&U.alphaTest>0){const V=A.uuid,$=U.uuid;let se=m[V];se===void 0&&(se={},m[V]=se);let ae=se[$];ae===void 0&&(ae=A.clone(),se[$]=ae,U.addEventListener("dispose",W)),A=ae}if(A.visible=U.visible,A.wireframe=U.wireframe,P===ki?A.side=U.shadowSide!==null?U.shadowSide:U.side:A.side=U.shadowSide!==null?U.shadowSide:x[U.side],A.alphaMap=U.alphaMap,A.alphaTest=U.alphaTest,A.map=U.map,A.clipShadows=U.clipShadows,A.clippingPlanes=U.clippingPlanes,A.clipIntersection=U.clipIntersection,A.displacementMap=U.displacementMap,A.displacementScale=U.displacementScale,A.displacementBias=U.displacementBias,A.wireframeLinewidth=U.wireframeLinewidth,A.linewidth=U.linewidth,z.isPointLight===!0&&A.isMeshDistanceMaterial===!0){const V=s.properties.get(A);V.light=z}return A}function b(O,U,z,P,A){if(O.visible===!1)return;if(O.layers.test(U.layers)&&(O.isMesh||O.isLine||O.isPoints)&&(O.castShadow||O.receiveShadow&&A===ki)&&(!O.frustumCulled||r.intersectsObject(O))){O.modelViewMatrix.multiplyMatrices(z.matrixWorldInverse,O.matrixWorld);const $=e.update(O),se=O.material;if(Array.isArray(se)){const ae=$.groups;for(let te=0,J=ae.length;te<J;te++){const k=ae[te],j=se[k.materialIndex];if(j&&j.visible){const Q=L(O,j,P,A);O.onBeforeShadow(s,O,U,z,$,Q,k),s.renderBufferDirect(z,null,$,Q,O,k),O.onAfterShadow(s,O,U,z,$,Q,k)}}}else if(se.visible){const ae=L(O,se,P,A);O.onBeforeShadow(s,O,U,z,$,ae,null),s.renderBufferDirect(z,null,$,ae,O,null),O.onAfterShadow(s,O,U,z,$,ae,null)}}const V=O.children;for(let $=0,se=V.length;$<se;$++)b(V[$],U,z,P,A)}function W(O){O.target.removeEventListener("dispose",W);for(const z in m){const P=m[z],A=O.target.uuid;A in P&&(P[A].dispose(),delete P[A])}}}const AE={[rd]:sd,[ad]:cd,[od]:ud,[Hs]:ld,[sd]:rd,[cd]:ad,[ud]:od,[ld]:Hs};function bE(s,e){function n(){let q=!1;const Pe=new Vt;let fe=null;const ge=new Vt(0,0,0,0);return{setMask:function(De){fe!==De&&!q&&(s.colorMask(De,De,De,De),fe=De)},setLocked:function(De){q=De},setClear:function(De,Le,st,It,$t){$t===!0&&(De*=It,Le*=It,st*=It),Pe.set(De,Le,st,It),ge.equals(Pe)===!1&&(s.clearColor(De,Le,st,It),ge.copy(Pe))},reset:function(){q=!1,fe=null,ge.set(-1,0,0,0)}}}function r(){let q=!1,Pe=!1,fe=null,ge=null,De=null;return{setReversed:function(Le){if(Pe!==Le){const st=e.get("EXT_clip_control");Pe?st.clipControlEXT(st.LOWER_LEFT_EXT,st.ZERO_TO_ONE_EXT):st.clipControlEXT(st.LOWER_LEFT_EXT,st.NEGATIVE_ONE_TO_ONE_EXT);const It=De;De=null,this.setClear(It)}Pe=Le},getReversed:function(){return Pe},setTest:function(Le){Le?ve(s.DEPTH_TEST):be(s.DEPTH_TEST)},setMask:function(Le){fe!==Le&&!q&&(s.depthMask(Le),fe=Le)},setFunc:function(Le){if(Pe&&(Le=AE[Le]),ge!==Le){switch(Le){case rd:s.depthFunc(s.NEVER);break;case sd:s.depthFunc(s.ALWAYS);break;case ad:s.depthFunc(s.LESS);break;case Hs:s.depthFunc(s.LEQUAL);break;case od:s.depthFunc(s.EQUAL);break;case ld:s.depthFunc(s.GEQUAL);break;case cd:s.depthFunc(s.GREATER);break;case ud:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}ge=Le}},setLocked:function(Le){q=Le},setClear:function(Le){De!==Le&&(Pe&&(Le=1-Le),s.clearDepth(Le),De=Le)},reset:function(){q=!1,fe=null,ge=null,De=null,Pe=!1}}}function o(){let q=!1,Pe=null,fe=null,ge=null,De=null,Le=null,st=null,It=null,$t=null;return{setTest:function(yt){q||(yt?ve(s.STENCIL_TEST):be(s.STENCIL_TEST))},setMask:function(yt){Pe!==yt&&!q&&(s.stencilMask(yt),Pe=yt)},setFunc:function(yt,En,vn){(fe!==yt||ge!==En||De!==vn)&&(s.stencilFunc(yt,En,vn),fe=yt,ge=En,De=vn)},setOp:function(yt,En,vn){(Le!==yt||st!==En||It!==vn)&&(s.stencilOp(yt,En,vn),Le=yt,st=En,It=vn)},setLocked:function(yt){q=yt},setClear:function(yt){$t!==yt&&(s.clearStencil(yt),$t=yt)},reset:function(){q=!1,Pe=null,fe=null,ge=null,De=null,Le=null,st=null,It=null,$t=null}}}const c=new n,u=new r,d=new o,h=new WeakMap,m=new WeakMap;let g={},x={},y=new WeakMap,S=[],w=null,T=!1,_=null,v=null,N=null,L=null,b=null,W=null,O=null,U=new _t(0,0,0),z=0,P=!1,A=null,B=null,V=null,$=null,se=null;const ae=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let te=!1,J=0;const k=s.getParameter(s.VERSION);k.indexOf("WebGL")!==-1?(J=parseFloat(/^WebGL (\d)/.exec(k)[1]),te=J>=1):k.indexOf("OpenGL ES")!==-1&&(J=parseFloat(/^OpenGL ES (\d)/.exec(k)[1]),te=J>=2);let j=null,Q={};const I=s.getParameter(s.SCISSOR_BOX),ie=s.getParameter(s.VIEWPORT),Te=new Vt().fromArray(I),ne=new Vt().fromArray(ie);function he(q,Pe,fe,ge){const De=new Uint8Array(4),Le=s.createTexture();s.bindTexture(q,Le),s.texParameteri(q,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(q,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let st=0;st<fe;st++)q===s.TEXTURE_3D||q===s.TEXTURE_2D_ARRAY?s.texImage3D(Pe,0,s.RGBA,1,1,ge,0,s.RGBA,s.UNSIGNED_BYTE,De):s.texImage2D(Pe+st,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,De);return Le}const ye={};ye[s.TEXTURE_2D]=he(s.TEXTURE_2D,s.TEXTURE_2D,1),ye[s.TEXTURE_CUBE_MAP]=he(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),ye[s.TEXTURE_2D_ARRAY]=he(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),ye[s.TEXTURE_3D]=he(s.TEXTURE_3D,s.TEXTURE_3D,1,1),c.setClear(0,0,0,1),u.setClear(1),d.setClear(0),ve(s.DEPTH_TEST),u.setFunc(Hs),ut(!1),lt(Hp),ve(s.CULL_FACE),Y(xr);function ve(q){g[q]!==!0&&(s.enable(q),g[q]=!0)}function be(q){g[q]!==!1&&(s.disable(q),g[q]=!1)}function Ce(q,Pe){return x[q]!==Pe?(s.bindFramebuffer(q,Pe),x[q]=Pe,q===s.DRAW_FRAMEBUFFER&&(x[s.FRAMEBUFFER]=Pe),q===s.FRAMEBUFFER&&(x[s.DRAW_FRAMEBUFFER]=Pe),!0):!1}function ze(q,Pe){let fe=S,ge=!1;if(q){fe=y.get(Pe),fe===void 0&&(fe=[],y.set(Pe,fe));const De=q.textures;if(fe.length!==De.length||fe[0]!==s.COLOR_ATTACHMENT0){for(let Le=0,st=De.length;Le<st;Le++)fe[Le]=s.COLOR_ATTACHMENT0+Le;fe.length=De.length,ge=!0}}else fe[0]!==s.BACK&&(fe[0]=s.BACK,ge=!0);ge&&s.drawBuffers(fe)}function mt(q){return w!==q?(s.useProgram(q),w=q,!0):!1}const ft={[Xr]:s.FUNC_ADD,[W_]:s.FUNC_SUBTRACT,[j_]:s.FUNC_REVERSE_SUBTRACT};ft[X_]=s.MIN,ft[$_]=s.MAX;const Pt={[q_]:s.ZERO,[Y_]:s.ONE,[K_]:s.SRC_COLOR,[nd]:s.SRC_ALPHA,[nx]:s.SRC_ALPHA_SATURATE,[ex]:s.DST_COLOR,[Q_]:s.DST_ALPHA,[Z_]:s.ONE_MINUS_SRC_COLOR,[id]:s.ONE_MINUS_SRC_ALPHA,[tx]:s.ONE_MINUS_DST_COLOR,[J_]:s.ONE_MINUS_DST_ALPHA,[ix]:s.CONSTANT_COLOR,[rx]:s.ONE_MINUS_CONSTANT_COLOR,[sx]:s.CONSTANT_ALPHA,[ax]:s.ONE_MINUS_CONSTANT_ALPHA};function Y(q,Pe,fe,ge,De,Le,st,It,$t,yt){if(q===xr){T===!0&&(be(s.BLEND),T=!1);return}if(T===!1&&(ve(s.BLEND),T=!0),q!==G_){if(q!==_||yt!==P){if((v!==Xr||b!==Xr)&&(s.blendEquation(s.FUNC_ADD),v=Xr,b=Xr),yt)switch(q){case ks:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Vp:s.blendFunc(s.ONE,s.ONE);break;case Gp:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Wp:s.blendFuncSeparate(s.ZERO,s.SRC_COLOR,s.ZERO,s.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",q);break}else switch(q){case ks:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Vp:s.blendFunc(s.SRC_ALPHA,s.ONE);break;case Gp:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Wp:s.blendFunc(s.ZERO,s.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",q);break}N=null,L=null,W=null,O=null,U.set(0,0,0),z=0,_=q,P=yt}return}De=De||Pe,Le=Le||fe,st=st||ge,(Pe!==v||De!==b)&&(s.blendEquationSeparate(ft[Pe],ft[De]),v=Pe,b=De),(fe!==N||ge!==L||Le!==W||st!==O)&&(s.blendFuncSeparate(Pt[fe],Pt[ge],Pt[Le],Pt[st]),N=fe,L=ge,W=Le,O=st),(It.equals(U)===!1||$t!==z)&&(s.blendColor(It.r,It.g,It.b,$t),U.copy(It),z=$t),_=q,P=!1}function rn(q,Pe){q.side===zi?be(s.CULL_FACE):ve(s.CULL_FACE);let fe=q.side===Dn;Pe&&(fe=!fe),ut(fe),q.blending===ks&&q.transparent===!1?Y(xr):Y(q.blending,q.blendEquation,q.blendSrc,q.blendDst,q.blendEquationAlpha,q.blendSrcAlpha,q.blendDstAlpha,q.blendColor,q.blendAlpha,q.premultipliedAlpha),u.setFunc(q.depthFunc),u.setTest(q.depthTest),u.setMask(q.depthWrite),c.setMask(q.colorWrite);const ge=q.stencilWrite;d.setTest(ge),ge&&(d.setMask(q.stencilWriteMask),d.setFunc(q.stencilFunc,q.stencilRef,q.stencilFuncMask),d.setOp(q.stencilFail,q.stencilZFail,q.stencilZPass)),Tt(q.polygonOffset,q.polygonOffsetFactor,q.polygonOffsetUnits),q.alphaToCoverage===!0?ve(s.SAMPLE_ALPHA_TO_COVERAGE):be(s.SAMPLE_ALPHA_TO_COVERAGE)}function ut(q){A!==q&&(q?s.frontFace(s.CW):s.frontFace(s.CCW),A=q)}function lt(q){q!==H_?(ve(s.CULL_FACE),q!==B&&(q===Hp?s.cullFace(s.BACK):q===V_?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):be(s.CULL_FACE),B=q}function Ke(q){q!==V&&(te&&s.lineWidth(q),V=q)}function Tt(q,Pe,fe){q?(ve(s.POLYGON_OFFSET_FILL),($!==Pe||se!==fe)&&(s.polygonOffset(Pe,fe),$=Pe,se=fe)):be(s.POLYGON_OFFSET_FILL)}function qe(q){q?ve(s.SCISSOR_TEST):be(s.SCISSOR_TEST)}function D(q){q===void 0&&(q=s.TEXTURE0+ae-1),j!==q&&(s.activeTexture(q),j=q)}function C(q,Pe,fe){fe===void 0&&(j===null?fe=s.TEXTURE0+ae-1:fe=j);let ge=Q[fe];ge===void 0&&(ge={type:void 0,texture:void 0},Q[fe]=ge),(ge.type!==q||ge.texture!==Pe)&&(j!==fe&&(s.activeTexture(fe),j=fe),s.bindTexture(q,Pe||ye[q]),ge.type=q,ge.texture=Pe)}function G(){const q=Q[j];q!==void 0&&q.type!==void 0&&(s.bindTexture(q.type,null),q.type=void 0,q.texture=void 0)}function le(){try{s.compressedTexImage2D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function me(){try{s.compressedTexImage3D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function pe(){try{s.texSubImage2D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function Be(){try{s.texSubImage3D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function Re(){try{s.compressedTexSubImage2D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function Ue(){try{s.compressedTexSubImage3D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function dt(){try{s.texStorage2D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function Me(){try{s.texStorage3D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function Oe(){try{s.texImage2D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function Je(){try{s.texImage3D.apply(s,arguments)}catch(q){console.error("THREE.WebGLState:",q)}}function et(q){Te.equals(q)===!1&&(s.scissor(q.x,q.y,q.z,q.w),Te.copy(q))}function ke(q){ne.equals(q)===!1&&(s.viewport(q.x,q.y,q.z,q.w),ne.copy(q))}function ht(q,Pe){let fe=m.get(Pe);fe===void 0&&(fe=new WeakMap,m.set(Pe,fe));let ge=fe.get(q);ge===void 0&&(ge=s.getUniformBlockIndex(Pe,q.name),fe.set(q,ge))}function rt(q,Pe){const ge=m.get(Pe).get(q);h.get(Pe)!==ge&&(s.uniformBlockBinding(Pe,ge,q.__bindingPointIndex),h.set(Pe,ge))}function bt(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),u.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),g={},j=null,Q={},x={},y=new WeakMap,S=[],w=null,T=!1,_=null,v=null,N=null,L=null,b=null,W=null,O=null,U=new _t(0,0,0),z=0,P=!1,A=null,B=null,V=null,$=null,se=null,Te.set(0,0,s.canvas.width,s.canvas.height),ne.set(0,0,s.canvas.width,s.canvas.height),c.reset(),u.reset(),d.reset()}return{buffers:{color:c,depth:u,stencil:d},enable:ve,disable:be,bindFramebuffer:Ce,drawBuffers:ze,useProgram:mt,setBlending:Y,setMaterial:rn,setFlipSided:ut,setCullFace:lt,setLineWidth:Ke,setPolygonOffset:Tt,setScissorTest:qe,activeTexture:D,bindTexture:C,unbindTexture:G,compressedTexImage2D:le,compressedTexImage3D:me,texImage2D:Oe,texImage3D:Je,updateUBOMapping:ht,uniformBlockBinding:rt,texStorage2D:dt,texStorage3D:Me,texSubImage2D:pe,texSubImage3D:Be,compressedTexSubImage2D:Re,compressedTexSubImage3D:Ue,scissor:et,viewport:ke,reset:bt}}function km(s,e,n,r){const o=CE(r);switch(n){case F0:return s*e;case k0:return s*e;case z0:return s*e*2;case B0:return s*e/o.components*o.byteLength;case qd:return s*e/o.components*o.byteLength;case H0:return s*e*2/o.components*o.byteLength;case Yd:return s*e*2/o.components*o.byteLength;case O0:return s*e*3/o.components*o.byteLength;case ui:return s*e*4/o.components*o.byteLength;case Kd:return s*e*4/o.components*o.byteLength;case Ml:case El:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*8;case wl:case Tl:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case gd:case _d:return Math.max(s,16)*Math.max(e,8)/4;case md:case vd:return Math.max(s,8)*Math.max(e,8)/2;case xd:case yd:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*8;case Sd:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case Md:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case Ed:return Math.floor((s+4)/5)*Math.floor((e+3)/4)*16;case wd:return Math.floor((s+4)/5)*Math.floor((e+4)/5)*16;case Td:return Math.floor((s+5)/6)*Math.floor((e+4)/5)*16;case Ad:return Math.floor((s+5)/6)*Math.floor((e+5)/6)*16;case bd:return Math.floor((s+7)/8)*Math.floor((e+4)/5)*16;case Cd:return Math.floor((s+7)/8)*Math.floor((e+5)/6)*16;case Rd:return Math.floor((s+7)/8)*Math.floor((e+7)/8)*16;case Pd:return Math.floor((s+9)/10)*Math.floor((e+4)/5)*16;case Nd:return Math.floor((s+9)/10)*Math.floor((e+5)/6)*16;case Ld:return Math.floor((s+9)/10)*Math.floor((e+7)/8)*16;case Dd:return Math.floor((s+9)/10)*Math.floor((e+9)/10)*16;case Id:return Math.floor((s+11)/12)*Math.floor((e+9)/10)*16;case Ud:return Math.floor((s+11)/12)*Math.floor((e+11)/12)*16;case Al:case Fd:case Od:return Math.ceil(s/4)*Math.ceil(e/4)*16;case V0:case kd:return Math.ceil(s/4)*Math.ceil(e/4)*8;case zd:case Bd:return Math.ceil(s/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${n} format.`)}function CE(s){switch(s){case Wi:case D0:return{byteLength:1,components:1};case ka:case I0:case Ba:return{byteLength:2,components:1};case Xd:case $d:return{byteLength:2,components:4};case Yr:case jd:case Hi:return{byteLength:4,components:1};case U0:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${s}.`)}function RE(s,e,n,r,o,c,u){const d=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,h=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),m=new xt,g=new WeakMap;let x;const y=new WeakMap;let S=!1;try{S=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function w(D,C){return S?new OffscreenCanvas(D,C):za("canvas")}function T(D,C,G){let le=1;const me=qe(D);if((me.width>G||me.height>G)&&(le=G/Math.max(me.width,me.height)),le<1)if(typeof HTMLImageElement<"u"&&D instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&D instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&D instanceof ImageBitmap||typeof VideoFrame<"u"&&D instanceof VideoFrame){const pe=Math.floor(le*me.width),Be=Math.floor(le*me.height);x===void 0&&(x=w(pe,Be));const Re=C?w(pe,Be):x;return Re.width=pe,Re.height=Be,Re.getContext("2d").drawImage(D,0,0,pe,Be),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+me.width+"x"+me.height+") to ("+pe+"x"+Be+")."),Re}else return"data"in D&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+me.width+"x"+me.height+")."),D;return D}function _(D){return D.generateMipmaps}function v(D){s.generateMipmap(D)}function N(D){return D.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:D.isWebGL3DRenderTarget?s.TEXTURE_3D:D.isWebGLArrayRenderTarget||D.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function L(D,C,G,le,me=!1){if(D!==null){if(s[D]!==void 0)return s[D];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+D+"'")}let pe=C;if(C===s.RED&&(G===s.FLOAT&&(pe=s.R32F),G===s.HALF_FLOAT&&(pe=s.R16F),G===s.UNSIGNED_BYTE&&(pe=s.R8)),C===s.RED_INTEGER&&(G===s.UNSIGNED_BYTE&&(pe=s.R8UI),G===s.UNSIGNED_SHORT&&(pe=s.R16UI),G===s.UNSIGNED_INT&&(pe=s.R32UI),G===s.BYTE&&(pe=s.R8I),G===s.SHORT&&(pe=s.R16I),G===s.INT&&(pe=s.R32I)),C===s.RG&&(G===s.FLOAT&&(pe=s.RG32F),G===s.HALF_FLOAT&&(pe=s.RG16F),G===s.UNSIGNED_BYTE&&(pe=s.RG8)),C===s.RG_INTEGER&&(G===s.UNSIGNED_BYTE&&(pe=s.RG8UI),G===s.UNSIGNED_SHORT&&(pe=s.RG16UI),G===s.UNSIGNED_INT&&(pe=s.RG32UI),G===s.BYTE&&(pe=s.RG8I),G===s.SHORT&&(pe=s.RG16I),G===s.INT&&(pe=s.RG32I)),C===s.RGB_INTEGER&&(G===s.UNSIGNED_BYTE&&(pe=s.RGB8UI),G===s.UNSIGNED_SHORT&&(pe=s.RGB16UI),G===s.UNSIGNED_INT&&(pe=s.RGB32UI),G===s.BYTE&&(pe=s.RGB8I),G===s.SHORT&&(pe=s.RGB16I),G===s.INT&&(pe=s.RGB32I)),C===s.RGBA_INTEGER&&(G===s.UNSIGNED_BYTE&&(pe=s.RGBA8UI),G===s.UNSIGNED_SHORT&&(pe=s.RGBA16UI),G===s.UNSIGNED_INT&&(pe=s.RGBA32UI),G===s.BYTE&&(pe=s.RGBA8I),G===s.SHORT&&(pe=s.RGBA16I),G===s.INT&&(pe=s.RGBA32I)),C===s.RGB&&G===s.UNSIGNED_INT_5_9_9_9_REV&&(pe=s.RGB9_E5),C===s.RGBA){const Be=me?Ul:Mt.getTransfer(le);G===s.FLOAT&&(pe=s.RGBA32F),G===s.HALF_FLOAT&&(pe=s.RGBA16F),G===s.UNSIGNED_BYTE&&(pe=Be===Nt?s.SRGB8_ALPHA8:s.RGBA8),G===s.UNSIGNED_SHORT_4_4_4_4&&(pe=s.RGBA4),G===s.UNSIGNED_SHORT_5_5_5_1&&(pe=s.RGB5_A1)}return(pe===s.R16F||pe===s.R32F||pe===s.RG16F||pe===s.RG32F||pe===s.RGBA16F||pe===s.RGBA32F)&&e.get("EXT_color_buffer_float"),pe}function b(D,C){let G;return D?C===null||C===Yr||C===Ws?G=s.DEPTH24_STENCIL8:C===Hi?G=s.DEPTH32F_STENCIL8:C===ka&&(G=s.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):C===null||C===Yr||C===Ws?G=s.DEPTH_COMPONENT24:C===Hi?G=s.DEPTH_COMPONENT32F:C===ka&&(G=s.DEPTH_COMPONENT16),G}function W(D,C){return _(D)===!0||D.isFramebufferTexture&&D.minFilter!==di&&D.minFilter!==xi?Math.log2(Math.max(C.width,C.height))+1:D.mipmaps!==void 0&&D.mipmaps.length>0?D.mipmaps.length:D.isCompressedTexture&&Array.isArray(D.image)?C.mipmaps.length:1}function O(D){const C=D.target;C.removeEventListener("dispose",O),z(C),C.isVideoTexture&&g.delete(C)}function U(D){const C=D.target;C.removeEventListener("dispose",U),A(C)}function z(D){const C=r.get(D);if(C.__webglInit===void 0)return;const G=D.source,le=y.get(G);if(le){const me=le[C.__cacheKey];me.usedTimes--,me.usedTimes===0&&P(D),Object.keys(le).length===0&&y.delete(G)}r.remove(D)}function P(D){const C=r.get(D);s.deleteTexture(C.__webglTexture);const G=D.source,le=y.get(G);delete le[C.__cacheKey],u.memory.textures--}function A(D){const C=r.get(D);if(D.depthTexture&&(D.depthTexture.dispose(),r.remove(D.depthTexture)),D.isWebGLCubeRenderTarget)for(let le=0;le<6;le++){if(Array.isArray(C.__webglFramebuffer[le]))for(let me=0;me<C.__webglFramebuffer[le].length;me++)s.deleteFramebuffer(C.__webglFramebuffer[le][me]);else s.deleteFramebuffer(C.__webglFramebuffer[le]);C.__webglDepthbuffer&&s.deleteRenderbuffer(C.__webglDepthbuffer[le])}else{if(Array.isArray(C.__webglFramebuffer))for(let le=0;le<C.__webglFramebuffer.length;le++)s.deleteFramebuffer(C.__webglFramebuffer[le]);else s.deleteFramebuffer(C.__webglFramebuffer);if(C.__webglDepthbuffer&&s.deleteRenderbuffer(C.__webglDepthbuffer),C.__webglMultisampledFramebuffer&&s.deleteFramebuffer(C.__webglMultisampledFramebuffer),C.__webglColorRenderbuffer)for(let le=0;le<C.__webglColorRenderbuffer.length;le++)C.__webglColorRenderbuffer[le]&&s.deleteRenderbuffer(C.__webglColorRenderbuffer[le]);C.__webglDepthRenderbuffer&&s.deleteRenderbuffer(C.__webglDepthRenderbuffer)}const G=D.textures;for(let le=0,me=G.length;le<me;le++){const pe=r.get(G[le]);pe.__webglTexture&&(s.deleteTexture(pe.__webglTexture),u.memory.textures--),r.remove(G[le])}r.remove(D)}let B=0;function V(){B=0}function $(){const D=B;return D>=o.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+D+" texture units while this GPU supports only "+o.maxTextures),B+=1,D}function se(D){const C=[];return C.push(D.wrapS),C.push(D.wrapT),C.push(D.wrapR||0),C.push(D.magFilter),C.push(D.minFilter),C.push(D.anisotropy),C.push(D.internalFormat),C.push(D.format),C.push(D.type),C.push(D.generateMipmaps),C.push(D.premultiplyAlpha),C.push(D.flipY),C.push(D.unpackAlignment),C.push(D.colorSpace),C.join()}function ae(D,C){const G=r.get(D);if(D.isVideoTexture&&Ke(D),D.isRenderTargetTexture===!1&&D.version>0&&G.__version!==D.version){const le=D.image;if(le===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(le.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{ne(G,D,C);return}}n.bindTexture(s.TEXTURE_2D,G.__webglTexture,s.TEXTURE0+C)}function te(D,C){const G=r.get(D);if(D.version>0&&G.__version!==D.version){ne(G,D,C);return}n.bindTexture(s.TEXTURE_2D_ARRAY,G.__webglTexture,s.TEXTURE0+C)}function J(D,C){const G=r.get(D);if(D.version>0&&G.__version!==D.version){ne(G,D,C);return}n.bindTexture(s.TEXTURE_3D,G.__webglTexture,s.TEXTURE0+C)}function k(D,C){const G=r.get(D);if(D.version>0&&G.__version!==D.version){he(G,D,C);return}n.bindTexture(s.TEXTURE_CUBE_MAP,G.__webglTexture,s.TEXTURE0+C)}const j={[hd]:s.REPEAT,[Bi]:s.CLAMP_TO_EDGE,[pd]:s.MIRRORED_REPEAT},Q={[di]:s.NEAREST,[gx]:s.NEAREST_MIPMAP_NEAREST,[Jo]:s.NEAREST_MIPMAP_LINEAR,[xi]:s.LINEAR,[Eu]:s.LINEAR_MIPMAP_NEAREST,[qr]:s.LINEAR_MIPMAP_LINEAR},I={[yx]:s.NEVER,[Ax]:s.ALWAYS,[Sx]:s.LESS,[W0]:s.LEQUAL,[Mx]:s.EQUAL,[Tx]:s.GEQUAL,[Ex]:s.GREATER,[wx]:s.NOTEQUAL};function ie(D,C){if(C.type===Hi&&e.has("OES_texture_float_linear")===!1&&(C.magFilter===xi||C.magFilter===Eu||C.magFilter===Jo||C.magFilter===qr||C.minFilter===xi||C.minFilter===Eu||C.minFilter===Jo||C.minFilter===qr)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(D,s.TEXTURE_WRAP_S,j[C.wrapS]),s.texParameteri(D,s.TEXTURE_WRAP_T,j[C.wrapT]),(D===s.TEXTURE_3D||D===s.TEXTURE_2D_ARRAY)&&s.texParameteri(D,s.TEXTURE_WRAP_R,j[C.wrapR]),s.texParameteri(D,s.TEXTURE_MAG_FILTER,Q[C.magFilter]),s.texParameteri(D,s.TEXTURE_MIN_FILTER,Q[C.minFilter]),C.compareFunction&&(s.texParameteri(D,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(D,s.TEXTURE_COMPARE_FUNC,I[C.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(C.magFilter===di||C.minFilter!==Jo&&C.minFilter!==qr||C.type===Hi&&e.has("OES_texture_float_linear")===!1)return;if(C.anisotropy>1||r.get(C).__currentAnisotropy){const G=e.get("EXT_texture_filter_anisotropic");s.texParameterf(D,G.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(C.anisotropy,o.getMaxAnisotropy())),r.get(C).__currentAnisotropy=C.anisotropy}}}function Te(D,C){let G=!1;D.__webglInit===void 0&&(D.__webglInit=!0,C.addEventListener("dispose",O));const le=C.source;let me=y.get(le);me===void 0&&(me={},y.set(le,me));const pe=se(C);if(pe!==D.__cacheKey){me[pe]===void 0&&(me[pe]={texture:s.createTexture(),usedTimes:0},u.memory.textures++,G=!0),me[pe].usedTimes++;const Be=me[D.__cacheKey];Be!==void 0&&(me[D.__cacheKey].usedTimes--,Be.usedTimes===0&&P(C)),D.__cacheKey=pe,D.__webglTexture=me[pe].texture}return G}function ne(D,C,G){let le=s.TEXTURE_2D;(C.isDataArrayTexture||C.isCompressedArrayTexture)&&(le=s.TEXTURE_2D_ARRAY),C.isData3DTexture&&(le=s.TEXTURE_3D);const me=Te(D,C),pe=C.source;n.bindTexture(le,D.__webglTexture,s.TEXTURE0+G);const Be=r.get(pe);if(pe.version!==Be.__version||me===!0){n.activeTexture(s.TEXTURE0+G);const Re=Mt.getPrimaries(Mt.workingColorSpace),Ue=C.colorSpace===_r?null:Mt.getPrimaries(C.colorSpace),dt=C.colorSpace===_r||Re===Ue?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,C.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,C.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,C.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,dt);let Me=T(C.image,!1,o.maxTextureSize);Me=Tt(C,Me);const Oe=c.convert(C.format,C.colorSpace),Je=c.convert(C.type);let et=L(C.internalFormat,Oe,Je,C.colorSpace,C.isVideoTexture);ie(le,C);let ke;const ht=C.mipmaps,rt=C.isVideoTexture!==!0,bt=Be.__version===void 0||me===!0,q=pe.dataReady,Pe=W(C,Me);if(C.isDepthTexture)et=b(C.format===js,C.type),bt&&(rt?n.texStorage2D(s.TEXTURE_2D,1,et,Me.width,Me.height):n.texImage2D(s.TEXTURE_2D,0,et,Me.width,Me.height,0,Oe,Je,null));else if(C.isDataTexture)if(ht.length>0){rt&&bt&&n.texStorage2D(s.TEXTURE_2D,Pe,et,ht[0].width,ht[0].height);for(let fe=0,ge=ht.length;fe<ge;fe++)ke=ht[fe],rt?q&&n.texSubImage2D(s.TEXTURE_2D,fe,0,0,ke.width,ke.height,Oe,Je,ke.data):n.texImage2D(s.TEXTURE_2D,fe,et,ke.width,ke.height,0,Oe,Je,ke.data);C.generateMipmaps=!1}else rt?(bt&&n.texStorage2D(s.TEXTURE_2D,Pe,et,Me.width,Me.height),q&&n.texSubImage2D(s.TEXTURE_2D,0,0,0,Me.width,Me.height,Oe,Je,Me.data)):n.texImage2D(s.TEXTURE_2D,0,et,Me.width,Me.height,0,Oe,Je,Me.data);else if(C.isCompressedTexture)if(C.isCompressedArrayTexture){rt&&bt&&n.texStorage3D(s.TEXTURE_2D_ARRAY,Pe,et,ht[0].width,ht[0].height,Me.depth);for(let fe=0,ge=ht.length;fe<ge;fe++)if(ke=ht[fe],C.format!==ui)if(Oe!==null)if(rt){if(q)if(C.layerUpdates.size>0){const De=km(ke.width,ke.height,C.format,C.type);for(const Le of C.layerUpdates){const st=ke.data.subarray(Le*De/ke.data.BYTES_PER_ELEMENT,(Le+1)*De/ke.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,fe,0,0,Le,ke.width,ke.height,1,Oe,st)}C.clearLayerUpdates()}else n.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,fe,0,0,0,ke.width,ke.height,Me.depth,Oe,ke.data)}else n.compressedTexImage3D(s.TEXTURE_2D_ARRAY,fe,et,ke.width,ke.height,Me.depth,0,ke.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else rt?q&&n.texSubImage3D(s.TEXTURE_2D_ARRAY,fe,0,0,0,ke.width,ke.height,Me.depth,Oe,Je,ke.data):n.texImage3D(s.TEXTURE_2D_ARRAY,fe,et,ke.width,ke.height,Me.depth,0,Oe,Je,ke.data)}else{rt&&bt&&n.texStorage2D(s.TEXTURE_2D,Pe,et,ht[0].width,ht[0].height);for(let fe=0,ge=ht.length;fe<ge;fe++)ke=ht[fe],C.format!==ui?Oe!==null?rt?q&&n.compressedTexSubImage2D(s.TEXTURE_2D,fe,0,0,ke.width,ke.height,Oe,ke.data):n.compressedTexImage2D(s.TEXTURE_2D,fe,et,ke.width,ke.height,0,ke.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):rt?q&&n.texSubImage2D(s.TEXTURE_2D,fe,0,0,ke.width,ke.height,Oe,Je,ke.data):n.texImage2D(s.TEXTURE_2D,fe,et,ke.width,ke.height,0,Oe,Je,ke.data)}else if(C.isDataArrayTexture)if(rt){if(bt&&n.texStorage3D(s.TEXTURE_2D_ARRAY,Pe,et,Me.width,Me.height,Me.depth),q)if(C.layerUpdates.size>0){const fe=km(Me.width,Me.height,C.format,C.type);for(const ge of C.layerUpdates){const De=Me.data.subarray(ge*fe/Me.data.BYTES_PER_ELEMENT,(ge+1)*fe/Me.data.BYTES_PER_ELEMENT);n.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,ge,Me.width,Me.height,1,Oe,Je,De)}C.clearLayerUpdates()}else n.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,Me.width,Me.height,Me.depth,Oe,Je,Me.data)}else n.texImage3D(s.TEXTURE_2D_ARRAY,0,et,Me.width,Me.height,Me.depth,0,Oe,Je,Me.data);else if(C.isData3DTexture)rt?(bt&&n.texStorage3D(s.TEXTURE_3D,Pe,et,Me.width,Me.height,Me.depth),q&&n.texSubImage3D(s.TEXTURE_3D,0,0,0,0,Me.width,Me.height,Me.depth,Oe,Je,Me.data)):n.texImage3D(s.TEXTURE_3D,0,et,Me.width,Me.height,Me.depth,0,Oe,Je,Me.data);else if(C.isFramebufferTexture){if(bt)if(rt)n.texStorage2D(s.TEXTURE_2D,Pe,et,Me.width,Me.height);else{let fe=Me.width,ge=Me.height;for(let De=0;De<Pe;De++)n.texImage2D(s.TEXTURE_2D,De,et,fe,ge,0,Oe,Je,null),fe>>=1,ge>>=1}}else if(ht.length>0){if(rt&&bt){const fe=qe(ht[0]);n.texStorage2D(s.TEXTURE_2D,Pe,et,fe.width,fe.height)}for(let fe=0,ge=ht.length;fe<ge;fe++)ke=ht[fe],rt?q&&n.texSubImage2D(s.TEXTURE_2D,fe,0,0,Oe,Je,ke):n.texImage2D(s.TEXTURE_2D,fe,et,Oe,Je,ke);C.generateMipmaps=!1}else if(rt){if(bt){const fe=qe(Me);n.texStorage2D(s.TEXTURE_2D,Pe,et,fe.width,fe.height)}q&&n.texSubImage2D(s.TEXTURE_2D,0,0,0,Oe,Je,Me)}else n.texImage2D(s.TEXTURE_2D,0,et,Oe,Je,Me);_(C)&&v(le),Be.__version=pe.version,C.onUpdate&&C.onUpdate(C)}D.__version=C.version}function he(D,C,G){if(C.image.length!==6)return;const le=Te(D,C),me=C.source;n.bindTexture(s.TEXTURE_CUBE_MAP,D.__webglTexture,s.TEXTURE0+G);const pe=r.get(me);if(me.version!==pe.__version||le===!0){n.activeTexture(s.TEXTURE0+G);const Be=Mt.getPrimaries(Mt.workingColorSpace),Re=C.colorSpace===_r?null:Mt.getPrimaries(C.colorSpace),Ue=C.colorSpace===_r||Be===Re?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,C.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,C.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,C.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ue);const dt=C.isCompressedTexture||C.image[0].isCompressedTexture,Me=C.image[0]&&C.image[0].isDataTexture,Oe=[];for(let ge=0;ge<6;ge++)!dt&&!Me?Oe[ge]=T(C.image[ge],!0,o.maxCubemapSize):Oe[ge]=Me?C.image[ge].image:C.image[ge],Oe[ge]=Tt(C,Oe[ge]);const Je=Oe[0],et=c.convert(C.format,C.colorSpace),ke=c.convert(C.type),ht=L(C.internalFormat,et,ke,C.colorSpace),rt=C.isVideoTexture!==!0,bt=pe.__version===void 0||le===!0,q=me.dataReady;let Pe=W(C,Je);ie(s.TEXTURE_CUBE_MAP,C);let fe;if(dt){rt&&bt&&n.texStorage2D(s.TEXTURE_CUBE_MAP,Pe,ht,Je.width,Je.height);for(let ge=0;ge<6;ge++){fe=Oe[ge].mipmaps;for(let De=0;De<fe.length;De++){const Le=fe[De];C.format!==ui?et!==null?rt?q&&n.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,De,0,0,Le.width,Le.height,et,Le.data):n.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,De,ht,Le.width,Le.height,0,Le.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):rt?q&&n.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,De,0,0,Le.width,Le.height,et,ke,Le.data):n.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,De,ht,Le.width,Le.height,0,et,ke,Le.data)}}}else{if(fe=C.mipmaps,rt&&bt){fe.length>0&&Pe++;const ge=qe(Oe[0]);n.texStorage2D(s.TEXTURE_CUBE_MAP,Pe,ht,ge.width,ge.height)}for(let ge=0;ge<6;ge++)if(Me){rt?q&&n.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,0,0,Oe[ge].width,Oe[ge].height,et,ke,Oe[ge].data):n.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,ht,Oe[ge].width,Oe[ge].height,0,et,ke,Oe[ge].data);for(let De=0;De<fe.length;De++){const st=fe[De].image[ge].image;rt?q&&n.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,De+1,0,0,st.width,st.height,et,ke,st.data):n.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,De+1,ht,st.width,st.height,0,et,ke,st.data)}}else{rt?q&&n.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,0,0,et,ke,Oe[ge]):n.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,0,ht,et,ke,Oe[ge]);for(let De=0;De<fe.length;De++){const Le=fe[De];rt?q&&n.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,De+1,0,0,et,ke,Le.image[ge]):n.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ge,De+1,ht,et,ke,Le.image[ge])}}}_(C)&&v(s.TEXTURE_CUBE_MAP),pe.__version=me.version,C.onUpdate&&C.onUpdate(C)}D.__version=C.version}function ye(D,C,G,le,me,pe){const Be=c.convert(G.format,G.colorSpace),Re=c.convert(G.type),Ue=L(G.internalFormat,Be,Re,G.colorSpace),dt=r.get(C),Me=r.get(G);if(Me.__renderTarget=C,!dt.__hasExternalTextures){const Oe=Math.max(1,C.width>>pe),Je=Math.max(1,C.height>>pe);me===s.TEXTURE_3D||me===s.TEXTURE_2D_ARRAY?n.texImage3D(me,pe,Ue,Oe,Je,C.depth,0,Be,Re,null):n.texImage2D(me,pe,Ue,Oe,Je,0,Be,Re,null)}n.bindFramebuffer(s.FRAMEBUFFER,D),lt(C)?d.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,le,me,Me.__webglTexture,0,ut(C)):(me===s.TEXTURE_2D||me>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&me<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,le,me,Me.__webglTexture,pe),n.bindFramebuffer(s.FRAMEBUFFER,null)}function ve(D,C,G){if(s.bindRenderbuffer(s.RENDERBUFFER,D),C.depthBuffer){const le=C.depthTexture,me=le&&le.isDepthTexture?le.type:null,pe=b(C.stencilBuffer,me),Be=C.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,Re=ut(C);lt(C)?d.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Re,pe,C.width,C.height):G?s.renderbufferStorageMultisample(s.RENDERBUFFER,Re,pe,C.width,C.height):s.renderbufferStorage(s.RENDERBUFFER,pe,C.width,C.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,Be,s.RENDERBUFFER,D)}else{const le=C.textures;for(let me=0;me<le.length;me++){const pe=le[me],Be=c.convert(pe.format,pe.colorSpace),Re=c.convert(pe.type),Ue=L(pe.internalFormat,Be,Re,pe.colorSpace),dt=ut(C);G&&lt(C)===!1?s.renderbufferStorageMultisample(s.RENDERBUFFER,dt,Ue,C.width,C.height):lt(C)?d.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,dt,Ue,C.width,C.height):s.renderbufferStorage(s.RENDERBUFFER,Ue,C.width,C.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function be(D,C){if(C&&C.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(n.bindFramebuffer(s.FRAMEBUFFER,D),!(C.depthTexture&&C.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const le=r.get(C.depthTexture);le.__renderTarget=C,(!le.__webglTexture||C.depthTexture.image.width!==C.width||C.depthTexture.image.height!==C.height)&&(C.depthTexture.image.width=C.width,C.depthTexture.image.height=C.height,C.depthTexture.needsUpdate=!0),ae(C.depthTexture,0);const me=le.__webglTexture,pe=ut(C);if(C.depthTexture.format===zs)lt(C)?d.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,me,0,pe):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,me,0);else if(C.depthTexture.format===js)lt(C)?d.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,me,0,pe):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,me,0);else throw new Error("Unknown depthTexture format")}function Ce(D){const C=r.get(D),G=D.isWebGLCubeRenderTarget===!0;if(C.__boundDepthTexture!==D.depthTexture){const le=D.depthTexture;if(C.__depthDisposeCallback&&C.__depthDisposeCallback(),le){const me=()=>{delete C.__boundDepthTexture,delete C.__depthDisposeCallback,le.removeEventListener("dispose",me)};le.addEventListener("dispose",me),C.__depthDisposeCallback=me}C.__boundDepthTexture=le}if(D.depthTexture&&!C.__autoAllocateDepthBuffer){if(G)throw new Error("target.depthTexture not supported in Cube render targets");be(C.__webglFramebuffer,D)}else if(G){C.__webglDepthbuffer=[];for(let le=0;le<6;le++)if(n.bindFramebuffer(s.FRAMEBUFFER,C.__webglFramebuffer[le]),C.__webglDepthbuffer[le]===void 0)C.__webglDepthbuffer[le]=s.createRenderbuffer(),ve(C.__webglDepthbuffer[le],D,!1);else{const me=D.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,pe=C.__webglDepthbuffer[le];s.bindRenderbuffer(s.RENDERBUFFER,pe),s.framebufferRenderbuffer(s.FRAMEBUFFER,me,s.RENDERBUFFER,pe)}}else if(n.bindFramebuffer(s.FRAMEBUFFER,C.__webglFramebuffer),C.__webglDepthbuffer===void 0)C.__webglDepthbuffer=s.createRenderbuffer(),ve(C.__webglDepthbuffer,D,!1);else{const le=D.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,me=C.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,me),s.framebufferRenderbuffer(s.FRAMEBUFFER,le,s.RENDERBUFFER,me)}n.bindFramebuffer(s.FRAMEBUFFER,null)}function ze(D,C,G){const le=r.get(D);C!==void 0&&ye(le.__webglFramebuffer,D,D.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),G!==void 0&&Ce(D)}function mt(D){const C=D.texture,G=r.get(D),le=r.get(C);D.addEventListener("dispose",U);const me=D.textures,pe=D.isWebGLCubeRenderTarget===!0,Be=me.length>1;if(Be||(le.__webglTexture===void 0&&(le.__webglTexture=s.createTexture()),le.__version=C.version,u.memory.textures++),pe){G.__webglFramebuffer=[];for(let Re=0;Re<6;Re++)if(C.mipmaps&&C.mipmaps.length>0){G.__webglFramebuffer[Re]=[];for(let Ue=0;Ue<C.mipmaps.length;Ue++)G.__webglFramebuffer[Re][Ue]=s.createFramebuffer()}else G.__webglFramebuffer[Re]=s.createFramebuffer()}else{if(C.mipmaps&&C.mipmaps.length>0){G.__webglFramebuffer=[];for(let Re=0;Re<C.mipmaps.length;Re++)G.__webglFramebuffer[Re]=s.createFramebuffer()}else G.__webglFramebuffer=s.createFramebuffer();if(Be)for(let Re=0,Ue=me.length;Re<Ue;Re++){const dt=r.get(me[Re]);dt.__webglTexture===void 0&&(dt.__webglTexture=s.createTexture(),u.memory.textures++)}if(D.samples>0&&lt(D)===!1){G.__webglMultisampledFramebuffer=s.createFramebuffer(),G.__webglColorRenderbuffer=[],n.bindFramebuffer(s.FRAMEBUFFER,G.__webglMultisampledFramebuffer);for(let Re=0;Re<me.length;Re++){const Ue=me[Re];G.__webglColorRenderbuffer[Re]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,G.__webglColorRenderbuffer[Re]);const dt=c.convert(Ue.format,Ue.colorSpace),Me=c.convert(Ue.type),Oe=L(Ue.internalFormat,dt,Me,Ue.colorSpace,D.isXRRenderTarget===!0),Je=ut(D);s.renderbufferStorageMultisample(s.RENDERBUFFER,Je,Oe,D.width,D.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+Re,s.RENDERBUFFER,G.__webglColorRenderbuffer[Re])}s.bindRenderbuffer(s.RENDERBUFFER,null),D.depthBuffer&&(G.__webglDepthRenderbuffer=s.createRenderbuffer(),ve(G.__webglDepthRenderbuffer,D,!0)),n.bindFramebuffer(s.FRAMEBUFFER,null)}}if(pe){n.bindTexture(s.TEXTURE_CUBE_MAP,le.__webglTexture),ie(s.TEXTURE_CUBE_MAP,C);for(let Re=0;Re<6;Re++)if(C.mipmaps&&C.mipmaps.length>0)for(let Ue=0;Ue<C.mipmaps.length;Ue++)ye(G.__webglFramebuffer[Re][Ue],D,C,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+Re,Ue);else ye(G.__webglFramebuffer[Re],D,C,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+Re,0);_(C)&&v(s.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(Be){for(let Re=0,Ue=me.length;Re<Ue;Re++){const dt=me[Re],Me=r.get(dt);n.bindTexture(s.TEXTURE_2D,Me.__webglTexture),ie(s.TEXTURE_2D,dt),ye(G.__webglFramebuffer,D,dt,s.COLOR_ATTACHMENT0+Re,s.TEXTURE_2D,0),_(dt)&&v(s.TEXTURE_2D)}n.unbindTexture()}else{let Re=s.TEXTURE_2D;if((D.isWebGL3DRenderTarget||D.isWebGLArrayRenderTarget)&&(Re=D.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),n.bindTexture(Re,le.__webglTexture),ie(Re,C),C.mipmaps&&C.mipmaps.length>0)for(let Ue=0;Ue<C.mipmaps.length;Ue++)ye(G.__webglFramebuffer[Ue],D,C,s.COLOR_ATTACHMENT0,Re,Ue);else ye(G.__webglFramebuffer,D,C,s.COLOR_ATTACHMENT0,Re,0);_(C)&&v(Re),n.unbindTexture()}D.depthBuffer&&Ce(D)}function ft(D){const C=D.textures;for(let G=0,le=C.length;G<le;G++){const me=C[G];if(_(me)){const pe=N(D),Be=r.get(me).__webglTexture;n.bindTexture(pe,Be),v(pe),n.unbindTexture()}}}const Pt=[],Y=[];function rn(D){if(D.samples>0){if(lt(D)===!1){const C=D.textures,G=D.width,le=D.height;let me=s.COLOR_BUFFER_BIT;const pe=D.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,Be=r.get(D),Re=C.length>1;if(Re)for(let Ue=0;Ue<C.length;Ue++)n.bindFramebuffer(s.FRAMEBUFFER,Be.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+Ue,s.RENDERBUFFER,null),n.bindFramebuffer(s.FRAMEBUFFER,Be.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+Ue,s.TEXTURE_2D,null,0);n.bindFramebuffer(s.READ_FRAMEBUFFER,Be.__webglMultisampledFramebuffer),n.bindFramebuffer(s.DRAW_FRAMEBUFFER,Be.__webglFramebuffer);for(let Ue=0;Ue<C.length;Ue++){if(D.resolveDepthBuffer&&(D.depthBuffer&&(me|=s.DEPTH_BUFFER_BIT),D.stencilBuffer&&D.resolveStencilBuffer&&(me|=s.STENCIL_BUFFER_BIT)),Re){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,Be.__webglColorRenderbuffer[Ue]);const dt=r.get(C[Ue]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,dt,0)}s.blitFramebuffer(0,0,G,le,0,0,G,le,me,s.NEAREST),h===!0&&(Pt.length=0,Y.length=0,Pt.push(s.COLOR_ATTACHMENT0+Ue),D.depthBuffer&&D.resolveDepthBuffer===!1&&(Pt.push(pe),Y.push(pe),s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,Y)),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,Pt))}if(n.bindFramebuffer(s.READ_FRAMEBUFFER,null),n.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),Re)for(let Ue=0;Ue<C.length;Ue++){n.bindFramebuffer(s.FRAMEBUFFER,Be.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+Ue,s.RENDERBUFFER,Be.__webglColorRenderbuffer[Ue]);const dt=r.get(C[Ue]).__webglTexture;n.bindFramebuffer(s.FRAMEBUFFER,Be.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+Ue,s.TEXTURE_2D,dt,0)}n.bindFramebuffer(s.DRAW_FRAMEBUFFER,Be.__webglMultisampledFramebuffer)}else if(D.depthBuffer&&D.resolveDepthBuffer===!1&&h){const C=D.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[C])}}}function ut(D){return Math.min(o.maxSamples,D.samples)}function lt(D){const C=r.get(D);return D.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&C.__useRenderToTexture!==!1}function Ke(D){const C=u.render.frame;g.get(D)!==C&&(g.set(D,C),D.update())}function Tt(D,C){const G=D.colorSpace,le=D.format,me=D.type;return D.isCompressedTexture===!0||D.isVideoTexture===!0||G!==$s&&G!==_r&&(Mt.getTransfer(G)===Nt?(le!==ui||me!==Wi)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",G)),C}function qe(D){return typeof HTMLImageElement<"u"&&D instanceof HTMLImageElement?(m.width=D.naturalWidth||D.width,m.height=D.naturalHeight||D.height):typeof VideoFrame<"u"&&D instanceof VideoFrame?(m.width=D.displayWidth,m.height=D.displayHeight):(m.width=D.width,m.height=D.height),m}this.allocateTextureUnit=$,this.resetTextureUnits=V,this.setTexture2D=ae,this.setTexture2DArray=te,this.setTexture3D=J,this.setTextureCube=k,this.rebindTextures=ze,this.setupRenderTarget=mt,this.updateRenderTargetMipmap=ft,this.updateMultisampleRenderTarget=rn,this.setupDepthRenderbuffer=Ce,this.setupFrameBufferTexture=ye,this.useMultisampledRTT=lt}function PE(s,e){function n(r,o=_r){let c;const u=Mt.getTransfer(o);if(r===Wi)return s.UNSIGNED_BYTE;if(r===Xd)return s.UNSIGNED_SHORT_4_4_4_4;if(r===$d)return s.UNSIGNED_SHORT_5_5_5_1;if(r===U0)return s.UNSIGNED_INT_5_9_9_9_REV;if(r===D0)return s.BYTE;if(r===I0)return s.SHORT;if(r===ka)return s.UNSIGNED_SHORT;if(r===jd)return s.INT;if(r===Yr)return s.UNSIGNED_INT;if(r===Hi)return s.FLOAT;if(r===Ba)return s.HALF_FLOAT;if(r===F0)return s.ALPHA;if(r===O0)return s.RGB;if(r===ui)return s.RGBA;if(r===k0)return s.LUMINANCE;if(r===z0)return s.LUMINANCE_ALPHA;if(r===zs)return s.DEPTH_COMPONENT;if(r===js)return s.DEPTH_STENCIL;if(r===B0)return s.RED;if(r===qd)return s.RED_INTEGER;if(r===H0)return s.RG;if(r===Yd)return s.RG_INTEGER;if(r===Kd)return s.RGBA_INTEGER;if(r===Ml||r===El||r===wl||r===Tl)if(u===Nt)if(c=e.get("WEBGL_compressed_texture_s3tc_srgb"),c!==null){if(r===Ml)return c.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(r===El)return c.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(r===wl)return c.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(r===Tl)return c.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(c=e.get("WEBGL_compressed_texture_s3tc"),c!==null){if(r===Ml)return c.COMPRESSED_RGB_S3TC_DXT1_EXT;if(r===El)return c.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(r===wl)return c.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(r===Tl)return c.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(r===md||r===gd||r===vd||r===_d)if(c=e.get("WEBGL_compressed_texture_pvrtc"),c!==null){if(r===md)return c.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(r===gd)return c.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(r===vd)return c.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(r===_d)return c.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(r===xd||r===yd||r===Sd)if(c=e.get("WEBGL_compressed_texture_etc"),c!==null){if(r===xd||r===yd)return u===Nt?c.COMPRESSED_SRGB8_ETC2:c.COMPRESSED_RGB8_ETC2;if(r===Sd)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:c.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(r===Md||r===Ed||r===wd||r===Td||r===Ad||r===bd||r===Cd||r===Rd||r===Pd||r===Nd||r===Ld||r===Dd||r===Id||r===Ud)if(c=e.get("WEBGL_compressed_texture_astc"),c!==null){if(r===Md)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:c.COMPRESSED_RGBA_ASTC_4x4_KHR;if(r===Ed)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:c.COMPRESSED_RGBA_ASTC_5x4_KHR;if(r===wd)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:c.COMPRESSED_RGBA_ASTC_5x5_KHR;if(r===Td)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:c.COMPRESSED_RGBA_ASTC_6x5_KHR;if(r===Ad)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:c.COMPRESSED_RGBA_ASTC_6x6_KHR;if(r===bd)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:c.COMPRESSED_RGBA_ASTC_8x5_KHR;if(r===Cd)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:c.COMPRESSED_RGBA_ASTC_8x6_KHR;if(r===Rd)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:c.COMPRESSED_RGBA_ASTC_8x8_KHR;if(r===Pd)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:c.COMPRESSED_RGBA_ASTC_10x5_KHR;if(r===Nd)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:c.COMPRESSED_RGBA_ASTC_10x6_KHR;if(r===Ld)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:c.COMPRESSED_RGBA_ASTC_10x8_KHR;if(r===Dd)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:c.COMPRESSED_RGBA_ASTC_10x10_KHR;if(r===Id)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:c.COMPRESSED_RGBA_ASTC_12x10_KHR;if(r===Ud)return u===Nt?c.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:c.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(r===Al||r===Fd||r===Od)if(c=e.get("EXT_texture_compression_bptc"),c!==null){if(r===Al)return u===Nt?c.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:c.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(r===Fd)return c.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(r===Od)return c.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(r===V0||r===kd||r===zd||r===Bd)if(c=e.get("EXT_texture_compression_rgtc"),c!==null){if(r===Al)return c.COMPRESSED_RED_RGTC1_EXT;if(r===kd)return c.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(r===zd)return c.COMPRESSED_RED_GREEN_RGTC2_EXT;if(r===Bd)return c.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return r===Ws?s.UNSIGNED_INT_24_8:s[r]!==void 0?s[r]:null}return{convert:n}}class NE extends Zn{constructor(e=[]){super(),this.isArrayCamera=!0,this.cameras=e}}class Os extends on{constructor(){super(),this.isGroup=!0,this.type="Group"}}const LE={type:"move"};class Qu{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Os,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Os,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new re,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new re),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Os,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new re,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new re),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const n=this._hand;if(n)for(const r of e.hand.values())this._getHandJoint(n,r)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,n,r){let o=null,c=null,u=null;const d=this._targetRay,h=this._grip,m=this._hand;if(e&&n.session.visibilityState!=="visible-blurred"){if(m&&e.hand){u=!0;for(const T of e.hand.values()){const _=n.getJointPose(T,r),v=this._getHandJoint(m,T);_!==null&&(v.matrix.fromArray(_.transform.matrix),v.matrix.decompose(v.position,v.rotation,v.scale),v.matrixWorldNeedsUpdate=!0,v.jointRadius=_.radius),v.visible=_!==null}const g=m.joints["index-finger-tip"],x=m.joints["thumb-tip"],y=g.position.distanceTo(x.position),S=.02,w=.005;m.inputState.pinching&&y>S+w?(m.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!m.inputState.pinching&&y<=S-w&&(m.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else h!==null&&e.gripSpace&&(c=n.getPose(e.gripSpace,r),c!==null&&(h.matrix.fromArray(c.transform.matrix),h.matrix.decompose(h.position,h.rotation,h.scale),h.matrixWorldNeedsUpdate=!0,c.linearVelocity?(h.hasLinearVelocity=!0,h.linearVelocity.copy(c.linearVelocity)):h.hasLinearVelocity=!1,c.angularVelocity?(h.hasAngularVelocity=!0,h.angularVelocity.copy(c.angularVelocity)):h.hasAngularVelocity=!1));d!==null&&(o=n.getPose(e.targetRaySpace,r),o===null&&c!==null&&(o=c),o!==null&&(d.matrix.fromArray(o.transform.matrix),d.matrix.decompose(d.position,d.rotation,d.scale),d.matrixWorldNeedsUpdate=!0,o.linearVelocity?(d.hasLinearVelocity=!0,d.linearVelocity.copy(o.linearVelocity)):d.hasLinearVelocity=!1,o.angularVelocity?(d.hasAngularVelocity=!0,d.angularVelocity.copy(o.angularVelocity)):d.hasAngularVelocity=!1,this.dispatchEvent(LE)))}return d!==null&&(d.visible=o!==null),h!==null&&(h.visible=c!==null),m!==null&&(m.visible=u!==null),this}_getHandJoint(e,n){if(e.joints[n.jointName]===void 0){const r=new Os;r.matrixAutoUpdate=!1,r.visible=!1,e.joints[n.jointName]=r,e.add(r)}return e.joints[n.jointName]}}const DE=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,IE=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class UE{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,n,r){if(this.texture===null){const o=new Mn,c=e.properties.get(o);c.__webglTexture=n.texture,(n.depthNear!=r.depthNear||n.depthFar!=r.depthFar)&&(this.depthNear=n.depthNear,this.depthFar=n.depthFar),this.texture=o}}getMesh(e){if(this.texture!==null&&this.mesh===null){const n=e.cameras[0].viewport,r=new Mr({vertexShader:DE,fragmentShader:IE,uniforms:{depthColor:{value:this.texture},depthWidth:{value:n.z},depthHeight:{value:n.w}}});this.mesh=new gn(new ja(20,20),r)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class FE extends qs{constructor(e,n){super();const r=this;let o=null,c=1,u=null,d="local-floor",h=1,m=null,g=null,x=null,y=null,S=null,w=null;const T=new UE,_=n.getContextAttributes();let v=null,N=null;const L=[],b=[],W=new xt;let O=null;const U=new Zn;U.viewport=new Vt;const z=new Zn;z.viewport=new Vt;const P=[U,z],A=new NE;let B=null,V=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(ne){let he=L[ne];return he===void 0&&(he=new Qu,L[ne]=he),he.getTargetRaySpace()},this.getControllerGrip=function(ne){let he=L[ne];return he===void 0&&(he=new Qu,L[ne]=he),he.getGripSpace()},this.getHand=function(ne){let he=L[ne];return he===void 0&&(he=new Qu,L[ne]=he),he.getHandSpace()};function $(ne){const he=b.indexOf(ne.inputSource);if(he===-1)return;const ye=L[he];ye!==void 0&&(ye.update(ne.inputSource,ne.frame,m||u),ye.dispatchEvent({type:ne.type,data:ne.inputSource}))}function se(){o.removeEventListener("select",$),o.removeEventListener("selectstart",$),o.removeEventListener("selectend",$),o.removeEventListener("squeeze",$),o.removeEventListener("squeezestart",$),o.removeEventListener("squeezeend",$),o.removeEventListener("end",se),o.removeEventListener("inputsourceschange",ae);for(let ne=0;ne<L.length;ne++){const he=b[ne];he!==null&&(b[ne]=null,L[ne].disconnect(he))}B=null,V=null,T.reset(),e.setRenderTarget(v),S=null,y=null,x=null,o=null,N=null,Te.stop(),r.isPresenting=!1,e.setPixelRatio(O),e.setSize(W.width,W.height,!1),r.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(ne){c=ne,r.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(ne){d=ne,r.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return m||u},this.setReferenceSpace=function(ne){m=ne},this.getBaseLayer=function(){return y!==null?y:S},this.getBinding=function(){return x},this.getFrame=function(){return w},this.getSession=function(){return o},this.setSession=async function(ne){if(o=ne,o!==null){if(v=e.getRenderTarget(),o.addEventListener("select",$),o.addEventListener("selectstart",$),o.addEventListener("selectend",$),o.addEventListener("squeeze",$),o.addEventListener("squeezestart",$),o.addEventListener("squeezeend",$),o.addEventListener("end",se),o.addEventListener("inputsourceschange",ae),_.xrCompatible!==!0&&await n.makeXRCompatible(),O=e.getPixelRatio(),e.getSize(W),o.renderState.layers===void 0){const he={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:c};S=new XRWebGLLayer(o,n,he),o.updateRenderState({baseLayer:S}),e.setPixelRatio(1),e.setSize(S.framebufferWidth,S.framebufferHeight,!1),N=new Kr(S.framebufferWidth,S.framebufferHeight,{format:ui,type:Wi,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil})}else{let he=null,ye=null,ve=null;_.depth&&(ve=_.stencil?n.DEPTH24_STENCIL8:n.DEPTH_COMPONENT24,he=_.stencil?js:zs,ye=_.stencil?Ws:Yr);const be={colorFormat:n.RGBA8,depthFormat:ve,scaleFactor:c};x=new XRWebGLBinding(o,n),y=x.createProjectionLayer(be),o.updateRenderState({layers:[y]}),e.setPixelRatio(1),e.setSize(y.textureWidth,y.textureHeight,!1),N=new Kr(y.textureWidth,y.textureHeight,{format:ui,type:Wi,depthTexture:new rg(y.textureWidth,y.textureHeight,ye,void 0,void 0,void 0,void 0,void 0,void 0,he),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:y.ignoreDepthValues===!1})}N.isXRRenderTarget=!0,this.setFoveation(h),m=null,u=await o.requestReferenceSpace(d),Te.setContext(o),Te.start(),r.isPresenting=!0,r.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(o!==null)return o.environmentBlendMode},this.getDepthTexture=function(){return T.getDepthTexture()};function ae(ne){for(let he=0;he<ne.removed.length;he++){const ye=ne.removed[he],ve=b.indexOf(ye);ve>=0&&(b[ve]=null,L[ve].disconnect(ye))}for(let he=0;he<ne.added.length;he++){const ye=ne.added[he];let ve=b.indexOf(ye);if(ve===-1){for(let Ce=0;Ce<L.length;Ce++)if(Ce>=b.length){b.push(ye),ve=Ce;break}else if(b[Ce]===null){b[Ce]=ye,ve=Ce;break}if(ve===-1)break}const be=L[ve];be&&be.connect(ye)}}const te=new re,J=new re;function k(ne,he,ye){te.setFromMatrixPosition(he.matrixWorld),J.setFromMatrixPosition(ye.matrixWorld);const ve=te.distanceTo(J),be=he.projectionMatrix.elements,Ce=ye.projectionMatrix.elements,ze=be[14]/(be[10]-1),mt=be[14]/(be[10]+1),ft=(be[9]+1)/be[5],Pt=(be[9]-1)/be[5],Y=(be[8]-1)/be[0],rn=(Ce[8]+1)/Ce[0],ut=ze*Y,lt=ze*rn,Ke=ve/(-Y+rn),Tt=Ke*-Y;if(he.matrixWorld.decompose(ne.position,ne.quaternion,ne.scale),ne.translateX(Tt),ne.translateZ(Ke),ne.matrixWorld.compose(ne.position,ne.quaternion,ne.scale),ne.matrixWorldInverse.copy(ne.matrixWorld).invert(),be[10]===-1)ne.projectionMatrix.copy(he.projectionMatrix),ne.projectionMatrixInverse.copy(he.projectionMatrixInverse);else{const qe=ze+Ke,D=mt+Ke,C=ut-Tt,G=lt+(ve-Tt),le=ft*mt/D*qe,me=Pt*mt/D*qe;ne.projectionMatrix.makePerspective(C,G,le,me,qe,D),ne.projectionMatrixInverse.copy(ne.projectionMatrix).invert()}}function j(ne,he){he===null?ne.matrixWorld.copy(ne.matrix):ne.matrixWorld.multiplyMatrices(he.matrixWorld,ne.matrix),ne.matrixWorldInverse.copy(ne.matrixWorld).invert()}this.updateCamera=function(ne){if(o===null)return;let he=ne.near,ye=ne.far;T.texture!==null&&(T.depthNear>0&&(he=T.depthNear),T.depthFar>0&&(ye=T.depthFar)),A.near=z.near=U.near=he,A.far=z.far=U.far=ye,(B!==A.near||V!==A.far)&&(o.updateRenderState({depthNear:A.near,depthFar:A.far}),B=A.near,V=A.far),U.layers.mask=ne.layers.mask|2,z.layers.mask=ne.layers.mask|4,A.layers.mask=U.layers.mask|z.layers.mask;const ve=ne.parent,be=A.cameras;j(A,ve);for(let Ce=0;Ce<be.length;Ce++)j(be[Ce],ve);be.length===2?k(A,U,z):A.projectionMatrix.copy(U.projectionMatrix),Q(ne,A,ve)};function Q(ne,he,ye){ye===null?ne.matrix.copy(he.matrixWorld):(ne.matrix.copy(ye.matrixWorld),ne.matrix.invert(),ne.matrix.multiply(he.matrixWorld)),ne.matrix.decompose(ne.position,ne.quaternion,ne.scale),ne.updateMatrixWorld(!0),ne.projectionMatrix.copy(he.projectionMatrix),ne.projectionMatrixInverse.copy(he.projectionMatrixInverse),ne.isPerspectiveCamera&&(ne.fov=Hd*2*Math.atan(1/ne.projectionMatrix.elements[5]),ne.zoom=1)}this.getCamera=function(){return A},this.getFoveation=function(){if(!(y===null&&S===null))return h},this.setFoveation=function(ne){h=ne,y!==null&&(y.fixedFoveation=ne),S!==null&&S.fixedFoveation!==void 0&&(S.fixedFoveation=ne)},this.hasDepthSensing=function(){return T.texture!==null},this.getDepthSensingMesh=function(){return T.getMesh(A)};let I=null;function ie(ne,he){if(g=he.getViewerPose(m||u),w=he,g!==null){const ye=g.views;S!==null&&(e.setRenderTargetFramebuffer(N,S.framebuffer),e.setRenderTarget(N));let ve=!1;ye.length!==A.cameras.length&&(A.cameras.length=0,ve=!0);for(let Ce=0;Ce<ye.length;Ce++){const ze=ye[Ce];let mt=null;if(S!==null)mt=S.getViewport(ze);else{const Pt=x.getViewSubImage(y,ze);mt=Pt.viewport,Ce===0&&(e.setRenderTargetTextures(N,Pt.colorTexture,y.ignoreDepthValues?void 0:Pt.depthStencilTexture),e.setRenderTarget(N))}let ft=P[Ce];ft===void 0&&(ft=new Zn,ft.layers.enable(Ce),ft.viewport=new Vt,P[Ce]=ft),ft.matrix.fromArray(ze.transform.matrix),ft.matrix.decompose(ft.position,ft.quaternion,ft.scale),ft.projectionMatrix.fromArray(ze.projectionMatrix),ft.projectionMatrixInverse.copy(ft.projectionMatrix).invert(),ft.viewport.set(mt.x,mt.y,mt.width,mt.height),Ce===0&&(A.matrix.copy(ft.matrix),A.matrix.decompose(A.position,A.quaternion,A.scale)),ve===!0&&A.cameras.push(ft)}const be=o.enabledFeatures;if(be&&be.includes("depth-sensing")){const Ce=x.getDepthInformation(ye[0]);Ce&&Ce.isValid&&Ce.texture&&T.init(e,Ce,o.renderState)}}for(let ye=0;ye<L.length;ye++){const ve=b[ye],be=L[ye];ve!==null&&be!==void 0&&be.update(ve,he,m||u)}I&&I(ne,he),he.detectedPlanes&&r.dispatchEvent({type:"planesdetected",data:he}),w=null}const Te=new ng;Te.setAnimationLoop(ie),this.setAnimationLoop=function(ne){I=ne},this.dispose=function(){}}}const Gr=new Si,OE=new Bt;function kE(s,e){function n(_,v){_.matrixAutoUpdate===!0&&_.updateMatrix(),v.value.copy(_.matrix)}function r(_,v){v.color.getRGB(_.fogColor.value,J0(s)),v.isFog?(_.fogNear.value=v.near,_.fogFar.value=v.far):v.isFogExp2&&(_.fogDensity.value=v.density)}function o(_,v,N,L,b){v.isMeshBasicMaterial||v.isMeshLambertMaterial?c(_,v):v.isMeshToonMaterial?(c(_,v),x(_,v)):v.isMeshPhongMaterial?(c(_,v),g(_,v)):v.isMeshStandardMaterial?(c(_,v),y(_,v),v.isMeshPhysicalMaterial&&S(_,v,b)):v.isMeshMatcapMaterial?(c(_,v),w(_,v)):v.isMeshDepthMaterial?c(_,v):v.isMeshDistanceMaterial?(c(_,v),T(_,v)):v.isMeshNormalMaterial?c(_,v):v.isLineBasicMaterial?(u(_,v),v.isLineDashedMaterial&&d(_,v)):v.isPointsMaterial?h(_,v,N,L):v.isSpriteMaterial?m(_,v):v.isShadowMaterial?(_.color.value.copy(v.color),_.opacity.value=v.opacity):v.isShaderMaterial&&(v.uniformsNeedUpdate=!1)}function c(_,v){_.opacity.value=v.opacity,v.color&&_.diffuse.value.copy(v.color),v.emissive&&_.emissive.value.copy(v.emissive).multiplyScalar(v.emissiveIntensity),v.map&&(_.map.value=v.map,n(v.map,_.mapTransform)),v.alphaMap&&(_.alphaMap.value=v.alphaMap,n(v.alphaMap,_.alphaMapTransform)),v.bumpMap&&(_.bumpMap.value=v.bumpMap,n(v.bumpMap,_.bumpMapTransform),_.bumpScale.value=v.bumpScale,v.side===Dn&&(_.bumpScale.value*=-1)),v.normalMap&&(_.normalMap.value=v.normalMap,n(v.normalMap,_.normalMapTransform),_.normalScale.value.copy(v.normalScale),v.side===Dn&&_.normalScale.value.negate()),v.displacementMap&&(_.displacementMap.value=v.displacementMap,n(v.displacementMap,_.displacementMapTransform),_.displacementScale.value=v.displacementScale,_.displacementBias.value=v.displacementBias),v.emissiveMap&&(_.emissiveMap.value=v.emissiveMap,n(v.emissiveMap,_.emissiveMapTransform)),v.specularMap&&(_.specularMap.value=v.specularMap,n(v.specularMap,_.specularMapTransform)),v.alphaTest>0&&(_.alphaTest.value=v.alphaTest);const N=e.get(v),L=N.envMap,b=N.envMapRotation;L&&(_.envMap.value=L,Gr.copy(b),Gr.x*=-1,Gr.y*=-1,Gr.z*=-1,L.isCubeTexture&&L.isRenderTargetTexture===!1&&(Gr.y*=-1,Gr.z*=-1),_.envMapRotation.value.setFromMatrix4(OE.makeRotationFromEuler(Gr)),_.flipEnvMap.value=L.isCubeTexture&&L.isRenderTargetTexture===!1?-1:1,_.reflectivity.value=v.reflectivity,_.ior.value=v.ior,_.refractionRatio.value=v.refractionRatio),v.lightMap&&(_.lightMap.value=v.lightMap,_.lightMapIntensity.value=v.lightMapIntensity,n(v.lightMap,_.lightMapTransform)),v.aoMap&&(_.aoMap.value=v.aoMap,_.aoMapIntensity.value=v.aoMapIntensity,n(v.aoMap,_.aoMapTransform))}function u(_,v){_.diffuse.value.copy(v.color),_.opacity.value=v.opacity,v.map&&(_.map.value=v.map,n(v.map,_.mapTransform))}function d(_,v){_.dashSize.value=v.dashSize,_.totalSize.value=v.dashSize+v.gapSize,_.scale.value=v.scale}function h(_,v,N,L){_.diffuse.value.copy(v.color),_.opacity.value=v.opacity,_.size.value=v.size*N,_.scale.value=L*.5,v.map&&(_.map.value=v.map,n(v.map,_.uvTransform)),v.alphaMap&&(_.alphaMap.value=v.alphaMap,n(v.alphaMap,_.alphaMapTransform)),v.alphaTest>0&&(_.alphaTest.value=v.alphaTest)}function m(_,v){_.diffuse.value.copy(v.color),_.opacity.value=v.opacity,_.rotation.value=v.rotation,v.map&&(_.map.value=v.map,n(v.map,_.mapTransform)),v.alphaMap&&(_.alphaMap.value=v.alphaMap,n(v.alphaMap,_.alphaMapTransform)),v.alphaTest>0&&(_.alphaTest.value=v.alphaTest)}function g(_,v){_.specular.value.copy(v.specular),_.shininess.value=Math.max(v.shininess,1e-4)}function x(_,v){v.gradientMap&&(_.gradientMap.value=v.gradientMap)}function y(_,v){_.metalness.value=v.metalness,v.metalnessMap&&(_.metalnessMap.value=v.metalnessMap,n(v.metalnessMap,_.metalnessMapTransform)),_.roughness.value=v.roughness,v.roughnessMap&&(_.roughnessMap.value=v.roughnessMap,n(v.roughnessMap,_.roughnessMapTransform)),v.envMap&&(_.envMapIntensity.value=v.envMapIntensity)}function S(_,v,N){_.ior.value=v.ior,v.sheen>0&&(_.sheenColor.value.copy(v.sheenColor).multiplyScalar(v.sheen),_.sheenRoughness.value=v.sheenRoughness,v.sheenColorMap&&(_.sheenColorMap.value=v.sheenColorMap,n(v.sheenColorMap,_.sheenColorMapTransform)),v.sheenRoughnessMap&&(_.sheenRoughnessMap.value=v.sheenRoughnessMap,n(v.sheenRoughnessMap,_.sheenRoughnessMapTransform))),v.clearcoat>0&&(_.clearcoat.value=v.clearcoat,_.clearcoatRoughness.value=v.clearcoatRoughness,v.clearcoatMap&&(_.clearcoatMap.value=v.clearcoatMap,n(v.clearcoatMap,_.clearcoatMapTransform)),v.clearcoatRoughnessMap&&(_.clearcoatRoughnessMap.value=v.clearcoatRoughnessMap,n(v.clearcoatRoughnessMap,_.clearcoatRoughnessMapTransform)),v.clearcoatNormalMap&&(_.clearcoatNormalMap.value=v.clearcoatNormalMap,n(v.clearcoatNormalMap,_.clearcoatNormalMapTransform),_.clearcoatNormalScale.value.copy(v.clearcoatNormalScale),v.side===Dn&&_.clearcoatNormalScale.value.negate())),v.dispersion>0&&(_.dispersion.value=v.dispersion),v.iridescence>0&&(_.iridescence.value=v.iridescence,_.iridescenceIOR.value=v.iridescenceIOR,_.iridescenceThicknessMinimum.value=v.iridescenceThicknessRange[0],_.iridescenceThicknessMaximum.value=v.iridescenceThicknessRange[1],v.iridescenceMap&&(_.iridescenceMap.value=v.iridescenceMap,n(v.iridescenceMap,_.iridescenceMapTransform)),v.iridescenceThicknessMap&&(_.iridescenceThicknessMap.value=v.iridescenceThicknessMap,n(v.iridescenceThicknessMap,_.iridescenceThicknessMapTransform))),v.transmission>0&&(_.transmission.value=v.transmission,_.transmissionSamplerMap.value=N.texture,_.transmissionSamplerSize.value.set(N.width,N.height),v.transmissionMap&&(_.transmissionMap.value=v.transmissionMap,n(v.transmissionMap,_.transmissionMapTransform)),_.thickness.value=v.thickness,v.thicknessMap&&(_.thicknessMap.value=v.thicknessMap,n(v.thicknessMap,_.thicknessMapTransform)),_.attenuationDistance.value=v.attenuationDistance,_.attenuationColor.value.copy(v.attenuationColor)),v.anisotropy>0&&(_.anisotropyVector.value.set(v.anisotropy*Math.cos(v.anisotropyRotation),v.anisotropy*Math.sin(v.anisotropyRotation)),v.anisotropyMap&&(_.anisotropyMap.value=v.anisotropyMap,n(v.anisotropyMap,_.anisotropyMapTransform))),_.specularIntensity.value=v.specularIntensity,_.specularColor.value.copy(v.specularColor),v.specularColorMap&&(_.specularColorMap.value=v.specularColorMap,n(v.specularColorMap,_.specularColorMapTransform)),v.specularIntensityMap&&(_.specularIntensityMap.value=v.specularIntensityMap,n(v.specularIntensityMap,_.specularIntensityMapTransform))}function w(_,v){v.matcap&&(_.matcap.value=v.matcap)}function T(_,v){const N=e.get(v).light;_.referencePosition.value.setFromMatrixPosition(N.matrixWorld),_.nearDistance.value=N.shadow.camera.near,_.farDistance.value=N.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:o}}function zE(s,e,n,r){let o={},c={},u=[];const d=s.getParameter(s.MAX_UNIFORM_BUFFER_BINDINGS);function h(N,L){const b=L.program;r.uniformBlockBinding(N,b)}function m(N,L){let b=o[N.id];b===void 0&&(w(N),b=g(N),o[N.id]=b,N.addEventListener("dispose",_));const W=L.program;r.updateUBOMapping(N,W);const O=e.render.frame;c[N.id]!==O&&(y(N),c[N.id]=O)}function g(N){const L=x();N.__bindingPointIndex=L;const b=s.createBuffer(),W=N.__size,O=N.usage;return s.bindBuffer(s.UNIFORM_BUFFER,b),s.bufferData(s.UNIFORM_BUFFER,W,O),s.bindBuffer(s.UNIFORM_BUFFER,null),s.bindBufferBase(s.UNIFORM_BUFFER,L,b),b}function x(){for(let N=0;N<d;N++)if(u.indexOf(N)===-1)return u.push(N),N;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function y(N){const L=o[N.id],b=N.uniforms,W=N.__cache;s.bindBuffer(s.UNIFORM_BUFFER,L);for(let O=0,U=b.length;O<U;O++){const z=Array.isArray(b[O])?b[O]:[b[O]];for(let P=0,A=z.length;P<A;P++){const B=z[P];if(S(B,O,P,W)===!0){const V=B.__offset,$=Array.isArray(B.value)?B.value:[B.value];let se=0;for(let ae=0;ae<$.length;ae++){const te=$[ae],J=T(te);typeof te=="number"||typeof te=="boolean"?(B.__data[0]=te,s.bufferSubData(s.UNIFORM_BUFFER,V+se,B.__data)):te.isMatrix3?(B.__data[0]=te.elements[0],B.__data[1]=te.elements[1],B.__data[2]=te.elements[2],B.__data[3]=0,B.__data[4]=te.elements[3],B.__data[5]=te.elements[4],B.__data[6]=te.elements[5],B.__data[7]=0,B.__data[8]=te.elements[6],B.__data[9]=te.elements[7],B.__data[10]=te.elements[8],B.__data[11]=0):(te.toArray(B.__data,se),se+=J.storage/Float32Array.BYTES_PER_ELEMENT)}s.bufferSubData(s.UNIFORM_BUFFER,V,B.__data)}}}s.bindBuffer(s.UNIFORM_BUFFER,null)}function S(N,L,b,W){const O=N.value,U=L+"_"+b;if(W[U]===void 0)return typeof O=="number"||typeof O=="boolean"?W[U]=O:W[U]=O.clone(),!0;{const z=W[U];if(typeof O=="number"||typeof O=="boolean"){if(z!==O)return W[U]=O,!0}else if(z.equals(O)===!1)return z.copy(O),!0}return!1}function w(N){const L=N.uniforms;let b=0;const W=16;for(let U=0,z=L.length;U<z;U++){const P=Array.isArray(L[U])?L[U]:[L[U]];for(let A=0,B=P.length;A<B;A++){const V=P[A],$=Array.isArray(V.value)?V.value:[V.value];for(let se=0,ae=$.length;se<ae;se++){const te=$[se],J=T(te),k=b%W,j=k%J.boundary,Q=k+j;b+=j,Q!==0&&W-Q<J.storage&&(b+=W-Q),V.__data=new Float32Array(J.storage/Float32Array.BYTES_PER_ELEMENT),V.__offset=b,b+=J.storage}}}const O=b%W;return O>0&&(b+=W-O),N.__size=b,N.__cache={},this}function T(N){const L={boundary:0,storage:0};return typeof N=="number"||typeof N=="boolean"?(L.boundary=4,L.storage=4):N.isVector2?(L.boundary=8,L.storage=8):N.isVector3||N.isColor?(L.boundary=16,L.storage=12):N.isVector4?(L.boundary=16,L.storage=16):N.isMatrix3?(L.boundary=48,L.storage=48):N.isMatrix4?(L.boundary=64,L.storage=64):N.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",N),L}function _(N){const L=N.target;L.removeEventListener("dispose",_);const b=u.indexOf(L.__bindingPointIndex);u.splice(b,1),s.deleteBuffer(o[L.id]),delete o[L.id],delete c[L.id]}function v(){for(const N in o)s.deleteBuffer(o[N]);u=[],o={},c={}}return{bind:h,update:m,dispose:v}}class BE{constructor(e={}){const{canvas:n=Cx(),context:r=null,depth:o=!0,stencil:c=!1,alpha:u=!1,antialias:d=!1,premultipliedAlpha:h=!0,preserveDrawingBuffer:m=!1,powerPreference:g="default",failIfMajorPerformanceCaveat:x=!1,reverseDepthBuffer:y=!1}=e;this.isWebGLRenderer=!0;let S;if(r!==null){if(typeof WebGLRenderingContext<"u"&&r instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");S=r.getContextAttributes().alpha}else S=u;const w=new Uint32Array(4),T=new Int32Array(4);let _=null,v=null;const N=[],L=[];this.domElement=n,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Kn,this.toneMapping=yr,this.toneMappingExposure=1;const b=this;let W=!1,O=0,U=0,z=null,P=-1,A=null;const B=new Vt,V=new Vt;let $=null;const se=new _t(0);let ae=0,te=n.width,J=n.height,k=1,j=null,Q=null;const I=new Vt(0,0,te,J),ie=new Vt(0,0,te,J);let Te=!1;const ne=new Zd;let he=!1,ye=!1;const ve=new Bt,be=new Bt,Ce=new re,ze=new Vt,mt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let ft=!1;function Pt(){return z===null?k:1}let Y=r;function rn(R,K){return n.getContext(R,K)}try{const R={alpha:!0,depth:o,stencil:c,antialias:d,premultipliedAlpha:h,preserveDrawingBuffer:m,powerPreference:g,failIfMajorPerformanceCaveat:x};if("setAttribute"in n&&n.setAttribute("data-engine",`three.js r${Wd}`),n.addEventListener("webglcontextlost",ge,!1),n.addEventListener("webglcontextrestored",De,!1),n.addEventListener("webglcontextcreationerror",Le,!1),Y===null){const K="webgl2";if(Y=rn(K,R),Y===null)throw rn(K)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(R){throw console.error("THREE.WebGLRenderer: "+R.message),R}let ut,lt,Ke,Tt,qe,D,C,G,le,me,pe,Be,Re,Ue,dt,Me,Oe,Je,et,ke,ht,rt,bt,q;function Pe(){ut=new jM(Y),ut.init(),rt=new PE(Y,ut),lt=new zM(Y,ut,e,rt),Ke=new bE(Y,ut),lt.reverseDepthBuffer&&y&&Ke.buffers.depth.setReversed(!0),Tt=new qM(Y),qe=new fE,D=new RE(Y,ut,Ke,qe,lt,rt,Tt),C=new HM(b),G=new WM(b),le=new ty(Y),bt=new OM(Y,le),me=new XM(Y,le,Tt,bt),pe=new KM(Y,me,le,Tt),et=new YM(Y,lt,D),Me=new BM(qe),Be=new dE(b,C,G,ut,lt,bt,Me),Re=new kE(b,qe),Ue=new pE,dt=new yE(ut),Je=new FM(b,C,G,Ke,pe,S,h),Oe=new TE(b,pe,lt),q=new zE(Y,Tt,lt,Ke),ke=new kM(Y,ut,Tt),ht=new $M(Y,ut,Tt),Tt.programs=Be.programs,b.capabilities=lt,b.extensions=ut,b.properties=qe,b.renderLists=Ue,b.shadowMap=Oe,b.state=Ke,b.info=Tt}Pe();const fe=new FE(b,Y);this.xr=fe,this.getContext=function(){return Y},this.getContextAttributes=function(){return Y.getContextAttributes()},this.forceContextLoss=function(){const R=ut.get("WEBGL_lose_context");R&&R.loseContext()},this.forceContextRestore=function(){const R=ut.get("WEBGL_lose_context");R&&R.restoreContext()},this.getPixelRatio=function(){return k},this.setPixelRatio=function(R){R!==void 0&&(k=R,this.setSize(te,J,!1))},this.getSize=function(R){return R.set(te,J)},this.setSize=function(R,K,ue=!0){if(fe.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}te=R,J=K,n.width=Math.floor(R*k),n.height=Math.floor(K*k),ue===!0&&(n.style.width=R+"px",n.style.height=K+"px"),this.setViewport(0,0,R,K)},this.getDrawingBufferSize=function(R){return R.set(te*k,J*k).floor()},this.setDrawingBufferSize=function(R,K,ue){te=R,J=K,k=ue,n.width=Math.floor(R*ue),n.height=Math.floor(K*ue),this.setViewport(0,0,R,K)},this.getCurrentViewport=function(R){return R.copy(B)},this.getViewport=function(R){return R.copy(I)},this.setViewport=function(R,K,ue,de){R.isVector4?I.set(R.x,R.y,R.z,R.w):I.set(R,K,ue,de),Ke.viewport(B.copy(I).multiplyScalar(k).round())},this.getScissor=function(R){return R.copy(ie)},this.setScissor=function(R,K,ue,de){R.isVector4?ie.set(R.x,R.y,R.z,R.w):ie.set(R,K,ue,de),Ke.scissor(V.copy(ie).multiplyScalar(k).round())},this.getScissorTest=function(){return Te},this.setScissorTest=function(R){Ke.setScissorTest(Te=R)},this.setOpaqueSort=function(R){j=R},this.setTransparentSort=function(R){Q=R},this.getClearColor=function(R){return R.copy(Je.getClearColor())},this.setClearColor=function(){Je.setClearColor.apply(Je,arguments)},this.getClearAlpha=function(){return Je.getClearAlpha()},this.setClearAlpha=function(){Je.setClearAlpha.apply(Je,arguments)},this.clear=function(R=!0,K=!0,ue=!0){let de=0;if(R){let Z=!1;if(z!==null){const Ae=z.texture.format;Z=Ae===Kd||Ae===Yd||Ae===qd}if(Z){const Ae=z.texture.type,Ee=Ae===Wi||Ae===Yr||Ae===ka||Ae===Ws||Ae===Xd||Ae===$d,je=Je.getClearColor(),Ge=Je.getClearAlpha(),tt=je.r,it=je.g,Xe=je.b;Ee?(w[0]=tt,w[1]=it,w[2]=Xe,w[3]=Ge,Y.clearBufferuiv(Y.COLOR,0,w)):(T[0]=tt,T[1]=it,T[2]=Xe,T[3]=Ge,Y.clearBufferiv(Y.COLOR,0,T))}else de|=Y.COLOR_BUFFER_BIT}K&&(de|=Y.DEPTH_BUFFER_BIT),ue&&(de|=Y.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),Y.clear(de)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){n.removeEventListener("webglcontextlost",ge,!1),n.removeEventListener("webglcontextrestored",De,!1),n.removeEventListener("webglcontextcreationerror",Le,!1),Ue.dispose(),dt.dispose(),qe.dispose(),C.dispose(),G.dispose(),pe.dispose(),bt.dispose(),q.dispose(),Be.dispose(),fe.dispose(),fe.removeEventListener("sessionstart",Qr),fe.removeEventListener("sessionend",ji),Mi.stop()};function ge(R){R.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),W=!0}function De(){console.log("THREE.WebGLRenderer: Context Restored."),W=!1;const R=Tt.autoReset,K=Oe.enabled,ue=Oe.autoUpdate,de=Oe.needsUpdate,Z=Oe.type;Pe(),Tt.autoReset=R,Oe.enabled=K,Oe.autoUpdate=ue,Oe.needsUpdate=de,Oe.type=Z}function Le(R){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",R.statusMessage)}function st(R){const K=R.target;K.removeEventListener("dispose",st),It(K)}function It(R){$t(R),qe.remove(R)}function $t(R){const K=qe.get(R).programs;K!==void 0&&(K.forEach(function(ue){Be.releaseProgram(ue)}),R.isShaderMaterial&&Be.releaseShaderCache(R))}this.renderBufferDirect=function(R,K,ue,de,Z,Ae){K===null&&(K=mt);const Ee=Z.isMesh&&Z.matrixWorld.determinant()<0,je=qa(R,K,ue,de,Z);Ke.setMaterial(de,Ee);let Ge=ue.index,tt=1;if(de.wireframe===!0){if(Ge=me.getWireframeAttribute(ue),Ge===void 0)return;tt=2}const it=ue.drawRange,Xe=ue.attributes.position;let vt=it.start*tt,At=(it.start+it.count)*tt;Ae!==null&&(vt=Math.max(vt,Ae.start*tt),At=Math.min(At,(Ae.start+Ae.count)*tt)),Ge!==null?(vt=Math.max(vt,0),At=Math.min(At,Ge.count)):Xe!=null&&(vt=Math.max(vt,0),At=Math.min(At,Xe.count));const gt=At-vt;if(gt<0||gt===1/0)return;bt.setup(Z,de,je,ue,Ge);let ln,at=ke;if(Ge!==null&&(ln=le.get(Ge),at=ht,at.setIndex(ln)),Z.isMesh)de.wireframe===!0?(Ke.setLineWidth(de.wireframeLinewidth*Pt()),at.setMode(Y.LINES)):at.setMode(Y.TRIANGLES);else if(Z.isLine){let Ye=de.linewidth;Ye===void 0&&(Ye=1),Ke.setLineWidth(Ye*Pt()),Z.isLineSegments?at.setMode(Y.LINES):Z.isLineLoop?at.setMode(Y.LINE_LOOP):at.setMode(Y.LINE_STRIP)}else Z.isPoints?at.setMode(Y.POINTS):Z.isSprite&&at.setMode(Y.TRIANGLES);if(Z.isBatchedMesh)if(Z._multiDrawInstances!==null)at.renderMultiDrawInstances(Z._multiDrawStarts,Z._multiDrawCounts,Z._multiDrawCount,Z._multiDrawInstances);else if(ut.get("WEBGL_multi_draw"))at.renderMultiDraw(Z._multiDrawStarts,Z._multiDrawCounts,Z._multiDrawCount);else{const Ye=Z._multiDrawStarts,Qn=Z._multiDrawCounts,Et=Z._multiDrawCount,cn=Ge?le.get(Ge).bytesPerElement:1,Jn=qe.get(de).currentProgram.getUniforms();for(let qt=0;qt<Et;qt++)Jn.setValue(Y,"_gl_DrawID",qt),at.render(Ye[qt]/cn,Qn[qt])}else if(Z.isInstancedMesh)at.renderInstances(vt,gt,Z.count);else if(ue.isInstancedBufferGeometry){const Ye=ue._maxInstanceCount!==void 0?ue._maxInstanceCount:1/0,Qn=Math.min(ue.instanceCount,Ye);at.renderInstances(vt,gt,Qn)}else at.render(vt,gt)};function yt(R,K,ue){R.transparent===!0&&R.side===zi&&R.forceSinglePass===!1?(R.side=Dn,R.needsUpdate=!0,Jr(R,K,ue),R.side=Sr,R.needsUpdate=!0,Jr(R,K,ue),R.side=zi):Jr(R,K,ue)}this.compile=function(R,K,ue=null){ue===null&&(ue=R),v=dt.get(ue),v.init(K),L.push(v),ue.traverseVisible(function(Z){Z.isLight&&Z.layers.test(K.layers)&&(v.pushLight(Z),Z.castShadow&&v.pushShadow(Z))}),R!==ue&&R.traverseVisible(function(Z){Z.isLight&&Z.layers.test(K.layers)&&(v.pushLight(Z),Z.castShadow&&v.pushShadow(Z))}),v.setupLights();const de=new Set;return R.traverse(function(Z){if(!(Z.isMesh||Z.isPoints||Z.isLine||Z.isSprite))return;const Ae=Z.material;if(Ae)if(Array.isArray(Ae))for(let Ee=0;Ee<Ae.length;Ee++){const je=Ae[Ee];yt(je,ue,Z),de.add(je)}else yt(Ae,ue,Z),de.add(Ae)}),L.pop(),v=null,de},this.compileAsync=function(R,K,ue=null){const de=this.compile(R,K,ue);return new Promise(Z=>{function Ae(){if(de.forEach(function(Ee){qe.get(Ee).currentProgram.isReady()&&de.delete(Ee)}),de.size===0){Z(R);return}setTimeout(Ae,10)}ut.get("KHR_parallel_shader_compile")!==null?Ae():setTimeout(Ae,10)})};let En=null;function vn(R){En&&En(R)}function Qr(){Mi.stop()}function ji(){Mi.start()}const Mi=new ng;Mi.setAnimationLoop(vn),typeof self<"u"&&Mi.setContext(self),this.setAnimationLoop=function(R){En=R,fe.setAnimationLoop(R),R===null?Mi.stop():Mi.start()},fe.addEventListener("sessionstart",Qr),fe.addEventListener("sessionend",ji),this.render=function(R,K){if(K!==void 0&&K.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(W===!0)return;if(R.matrixWorldAutoUpdate===!0&&R.updateMatrixWorld(),K.parent===null&&K.matrixWorldAutoUpdate===!0&&K.updateMatrixWorld(),fe.enabled===!0&&fe.isPresenting===!0&&(fe.cameraAutoUpdate===!0&&fe.updateCamera(K),K=fe.getCamera()),R.isScene===!0&&R.onBeforeRender(b,R,K,z),v=dt.get(R,L.length),v.init(K),L.push(v),be.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse),ne.setFromProjectionMatrix(be),ye=this.localClippingEnabled,he=Me.init(this.clippingPlanes,ye),_=Ue.get(R,N.length),_.init(),N.push(_),fe.enabled===!0&&fe.isPresenting===!0){const Ae=b.xr.getDepthSensingMesh();Ae!==null&&Ei(Ae,K,-1/0,b.sortObjects)}Ei(R,K,0,b.sortObjects),_.finish(),b.sortObjects===!0&&_.sort(j,Q),ft=fe.enabled===!1||fe.isPresenting===!1||fe.hasDepthSensing()===!1,ft&&Je.addToRenderList(_,R),this.info.render.frame++,he===!0&&Me.beginShadows();const ue=v.state.shadowsArray;Oe.render(ue,R,K),he===!0&&Me.endShadows(),this.info.autoReset===!0&&this.info.reset();const de=_.opaque,Z=_.transmissive;if(v.setupLights(),K.isArrayCamera){const Ae=K.cameras;if(Z.length>0)for(let Ee=0,je=Ae.length;Ee<je;Ee++){const Ge=Ae[Ee];wr(de,Z,R,Ge)}ft&&Je.render(R);for(let Ee=0,je=Ae.length;Ee<je;Ee++){const Ge=Ae[Ee];Er(_,R,Ge,Ge.viewport)}}else Z.length>0&&wr(de,Z,R,K),ft&&Je.render(R),Er(_,R,K);z!==null&&(D.updateMultisampleRenderTarget(z),D.updateRenderTargetMipmap(z)),R.isScene===!0&&R.onAfterRender(b,R,K),bt.resetDefaultState(),P=-1,A=null,L.pop(),L.length>0?(v=L[L.length-1],he===!0&&Me.setGlobalState(b.clippingPlanes,v.state.camera)):v=null,N.pop(),N.length>0?_=N[N.length-1]:_=null};function Ei(R,K,ue,de){if(R.visible===!1)return;if(R.layers.test(K.layers)){if(R.isGroup)ue=R.renderOrder;else if(R.isLOD)R.autoUpdate===!0&&R.update(K);else if(R.isLight)v.pushLight(R),R.castShadow&&v.pushShadow(R);else if(R.isSprite){if(!R.frustumCulled||ne.intersectsSprite(R)){de&&ze.setFromMatrixPosition(R.matrixWorld).applyMatrix4(be);const Ee=pe.update(R),je=R.material;je.visible&&_.push(R,Ee,je,ue,ze.z,null)}}else if((R.isMesh||R.isLine||R.isPoints)&&(!R.frustumCulled||ne.intersectsObject(R))){const Ee=pe.update(R),je=R.material;if(de&&(R.boundingSphere!==void 0?(R.boundingSphere===null&&R.computeBoundingSphere(),ze.copy(R.boundingSphere.center)):(Ee.boundingSphere===null&&Ee.computeBoundingSphere(),ze.copy(Ee.boundingSphere.center)),ze.applyMatrix4(R.matrixWorld).applyMatrix4(be)),Array.isArray(je)){const Ge=Ee.groups;for(let tt=0,it=Ge.length;tt<it;tt++){const Xe=Ge[tt],vt=je[Xe.materialIndex];vt&&vt.visible&&_.push(R,Ee,vt,ue,ze.z,Xe)}}else je.visible&&_.push(R,Ee,je,ue,ze.z,null)}}const Ae=R.children;for(let Ee=0,je=Ae.length;Ee<je;Ee++)Ei(Ae[Ee],K,ue,de)}function Er(R,K,ue,de){const Z=R.opaque,Ae=R.transmissive,Ee=R.transparent;v.setupLightsView(ue),he===!0&&Me.setGlobalState(b.clippingPlanes,ue),de&&Ke.viewport(B.copy(de)),Z.length>0&&Xi(Z,K,ue),Ae.length>0&&Xi(Ae,K,ue),Ee.length>0&&Xi(Ee,K,ue),Ke.buffers.depth.setTest(!0),Ke.buffers.depth.setMask(!0),Ke.buffers.color.setMask(!0),Ke.setPolygonOffset(!1)}function wr(R,K,ue,de){if((ue.isScene===!0?ue.overrideMaterial:null)!==null)return;v.state.transmissionRenderTarget[de.id]===void 0&&(v.state.transmissionRenderTarget[de.id]=new Kr(1,1,{generateMipmaps:!0,type:ut.has("EXT_color_buffer_half_float")||ut.has("EXT_color_buffer_float")?Ba:Wi,minFilter:qr,samples:4,stencilBuffer:c,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Mt.workingColorSpace}));const Ae=v.state.transmissionRenderTarget[de.id],Ee=de.viewport||B;Ae.setSize(Ee.z,Ee.w);const je=b.getRenderTarget();b.setRenderTarget(Ae),b.getClearColor(se),ae=b.getClearAlpha(),ae<1&&b.setClearColor(16777215,.5),b.clear(),ft&&Je.render(ue);const Ge=b.toneMapping;b.toneMapping=yr;const tt=de.viewport;if(de.viewport!==void 0&&(de.viewport=void 0),v.setupLightsView(de),he===!0&&Me.setGlobalState(b.clippingPlanes,de),Xi(R,ue,de),D.updateMultisampleRenderTarget(Ae),D.updateRenderTargetMipmap(Ae),ut.has("WEBGL_multisampled_render_to_texture")===!1){let it=!1;for(let Xe=0,vt=K.length;Xe<vt;Xe++){const At=K[Xe],gt=At.object,ln=At.geometry,at=At.material,Ye=At.group;if(at.side===zi&&gt.layers.test(de.layers)){const Qn=at.side;at.side=Dn,at.needsUpdate=!0,Xa(gt,ue,de,ln,at,Ye),at.side=Qn,at.needsUpdate=!0,it=!0}}it===!0&&(D.updateMultisampleRenderTarget(Ae),D.updateRenderTargetMipmap(Ae))}b.setRenderTarget(je),b.setClearColor(se,ae),tt!==void 0&&(de.viewport=tt),b.toneMapping=Ge}function Xi(R,K,ue){const de=K.isScene===!0?K.overrideMaterial:null;for(let Z=0,Ae=R.length;Z<Ae;Z++){const Ee=R[Z],je=Ee.object,Ge=Ee.geometry,tt=de===null?Ee.material:de,it=Ee.group;je.layers.test(ue.layers)&&Xa(je,K,ue,Ge,tt,it)}}function Xa(R,K,ue,de,Z,Ae){R.onBeforeRender(b,K,ue,de,Z,Ae),R.modelViewMatrix.multiplyMatrices(ue.matrixWorldInverse,R.matrixWorld),R.normalMatrix.getNormalMatrix(R.modelViewMatrix),Z.onBeforeRender(b,K,ue,de,R,Ae),Z.transparent===!0&&Z.side===zi&&Z.forceSinglePass===!1?(Z.side=Dn,Z.needsUpdate=!0,b.renderBufferDirect(ue,K,de,Z,R,Ae),Z.side=Sr,Z.needsUpdate=!0,b.renderBufferDirect(ue,K,de,Z,R,Ae),Z.side=zi):b.renderBufferDirect(ue,K,de,Z,R,Ae),R.onAfterRender(b,K,ue,de,Z,Ae)}function Jr(R,K,ue){K.isScene!==!0&&(K=mt);const de=qe.get(R),Z=v.state.lights,Ae=v.state.shadowsArray,Ee=Z.state.version,je=Be.getParameters(R,Z.state,Ae,K,ue),Ge=Be.getProgramCacheKey(je);let tt=de.programs;de.environment=R.isMeshStandardMaterial?K.environment:null,de.fog=K.fog,de.envMap=(R.isMeshStandardMaterial?G:C).get(R.envMap||de.environment),de.envMapRotation=de.environment!==null&&R.envMap===null?K.environmentRotation:R.envMapRotation,tt===void 0&&(R.addEventListener("dispose",st),tt=new Map,de.programs=tt);let it=tt.get(Ge);if(it!==void 0){if(de.currentProgram===it&&de.lightsStateVersion===Ee)return fi(R,je),it}else je.uniforms=Be.getUniforms(R),R.onBeforeCompile(je,b),it=Be.acquireProgram(je,Ge),tt.set(Ge,it),de.uniforms=je.uniforms;const Xe=de.uniforms;return(!R.isShaderMaterial&&!R.isRawShaderMaterial||R.clipping===!0)&&(Xe.clippingPlanes=Me.uniform),fi(R,je),de.needsLights=kl(R),de.lightsStateVersion=Ee,de.needsLights&&(Xe.ambientLightColor.value=Z.state.ambient,Xe.lightProbe.value=Z.state.probe,Xe.directionalLights.value=Z.state.directional,Xe.directionalLightShadows.value=Z.state.directionalShadow,Xe.spotLights.value=Z.state.spot,Xe.spotLightShadows.value=Z.state.spotShadow,Xe.rectAreaLights.value=Z.state.rectArea,Xe.ltc_1.value=Z.state.rectAreaLTC1,Xe.ltc_2.value=Z.state.rectAreaLTC2,Xe.pointLights.value=Z.state.point,Xe.pointLightShadows.value=Z.state.pointShadow,Xe.hemisphereLights.value=Z.state.hemi,Xe.directionalShadowMap.value=Z.state.directionalShadowMap,Xe.directionalShadowMatrix.value=Z.state.directionalShadowMatrix,Xe.spotShadowMap.value=Z.state.spotShadowMap,Xe.spotLightMatrix.value=Z.state.spotLightMatrix,Xe.spotLightMap.value=Z.state.spotLightMap,Xe.pointShadowMap.value=Z.state.pointShadowMap,Xe.pointShadowMatrix.value=Z.state.pointShadowMatrix),de.currentProgram=it,de.uniformsList=null,it}function $a(R){if(R.uniformsList===null){const K=R.currentProgram.getUniforms();R.uniformsList=bl.seqWithValue(K.seq,R.uniforms)}return R.uniformsList}function fi(R,K){const ue=qe.get(R);ue.outputColorSpace=K.outputColorSpace,ue.batching=K.batching,ue.batchingColor=K.batchingColor,ue.instancing=K.instancing,ue.instancingColor=K.instancingColor,ue.instancingMorph=K.instancingMorph,ue.skinning=K.skinning,ue.morphTargets=K.morphTargets,ue.morphNormals=K.morphNormals,ue.morphColors=K.morphColors,ue.morphTargetsCount=K.morphTargetsCount,ue.numClippingPlanes=K.numClippingPlanes,ue.numIntersection=K.numClipIntersection,ue.vertexAlphas=K.vertexAlphas,ue.vertexTangents=K.vertexTangents,ue.toneMapping=K.toneMapping}function qa(R,K,ue,de,Z){K.isScene!==!0&&(K=mt),D.resetTextureUnits();const Ae=K.fog,Ee=de.isMeshStandardMaterial?K.environment:null,je=z===null?b.outputColorSpace:z.isXRRenderTarget===!0?z.texture.colorSpace:$s,Ge=(de.isMeshStandardMaterial?G:C).get(de.envMap||Ee),tt=de.vertexColors===!0&&!!ue.attributes.color&&ue.attributes.color.itemSize===4,it=!!ue.attributes.tangent&&(!!de.normalMap||de.anisotropy>0),Xe=!!ue.morphAttributes.position,vt=!!ue.morphAttributes.normal,At=!!ue.morphAttributes.color;let gt=yr;de.toneMapped&&(z===null||z.isXRRenderTarget===!0)&&(gt=b.toneMapping);const ln=ue.morphAttributes.position||ue.morphAttributes.normal||ue.morphAttributes.color,at=ln!==void 0?ln.length:0,Ye=qe.get(de),Qn=v.state.lights;if(he===!0&&(ye===!0||R!==A)){const _n=R===A&&de.id===P;Me.setState(de,R,_n)}let Et=!1;de.version===Ye.__version?(Ye.needsLights&&Ye.lightsStateVersion!==Qn.state.version||Ye.outputColorSpace!==je||Z.isBatchedMesh&&Ye.batching===!1||!Z.isBatchedMesh&&Ye.batching===!0||Z.isBatchedMesh&&Ye.batchingColor===!0&&Z.colorTexture===null||Z.isBatchedMesh&&Ye.batchingColor===!1&&Z.colorTexture!==null||Z.isInstancedMesh&&Ye.instancing===!1||!Z.isInstancedMesh&&Ye.instancing===!0||Z.isSkinnedMesh&&Ye.skinning===!1||!Z.isSkinnedMesh&&Ye.skinning===!0||Z.isInstancedMesh&&Ye.instancingColor===!0&&Z.instanceColor===null||Z.isInstancedMesh&&Ye.instancingColor===!1&&Z.instanceColor!==null||Z.isInstancedMesh&&Ye.instancingMorph===!0&&Z.morphTexture===null||Z.isInstancedMesh&&Ye.instancingMorph===!1&&Z.morphTexture!==null||Ye.envMap!==Ge||de.fog===!0&&Ye.fog!==Ae||Ye.numClippingPlanes!==void 0&&(Ye.numClippingPlanes!==Me.numPlanes||Ye.numIntersection!==Me.numIntersection)||Ye.vertexAlphas!==tt||Ye.vertexTangents!==it||Ye.morphTargets!==Xe||Ye.morphNormals!==vt||Ye.morphColors!==At||Ye.toneMapping!==gt||Ye.morphTargetsCount!==at)&&(Et=!0):(Et=!0,Ye.__version=de.version);let cn=Ye.currentProgram;Et===!0&&(cn=Jr(de,K,Z));let Jn=!1,qt=!1,hi=!1;const Lt=cn.getUniforms(),Hn=Ye.uniforms;if(Ke.useProgram(cn.program)&&(Jn=!0,qt=!0,hi=!0),de.id!==P&&(P=de.id,qt=!0),Jn||A!==R){Ke.buffers.depth.getReversed()?(ve.copy(R.projectionMatrix),Px(ve),Nx(ve),Lt.setValue(Y,"projectionMatrix",ve)):Lt.setValue(Y,"projectionMatrix",R.projectionMatrix),Lt.setValue(Y,"viewMatrix",R.matrixWorldInverse);const Vn=Lt.map.cameraPosition;Vn!==void 0&&Vn.setValue(Y,Ce.setFromMatrixPosition(R.matrixWorld)),lt.logarithmicDepthBuffer&&Lt.setValue(Y,"logDepthBufFC",2/(Math.log(R.far+1)/Math.LN2)),(de.isMeshPhongMaterial||de.isMeshToonMaterial||de.isMeshLambertMaterial||de.isMeshBasicMaterial||de.isMeshStandardMaterial||de.isShaderMaterial)&&Lt.setValue(Y,"isOrthographic",R.isOrthographicCamera===!0),A!==R&&(A=R,qt=!0,hi=!0)}if(Z.isSkinnedMesh){Lt.setOptional(Y,Z,"bindMatrix"),Lt.setOptional(Y,Z,"bindMatrixInverse");const _n=Z.skeleton;_n&&(_n.boneTexture===null&&_n.computeBoneTexture(),Lt.setValue(Y,"boneTexture",_n.boneTexture,D))}Z.isBatchedMesh&&(Lt.setOptional(Y,Z,"batchingTexture"),Lt.setValue(Y,"batchingTexture",Z._matricesTexture,D),Lt.setOptional(Y,Z,"batchingIdTexture"),Lt.setValue(Y,"batchingIdTexture",Z._indirectTexture,D),Lt.setOptional(Y,Z,"batchingColorTexture"),Z._colorsTexture!==null&&Lt.setValue(Y,"batchingColorTexture",Z._colorsTexture,D));const wi=ue.morphAttributes;if((wi.position!==void 0||wi.normal!==void 0||wi.color!==void 0)&&et.update(Z,ue,cn),(qt||Ye.receiveShadow!==Z.receiveShadow)&&(Ye.receiveShadow=Z.receiveShadow,Lt.setValue(Y,"receiveShadow",Z.receiveShadow)),de.isMeshGouraudMaterial&&de.envMap!==null&&(Hn.envMap.value=Ge,Hn.flipEnvMap.value=Ge.isCubeTexture&&Ge.isRenderTargetTexture===!1?-1:1),de.isMeshStandardMaterial&&de.envMap===null&&K.environment!==null&&(Hn.envMapIntensity.value=K.environmentIntensity),qt&&(Lt.setValue(Y,"toneMappingExposure",b.toneMappingExposure),Ye.needsLights&&Ya(Hn,hi),Ae&&de.fog===!0&&Re.refreshFogUniforms(Hn,Ae),Re.refreshMaterialUniforms(Hn,de,k,J,v.state.transmissionRenderTarget[R.id]),bl.upload(Y,$a(Ye),Hn,D)),de.isShaderMaterial&&de.uniformsNeedUpdate===!0&&(bl.upload(Y,$a(Ye),Hn,D),de.uniformsNeedUpdate=!1),de.isSpriteMaterial&&Lt.setValue(Y,"center",Z.center),Lt.setValue(Y,"modelViewMatrix",Z.modelViewMatrix),Lt.setValue(Y,"normalMatrix",Z.normalMatrix),Lt.setValue(Y,"modelMatrix",Z.matrixWorld),de.isShaderMaterial||de.isRawShaderMaterial){const _n=de.uniformsGroups;for(let Vn=0,wn=_n.length;Vn<wn;Vn++){const Ka=_n[Vn];q.update(Ka,cn),q.bind(Ka,cn)}}return cn}function Ya(R,K){R.ambientLightColor.needsUpdate=K,R.lightProbe.needsUpdate=K,R.directionalLights.needsUpdate=K,R.directionalLightShadows.needsUpdate=K,R.pointLights.needsUpdate=K,R.pointLightShadows.needsUpdate=K,R.spotLights.needsUpdate=K,R.spotLightShadows.needsUpdate=K,R.rectAreaLights.needsUpdate=K,R.hemisphereLights.needsUpdate=K}function kl(R){return R.isMeshLambertMaterial||R.isMeshToonMaterial||R.isMeshPhongMaterial||R.isMeshStandardMaterial||R.isShadowMaterial||R.isShaderMaterial&&R.lights===!0}this.getActiveCubeFace=function(){return O},this.getActiveMipmapLevel=function(){return U},this.getRenderTarget=function(){return z},this.setRenderTargetTextures=function(R,K,ue){qe.get(R.texture).__webglTexture=K,qe.get(R.depthTexture).__webglTexture=ue;const de=qe.get(R);de.__hasExternalTextures=!0,de.__autoAllocateDepthBuffer=ue===void 0,de.__autoAllocateDepthBuffer||ut.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),de.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(R,K){const ue=qe.get(R);ue.__webglFramebuffer=K,ue.__useDefaultFramebuffer=K===void 0},this.setRenderTarget=function(R,K=0,ue=0){z=R,O=K,U=ue;let de=!0,Z=null,Ae=!1,Ee=!1;if(R){const Ge=qe.get(R);if(Ge.__useDefaultFramebuffer!==void 0)Ke.bindFramebuffer(Y.FRAMEBUFFER,null),de=!1;else if(Ge.__webglFramebuffer===void 0)D.setupRenderTarget(R);else if(Ge.__hasExternalTextures)D.rebindTextures(R,qe.get(R.texture).__webglTexture,qe.get(R.depthTexture).__webglTexture);else if(R.depthBuffer){const Xe=R.depthTexture;if(Ge.__boundDepthTexture!==Xe){if(Xe!==null&&qe.has(Xe)&&(R.width!==Xe.image.width||R.height!==Xe.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");D.setupDepthRenderbuffer(R)}}const tt=R.texture;(tt.isData3DTexture||tt.isDataArrayTexture||tt.isCompressedArrayTexture)&&(Ee=!0);const it=qe.get(R).__webglFramebuffer;R.isWebGLCubeRenderTarget?(Array.isArray(it[K])?Z=it[K][ue]:Z=it[K],Ae=!0):R.samples>0&&D.useMultisampledRTT(R)===!1?Z=qe.get(R).__webglMultisampledFramebuffer:Array.isArray(it)?Z=it[ue]:Z=it,B.copy(R.viewport),V.copy(R.scissor),$=R.scissorTest}else B.copy(I).multiplyScalar(k).floor(),V.copy(ie).multiplyScalar(k).floor(),$=Te;if(Ke.bindFramebuffer(Y.FRAMEBUFFER,Z)&&de&&Ke.drawBuffers(R,Z),Ke.viewport(B),Ke.scissor(V),Ke.setScissorTest($),Ae){const Ge=qe.get(R.texture);Y.framebufferTexture2D(Y.FRAMEBUFFER,Y.COLOR_ATTACHMENT0,Y.TEXTURE_CUBE_MAP_POSITIVE_X+K,Ge.__webglTexture,ue)}else if(Ee){const Ge=qe.get(R.texture),tt=K||0;Y.framebufferTextureLayer(Y.FRAMEBUFFER,Y.COLOR_ATTACHMENT0,Ge.__webglTexture,ue||0,tt)}P=-1},this.readRenderTargetPixels=function(R,K,ue,de,Z,Ae,Ee){if(!(R&&R.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let je=qe.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&Ee!==void 0&&(je=je[Ee]),je){Ke.bindFramebuffer(Y.FRAMEBUFFER,je);try{const Ge=R.texture,tt=Ge.format,it=Ge.type;if(!lt.textureFormatReadable(tt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!lt.textureTypeReadable(it)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}K>=0&&K<=R.width-de&&ue>=0&&ue<=R.height-Z&&Y.readPixels(K,ue,de,Z,rt.convert(tt),rt.convert(it),Ae)}finally{const Ge=z!==null?qe.get(z).__webglFramebuffer:null;Ke.bindFramebuffer(Y.FRAMEBUFFER,Ge)}}},this.readRenderTargetPixelsAsync=async function(R,K,ue,de,Z,Ae,Ee){if(!(R&&R.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let je=qe.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&Ee!==void 0&&(je=je[Ee]),je){const Ge=R.texture,tt=Ge.format,it=Ge.type;if(!lt.textureFormatReadable(tt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!lt.textureTypeReadable(it))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(K>=0&&K<=R.width-de&&ue>=0&&ue<=R.height-Z){Ke.bindFramebuffer(Y.FRAMEBUFFER,je);const Xe=Y.createBuffer();Y.bindBuffer(Y.PIXEL_PACK_BUFFER,Xe),Y.bufferData(Y.PIXEL_PACK_BUFFER,Ae.byteLength,Y.STREAM_READ),Y.readPixels(K,ue,de,Z,rt.convert(tt),rt.convert(it),0);const vt=z!==null?qe.get(z).__webglFramebuffer:null;Ke.bindFramebuffer(Y.FRAMEBUFFER,vt);const At=Y.fenceSync(Y.SYNC_GPU_COMMANDS_COMPLETE,0);return Y.flush(),await Rx(Y,At,4),Y.bindBuffer(Y.PIXEL_PACK_BUFFER,Xe),Y.getBufferSubData(Y.PIXEL_PACK_BUFFER,0,Ae),Y.deleteBuffer(Xe),Y.deleteSync(At),Ae}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(R,K=null,ue=0){R.isTexture!==!0&&(Fa("WebGLRenderer: copyFramebufferToTexture function signature has changed."),K=arguments[0]||null,R=arguments[1]);const de=Math.pow(2,-ue),Z=Math.floor(R.image.width*de),Ae=Math.floor(R.image.height*de),Ee=K!==null?K.x:0,je=K!==null?K.y:0;D.setTexture2D(R,0),Y.copyTexSubImage2D(Y.TEXTURE_2D,ue,0,0,Ee,je,Z,Ae),Ke.unbindTexture()},this.copyTextureToTexture=function(R,K,ue=null,de=null,Z=0){R.isTexture!==!0&&(Fa("WebGLRenderer: copyTextureToTexture function signature has changed."),de=arguments[0]||null,R=arguments[1],K=arguments[2],Z=arguments[3]||0,ue=null);let Ae,Ee,je,Ge,tt,it,Xe,vt,At;const gt=R.isCompressedTexture?R.mipmaps[Z]:R.image;ue!==null?(Ae=ue.max.x-ue.min.x,Ee=ue.max.y-ue.min.y,je=ue.isBox3?ue.max.z-ue.min.z:1,Ge=ue.min.x,tt=ue.min.y,it=ue.isBox3?ue.min.z:0):(Ae=gt.width,Ee=gt.height,je=gt.depth||1,Ge=0,tt=0,it=0),de!==null?(Xe=de.x,vt=de.y,At=de.z):(Xe=0,vt=0,At=0);const ln=rt.convert(K.format),at=rt.convert(K.type);let Ye;K.isData3DTexture?(D.setTexture3D(K,0),Ye=Y.TEXTURE_3D):K.isDataArrayTexture||K.isCompressedArrayTexture?(D.setTexture2DArray(K,0),Ye=Y.TEXTURE_2D_ARRAY):(D.setTexture2D(K,0),Ye=Y.TEXTURE_2D),Y.pixelStorei(Y.UNPACK_FLIP_Y_WEBGL,K.flipY),Y.pixelStorei(Y.UNPACK_PREMULTIPLY_ALPHA_WEBGL,K.premultiplyAlpha),Y.pixelStorei(Y.UNPACK_ALIGNMENT,K.unpackAlignment);const Qn=Y.getParameter(Y.UNPACK_ROW_LENGTH),Et=Y.getParameter(Y.UNPACK_IMAGE_HEIGHT),cn=Y.getParameter(Y.UNPACK_SKIP_PIXELS),Jn=Y.getParameter(Y.UNPACK_SKIP_ROWS),qt=Y.getParameter(Y.UNPACK_SKIP_IMAGES);Y.pixelStorei(Y.UNPACK_ROW_LENGTH,gt.width),Y.pixelStorei(Y.UNPACK_IMAGE_HEIGHT,gt.height),Y.pixelStorei(Y.UNPACK_SKIP_PIXELS,Ge),Y.pixelStorei(Y.UNPACK_SKIP_ROWS,tt),Y.pixelStorei(Y.UNPACK_SKIP_IMAGES,it);const hi=R.isDataArrayTexture||R.isData3DTexture,Lt=K.isDataArrayTexture||K.isData3DTexture;if(R.isRenderTargetTexture||R.isDepthTexture){const Hn=qe.get(R),wi=qe.get(K),_n=qe.get(Hn.__renderTarget),Vn=qe.get(wi.__renderTarget);Ke.bindFramebuffer(Y.READ_FRAMEBUFFER,_n.__webglFramebuffer),Ke.bindFramebuffer(Y.DRAW_FRAMEBUFFER,Vn.__webglFramebuffer);for(let wn=0;wn<je;wn++)hi&&Y.framebufferTextureLayer(Y.READ_FRAMEBUFFER,Y.COLOR_ATTACHMENT0,qe.get(R).__webglTexture,Z,it+wn),R.isDepthTexture?(Lt&&Y.framebufferTextureLayer(Y.DRAW_FRAMEBUFFER,Y.COLOR_ATTACHMENT0,qe.get(K).__webglTexture,Z,At+wn),Y.blitFramebuffer(Ge,tt,Ae,Ee,Xe,vt,Ae,Ee,Y.DEPTH_BUFFER_BIT,Y.NEAREST)):Lt?Y.copyTexSubImage3D(Ye,Z,Xe,vt,At+wn,Ge,tt,Ae,Ee):Y.copyTexSubImage2D(Ye,Z,Xe,vt,At+wn,Ge,tt,Ae,Ee);Ke.bindFramebuffer(Y.READ_FRAMEBUFFER,null),Ke.bindFramebuffer(Y.DRAW_FRAMEBUFFER,null)}else Lt?R.isDataTexture||R.isData3DTexture?Y.texSubImage3D(Ye,Z,Xe,vt,At,Ae,Ee,je,ln,at,gt.data):K.isCompressedArrayTexture?Y.compressedTexSubImage3D(Ye,Z,Xe,vt,At,Ae,Ee,je,ln,gt.data):Y.texSubImage3D(Ye,Z,Xe,vt,At,Ae,Ee,je,ln,at,gt):R.isDataTexture?Y.texSubImage2D(Y.TEXTURE_2D,Z,Xe,vt,Ae,Ee,ln,at,gt.data):R.isCompressedTexture?Y.compressedTexSubImage2D(Y.TEXTURE_2D,Z,Xe,vt,gt.width,gt.height,ln,gt.data):Y.texSubImage2D(Y.TEXTURE_2D,Z,Xe,vt,Ae,Ee,ln,at,gt);Y.pixelStorei(Y.UNPACK_ROW_LENGTH,Qn),Y.pixelStorei(Y.UNPACK_IMAGE_HEIGHT,Et),Y.pixelStorei(Y.UNPACK_SKIP_PIXELS,cn),Y.pixelStorei(Y.UNPACK_SKIP_ROWS,Jn),Y.pixelStorei(Y.UNPACK_SKIP_IMAGES,qt),Z===0&&K.generateMipmaps&&Y.generateMipmap(Ye),Ke.unbindTexture()},this.copyTextureToTexture3D=function(R,K,ue=null,de=null,Z=0){return R.isTexture!==!0&&(Fa("WebGLRenderer: copyTextureToTexture3D function signature has changed."),ue=arguments[0]||null,de=arguments[1]||null,R=arguments[2],K=arguments[3],Z=arguments[4]||0),Fa('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(R,K,ue,de,Z)},this.initRenderTarget=function(R){qe.get(R).__webglFramebuffer===void 0&&D.setupRenderTarget(R)},this.initTexture=function(R){R.isCubeTexture?D.setTextureCube(R,0):R.isData3DTexture?D.setTexture3D(R,0):R.isDataArrayTexture||R.isCompressedArrayTexture?D.setTexture2DArray(R,0):D.setTexture2D(R,0),Ke.unbindTexture()},this.resetState=function(){O=0,U=0,z=null,Ke.reset(),bt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Vi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const n=this.getContext();n.drawingBufferColorspace=Mt._getDrawingBufferColorSpace(e),n.unpackColorSpace=Mt._getUnpackColorSpace()}}class HE extends on{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Si,this.environmentIntensity=1,this.environmentRotation=new Si,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,n){return super.copy(e,n),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const n=super.toJSON(e);return this.fog!==null&&(n.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(n.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(n.object.backgroundIntensity=this.backgroundIntensity),n.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(n.object.environmentIntensity=this.environmentIntensity),n.object.environmentRotation=this.environmentRotation.toArray(),n}}class Jd extends Ys{static get type(){return"LineBasicMaterial"}constructor(e){super(),this.isLineBasicMaterial=!0,this.color=new _t(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}}const Nl=new re,Ll=new re,zm=new Bt,Ia=new q0,yl=new Fl,Ju=new re,Bm=new re;class cg extends on{constructor(e=new Bn,n=new Jd){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=n,this.updateMorphTargets()}copy(e,n){return super.copy(e,n),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){const e=this.geometry;if(e.index===null){const n=e.attributes.position,r=[0];for(let o=1,c=n.count;o<c;o++)Nl.fromBufferAttribute(n,o-1),Ll.fromBufferAttribute(n,o),r[o]=r[o-1],r[o]+=Nl.distanceTo(Ll);e.setAttribute("lineDistance",new Xt(r,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(e,n){const r=this.geometry,o=this.matrixWorld,c=e.params.Line.threshold,u=r.drawRange;if(r.boundingSphere===null&&r.computeBoundingSphere(),yl.copy(r.boundingSphere),yl.applyMatrix4(o),yl.radius+=c,e.ray.intersectsSphere(yl)===!1)return;zm.copy(o).invert(),Ia.copy(e.ray).applyMatrix4(zm);const d=c/((this.scale.x+this.scale.y+this.scale.z)/3),h=d*d,m=this.isLineSegments?2:1,g=r.index,y=r.attributes.position;if(g!==null){const S=Math.max(0,u.start),w=Math.min(g.count,u.start+u.count);for(let T=S,_=w-1;T<_;T+=m){const v=g.getX(T),N=g.getX(T+1),L=Sl(this,e,Ia,h,v,N);L&&n.push(L)}if(this.isLineLoop){const T=g.getX(w-1),_=g.getX(S),v=Sl(this,e,Ia,h,T,_);v&&n.push(v)}}else{const S=Math.max(0,u.start),w=Math.min(y.count,u.start+u.count);for(let T=S,_=w-1;T<_;T+=m){const v=Sl(this,e,Ia,h,T,T+1);v&&n.push(v)}if(this.isLineLoop){const T=Sl(this,e,Ia,h,w-1,S);T&&n.push(T)}}}updateMorphTargets(){const n=this.geometry.morphAttributes,r=Object.keys(n);if(r.length>0){const o=n[r[0]];if(o!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let c=0,u=o.length;c<u;c++){const d=o[c].name||String(c);this.morphTargetInfluences.push(0),this.morphTargetDictionary[d]=c}}}}}function Sl(s,e,n,r,o,c){const u=s.geometry.attributes.position;if(Nl.fromBufferAttribute(u,o),Ll.fromBufferAttribute(u,c),n.distanceSqToSegment(Nl,Ll,Ju,Bm)>r)return;Ju.applyMatrix4(s.matrixWorld);const h=e.ray.origin.distanceTo(Ju);if(!(h<e.near||h>e.far))return{distance:h,point:Bm.clone().applyMatrix4(s.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:s}}const Hm=new re,Vm=new re;class VE extends cg{constructor(e,n){super(e,n),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){const e=this.geometry;if(e.index===null){const n=e.attributes.position,r=[];for(let o=0,c=n.count;o<c;o+=2)Hm.fromBufferAttribute(n,o),Vm.fromBufferAttribute(n,o+1),r[o]=o===0?0:r[o-1],r[o+1]=r[o]+Hm.distanceTo(Vm);e.setAttribute("lineDistance",new Xt(r,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}}class Dl extends Bn{constructor(e=1,n=1,r=1,o=32,c=1,u=!1,d=0,h=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:n,height:r,radialSegments:o,heightSegments:c,openEnded:u,thetaStart:d,thetaLength:h};const m=this;o=Math.floor(o),c=Math.floor(c);const g=[],x=[],y=[],S=[];let w=0;const T=[],_=r/2;let v=0;N(),u===!1&&(e>0&&L(!0),n>0&&L(!1)),this.setIndex(g),this.setAttribute("position",new Xt(x,3)),this.setAttribute("normal",new Xt(y,3)),this.setAttribute("uv",new Xt(S,2));function N(){const b=new re,W=new re;let O=0;const U=(n-e)/r;for(let z=0;z<=c;z++){const P=[],A=z/c,B=A*(n-e)+e;for(let V=0;V<=o;V++){const $=V/o,se=$*h+d,ae=Math.sin(se),te=Math.cos(se);W.x=B*ae,W.y=-A*r+_,W.z=B*te,x.push(W.x,W.y,W.z),b.set(ae,U,te).normalize(),y.push(b.x,b.y,b.z),S.push($,1-A),P.push(w++)}T.push(P)}for(let z=0;z<o;z++)for(let P=0;P<c;P++){const A=T[P][z],B=T[P+1][z],V=T[P+1][z+1],$=T[P][z+1];(e>0||P!==0)&&(g.push(A,B,$),O+=3),(n>0||P!==c-1)&&(g.push(B,V,$),O+=3)}m.addGroup(v,O,0),v+=O}function L(b){const W=w,O=new xt,U=new re;let z=0;const P=b===!0?e:n,A=b===!0?1:-1;for(let V=1;V<=o;V++)x.push(0,_*A,0),y.push(0,A,0),S.push(.5,.5),w++;const B=w;for(let V=0;V<=o;V++){const se=V/o*h+d,ae=Math.cos(se),te=Math.sin(se);U.x=P*te,U.y=_*A,U.z=P*ae,x.push(U.x,U.y,U.z),y.push(0,A,0),O.x=ae*.5+.5,O.y=te*.5*A+.5,S.push(O.x,O.y),w++}for(let V=0;V<o;V++){const $=W+V,se=B+V;b===!0?g.push(se,se+1,$):g.push(se+1,se,$),z+=3}m.addGroup(v,z,b===!0?1:2),v+=z}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Dl(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class ef extends Bn{constructor(e=[],n=[],r=1,o=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:n,radius:r,detail:o};const c=[],u=[];d(o),m(r),g(),this.setAttribute("position",new Xt(c,3)),this.setAttribute("normal",new Xt(c.slice(),3)),this.setAttribute("uv",new Xt(u,2)),o===0?this.computeVertexNormals():this.normalizeNormals();function d(N){const L=new re,b=new re,W=new re;for(let O=0;O<n.length;O+=3)S(n[O+0],L),S(n[O+1],b),S(n[O+2],W),h(L,b,W,N)}function h(N,L,b,W){const O=W+1,U=[];for(let z=0;z<=O;z++){U[z]=[];const P=N.clone().lerp(b,z/O),A=L.clone().lerp(b,z/O),B=O-z;for(let V=0;V<=B;V++)V===0&&z===O?U[z][V]=P:U[z][V]=P.clone().lerp(A,V/B)}for(let z=0;z<O;z++)for(let P=0;P<2*(O-z)-1;P++){const A=Math.floor(P/2);P%2===0?(y(U[z][A+1]),y(U[z+1][A]),y(U[z][A])):(y(U[z][A+1]),y(U[z+1][A+1]),y(U[z+1][A]))}}function m(N){const L=new re;for(let b=0;b<c.length;b+=3)L.x=c[b+0],L.y=c[b+1],L.z=c[b+2],L.normalize().multiplyScalar(N),c[b+0]=L.x,c[b+1]=L.y,c[b+2]=L.z}function g(){const N=new re;for(let L=0;L<c.length;L+=3){N.x=c[L+0],N.y=c[L+1],N.z=c[L+2];const b=_(N)/2/Math.PI+.5,W=v(N)/Math.PI+.5;u.push(b,1-W)}w(),x()}function x(){for(let N=0;N<u.length;N+=6){const L=u[N+0],b=u[N+2],W=u[N+4],O=Math.max(L,b,W),U=Math.min(L,b,W);O>.9&&U<.1&&(L<.2&&(u[N+0]+=1),b<.2&&(u[N+2]+=1),W<.2&&(u[N+4]+=1))}}function y(N){c.push(N.x,N.y,N.z)}function S(N,L){const b=N*3;L.x=e[b+0],L.y=e[b+1],L.z=e[b+2]}function w(){const N=new re,L=new re,b=new re,W=new re,O=new xt,U=new xt,z=new xt;for(let P=0,A=0;P<c.length;P+=9,A+=6){N.set(c[P+0],c[P+1],c[P+2]),L.set(c[P+3],c[P+4],c[P+5]),b.set(c[P+6],c[P+7],c[P+8]),O.set(u[A+0],u[A+1]),U.set(u[A+2],u[A+3]),z.set(u[A+4],u[A+5]),W.copy(N).add(L).add(b).divideScalar(3);const B=_(W);T(O,A+0,N,B),T(U,A+2,L,B),T(z,A+4,b,B)}}function T(N,L,b,W){W<0&&N.x===1&&(u[L]=N.x-1),b.x===0&&b.z===0&&(u[L]=W/2/Math.PI+.5)}function _(N){return Math.atan2(N.z,-N.x)}function v(N){return Math.atan2(-N.y,Math.sqrt(N.x*N.x+N.z*N.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ef(e.vertices,e.indices,e.radius,e.details)}}class tf extends ef{constructor(e=1,n=0){const r=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],o=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(r,o,e,n),this.type="OctahedronGeometry",this.parameters={radius:e,detail:n}}static fromJSON(e){return new tf(e.radius,e.detail)}}class nf extends Bn{constructor(e=1,n=32,r=16,o=0,c=Math.PI*2,u=0,d=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:n,heightSegments:r,phiStart:o,phiLength:c,thetaStart:u,thetaLength:d},n=Math.max(3,Math.floor(n)),r=Math.max(2,Math.floor(r));const h=Math.min(u+d,Math.PI);let m=0;const g=[],x=new re,y=new re,S=[],w=[],T=[],_=[];for(let v=0;v<=r;v++){const N=[],L=v/r;let b=0;v===0&&u===0?b=.5/n:v===r&&h===Math.PI&&(b=-.5/n);for(let W=0;W<=n;W++){const O=W/n;x.x=-e*Math.cos(o+O*c)*Math.sin(u+L*d),x.y=e*Math.cos(u+L*d),x.z=e*Math.sin(o+O*c)*Math.sin(u+L*d),w.push(x.x,x.y,x.z),y.copy(x).normalize(),T.push(y.x,y.y,y.z),_.push(O+b,1-L),N.push(m++)}g.push(N)}for(let v=0;v<r;v++)for(let N=0;N<n;N++){const L=g[v][N+1],b=g[v][N],W=g[v+1][N],O=g[v+1][N+1];(v!==0||u>0)&&S.push(L,b,O),(v!==r-1||h<Math.PI)&&S.push(b,W,O)}this.setIndex(S),this.setAttribute("position",new Xt(w,3)),this.setAttribute("normal",new Xt(T,3)),this.setAttribute("uv",new Xt(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new nf(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class Ua extends Ys{static get type(){return"MeshStandardMaterial"}constructor(e){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.color=new _t(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new _t(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=G0,this.normalScale=new xt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Si,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}const Gm={enabled:!1,files:{},add:function(s,e){this.enabled!==!1&&(this.files[s]=e)},get:function(s){if(this.enabled!==!1)return this.files[s]},remove:function(s){delete this.files[s]},clear:function(){this.files={}}};class GE{constructor(e,n,r){const o=this;let c=!1,u=0,d=0,h;const m=[];this.onStart=void 0,this.onLoad=e,this.onProgress=n,this.onError=r,this.itemStart=function(g){d++,c===!1&&o.onStart!==void 0&&o.onStart(g,u,d),c=!0},this.itemEnd=function(g){u++,o.onProgress!==void 0&&o.onProgress(g,u,d),u===d&&(c=!1,o.onLoad!==void 0&&o.onLoad())},this.itemError=function(g){o.onError!==void 0&&o.onError(g)},this.resolveURL=function(g){return h?h(g):g},this.setURLModifier=function(g){return h=g,this},this.addHandler=function(g,x){return m.push(g,x),this},this.removeHandler=function(g){const x=m.indexOf(g);return x!==-1&&m.splice(x,2),this},this.getHandler=function(g){for(let x=0,y=m.length;x<y;x+=2){const S=m[x],w=m[x+1];if(S.global&&(S.lastIndex=0),S.test(g))return w}return null}}}const WE=new GE;class rf{constructor(e){this.manager=e!==void 0?e:WE,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(e,n){const r=this;return new Promise(function(o,c){r.load(e,o,n,c)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}}rf.DEFAULT_MATERIAL_NAME="__DEFAULT";class jE extends rf{constructor(e){super(e)}load(e,n,r,o){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const c=this,u=Gm.get(e);if(u!==void 0)return c.manager.itemStart(e),setTimeout(function(){n&&n(u),c.manager.itemEnd(e)},0),u;const d=za("img");function h(){g(),Gm.add(e,this),n&&n(this),c.manager.itemEnd(e)}function m(x){g(),o&&o(x),c.manager.itemError(e),c.manager.itemEnd(e)}function g(){d.removeEventListener("load",h,!1),d.removeEventListener("error",m,!1)}return d.addEventListener("load",h,!1),d.addEventListener("error",m,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(d.crossOrigin=this.crossOrigin),c.manager.itemStart(e),d.src=e,d}}class XE extends rf{constructor(e){super(e)}load(e,n,r,o){const c=new Mn,u=new jE(this.manager);return u.setCrossOrigin(this.crossOrigin),u.setPath(this.path),u.load(e,function(d){c.image=d,c.needsUpdate=!0,n!==void 0&&n(c)},r,o),c}}class ug extends on{constructor(e,n=1){super(),this.isLight=!0,this.type="Light",this.color=new _t(e),this.intensity=n}dispose(){}copy(e,n){return super.copy(e,n),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const n=super.toJSON(e);return n.object.color=this.color.getHex(),n.object.intensity=this.intensity,this.groundColor!==void 0&&(n.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(n.object.distance=this.distance),this.angle!==void 0&&(n.object.angle=this.angle),this.decay!==void 0&&(n.object.decay=this.decay),this.penumbra!==void 0&&(n.object.penumbra=this.penumbra),this.shadow!==void 0&&(n.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(n.object.target=this.target.uuid),n}}const ed=new Bt,Wm=new re,jm=new re;class $E{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new xt(512,512),this.map=null,this.mapPass=null,this.matrix=new Bt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Zd,this._frameExtents=new xt(1,1),this._viewportCount=1,this._viewports=[new Vt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){const n=this.camera,r=this.matrix;Wm.setFromMatrixPosition(e.matrixWorld),n.position.copy(Wm),jm.setFromMatrixPosition(e.target.matrixWorld),n.lookAt(jm),n.updateMatrixWorld(),ed.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(ed),r.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),r.multiply(ed)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}class qE extends $E{constructor(){super(new ig(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Xm extends ug{constructor(e,n){super(e,n),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(on.DEFAULT_UP),this.updateMatrix(),this.target=new on,this.shadow=new qE}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}}class YE extends ug{constructor(e,n){super(e,n),this.isAmbientLight=!0,this.type="AmbientLight"}}class KE extends VE{constructor(e=10,n=10,r=4473924,o=8947848){r=new _t(r),o=new _t(o);const c=n/2,u=e/n,d=e/2,h=[],m=[];for(let y=0,S=0,w=-d;y<=n;y++,w+=u){h.push(-d,0,w,d,0,w),h.push(w,0,-d,w,0,d);const T=y===c?r:o;T.toArray(m,S),S+=3,T.toArray(m,S),S+=3,T.toArray(m,S),S+=3,T.toArray(m,S),S+=3}const g=new Bn;g.setAttribute("position",new Xt(h,3)),g.setAttribute("color",new Xt(m,3));const x=new Jd({vertexColors:!0,toneMapped:!1});super(g,x),this.type="GridHelper"}dispose(){this.geometry.dispose(),this.material.dispose()}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Wd}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Wd);const ZE=({heightmapUrl:s,textureUrl:e,pathCoords:n,startCoords:r,goalCoords:o,elevationRange:c})=>{const u=Ve.useRef(null),[d,h]=Ve.useState(!1),[m,g]=Ve.useState(1.8),[x,y]=Ve.useState(!1),S=Ve.useRef(null),w=Ve.useRef(null),T=Ve.useRef(null),_=Ve.useRef(null),v=Ve.useRef(null),N=Ve.useRef(null),L=Ve.useRef(null),b=Ve.useRef(null),W=Ve.useRef(!1),O=Ve.useRef(!1),U=Ve.useRef({x:0,y:0}),z=Ve.useRef({radius:160,theta:Math.PI/4,phi:Math.PI/3.2}),P=Ve.useRef(new re(0,0,0)),A=()=>{if(!w.current)return;const{radius:V,theta:$,phi:se}=z.current,ae=P.current;w.current.position.x=ae.x+V*Math.sin(se)*Math.sin($),w.current.position.y=ae.y+V*Math.cos(se),w.current.position.z=ae.z+V*Math.sin(se)*Math.cos($),w.current.lookAt(ae)},B=()=>{z.current={radius:160,theta:Math.PI/4,phi:Math.PI/3.2},P.current.set(0,0,0),A()};return Ve.useEffect(()=>{if(!u.current)return;const V=u.current;if(T.current)return;const $=V.clientWidth,se=V.clientHeight||450,ae=new HE;ae.background=new _t(657935),S.current=ae;const te=new Zn(45,$/se,.1,1e3);w.current=te,A();const J=new BE({antialias:!0,alpha:!1});J.setSize($,se),J.setPixelRatio(Math.min(window.devicePixelRatio,2)),J.shadowMap.enabled=!0,J.shadowMap.type=P0,T.current=J,V.contains(J.domElement)||V.appendChild(J.domElement);const k=new YE(16772829,.6);ae.add(k);const j=new Xm(16774634,1.2);j.position.set(-100,120,-100),j.castShadow=!0,ae.add(j);const Q=new Xm(4482696,.4);Q.position.set(100,-50,100),ae.add(Q);const I=new KE(160,16,3355460,2039598);I.position.y=-15,ae.add(I);let ie;const Te=()=>{ie=requestAnimationFrame(Te),T.current&&S.current&&w.current&&T.current.render(S.current,w.current)};Te();const ne=()=>{if(!V||!T.current||!w.current)return;const ye=V.clientWidth,ve=V.clientHeight||450;w.current.aspect=ye/ve,w.current.updateProjectionMatrix(),T.current.setSize(ye,ve)};window.addEventListener("resize",ne);const he=new ResizeObserver(()=>ne());return he.observe(V),()=>{cancelAnimationFrame(ie),window.removeEventListener("resize",ne),he.disconnect(),T.current&&(T.current.dispose(),T.current.domElement.remove(),T.current=null),S.current=null,w.current=null,_.current=null,v.current=null,b.current=null}},[]),Ve.useEffect(()=>{const V=u.current;if(!V)return;const $=k=>{k.button===0&&(W.current=!0),k.button===2&&(O.current=!0),U.current={x:k.clientX,y:k.clientY}},se=k=>{const j=k.clientX-U.current.x,Q=k.clientY-U.current.y;if(U.current={x:k.clientX,y:k.clientY},W.current)z.current.theta-=j*.008,z.current.phi=Math.max(.1,Math.min(Math.PI/2.05,z.current.phi-Q*.008)),A();else if(O.current){const I=z.current.radius*.001;P.current.x-=j*I,P.current.z+=Q*I,A()}},ae=()=>{W.current=!1,O.current=!1},te=k=>{k.preventDefault(),z.current.radius=Math.max(30,Math.min(350,z.current.radius+k.deltaY*.12)),A()},J=k=>k.preventDefault();return V.addEventListener("mousedown",$),window.addEventListener("mousemove",se),window.addEventListener("mouseup",ae),V.addEventListener("wheel",te,{passive:!1}),V.addEventListener("contextmenu",J),()=>{V.removeEventListener("mousedown",$),window.removeEventListener("mousemove",se),window.removeEventListener("mouseup",ae),V.removeEventListener("wheel",te),V.removeEventListener("contextmenu",J)}},[]),Ve.useEffect(()=>{if(!S.current||!s)return;const V=S.current;let $=!1;y(!0);const se=127,ae=new ja(100,100,se,se);return ae.rotateX(-Math.PI/2),(async()=>{try{let J=s,k=null;try{const Q=await fetch(s,{mode:"cors"});if(Q.ok){const I=await Q.blob();k=URL.createObjectURL(I),J=k}}catch(Q){console.warn("Heightmap fetch note, falling back to direct URL:",Q)}const j=new Image;!k&&s.startsWith("http")&&(j.crossOrigin="anonymous"),j.src=J,j.onload=()=>{if($){k&&URL.revokeObjectURL(k);return}const Q=document.createElement("canvas");Q.width=se+1,Q.height=se+1;const I=Q.getContext("2d");if(!I)return;I.drawImage(j,0,0,se+1,se+1);let ie=null;try{ie=I.getImageData(0,0,se+1,se+1).data}catch(Ce){console.warn("Canvas pixel read note:",Ce)}const Te=ae.attributes.position,ne=Te.count,he=new Float32Array(ne);if(ie)for(let Ce=0;Ce<ne;Ce++){const ze=ie[Ce*4]/255;he[Ce]=ze,Te.setY(Ce,ze*12*m)}b.current=he,ae.computeVertexNormals();const ye=new XE;ye.setCrossOrigin("anonymous");const ve=Ce=>{if($)return;Ce.wrapS=Bi,Ce.wrapT=Bi;const ze=new Ua({map:Ce,wireframe:d,roughness:.85,metalness:.15});_.current&&(V.remove(_.current),_.current.geometry.dispose());const mt=new gn(ae,ze);mt.castShadow=!0,mt.receiveShadow=!0,V.add(mt),_.current=mt,y(!1)},be=e||s;ye.load(be,ve,void 0,()=>{if($)return;const Ce=new Ua({color:13132850,wireframe:d,roughness:.9});_.current&&(V.remove(_.current),_.current.geometry.dispose());const ze=new gn(ae,Ce);V.add(ze),_.current=ze,y(!1)}),k&&URL.revokeObjectURL(k)},j.onerror=()=>{if($)return;console.warn("Heightmap image load note, rendering baseline Mars plane");const Q=new Ua({color:13132850,wireframe:d}),I=new gn(ae,Q);V.add(I),_.current=I,y(!1),k&&URL.revokeObjectURL(k)}}catch(J){console.error("Error generating 3D terrain:",J),y(!1)}})(),()=>{$=!0}},[s,e]),Ve.useEffect(()=>{_.current&&_.current.material&&(_.current.material.wireframe=d)},[d]),Ve.useEffect(()=>{if(!_.current||!b.current)return;const V=_.current.geometry,$=V.attributes.position,se=b.current;for(let ae=0;ae<$.count;ae++)$.setY(ae,se[ae]*12*m);$.needsUpdate=!0,V.computeVertexNormals()},[m]),Ve.useEffect(()=>{if(!S.current)return;const V=S.current,$=b.current,se=127,ae=te=>{const[J,k]=te,j=k/512*100-50,Q=J/512*100-50;let I=.5;if($){const ie=Math.min(se,Math.floor(J/512*se)),Te=Math.min(se,Math.floor(k/512*se));I=($[ie*(se+1)+Te]||0)*12*m}return{x:j,y:I,z:Q}};if(N.current&&(V.remove(N.current),N.current=null),r){const te=ae(r),J=new Os,k=new Dl(.2,.2,4,8),j=new Pl({color:1096065}),Q=new gn(k,j);Q.position.y=2,J.add(Q);const I=new nf(1.2,16,16),ie=new Ua({color:1096065,emissive:366185,emissiveIntensity:.6}),Te=new gn(I,ie);Te.position.y=4.5,J.add(Te),J.position.set(te.x,te.y,te.z),V.add(J),N.current=J}if(L.current&&(V.remove(L.current),L.current=null),o){const te=ae(o),J=new Os,k=new Dl(.2,.2,5,8),j=new Pl({color:54015}),Q=new gn(k,j);Q.position.y=2.5,J.add(Q);const I=new tf(1.4,0),ie=new Ua({color:54015,emissive:165063,emissiveIntensity:.7}),Te=new gn(I,ie);Te.position.y=5.5,J.add(Te),J.position.set(te.x,te.y,te.z),V.add(J),L.current=J}},[r,o,m]),Ve.useEffect(()=>{if(!S.current)return;const V=S.current;if(v.current&&(V.remove(v.current),v.current.geometry.dispose(),v.current=null),n.length>1&&b.current){const $=[],se=b.current,ae=127;for(let j=0;j<n.length;j++){const[Q,I]=n[j],ie=I/512*100-50,Te=Q/512*100-50,ne=Math.min(ae,Math.floor(Q/512*ae)),he=Math.min(ae,Math.floor(I/512*ae)),ye=ne*(ae+1)+he,be=(se[ye]||0)*12*m+.8;$.push(new re(ie,be,Te))}const te=new Bn().setFromPoints($),J=new Jd({color:1096065,linewidth:4}),k=new cg(te,J);V.add(k),v.current=k}},[n,m]),M.jsxs("div",{className:"flex flex-col h-full bg-mars-900 rounded-xl border border-mars-700/60 overflow-hidden relative",children:[M.jsxs("div",{className:"bg-mars-800/80 px-3 py-2 border-b border-mars-700/50 flex flex-wrap items-center justify-between gap-2 text-xs font-mono",children:[M.jsxs("div",{className:"flex items-center space-x-2 text-slate-300 min-w-0",children:[M.jsx(Km,{className:"w-4 h-4 text-cyan-400 flex-shrink-0"}),M.jsx("span",{className:"font-semibold text-white truncate text-[11px]",children:"3D SURFACE MODEL"}),c&&M.jsxs("span",{className:"text-[10px] text-emerald-400 bg-emerald-950/70 px-1.5 py-0.5 rounded border border-emerald-800/60 whitespace-nowrap hidden lg:inline",children:[c.min,"m → ",c.max,"m"]})]}),M.jsxs("div",{className:"flex items-center space-x-2 sm:space-x-3 ml-auto",children:[M.jsxs("div",{className:"flex items-center space-x-1.5",children:[M.jsx(w_,{className:"w-3 h-3 text-mars-400"}),M.jsx("span",{className:"text-slate-400 text-[10px]",children:"Exag:"}),M.jsx("input",{type:"range",min:"0.5",max:"4.0",step:"0.1",value:m,onChange:V=>g(parseFloat(V.target.value)),className:"w-16 sm:w-20 accent-mars-500 cursor-pointer h-1.5 bg-mars-700 rounded-lg"}),M.jsxs("span",{className:"text-white w-6 text-[10px]",children:[m.toFixed(1),"x"]})]}),M.jsx("button",{onClick:()=>h(!d),className:`px-2 py-0.5 rounded border text-[10px] transition ${d?"bg-mars-600 text-cyan-300 border-cyan-500":"bg-mars-700/60 text-slate-300 border-mars-600 hover:bg-mars-600"}`,children:"Wireframe"}),M.jsx("button",{onClick:B,className:"p-1 rounded bg-mars-700/60 text-slate-300 border border-mars-600 hover:bg-mars-600 transition",title:"Reset 3D Camera",children:M.jsx(S_,{className:"w-3 h-3"})})]})]}),M.jsxs("div",{className:"w-full flex-1 min-h-[440px] relative cursor-grab active:cursor-grabbing overflow-hidden",children:[M.jsx("div",{ref:u,className:"absolute inset-0 w-full h-full"}),x&&M.jsxs("div",{className:"absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center space-x-2 text-cyan-400 text-xs font-mono z-10 pointer-events-none",children:[M.jsx("span",{className:"w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"}),M.jsx("span",{children:"Generating 3D Martian terrain mesh..."})]}),!s&&M.jsxs("div",{className:"absolute inset-0 flex flex-col items-center justify-center text-slate-500 font-mono text-xs space-y-2 pointer-events-none",children:[M.jsx(p_,{className:"w-8 h-8 text-slate-600"}),M.jsx("span",{children:"DEM elevation heightmap required for 3D visualization"})]}),M.jsx("div",{className:"absolute bottom-2 right-2 bg-mars-950/80 backdrop-blur border border-mars-700/50 rounded px-2 py-1 text-[10px] font-mono text-slate-400 pointer-events-none",children:"Left Drag: Rotate | Right Drag: Pan | Scroll: Zoom"})]})]})},QE=({analysis:s,pathPlan:e,startCoords:n,goalCoords:r,onRunPlanner:o,onSelectTargetGoal:c,onSwapStartGoal:u,onClearPath:d,isPlanning:h,isAnalyzing:m})=>M.jsxs("div",{className:"flex flex-col space-y-4",children:[M.jsxs("div",{className:"bg-mars-800/60 border border-mars-700/60 rounded-xl p-4 space-y-3",children:[M.jsxs("div",{className:"flex items-center justify-between border-b border-mars-700/50 pb-2",children:[M.jsxs("div",{className:"flex items-center space-x-2",children:[M.jsx(b_,{className:"w-4 h-4 text-amber-400"}),M.jsx("h3",{className:"text-xs font-mono font-bold uppercase tracking-wider text-white",children:"Terrain Morphometry (Horn's Method)"})]}),m&&M.jsx("span",{className:"text-[10px] font-mono text-amber-400 animate-pulse",children:"Computing..."})]}),s?M.jsxs("div",{className:"grid grid-cols-2 gap-2 text-[11px] font-mono",children:[M.jsxs("div",{className:"bg-black/40 rounded p-2 border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400 block text-[10px]",children:"MAX SLOPE"}),M.jsxs("span",{className:"text-rose-400 font-bold text-sm",children:[s.terrain_summary.max_slope_deg.toFixed(1),"°"]})]}),M.jsxs("div",{className:"bg-black/40 rounded p-2 border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400 block text-[10px]",children:"MEAN SLOPE"}),M.jsxs("span",{className:"text-slate-200 font-bold text-sm",children:[s.terrain_summary.mean_slope_deg.toFixed(1),"°"]})]}),M.jsxs("div",{className:"bg-black/40 rounded p-2 border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400 block text-[10px]",children:"CAUTION SLOPES (>20°)"}),M.jsxs("span",{className:"text-amber-400 font-bold",children:[s.terrain_summary.pct_slope_gt_20deg.toFixed(1),"% area"]})]}),M.jsxs("div",{className:"bg-black/40 rounded p-2 border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400 block text-[10px]",children:"LETHAL CLIFFS (>30°)"}),M.jsxs("span",{className:"text-red-400 font-bold",children:[s.terrain_summary.pct_slope_gt_30deg.toFixed(1),"% area"]})]})]}):M.jsx("div",{className:"text-xs font-mono text-slate-500 italic py-2 text-center",children:"Run terrain analysis to compute slope & ruggedness metrics"})]}),s&&M.jsxs("div",{className:"bg-mars-800/60 border border-mars-700/60 rounded-xl p-4 space-y-3",children:[M.jsxs("div",{className:"flex items-center justify-between border-b border-mars-700/50 pb-2",children:[M.jsxs("div",{className:"flex items-center space-x-2",children:[M.jsx(kp,{className:"w-4 h-4 text-rose-400"}),M.jsx("h3",{className:"text-xs font-mono font-bold uppercase tracking-wider text-white",children:"Hazard & Uncertainty Engine"})]}),M.jsxs("span",{className:"text-[10px] font-mono px-2 py-0.5 rounded bg-mars-700 text-slate-300",children:["Confidence: ",(s.uncertainty_summary.confidence_score*100).toFixed(0),"%"]})]}),M.jsxs("div",{className:"space-y-2 text-[11px] font-mono",children:[M.jsxs("div",{className:"flex justify-between items-center bg-black/40 p-2 rounded border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400",children:"Mobility Clearance:"}),M.jsxs("span",{className:"text-emerald-400 font-bold",children:[(s.hazard_summary.safe_cells/s.hazard_summary.total_cells*100).toFixed(1),"% Traversable"]})]}),M.jsxs("div",{className:"text-[10px] text-slate-400",children:[M.jsx("span",{className:"block mb-1",children:"Detected Hazard Signatures:"}),M.jsx("div",{className:"flex flex-wrap gap-1",children:s.hazard_summary.hazard_types_detected.map((g,x)=>M.jsx("span",{className:"px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-800/70",children:g},x))})]}),M.jsxs("div",{className:"text-[10px] text-slate-400",children:[M.jsx("span",{className:"block mb-1",children:"Uncertainty Drivers:"}),M.jsx("div",{className:"flex flex-wrap gap-1",children:s.uncertainty_summary.dominant_sources.map((g,x)=>M.jsx("span",{className:"px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/50",children:g},x))})]})]})]}),s&&s.science_targets.length>0&&M.jsxs("div",{className:"bg-mars-800/60 border border-mars-700/60 rounded-xl p-4 space-y-3",children:[M.jsxs("div",{className:"flex items-center space-x-2 border-b border-mars-700/50 pb-2",children:[M.jsx(T_,{className:"w-4 h-4 text-amber-300"}),M.jsx("h3",{className:"text-xs font-mono font-bold uppercase tracking-wider text-white",children:"Scientific Target Discovery"})]}),M.jsx("div",{className:"space-y-2",children:s.science_targets.map(g=>M.jsxs("div",{onClick:()=>c(g.coords_pixel),className:"bg-black/50 hover:bg-mars-700/40 cursor-pointer p-2.5 rounded-lg border border-mars-700/40 hover:border-amber-500/60 transition group space-y-1",children:[M.jsxs("div",{className:"flex items-center justify-between",children:[M.jsx("span",{className:"text-xs font-mono font-bold text-amber-300 group-hover:text-amber-200",children:g.name}),M.jsxs("span",{className:"text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800",children:["Priority: ",g.overall_priority]})]}),M.jsx("p",{className:"text-[10px] text-slate-400",children:g.description}),M.jsxs("div",{className:"flex justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-mars-700/30",children:[M.jsxs("span",{children:["Geo: ",g.geological_score," | Access: ",g.accessibility_score]}),M.jsx("span",{className:"text-cyan-400 group-hover:underline",children:"Click to Target Goal →"})]})]},g.id))})]}),M.jsxs("div",{className:"bg-mars-800/60 border border-mars-700/60 rounded-xl p-4 space-y-3",children:[M.jsxs("div",{className:"flex items-center space-x-2 border-b border-mars-700/50 pb-2",children:[M.jsx(i0,{className:"w-4 h-4 text-emerald-400"}),M.jsx("h3",{className:"text-xs font-mono font-bold uppercase tracking-wider text-white",children:"Autonomous A* Path Planner"})]}),M.jsxs("div",{className:"flex items-center justify-between",children:[M.jsxs("div",{className:"grid grid-cols-2 gap-2 text-[11px] font-mono flex-1 mr-2",children:[M.jsxs("div",{className:"bg-black/40 p-2 rounded border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400 block text-[10px]",children:"START (ROVER)"}),M.jsxs("span",{className:"text-emerald-400 font-bold",children:["[",n[0],", ",n[1],"]"]})]}),M.jsxs("div",{className:"bg-black/40 p-2 rounded border border-mars-700/30",children:[M.jsx("span",{className:"text-slate-400 block text-[10px]",children:"GOAL (TARGET)"}),M.jsxs("span",{className:"text-cyan-400 font-bold",children:["[",r[0],", ",r[1],"]"]})]})]}),u&&M.jsx("button",{onClick:u,className:"px-2.5 py-3 rounded-lg bg-mars-700/70 hover:bg-mars-600 text-slate-200 border border-mars-600 transition text-sm font-bold font-mono",title:"Swap Start and Goal coordinates",children:"⇄"})]}),M.jsxs("button",{onClick:o,disabled:h,className:"w-full py-2.5 rounded-lg font-mono font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-950 border border-emerald-500/50 flex items-center justify-center space-x-2 transition disabled:opacity-50",children:[M.jsx(g0,{className:`w-3.5 h-3.5 fill-current ${h?"animate-spin":""}`}),M.jsx("span",{children:h?"Planning Optimal Path...":"Compute Safe A* Path"})]}),e&&M.jsxs("div",{className:`p-2.5 rounded-lg text-xs font-mono border ${e.success?"bg-emerald-950/60 border-emerald-800 text-emerald-200":"bg-red-950/60 border-red-800 text-red-200"}`,children:[M.jsxs("div",{className:"flex items-center justify-between mb-1",children:[M.jsxs("div",{className:"flex items-center space-x-1.5 font-bold",children:[e.success?M.jsx(h_,{className:"w-4 h-4 text-emerald-400"}):M.jsx(kp,{className:"w-4 h-4 text-red-400"}),M.jsx("span",{children:e.plan.message})]}),d&&M.jsx("button",{onClick:d,className:"text-[10px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-black/40 border border-mars-700/50 transition",title:"Clear computed trajectory",children:"Clear"})]}),e.success&&M.jsxs("div",{className:"mt-2 pt-2 border-t border-emerald-800/50 space-y-2",children:[M.jsxs("div",{className:"grid grid-cols-2 gap-2 text-[11px]",children:[M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"Path Length: "}),M.jsxs("span",{className:"text-white font-bold",children:[e.plan.path_length_steps," steps"]})]}),M.jsxs("div",{children:[M.jsx("span",{className:"text-slate-400",children:"Accumulated Cost: "}),M.jsx("span",{className:"text-emerald-300 font-bold",children:e.plan.total_cost})]})]}),e.plan.elevation_profile&&e.plan.elevation_profile.length>1&&(()=>{const g=e.plan.elevation_profile,x=e.plan.slope_profile||[],y=Math.min(...g),S=Math.max(...g),w=Math.max(1,S-y),T=g[g.length-1]-g[0],_=280,v=60,N=g.map((W,O)=>{const U=O/(g.length-1)*_,z=v-(W-y)/w*(v-12)-6;return{x:U,y:z,elev:W,slope:x[O]||0}}),L=N.map(W=>`${W.x.toFixed(1)},${W.y.toFixed(1)}`).join(" "),b=`0,${v} ${L} ${_},${v}`;return M.jsxs("div",{className:"bg-black/50 rounded-lg p-2.5 border border-emerald-800/40 space-y-1.5",children:[M.jsxs("div",{className:"flex items-center justify-between text-[10px] text-slate-300",children:[M.jsx("span",{className:"font-bold text-emerald-300 flex items-center space-x-1",children:M.jsx("span",{children:"📈 A* TRAVERSE PROFILE GRAPH"})}),M.jsxs("span",{className:"text-slate-400",children:["Δz: ",M.jsx("strong",{className:T>=0?"text-cyan-400":"text-amber-400",children:T>=0?`+${T.toFixed(1)}m`:`${T.toFixed(1)}m`})]})]}),M.jsx("div",{className:"relative w-full h-[65px] select-none",children:M.jsxs("svg",{viewBox:`0 0 ${_} ${v}`,className:"w-full h-full overflow-visible",children:[M.jsx("defs",{children:M.jsxs("linearGradient",{id:"elevGrad",x1:"0",y1:"0",x2:"0",y2:"1",children:[M.jsx("stop",{offset:"0%",stopColor:"#10b981",stopOpacity:"0.45"}),M.jsx("stop",{offset:"100%",stopColor:"#047857",stopOpacity:"0.05"})]})}),M.jsx("line",{x1:"0",y1:v-6,x2:_,y2:v-6,stroke:"#334155",strokeDasharray:"2 2",strokeWidth:"0.8"}),M.jsx("line",{x1:"0",y1:"6",x2:_,y2:"6",stroke:"#334155",strokeDasharray:"2 2",strokeWidth:"0.8"}),M.jsx("polygon",{points:b,fill:"url(#elevGrad)"}),M.jsx("polyline",{points:L,fill:"none",stroke:"#10b981",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round"}),M.jsx("circle",{cx:N[0].x,cy:N[0].y,r:"3",fill:"#10b981",stroke:"#fff",strokeWidth:"1"}),M.jsx("circle",{cx:N[N.length-1].x,cy:N[N.length-1].y,r:"3",fill:"#00d2ff",stroke:"#fff",strokeWidth:"1"})]})}),M.jsxs("div",{className:"flex justify-between text-[9px] text-slate-400 font-mono",children:[M.jsxs("span",{children:["Start: ",M.jsxs("strong",{className:"text-emerald-300",children:[g[0].toFixed(0),"m"]})]}),M.jsxs("span",{children:["Peak: ",M.jsxs("strong",{className:"text-white",children:[S.toFixed(0),"m"]})]}),M.jsxs("span",{children:["Goal: ",M.jsxs("strong",{className:"text-cyan-300",children:[g[g.length-1].toFixed(0),"m"]})]})]})]})})()]})]})]})]});async function JE(s,e,n=5){const r=new FormData;r.append("imagery_id",s),r.append("dem_id",e),r.append("mc_samples",n.toString());const o=await fetch("/api/segment",{method:"POST",body:r});if(!o.ok){const c=await o.json().catch(()=>({detail:"Segmentation failed"}));throw new Error(c.detail||"Segmentation failed")}return o.json()}const ew=()=>{var C;const[s,e]=Ve.useState("CONNECTING"),[n,r]=Ve.useState("MARS-09"),[o,c]=Ve.useState(0),[u,d]=Ve.useState(null),[h,m]=Ve.useState(null),[g,x]=Ve.useState(null),[y,S]=Ve.useState(null),[w,T]=Ve.useState(null),[_,v]=Ve.useState(!1),[N,L]=Ve.useState(null),[b,W]=Ve.useState(!1),[O,U]=Ve.useState("jezero"),[z,P]=Ve.useState([90,90]),[A,B]=Ve.useState([380,390]),[V,$]=Ve.useState(null),[se,ae]=Ve.useState(!1),[te,J]=Ve.useState(null),[k,j]=Ve.useState(!1),[Q,I]=Ve.useState(null),[ie,Te]=Ve.useState(5),[ne,he]=Ve.useState("imagery"),[ye,ve]=Ve.useState(!1);Ve.useEffect(()=>{be()},[]);const be=async()=>{ve(!0);try{try{const le=await P_();e(le.status),r(le.rover_callsign),c(le.registered_datasets_count)}catch(le){console.warn("System status note:",le)}const G=await L_();d(G.imagery),m(G.dem),x(G.dem),S(G.dem_offset),e("ONLINE"),ze(G.imagery.id,G.dem.id).catch(console.warn);try{await mt(G.dem.id)}catch(le){console.warn("Terrain analysis note:",le)}try{const le=await Mu(G.dem.id,z[0],z[1],A[0],A[1]);$(le)}catch(le){console.warn("Initial path plan note:",le)}}catch(G){console.error("Initialization error:",G),e("OFFLINE")}finally{ve(!1)}},Ce=async G=>{U(G),ve(!0),J(null);try{const le=await N_(G);d(le.imagery),m(le.dem),x(le.dem),ze(le.imagery.id,le.dem.id).catch(console.warn);try{await mt(le.dem.id)}catch(me){console.warn("Terrain analysis note:",me)}try{const me=await Mu(le.dem.id,z[0],z[1],A[0],A[1]);$(me)}catch(me){console.warn("Terrain plan calculation note:",me)}}catch(le){console.error("Failed to load terrain preset:",le)}finally{ve(!1)}},ze=async(G,le)=>{v(!0);try{const me=await I_(G,le);T(me)}catch(me){console.error("Validation error:",me)}finally{v(!1)}},mt=async G=>{W(!0);try{const le=await U_(G);L(le)}catch(le){console.error("Terrain analysis error:",le)}finally{W(!1)}},ft=G=>{d(G),J(null),h&&ze(G.id,h.id)},Pt=G=>{m(G),J(null),u&&ze(u.id,G.id),mt(G.id),$(null)},Y=async(G,le)=>{if(!h)return;const me=G??z,pe=le??A;ae(!0);try{const Be=await Mu(h.id,me[0],me[1],pe[0],pe[1]);$(Be)}catch(Be){console.error("Planning error:",Be)}finally{ae(!1)}},rn=G=>{P(G),Y(G,A)},ut=G=>{B(G),Y(z,G)},lt=()=>{const G=z,le=A;P(le),B(G),Y(le,G)},Ke=()=>{$(null)},Tt=async G=>{if(!(!u||!h)){j(!0),I(null);try{const le=await JE(u.id,h.id,G);J(le),he("segmentation")}catch(le){const me=le instanceof Error?le.message:String(le);I(me),console.error("Segmentation error:",le)}finally{j(!1)}}},qe=()=>{switch(ne){case"slope":return(N==null?void 0:N.slope_preview_url)||(h==null?void 0:h.preview_url);case"costmap":return(N==null?void 0:N.costmap_preview_url)||(h==null?void 0:h.preview_url);case"segmentation":return(te==null?void 0:te.segmentation_url)||(u==null?void 0:u.preview_url);case"uncertainty":return(te==null?void 0:te.uncertainty_url)||(u==null?void 0:u.preview_url);case"dem":return h==null?void 0:h.preview_url;case"imagery":default:return(u==null?void 0:u.preview_url)||(h==null?void 0:h.preview_url)}},D=M.jsx(ZE,{heightmapUrl:h==null?void 0:h.heightmap_url,textureUrl:qe(),pathCoords:(V==null?void 0:V.plan.path_coords)||[],startCoords:z,goalCoords:A,elevationRange:(C=h==null?void 0:h.preview)!=null&&C.stats?{min:h.preview.stats.min_elevation_m,max:h.preview.stats.max_elevation_m}:void 0});return M.jsxs("div",{className:"flex flex-col min-h-screen bg-mars-900 text-slate-100",children:[M.jsx(R_,{status:s,roverCallsign:n,datasetCount:o}),M.jsxs("main",{className:"flex-1 p-5 grid grid-cols-12 gap-5 max-w-[1920px] mx-auto w-full",children:[M.jsxs("section",{className:"col-span-12 lg:col-span-3 space-y-4",children:[M.jsx(F_,{imageryRecord:u,demRecord:h,demPrimaryRecord:g,demOffsetRecord:y,onSelectImagery:ft,onSelectDem:Pt,onLoadSamples:be,isLoading:ye,activeTerrainId:O,onSelectTerrain:Ce}),M.jsx(O_,{report:w,isValidating:_}),M.jsx(z_,{segmentationResult:te,isSegmenting:k,error:Q,mcSamples:ie,onMcSamplesChange:Te,onRunSegmentation:()=>Tt(ie),canRun:!!(u&&h)&&!k,activeLayer:ne,onSelectLayer:G=>he(G)})]}),M.jsx("section",{className:"col-span-12 lg:col-span-6 flex flex-col",children:M.jsx(B_,{imageryUrl:u==null?void 0:u.preview_url,demColormapUrl:h==null?void 0:h.preview_url,slopeUrl:N==null?void 0:N.slope_preview_url,costmapUrl:N==null?void 0:N.costmap_preview_url,segmentationUrl:te==null?void 0:te.segmentation_url,uncertaintyUrl:te==null?void 0:te.uncertainty_url,activeLayer:ne,onSelectLayer:he,pathCoords:(V==null?void 0:V.plan.path_coords)||[],exploredNodes:(V==null?void 0:V.plan.explored_nodes)||[],scienceTargets:(N==null?void 0:N.science_targets)||[],startCoords:z,goalCoords:A,onSetStart:rn,onSetGoal:ut,ThreeDViewer:D})}),M.jsx("section",{className:"col-span-12 lg:col-span-3 space-y-4",children:M.jsx(QE,{analysis:N,pathPlan:V,startCoords:z,goalCoords:A,onRunPlanner:()=>Y(),onSelectTargetGoal:G=>{B(G),Y(z,G)},onSwapStartGoal:lt,onClearPath:Ke,isPlanning:se,isAnalyzing:b})})]})]})},tw=()=>M.jsx(ew,{});Jv.createRoot(document.getElementById("root")).render(M.jsx(Xv.StrictMode,{children:M.jsx(tw,{})}));
