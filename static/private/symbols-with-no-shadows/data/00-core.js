/* symbols with no shadows — dictionary core
 *
 * Loaded first. Defines the collection thesis, the description lines each term
 * supports, and the eight groups. Every other file in this directory pushes
 * terms into SWNS.terms. Plain <script> tags, no build step, opens from file://
 */

window.SWNS = {
  title: 'symbols with no shadows',

  thesis:
    'A shadow is a projection: light meets an object and loses a dimension. ' +
    'A symbol with no shadow is one of three things — it has no body to cast one, ' +
    'it is the light itself, or it is already a shadow, and shadows cast nothing. ' +
    'The collection lives in that ambiguity: flat marks the eye insists on reading ' +
    'as solid, codes that look readable and are not, geometry that cannot be built.',

  /* The lines of the public description. Every term is tagged with the ones it
   * supports, so the sheet view can answer "what is this phrase FOR". */
  lines: {
    l1: { label: 'shadow',          text: 'Shadow — the thing the symbol does not cast.' },
    l2: { label: 'dimension',       text: 'Dimension and parallel universe — a flat trace of something higher.' },
    l3: { label: 'hidden code',     text: 'Hidden code — marks that look readable and refuse to resolve.' },
    l4: { label: 'simulation',      text: 'Simulation — the world as render, with seams.' },
    l5: { label: 'impossible 3D',   text: 'Your brain tries to build an impossible 3D world.' },
    l6: { label: 'signal / noise',  text: 'Signal and noise — meaning competing with static.' },
    l7: { label: 'engineer→artist', text: 'Engineer turned artist — transmutation, the About page.' }
  },

  /* Where a phrase is safe to use. `reel` tier terms are the simple ones that
   * belong in the reel text itself; everything else is `deep`. */
  uses: {
    caption: 'Caption',
    about:   'About page',
    dm:      'DM reply',
    email:   'Email / collector note',
    title:   'Work title'
  },

  groups: [
    { id: 'shadow',     label: 'Shadow & the double',   color: '#9aa7c7',
      blurb: 'Projection, the shadow self, the double, the shadow left behind with no body.' },
    { id: 'dimension',  label: 'Dimension & simulation', color: '#4cc9f0',
      blurb: 'Flatland, the tesseract, the render, the glitch — higher things seen edge-on.' },
    { id: 'impossible', label: 'Impossible geometry',   color: '#ff8c42',
      blurb: 'Figures the eye assembles into a solid the hand could never build.' },
    { id: 'noise',      label: 'Noise & signal',        color: '#a3e635',
      blurb: 'Entropy, static, self-similarity — how much of the mark is message.' },
    { id: 'cipher',     label: 'Cryptic message',       color: '#ff5d73',
      blurb: 'Scripts nobody can read, and scripts there is nothing to read in.' },
    { id: 'geometry',   label: 'Sacred geometry',       color: '#ffd166',
      blurb: 'Ratio, solid and diagram offered as the structure under appearance.' },
    { id: 'occult',     label: 'Occult & alchemy',      color: '#c77dff',
      blurb: 'As above so below, transmutation, the blackening — the engineer-to-artist arc.' },
    { id: 'answer',     label: 'The easy answer',       color: '#2ec4b6',
      blurb: 'Truth as a thing withheld by someone — and the pattern-hunger that sells it.' }
  ],

  terms: []
};
