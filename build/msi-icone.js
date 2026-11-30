// electron-builder donne aux fichiers associés l'icône de l'application dans le .msi.
// Ce script, appelé avant la compilation de l'installeur, leur donne l'icône des cartes.
const fs = require('fs');
const path = require('path');

exports.default = async function msiProjectCreated(projectFile) {
  const iconFile = path.join(__dirname, 'idees.ico').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const progId = /(<ProgId Id="[^"]*\.idees" Advertise="yes" Icon=")[^"]*(")/g;
  const source = fs.readFileSync(projectFile, 'utf8');

  if (!progId.test(source) || !source.includes('<Directory Id="TARGETDIR"')) {
    console.warn('msi-icone : association .idees introuvable, les fichiers garderont l’icône de l’application.');
    return;
  }

  const result = source
    .replace(progId, '$1FichierIdees.ico$2 IconIndex="0"')
    .replace('<Directory Id="TARGETDIR"', () => `<Icon Id="FichierIdees.ico" SourceFile="${iconFile}"/>\n    <Directory Id="TARGETDIR"`);
  fs.writeFileSync(projectFile, result);
};
