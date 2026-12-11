import "server-only";
import { getDataMode } from "@/config/site";
import type { Repository } from "./repository";
import { localRepository } from "./local";
import { supabaseRepository } from "./supabase";

export function repo(): Repository {
  return getDataMode() === "supabase" ? supabaseRepository : localRepository;
}
