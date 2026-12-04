// STELLAR SURVEYOR — make.fun hand-in program.
//
// Stages the finished game and its screenshots into the grader's output
// directory, then asks the kit's dossier builder to write dossier.json
// from exactly those staged files. The program reads the repo, copies
// files in sorted order, and writes nothing time-dependent, so two runs
// stage byte-identical output.
//
// Limits below are the bounty caps from the public spec: dossier source
// text 160 KiB, 4 screenshots of 256 KiB, game folder 993 files / 48 MiB.
import { buildDossier } from "./vendor/makefun-game.ts";
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const ROOT_DIR = resolve(new URL(".", import.meta.url).pathname);

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game: { max_files: 993, max_bytes: 50331648, path_max_bytes: 1000 },
};

// Copy one folder tree, files in sorted order, counting what lands.
function copyTree(rel: string): { files: number; bytes: number } {
  const src = join(ROOT_DIR, rel);
  const dst = join(OUT_DIR, rel);
  if (!existsSync(src)) {
    throw new Error("repo is missing folder: " + rel);
  }
  mkdirSync(dst, { recursive: true });
  let files = 0;
  let bytes = 0;
  const walk = (fromDir: string, toDir: string): void => {
    for (const name of readdirSync(fromDir).sort()) {
      const from = join(fromDir, name);
      const to = join(toDir, name);
      const st = statSync(from);
      if (st.isDirectory()) {
        mkdirSync(to, { recursive: true });
        walk(from, to);
      } else if (st.isFile()) {
        copyFileSync(from, to);
        files += 1;
        bytes += st.size;
      }
    }
  };
  walk(src, dst);
  return { files, bytes };
}

function run(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  const game = copyTree("game");
  const shots = copyTree("screenshots");
  const dossier = buildDossier(OUT_DIR, CAPS);
  const dossierPath = join(OUT_DIR, "dossier.json");
  if (typeof dossier === "string") {
    writeFileSync(dossierPath, dossier, "utf8");
  } else if (dossier instanceof Uint8Array) {
    // Raw dossier bytes: write as-is. JSON.stringify on a Uint8Array
    // would explode each byte into an object entry and blow the cap.
    writeFileSync(dossierPath, dossier);
  } else {
    writeFileSync(dossierPath, JSON.stringify(dossier), "utf8");
  }
  const dossierBytes = statSync(dossierPath).size;
  console.log(
    "[stellar-surveyor] game " + game.files + " files, " + game.bytes +
    " bytes; screenshots " + shots.files + " files; dossier " +
    dossierBytes + " bytes",
  );
}

try {
  run();
} catch (err) {
  console.error("[stellar-surveyor] FAILED: " + (err as Error).message);
  process.exit(1);
}
