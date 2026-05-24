# How to Install npm and Run the Frontend

## Step 1: Install Node.js (which includes npm)

npm comes bundled with Node.js. You need to install Node.js first.

### For Windows:

1. **Download Node.js**:
   - Go to https://nodejs.org/
   - Download the **LTS (Long Term Support)** version (recommended)
   - The installer is typically named like `node-v18.x.x-x64.msi`

2. **Run the Installer**:
   - Double-click the downloaded `.msi` file
   - Follow the installation wizard
   - Accept the license agreement
   - Keep the default installation path (usually `C:\Program Files\nodejs\`)
   - Make sure "Add to PATH" is checked (it's checked by default)
   - Click "Install"

3. **Verify Installation**:
   - Open a **NEW** PowerShell or Command Prompt window
   - Run these commands:
   ```powershell
   node --version
   npm --version
   ```
   - You should see version numbers like `v18.x.x` and `9.x.x`

### Alternative: Using Chocolatey (Windows Package Manager)

If you have Chocolatey installed:
```powershell
choco install nodejs-lts
```

### Alternative: Using Winget (Windows Package Manager)

```powershell
winget install OpenJS.NodeJS.LTS
```

## Step 2: Navigate to Frontend Directory

Open PowerShell or Command Prompt and navigate to the frontend folder:

```powershell
cd C:\Users\KUMARDITYA\Desktop\frontend
```

Or if you're already in the Desktop folder:
```powershell
cd frontend
```

## Step 3: Install Frontend Dependencies

Once you're in the frontend directory, run:

```powershell
npm install
```

This will:
- Read the `package.json` file
- Download all required dependencies
- Install them in the `node_modules` folder
- Create a `package-lock.json` file

**Note**: This may take 2-5 minutes depending on your internet speed.

## Step 4: Start the Development Server

After installation completes successfully, start the app:

```powershell
npm start
```

This will:
- Start the React development server
- Automatically open your browser to `http://localhost:3001`
- Enable hot-reloading (changes reflect immediately)

## Step 5: Access the Application

- The app should automatically open in your default browser
- If not, manually open: `http://localhost:3001`
- You should see the login page

## Troubleshooting

### Issue: "npm is not recognized"

**Solution**: 
1. Close all PowerShell/Command Prompt windows
2. Open a NEW window (this loads the updated PATH)
3. Try `npm --version` again

If still not working:
1. Restart your computer
2. Verify Node.js is installed: Check `C:\Program Files\nodejs\`
3. Manually add to PATH:
   - Search "Environment Variables" in Windows
   - Edit "Path" in System Variables
   - Add: `C:\Program Files\nodejs\`
   - Click OK and restart terminal

### Issue: "EACCES" or Permission Errors

**Solution** (Run PowerShell as Administrator):
```powershell
npm install --force
```

### Issue: "Cannot find module" errors

**Solution**:
```powershell
# Delete node_modules and package-lock.json
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json

# Reinstall
npm install
```

### Issue: Port 3001 already in use

**Solution**:
```powershell
# Kill the process using port 3001
netstat -ano | findstr :3001
# Note the PID and kill it
taskkill /PID <PID> /F

# Or use a different port
$env:PORT=3002; npm start
```

### Issue: Slow installation

**Solution** (Use a faster registry):
```powershell
npm install --registry=https://registry.npmmirror.com
```

## Quick Reference Commands

```powershell
# Check versions
node --version
npm --version

# Navigate to frontend
cd C:\Users\KUMARDITYA\Desktop\frontend

# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build

# Run tests
npm test

# Check for outdated packages
npm outdated

# Update packages
npm update
```

## What Gets Installed

When you run `npm install`, these packages will be installed:

**Core Dependencies:**
- react & react-dom (UI framework)
- @mui/material (Material-UI components)
- recharts (Charts library)
- @tanstack/react-query (Data fetching)
- react-router-dom (Routing)
- axios (HTTP client)
- date-fns (Date utilities)
- notistack (Notifications)
- formik & yup (Forms & validation)

**Development Dependencies:**
- typescript (Type checking)
- @types/* (Type definitions)
- react-scripts (Build tools)
- eslint & prettier (Code quality)
- testing libraries

Total size: ~300-400 MB in `node_modules` folder

## After Successful Installation

You should see:
```
✓ Compiled successfully!

You can now view kpi-dashboard-frontend in the browser.

  Local:            http://localhost:3001
  On Your Network:  http://192.168.x.x:3001

Note that the development build is not optimized.
To create a production build, use npm run build.

webpack compiled successfully
```

## Next Steps After Installation

1. **Login**: Use demo credentials from the login page
2. **Explore Dashboard**: View KPIs and charts
3. **Test Features**: Try date filtering, navigation
4. **Check Backend**: Ensure backend API is running on port 3000
5. **Review Code**: Explore the source code in `src/` folder

## Need Help?

- Check Node.js installation: https://nodejs.org/
- npm documentation: https://docs.npmjs.com/
- React documentation: https://react.dev/
- Material-UI docs: https://mui.com/

## Summary

1. ✅ Install Node.js from https://nodejs.org/
2. ✅ Open NEW terminal window
3. ✅ Navigate to frontend folder
4. ✅ Run `npm install`
5. ✅ Run `npm start`
6. ✅ Open http://localhost:3001

That's it! The frontend will be running and ready to use.