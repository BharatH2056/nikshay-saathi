const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'apps', 'web', 'src');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) { 
      results.push(file);
    }
  });
  return results;
}

const files = walk(srcDir);

const replacements = [
  { regex: /text-\[0\.48rem\]/g, to: 'text-[0.65rem]' },
  { regex: /text-\[0\.5rem\]/g, to: 'text-[0.7rem]' },
  { regex: /text-\[0\.55rem\]/g, to: 'text-[0.75rem]' },
  { regex: /text-\[0\.6rem\]/g, to: 'text-[0.8rem]' },
  { regex: /text-\[0\.62rem\]/g, to: 'text-[0.8rem]' },
  { regex: /text-\[0\.65rem\]/g, to: 'text-[0.85rem]' },
  { regex: /text-\[0\.68rem\]/g, to: 'text-[0.85rem]' },
  { regex: /text-\[0\.7rem\]/g, to: 'text-[0.9rem]' },
  { regex: /text-\[0\.72rem\]/g, to: 'text-[0.9rem]' },
  { regex: /text-\[0\.75rem\]/g, to: 'text-[0.95rem]' },
  { regex: /text-\[0\.8rem\]/g, to: 'text-base' },
  { regex: /\btext-xs\b/g, to: 'text-sm' },
  { regex: /\btext-sm\b/g, to: 'text-base' },
  { regex: /\btext-base\b/g, to: 'text-lg' },
  // Let's also bump the smaller heading classes
  { regex: /\btext-lg\b/g, to: 'text-xl' },
  { regex: /\btext-xl\b/g, to: 'text-2xl' },
  { regex: /\btext-2xl\b/g, to: 'text-3xl' },
  { regex: /\btext-3xl\b/g, to: 'text-4xl' },
];

let changedCount = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  for (const { regex, to } of replacements) {
    content = content.replace(regex, to);
  }

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    changedCount++;
    console.log(`Updated sizes in ${path.relative(srcDir, file)}`);
  }
}

console.log(`Updated typography classes in ${changedCount} files.`);
