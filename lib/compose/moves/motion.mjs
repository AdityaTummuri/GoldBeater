// Motion. Every move only shifts or draws what is already on the page, follows the scroll where the browser can, and is written
// inside the page's "motion allowed" rule, so a reader who asked for none gets none. Nothing starts hidden.
const M = (id, fits, css, more) => ({ axis: 'motion', id, fits, ...more, set: () => ({ motionCss: css }) });
const view = (sel, name, range = 'entry 0% entry 70%') => `@supports(animation-timeline:view()){${sel}{animation:${name} linear both;animation-timeline:view();animation-range:${range}}}`;

export default [
  M('still', { formal: 0.3, bold: -0.3 }, ''),
  M('rise', {}, `@keyframes cm-up{from{transform:translateY(34px)}}${view('.it>li,.sh', 'cm-up')}`, { w: 1.5 }),
  M('slide', { bold: 0.4 }, `@keyframes cm-a{from{transform:translateX(-36px)}}@keyframes cm-b{from{transform:translateX(36px)}}${view('.it>li:nth-child(odd)', 'cm-a')}${view('.it>li:nth-child(even)', 'cm-b')}`),
  M('rule', { formal: 0.4, lux: 0.3 }, `.sh h2::after{content:"";display:block;height:2px;margin-top:.3em;background:var(--field);transform-origin:0 50%}[dir=rtl] .sh h2::after{transform-origin:100% 50%}@keyframes cm-r{from{transform:scaleX(0)}}${view('.sh h2::after', 'cm-r', 'entry 20% cover 45%')}`),
  M('settle', { lux: 0.4 }, `@keyframes cm-z{from{transform:scale(1.09)}}.vis>.art,.vis>img{animation:cm-z 1.8s cubic-bezier(.23,1,.32,1) backwards}@keyframes cm-h{from{transform:translateY(.35em)}}.hero h1{animation:cm-h .7s cubic-bezier(.23,1,.32,1) backwards}`),
];
