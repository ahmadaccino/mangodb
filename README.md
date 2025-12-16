# MangoDB

<div align="center">

**A modern, open-source MongoDB GUI client built with Electron, React, and TypeScript**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.2-blue.svg)](https://reactjs.org/)
[![Electron](https://img.shields.io/badge/Electron-30.0-blue.svg)](https://www.electronjs.org/)

_A free and open-source alternative to Robo 3T and Studio 3T_

</div>

## ✨ Features

- 🚀 **Modern UI** - Built with React, Tailwind CSS, and shadcn/ui components
- 🔌 **Easy Connection Management** - Save and manage multiple MongoDB connections
- 📝 **Query Editor** - Write and execute MongoDB queries with syntax highlighting
- 📊 **Multiple Result Views** - View query results as tables, trees, or JSON
- 🎨 **Dark Mode** - Beautiful dark and light themes
- ⚡ **Fast & Lightweight** - Built with Electron and Vite for optimal performance
- 🔒 **Secure** - All MongoDB operations run securely in the Electron main process
- 📱 **Cross-Platform** - Works on macOS, Windows, and Linux

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ (or Bun)
- npm, yarn, pnpm, or bun

### Installation

1. Clone the repository:

```bash
git clone https://github.com/yourusername/mangodb.git
cd mangodb
```

2. Install dependencies:

```bash
npm install
# or
bun install
```

3. Start the development server:

```bash
npm run dev
# or
bun run dev
```

### Building

To build the application for production:

```bash
npm run build
# or
bun run build
```

This will create distributable packages in the `dist` directory.

## 📖 Usage

1. **Add a Connection**: Click on the connections manager to add a new MongoDB connection
2. **Select Database**: Choose a database from the sidebar
3. **Write Queries**: Use the query editor to write MongoDB queries
4. **View Results**: Results are displayed in the results pane with multiple view options

### Example Queries

```javascript
// Find all documents in a collection
db.users.find({});

// Find with filter
db.users.find({ age: { $gte: 18 } });

// Aggregate pipeline
db.orders.aggregate([
  { $match: { status: "completed" } },
  { $group: { _id: "$customerId", total: { $sum: "$amount" } } },
]);
```

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **UI Components**: shadcn/ui, Radix UI
- **State Management**: Jotai
- **Editor**: Monaco Editor
- **Backend**: Electron, Node.js
- **Database**: MongoDB Driver
- **Build Tool**: Vite
- **Package Manager**: Bun (or npm/yarn/pnpm)

## 📁 Project Structure

```
mangodb/
├── electron/          # Electron main process code
│   ├── main.ts       # Main process entry point
│   └── preload.ts    # Preload script for IPC
├── src/              # React application source
│   ├── api/         # API layer for MongoDB queries
│   ├── atoms/       # Jotai state atoms
│   ├── components/  # React components
│   ├── hooks/       # Custom React hooks
│   ├── pages/       # Page components
│   └── types/       # TypeScript type definitions
├── public/          # Static assets
└── dist-electron/   # Built Electron files
```

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details on:

- How to set up your development environment
- Our code style and conventions
- How to submit pull requests
- Our issue reporting guidelines

### Quick Start for Contributors

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Commit your changes (`git commit -m 'Add some amazing feature'`)
5. Push to the branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

## 📝 Code of Conduct

This project adheres to a Code of Conduct that all contributors are expected to follow. Please read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before contributing.

## 🔒 Security

If you discover a security vulnerability, please send an email to [security@example.com]. Please do not create a public GitHub issue. See [SECURITY.md](SECURITY.md) for more details.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [MongoDB](https://www.mongodb.com/) for the amazing database
- [Electron](https://www.electronjs.org/) for the cross-platform framework
- [shadcn/ui](https://ui.shadcn.com/) for the beautiful UI components
- [Robo 3T](https://robomongo.org/) and [Studio 3T](https://studio3t.com/) for inspiration

## 📊 Roadmap

- [ ] Query history and favorites
- [ ] Export query results (CSV, JSON)
- [ ] Database schema visualization
- [ ] Index management
- [ ] User authentication support
- [ ] Query performance analysis
- [ ] Multi-tab query editor
- [ ] Connection profiles import/export

## 💬 Support

- 🐛 [Report a Bug](https://github.com/yourusername/mangodb/issues/new?template=bug_report.md)
- 💡 [Request a Feature](https://github.com/yourusername/mangodb/issues/new?template=feature_request.md)
- 📖 [Documentation](https://github.com/yourusername/mangodb/wiki)
- 💬 [Discussions](https://github.com/yourusername/mangodb/discussions)

## ⭐ Star History

If you find this project useful, please consider giving it a star! ⭐

---

Made with ❤️ by the MangoDB community
