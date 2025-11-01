# 🚀 Setup Guide for Mac M2

This guide will help you set up and run the Boys Hostel Management System on your Mac M2 laptop.

## Prerequisites Check

### 1. Install Node.js
```bash
# Check if Node.js is installed
node --version

# If not installed, install using Homebrew
# First install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Then install Node.js (v18 or higher)
brew install node@18
```

### 2. Install Git
```bash
# Check if Git is installed
git --version

# If not installed
brew install git
```

## 🛠️ Installation Steps

### Step 1: Clone the Repository
```bash
# Navigate to where you want to store the project
cd ~/Documents  # or any directory you prefer

# Clone the repository
git clone <repository-url>

# Navigate into the project
cd boys-hostel-management
```

### Step 2: Backend Setup
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Optional: Edit .env file to customize settings
nano .env  # or use any text editor
# Press Ctrl+X, then Y, then Enter to save and exit

# Seed the database with demo data
npm run seed:demo

# Start the backend server
npm run dev
```

You should see:
```
Server running on port 5000
Connected to SQLite database
Database schema initialized successfully
Demo data seeded successfully!
```

**Keep this terminal window open!**

### Step 3: Frontend Setup
Open a **NEW terminal window** (Cmd+T or Cmd+N)

```bash
# Navigate to the project directory
cd ~/Documents/boys-hostel-management  # adjust path if needed

# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the frontend server
npm start
```

The browser should automatically open http://localhost:3000

If not, manually open your browser and go to: **http://localhost:3000**

## 🔑 Login Credentials

Use these credentials to login:
- **Email**: `admin@hostel.com`
- **Password**: `admin123`

## ✅ Verification Checklist

After setup, verify everything is working:

- [ ] Backend running on http://localhost:5000
- [ ] Frontend running on http://localhost:3000
- [ ] Can access login page
- [ ] Can login successfully
- [ ] Dashboard shows statistics
- [ ] Can view students list
- [ ] Can view rooms list
- [ ] Can mark attendance

## 🧪 Testing the Features

### Test Student Management
1. Go to **Students** → Click "Add Student"
2. Fill in the details and submit
3. Click on a student to view details
4. Try assigning a mess to a student

### Test Room Allocation
1. Go to **Rooms** → Click on any room (e.g., R101)
2. Click "Allocate Student"
3. Select an unallocated student and confirm

### Test Attendance
1. Go to **Attendance** → "Today's Attendance"
2. Try marking students present/absent
3. Use "Mark All Present" for bulk operation

## 🛠️ Troubleshooting

### Port Already in Use Error

If you get an error that port 5000 or 3000 is already in use:

```bash
# For port 5000 (backend)
lsof -ti:5000 | xargs kill -9

# For port 3000 (frontend)
lsof -ti:3000 | xargs kill -9
```

Then try starting the servers again.

### Cannot Connect to Backend

1. Make sure backend is running (check terminal)
2. Verify backend URL in `frontend/package.json`:
   ```json
   "proxy": "http://localhost:5000"
   ```
3. Restart both servers

### Database Issues

If you encounter database errors, reset the database:

```bash
cd backend

# Delete the database
rm database/hostel.db

# Re-seed the database
npm run seed:demo
```

### Node Version Compatibility

If you face any compatibility issues on Mac M2:

```bash
# Install Node Version Manager
brew install nvm

# Add to your shell profile
echo 'export NVM_DIR="$HOME/.nvm"' >> ~/.zshrc
echo '[ -s "/opt/homebrew/opt/nvm/nvm.sh" ] && \. "/opt/homebrew/opt/nvm/nvm.sh"' >> ~/.zshrc
source ~/.zshrc

# Install and use Node 18
nvm install 18
nvm use 18
```

### Permission Denied Errors

If you get permission errors:

```bash
# Fix npm permissions
sudo chown -R $(whoami) ~/.npm
sudo chown -R $(whoami) /usr/local/lib/node_modules
```

## 📦 Project Structure

```
boys-hostel-management/
├── backend/                 # Backend API server
│   ├── database/           # SQLite database
│   ├── middleware/         # Authentication middleware
│   ├── routes/            # API routes
│   ├── uploads/           # Uploaded files
│   ├── server.js          # Main server file
│   └── package.json       # Backend dependencies
│
├── frontend/              # React frontend
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── pages/        # Page components
│   │   ├── utils/        # Utility functions
│   │   └── App.js        # Main app component
│   └── package.json      # Frontend dependencies
│
└── README.md             # Main documentation
```

## 🔄 Daily Development Workflow

### Starting the Application

Every time you want to run the application:

**Terminal 1 (Backend):**
```bash
cd ~/Documents/boys-hostel-management/backend
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd ~/Documents/boys-hostel-management/frontend
npm start
```

### Stopping the Application

Press `Ctrl+C` in each terminal window to stop the servers.

## 📊 Demo Data

The system comes pre-loaded with:
- 21 students (PES2UG22CS001 to PES2UG22CS021)
- 10 rooms (R101 to R110)
- 2 mess halls (North Wing, South Wing)
- Sample attendance records
- Sample mess bills

## 💡 Tips for Mac M2

1. **Use iTerm2**: Better terminal experience than default Terminal
   ```bash
   brew install --cask iterm2
   ```

2. **Use VS Code**: Great for editing code
   ```bash
   brew install --cask visual-studio-code
   ```

3. **Rosetta 2**: Usually not needed for Node.js, but if you face issues:
   ```bash
   softwareupdate --install-rosetta
   ```

## 🆘 Need Help?

If you encounter any issues:

1. Check the main [README.md](../README.md)
2. Check the [API Documentation](../API_DOCUMENTATION.md)
3. Make sure both backend and frontend servers are running
4. Check terminal for error messages
5. Try resetting the database (see Troubleshooting section)

## 🎉 Success!

Once everything is running, you should be able to:
- Login with the admin credentials
- View and manage students
- Allocate rooms
- Mark attendance
- Manage mess assignments and bills

Enjoy using the Boys Hostel Management System! 🏠
