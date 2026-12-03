# Pixel Engineering

SHIKI Avatar Tools uses a graphite canvas, violet accents, fine grid lines, and a solid surface for controls and prose. The product logos use the existing SHIKI artwork. The site uses system sans-serif typography for Japanese, English and the other supported locales. Monospace is reserved for short technical labels.

## Layout and interaction

The homepage pairs a concise product introduction with a particle sculpture and keeps the tool list, installation, and documentation within reach. The card actions are aligned across products. Smaller screens stack the two hero columns and cards in reading order. The documentation uses an opaque reading surface and restrained background intensity. The footer closes each page with the same pixel grid and an animated horizon around the SHIKI Electronics mark.

Action, focus and active states share the purple accent. Small segmented rules animate on navigation and buttons. The mobile menu and the logo reveal use short steps. The motion control applies across pages, and the reduced-motion preference displays static artwork.

## Effects

The shared engine coordinates time, visibility, device quality, color palettes, and pause state. WebGL draws the ambient ordered dither and wave interference. Canvas draws the projected hero sculpture, the two logo particle fields, and the footer horizon. The Transmute field disperses and reforms around samples from the mark. The Omni Fitter field stretches and redistributes its own samples. Canvas renders the ambient field if WebGL fails. CSS supplies the grid, focus states, and fallback surfaces.

Visible scenes share a capped rendering loop. Narrow screens, constrained devices and sustained slow frames use fewer points and a lower render rate. An offscreen scene stops drawing, and background tabs pause the loop.

## References

- Stringers Graphite Query informed the low-contrast grid, thin separators, typography hierarchy, and restrained accent. Graph Violet informed the reading surfaces and accent links. [Style library](https://stringers.io/styles/) · [Stringers repository and MIT license](https://github.com/komako-workshop/stringers)
- UX Pilot Labs informed the discrete pixels and wave response. MetalForge informed the use of layered shader effects and a logo reveal as a closing motif. [UX Pilot Labs](https://uxpilot.ai/labs) · [MetalForge](https://metalforge.xyz/)
- The engineering listings in BestSaaSWebDesigns informed the placement of documentation and install actions near the introduction and the repeated section grid. [Curated designs](https://bestsaaswebdesigns.com/curated-designs)

The illustrations and effects are original CSS, Canvas, and GLSL. The reference sites are design sources and their code, templates, and artwork are absent from the build.
