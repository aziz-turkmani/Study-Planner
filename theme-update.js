const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
  });
}

const targetDir = path.join(__dirname, 'src/app/(dashboard)');

walkDir(targetDir, (filePath) => {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace hardcoded Tailwind colors to use theme variables
    content = content.replace(/text-gray-900/g, 'text-foreground');
    content = content.replace(/text-gray-[5678]00/g, 'text-muted-foreground');
    content = content.replace(/bg-white/g, 'bg-card');
    content = content.replace(/bg-gray-50/g, 'bg-muted');
    content = content.replace(/border-gray-[234]00/g, 'border-border');

    // Ensure all inputs/textareas/selects have the right text colors and background
    content = content.replace(/<(input|textarea|select)([\s\S]*?)className="([^"]*)"/g, (match, tag, beforeClass, classNames) => {
      let newClasses = classNames.replace(/bg-card|bg-muted/g, ''); 
      if (!newClasses.includes('bg-background')) newClasses += ' bg-background';
      if (!newClasses.includes('text-foreground')) newClasses += ' text-foreground';
      if (!newClasses.includes('placeholder:')) newClasses += ' placeholder:text-muted-foreground';
      return `<${tag}${beforeClass}className="${newClasses.trim().replace(/\s+/g, ' ')}"`;
    });
    
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${filePath}`);
  }
});
