const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const publishDir = path.resolve(__dirname, '../../publish');
const frontendDir = path.join(rootDir, 'frontend');
const backendDir = path.join(rootDir, 'backend');

console.log('🚀 Starting MS Digital CRM Release Build for cPanel...');

// 1. Build Frontend
console.log('📦 Step 1: Building Frontend (Vite Production Bundle)...');
execSync('npm run build', { cwd: frontendDir, stdio: 'inherit' });

// 2. Clean/Create Publish Directory
console.log('🧹 Step 2: Preparing publish directory...');
if (fs.existsSync(publishDir)) {
  fs.rmSync(publishDir, { recursive: true, force: true });
}
fs.mkdirSync(publishDir, { recursive: true });
fs.mkdirSync(path.join(publishDir, 'backend'), { recursive: true });
fs.mkdirSync(path.join(publishDir, 'frontend'), { recursive: true });

// Helper to copy directory recursively
function copyDirRecursive(src, dest, ignoreList = []) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    if (ignoreList.includes(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath, ignoreList);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// 3. Copy Frontend Dist
console.log('📋 Step 3: Copying frontend dist to root and subfolder...');
copyDirRecursive(
  path.join(frontendDir, 'dist'),
  path.join(publishDir, 'frontend', 'dist')
);
// Also copy directly to publish root so web server serves assets instantly
copyDirRecursive(
  path.join(frontendDir, 'dist'),
  publishDir
);

// 4. Copy Backend Files
console.log('📋 Step 4: Copying backend code and assets...');
const backendIgnores = [
  'baileys_auth_info',
  'node_modules',
  '.git',
  '.env' // We provide .env.example for server config
];

copyDirRecursive(backendDir, path.join(publishDir, 'backend'), backendIgnores);

// Ensure backend uploads directory exists
fs.mkdirSync(path.join(publishDir, 'backend', 'uploads'), { recursive: true });

// 5. Copy Root package.json & helper files
console.log('📋 Step 5: Copying root configuration files...');
const rootFilesToCopy = ['package.json', '.cpanel.yml', 'app.js', 'server.js'];
for (const file of rootFilesToCopy) {
  const srcFile = path.join(rootDir, file);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, path.join(publishDir, file));
  }
}

// Always ensure entry point forwarders exist in publish root
const forwarderCode = `module.exports = require('./backend/server.js');\n`;
fs.writeFileSync(path.join(publishDir, 'app.js'), forwarderCode, 'utf8');
fs.writeFileSync(path.join(publishDir, 'server.js'), forwarderCode, 'utf8');

// Create .htaccess for CloudLinux Passenger / Apache Routing & LiteSpeed Cache Bypass
const htaccessContent = `# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION
PassengerAppRoot "/home/msdigita/crm.msdigitalstore.com"
PassengerBaseURI "/"
PassengerNodejs "/home/msdigita/nodevenv/crm.msdigitalstore.com/20/bin/node"
PassengerAppType node
PassengerStartupFile backend/server.js
PassengerAppLogFile "/home/msdigita/crm.msdigitalstore.com/passenger.log"
# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION

# Disable LiteSpeed and Browser HTML Cache
<IfModule LiteSpeed>
  CacheDisable public /
  CacheDisable private /
</IfModule>
<IfModule mod_headers.c>
  <FilesMatch "\\.(html|htm)$">
    Header set Cache-Control "no-cache, no-store, must-revalidate, max-age=0"
    Header set Pragma "no-cache"
    Header set Expires "0"
  </FilesMatch>
</IfModule>
`;
fs.writeFileSync(path.join(publishDir, '.htaccess'), htaccessContent, 'utf8');

// Create deployment guide inside publish folder
const deployGuide = `# 🚀 MS Digital CRM — cPanel Deployment Manual

This folder is ready to deploy directly to your cPanel hosting.

---

## 📋 Fast Deployment Checklist (5 Steps)

### Step 1: Upload Files
1. Zip this entire folder (or use the generated \`crm-cpanel-publish.zip\`).
2. Go to **cPanel > File Manager**.
3. Upload and Extract into your destination directory (e.g., \`public_html/crm\` or subdomain folder \`crm.yourdomain.com\`).

---

### Step 2: Configure Node.js in cPanel
1. Open **cPanel > Setup Node.js App**.
2. Click **Create Application**:
   - **Node.js version:** Select \`18.x\` or \`20.x\` (or higher)
   - **Application mode:** \`Production\`
   - **Application root:** \`crm\` (or the folder where files were extracted)
   - **Application startup file:** \`backend/server.js\`
   - **Application URL:** Select your domain/subdomain
3. Click **Create**.

---

### Step 3: Configure Database & Environment
1. In cPanel **MySQL Databases**, create a database and database user with full privileges.
2. Inside the \`backend/\` folder, create/edit the \`.env\` file (based on \`.env.example\`):
   \`\`\`ini
   PORT=3000
   DB_HOST=localhost
   DB_USER=your_cpanel_db_user
   DB_PASSWORD=your_cpanel_db_password
   DB_NAME=your_cpanel_db_name
   JWT_SECRET=your_secret_jwt_key_here
   \`\`\`

---

### Step 4: Install Dependencies & Run Database Setup
1. In **cPanel > Setup Node.js App**, click **Run NPM Install** (or enter the virtualenv via SSH and run \`npm install --omit=dev\` inside \`backend/\`).
2. If initial database tables need to be created, you can run \`setup.php\` in your browser or run \`node backend/migrations/optimize_database.js\`.

---

### Step 5: Start / Restart Application
1. In **Setup Node.js App**, click **Restart Application**.
2. Visit your domain: \`https://crm.yourdomain.com\` 🎉
`;

fs.writeFileSync(path.join(publishDir, 'README-DEPLOY.md'), deployGuide, 'utf8');

// 6. Create Zip Archive of Publish Folder using AdmZip
console.log('🗜️ Step 6: Creating crm-cpanel-publish.zip archive...');
try {
  const AdmZip = require('adm-zip');
  const zip = new AdmZip();
  const zipPath = path.resolve(__dirname, '../../crm-cpanel-publish.zip');
  
  if (fs.existsSync(zipPath)) {
    try { fs.unlinkSync(zipPath); } catch (e) {}
  }

  zip.addLocalFolder(publishDir);
  zip.writeZip(zipPath);

  const stats = fs.statSync(zipPath);
  console.log(`✅ Zip archive generated (${(stats.size / 1024 / 1024).toFixed(2)} MB) at: ${zipPath}`);
} catch (err) {
  console.warn('⚠️ Zip error:', err.message);
}

console.log('✨ Release build complete!');
console.log(`📂 Publish Folder Location: ${publishDir}`);
