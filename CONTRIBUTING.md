# Contributing to TruthLens AI

First off, thank you for considering contributing to TruthLens AI! It's people like you that make this project better for everyone.

## Code of Conduct

This project and everyone participating in it is governed by our Code of Conduct. By participating, you are expected to uphold this code.

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the existing issues to avoid duplicates. When you create a bug report, include as many details as possible:

- **Use a clear and descriptive title**
- **Describe the exact steps to reproduce the problem**
- **Provide specific examples**
- **Describe the behavior you observed and what you expected**
- **Include screenshots if relevant**
- **Note your environment** (OS, browser, Node version, etc.)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion:

- **Use a clear and descriptive title**
- **Provide a detailed description of the suggested enhancement**
- **Explain why this enhancement would be useful**
- **List any similar features in other projects**

### Pull Requests

1. **Fork the repo** and create your branch from `main`
2. **Make your changes** following our coding standards
3. **Test your changes** thoroughly
4. **Update documentation** if needed
5. **Write clear commit messages**
6. **Submit a pull request**

## Development Process

### Setup Development Environment

```bash
# Clone your fork
git clone https://github.com/your-username/truthlens-ai.git
cd truthlens-ai

# Install dependencies
npm install

# Create .env file
cp .env.example .env
# Add your API keys to .env

# Start development server
npm run dev
```

### Coding Standards

- **TypeScript**: Use TypeScript for all new code
- **Formatting**: Code is automatically formatted with Prettier
- **Linting**: Follow ESLint rules (`npm run lint`)
- **Type Safety**: Ensure no TypeScript errors (`npm run typecheck`)
- **Comments**: Add comments for complex logic
- **Naming**: Use descriptive variable and function names

### Commit Messages

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
feat: add new feature
fix: bug fix
docs: documentation changes
style: formatting changes
refactor: code refactoring
test: adding tests
chore: maintenance tasks
```

Examples:
```
feat: add URL retry mechanism with exponential backoff
fix: resolve hydration warning in layout component
docs: update README with deployment instructions
```

### Testing

Before submitting a PR:

```bash
# Run type check
npm run typecheck

# Run linter
npm run lint

# Build for production
npm run build

# Test locally
npm run dev
```

### Project Structure

```
truthlens-ai/
├── src/
│   ├── app/              # Next.js app directory
│   │   ├── actions.ts    # Server actions
│   │   ├── layout.tsx    # Root layout
│   │   └── page.tsx      # Homepage
│   ├── components/       # React components
│   │   └── ui/          # UI components
│   ├── lib/             # Utility functions
│   ├── hooks/           # Custom React hooks
│   ├── ai/              # AI/Genkit flows
│   └── firebase/        # Firebase config
├── public/              # Static assets
└── docs/               # Documentation
```

### Adding New Features

1. **Create an issue** first to discuss the feature
2. **Wait for approval** before starting work
3. **Create a feature branch**: `git checkout -b feature/your-feature`
4. **Implement the feature** with tests
5. **Update documentation**
6. **Submit PR** with detailed description

### Code Review Process

1. Maintainers will review your PR
2. Address any requested changes
3. Once approved, your PR will be merged
4. Your contribution will be credited in the README

## Areas for Contribution

### High Priority
- [ ] Multi-language support
- [ ] Improved error handling
- [ ] Performance optimizations
- [ ] Additional content extraction methods
- [ ] Enhanced caching strategies

### Medium Priority
- [ ] Browser extension
- [ ] Mobile app
- [ ] Advanced analytics
- [ ] User authentication
- [ ] API documentation

### Good First Issues
- [ ] UI/UX improvements
- [ ] Documentation updates
- [ ] Bug fixes
- [ ] Test coverage
- [ ] Accessibility improvements

## Questions?

Feel free to open an issue with the `question` label or reach out to the maintainers.

## Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes
- Project documentation

Thank you for contributing to TruthLens AI! 🎉
