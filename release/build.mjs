import { cpSync, existsSync, rmSync } from 'node:fs'
// In the GitHub distribution shared assets live in the original private reader.
if (!existsSync("public/index.html")) throw Error('Run this inside the public release project.')
rmSync('dist', {recursive:true, force:true})
if (!existsSync('public/engine')) {
  for (const f of ['engine','media.mjs','worker.mjs','style.css','icons.svg','dm-sans.woff2','newsreader.woff2','italic.woff2','crowd.webp','grain.svg','logo.svg','licenses.txt'])
    cpSync('../dist/'+f, 'dist/'+f, {recursive:true})
}
cpSync('public','dist',{recursive:true})
