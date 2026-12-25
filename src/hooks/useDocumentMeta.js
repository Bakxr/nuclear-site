import { useEffect } from "react";
import { PAGE_META, SITE_URL } from "../data/pageMeta.js";

/** Keeps the tab title, description and canonical address on the open page. */
export default function useDocumentMeta(view) {
  useEffect(() => {
    const { path, title, description } = PAGE_META[view] || PAGE_META.home;
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", `${SITE_URL}${path}`);
  }, [view]);
}
