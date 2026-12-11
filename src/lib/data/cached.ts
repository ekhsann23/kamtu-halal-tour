import "server-only";
import { cache } from "react";
import { repo } from ".";

/** Dibagi dalam satu request agar layout & halaman tidak membaca ulang. */
export const getSettings = cache(() => repo().getSettings());
export const getPublishedPackages = cache(() => repo().listPackages());
