// More motion, under the same rules as motion.mjs: the page is whole without it, the hidden or dimmed state exists only while
// an animation is running, and nothing moves sideways.
const M = (id, fits, css) => ({ axis: 'motion', id, fits, set: () => ({ motionCss: css }) });
const view = (sel, rules, range) => `@supports(animation-timeline:view()){${sel}{${rules};animation-timeline:view();animation-range:${range}}}`;
const ease = 'cubic-bezier(.23,1,.32,1)';

export default [
  // A heading rises from behind the line it stands on. The mask never takes more than the lower part of its last line.
  M('unmask', { lux: 0.4, formal: 0.2 }, `@keyframes cm-m{from{transform:translateY(.45em);clip-path:inset(-.5em -.5em .45em)}to{clip-path:inset(-.5em -.5em -.5em)}}.hero h1{animation:cm-m .8s ${ease} backwards}${view('.sh h2,.end h2,.visit h2', 'animation:cm-m linear both', 'entry 0% entry 100%')}`),
  // Long sentences start in the quiet text colour and take the full one line by line, top down, so it reads the same right to left.
  M('highlight', { formal: 0.3, lux: 0.2, bold: -0.2 }, `@keyframes cm-l{to{background-size:100% 100%}}${view('.quote blockquote,.sh p,.end p', 'color:transparent;background:linear-gradient(var(--ink) 0 0) top/100% 0 no-repeat var(--mut);-webkit-background-clip:text;background-clip:text;animation:cm-l linear both', 'entry 30% cover 50%')}`),
  // Figures and prices tip up into place. The digits themselves are never changed.
  M('roll', { tech: 0.4, bold: 0.2 }, `@keyframes cm-c{from{transform:perspective(500px) translateY(.35em) rotateX(-60deg)}}.fg b{transform-origin:50% 100%;animation:cm-c .9s ${ease} backwards}${view('.k-facts .t,.it .m', 'transform-origin:50% 100%;animation:cm-c linear both', 'entry 0% entry 100%')}`),
  // The picture on the first screen moves a little slower than the page. The timeline is named on the frame, which clips the
  // picture and would otherwise be taken for its scroller. The extra size covers the travel.
  M('drift', { lux: 0.3, warm: 0.2 }, '@keyframes cm-p{from{transform:scale(1.1) translateY(-4%)}to{transform:scale(1.1) translateY(4%)}}@supports(animation-timeline:view()){.hero .vis{view-timeline:--cm-v block}.hero .vis>:is(.art,img){animation:cm-p linear both;animation-timeline:--cm-v}}'),
];
