// Workaround: vue-tsc resolves '#imports' for files reached via '#build/*'
// (e.g. .nuxt/ui-image-component.ts) to a module view that lacks the
// @nuxt/image useImage re-export. Re-declare it so the shim typechecks.
import type { useImage as _useImage } from '../node_modules/@nuxt/image/dist/runtime/composables';

declare module '#imports' {
  export const useImage: typeof _useImage;
}
