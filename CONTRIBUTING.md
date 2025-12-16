# Contributing to MangoDB

First off, thank you for considering contributing to MangoDB! It's people like you that make MangoDB such a great tool.

## Code of Conduct

This project and everyone participating in it is governed by our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the issue list as you might find out that you don't need to create one. When you are creating a bug report, please include as many details as possible:

- **Use a clear and descriptive title**
- **Describe the exact steps to reproduce the problem**
- **Provide specific examples to demonstrate the steps**
- **Describe the behavior you observed after following the steps**
- **Explain which behavior you expected to see instead and why**
- **Include screenshots and animated GIFs if applicable**
- **Include your environment details** (OS, Node.js version, etc.)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, please include:

- **Use a clear and descriptive title**
- **Provide a step-by-step description of the suggested enhancement**
- **Provide specific examples to demonstrate the steps**
- **Describe the current behavior and explain which behavior you expected to see instead**
- **Explain why this enhancement would be useful**

### Pull Requests

- Fill in the required template
- Do not include issue numbers in the PR title
- Include screenshots and animated GIFs in your pull request whenever possible
- Follow the TypeScript and React styleguides
- Include thoughtfully-worded, well-structured tests
- Document new code based on the Documentation Styleguide
- End all files with a newline

## Development Process

### Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/yourusername/mangodb.git`
3. Create a branch: `git checkout -b feature/your-feature-name`
4. Install dependencies: `npm install` or `bun install`
5. Make your changes
6. Test your changes: `npm run lint` and `npm run build`
7. Commit your changes: `git commit -m 'Add some feature'`
8. Push to the branch: `git push origin feature/your-feature-name`
9. Submit a pull request

### Development Setup

```bash
# Install dependencies
npm install
# or
bun install

# Run development server
npm run dev
# or
bun run dev

# Run linter
npm run lint

# Build for production
npm run build
```

### Project Structure

- `electron/` - Electron main process code (Node.js)
- `src/` - React application code
  - `api/` - API layer for MongoDB operations
  - `atoms/` - Jotai state management atoms
  - `components/` - React components
  - `hooks/` - Custom React hooks
  - `pages/` - Page components
  - `types/` - TypeScript type definitions

### Code Style

- We use ESLint for code linting
- We use TypeScript for type safety
- We follow the [Airbnb JavaScript Style Guide](https://github.com/airbnb/javascript) with some modifications
- Use Prettier for code formatting (if configured)
- Use meaningful variable and function names
- Add comments for complex logic
- Keep functions small and focused

### Commit Messages

- Use the present tense ("Add feature" not "Added feature")
- Use the imperative mood ("Move cursor to..." not "Moves cursor to...")
- Limit the first line to 72 characters or less
- Reference issues and pull requests liberally after the first line

Example:

```
Add query history feature

- Store query history in local storage
- Display history in sidebar
- Allow users to re-run previous queries

Fixes #123
```

### Testing

- Write tests for new features
- Ensure all tests pass before submitting a PR
- Test on multiple platforms if possible (macOS, Windows, Linux)

### Documentation

- Update the README.md if needed
- Add JSDoc comments for new functions
- Update CHANGELOG.md with your changes

## Architecture Guidelines

### Electron IPC Communication

- All MongoDB operations should be performed in the Electron main process
- Use IPC (Inter-Process Communication) to communicate between renderer and main process
- Never expose MongoDB client directly to the renderer process

### State Management

- Use Jotai atoms for global state
- Keep component state local when possible
- Use React hooks for component logic

### Component Structure

- Use functional components with hooks
- Keep components small and focused
- Extract reusable logic into custom hooks
- Use TypeScript for all components

## Questions?

If you have questions about contributing, please:

1. Check existing [GitHub Discussions](https://github.com/yourusername/mangodb/discussions)
2. Open a new discussion with the "Question" label
3. Reach out to maintainers

Thank you for contributing to MangoDB! 🎉
