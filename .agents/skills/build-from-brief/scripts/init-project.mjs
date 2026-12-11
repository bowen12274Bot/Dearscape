import { readdir, readFile, mkdir, writeFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: node <skill-directory>/scripts/init-project.mjs\nRun from the target project directory. Adds the bundled starter without replacing files. No install, delete, Git changes or network access.');
  process.exit(0);
}
if (args.length) throw new Error('No arguments supported. Run --help for usage.');
const root = process.cwd();
const skill = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const relativeToSkill = path.relative(skill, root);
if (relativeToSkill === '' || (!relativeToSkill.startsWith(`..${path.sep}`) && relativeToSkill !== '..' && !path.isAbsolute(relativeToSkill))) {
  throw new Error('Run from a target project directory outside the skill directory.');
}
const source = path.join(skill, 'assets/starter');
async function exists(file) {
  try { await lstat(file); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}
async function filesAt(dir, relative = '') {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const child = path.join(relative, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Symlink not supported: ${child}`);
    if (entry.isDirectory()) files.push(...await filesAt(path.join(dir, entry.name), child));
    else if (entry.isFile()) files.push(child);
  }
  return files;
}
// A preflight conflict check prevents partial initialization on an existing project.
for (const name of ['package.json', 'src', 'index.html', 'node_modules']) {
  if (await exists(path.join(root, name))) throw new Error(`Existing project detected (${name}); use it without initializing again.`);
}
const files = await filesAt(source);
for (const relative of files) {
  const destination = path.join(root, relative);
  if (await exists(destination)) throw new Error(`Refusing to overwrite ${relative}.`);
  let parent = path.dirname(destination);
  while (parent !== root) {
    if (await exists(parent)) {
      const stat = await lstat(parent);
      if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error(`Unsafe destination: ${parent}`);
    }
    parent = path.dirname(parent);
  }
}
for (const relative of files) {
  const destination = path.join(root, relative);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, await readFile(path.join(source, relative)), { flag: 'wx' });
}
console.log(`Initialized ${files.length} starter files. Next: npm.cmd ci --no-audit --no-fund (Windows), then implement the brief.`);
