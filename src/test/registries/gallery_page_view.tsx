import type { ComponentProps, ReactElement } from "react";
import {
  readStageSnapshot,
  subscribeStage,
} from "../../lib/core/stage/index.ts";
import { PageView as AppPageView } from "../../main/pages/PageView.tsx";
import { useStoreSnapshot } from "../../main/use_store_snapshot.ts";
import {
  ComponentGallery,
  GALLERY_PAGE,
  GALLERY_SECTION,
} from "../gallery/ComponentGallery.tsx";

/**
 * The app's page view, plus the component gallery at
 * `#/settings/component-gallery`. The e2e builds import this file in place of
 * `src/main/pages/PageView.tsx` (see vite.config.ts), so it exports the same
 * name, and the app's code has no gallery.
 */
export function PageView(
  props: ComponentProps<typeof AppPageView>,
): ReactElement | null {
  const snapshot = useStoreSnapshot(
    props.stage,
    subscribeStage,
    readStageSnapshot,
  );
  const visible = snapshot.visible;
  if (
    visible?.kind === "page" &&
    visible.section === GALLERY_SECTION &&
    visible.page === GALLERY_PAGE
  ) {
    return <ComponentGallery />;
  }
  return <AppPageView {...props} />;
}
