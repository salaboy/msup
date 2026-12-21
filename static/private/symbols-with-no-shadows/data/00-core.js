/* symbols with no shadows — dictionary core
 *
 * Loaded first. Defines the collection thesis, the description lines each term
 * supports, and the eight groups. Every other file in this directory pushes
 * terms into SWNS.terms. Plain <script> tags, no build step, opens from file://
 */

window.SWNS = {
  title: 'symbols with no shadows',

  /* The thesis prose itself is the `collection` term's `notes` in 08-answer.js,
   * which the page header renders. It is not duplicated here. */

  /* The three ways a symbol can fail to cast a shadow. The thesis argues for
   * these in prose; naming them here makes the structure visible in the header
   * instead of leaving it buried in a paragraph. A term may carry one as
   * `mechanism: 'm1'` — most do not, and the panel simply omits the line. */
  mechanisms: {
    m1: { label: 'no body to cast one',
          text: 'The figure reads as solid, so the eye supplies a body for it. ' +
                'Nothing is actually standing in the light: the solid that is locally ' +
                'correct and globally impossible, the copy whose original was never ' +
                'there, the diagram offered as the structure under something it has ' +
                'never touched.' },
    m2: { label: 'it is the light itself',
          text: 'A source casts nothing, because it is what does the casting. The ' +
                'static that carries the oldest light there is, the monolith lit from ' +
                'nowhere, the self-luminous body in a render with cast shadows ' +
                'switched off.' },
    m3: { label: 'it is already a shadow',
          text: 'A shadow cannot have a shadow. Everything on the cave wall, the flat ' +
                'trace of a higher thing seen edge-on, the script with the language ' +
                'taken out — already a projection, already a dimension short.' }
  },

  /* The lines of the public description. Every term is tagged with the ones it
   * supports, so the table can answer "what is this phrase FOR". */
  lines: {
    l1: { label: 'shadow',          text: 'Shadow — the thing the symbol does not cast.' },
    l2: { label: 'dimension',       text: 'Dimension and parallel universe — a flat trace of something higher.' },
    l3: { label: 'hidden code',     text: 'Hidden code — marks that look readable and refuse to resolve.' },
    l4: { label: 'simulation',      text: 'Simulation — the world as render, with seams.' },
    l5: { label: 'impossible 3D',   text: 'Your brain tries to build an impossible 3D world.' },
    l6: { label: 'signal / noise',  text: 'Signal and noise — meaning competing with static.' },
    l7: { label: 'engineer→artist', text: 'Engineer turned artist — transmutation, the About page.' },
    l8: { label: 'no substance',    text: 'We can build huge things with no substance. They cast no shadows.' }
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
      blurb: 'Truth as a thing withheld by someone — and the pattern-hunger that sells it.' },
    /* Added December 2026 for *shapes with no shadows*: visual references taken
     * from the artist bio, the collection's shape grammar and the record shelf. */
    { id: 'shape',      label: 'Flat black shapes',     color: '#e6e6e6',
      blurb: 'One flat shape on a plain ground, with no shadow: the form every work in the new collection takes.' },
    { id: 'substance',  label: 'No substance',          color: '#bc8a5f',
      blurb: 'Money, fear and faces that are huge and have nothing behind them — and the artists who showed it first.' },
    { id: 'covers',     label: 'Record covers',         color: '#ff6ec7',
      blurb: 'Visuals from the records on Daniel\'s shelf: the cover he already owns is the reference he recognises.' }
  ],

  terms: []
};
