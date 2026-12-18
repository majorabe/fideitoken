import { readFileSync } from "fs";
import path from "path";

const MARCA_DEV = /<!--\s*solo-dev\s*-->[\s\S]*?<!--\s*\/solo-dev\s*-->/g;

export function leerAyudaAdmin() {
  const file = path.join(process.cwd(), "src", "content", "ayuda-admin.md");
  const raw = readFileSync(file, "utf8");
  const visible = process.env.NODE_ENV === "development" ? raw : raw.replace(MARCA_DEV, "");
  return visible.replace(/<!--\s*\/?solo-dev\s*-->/g, "").trim();
}
