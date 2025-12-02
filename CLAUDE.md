# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This appears to be a new repository in the GTGet project. The repository is currently empty and needs to be initialized with the appropriate project structure.

## Project Type

Based on the repository path `/Users/zhangruofan/code/money/GTGet`, this appears to be a financial/money-related project. The specific domain suggests it may be related to money management, transactions, or financial services.

## Initial Setup

Since this is a new repository, here are the steps to initialize it:

1. **Initialize the project**:
   ```bash
   # For a Node.js/TypeScript project
   npm init -y
   # or
   yarn init -y

   # For a Python project
   python -m venv venv
   source venv/bin/activate
   pip init
   ```

2. **Install common dependencies**:
   ```bash
   # For TypeScript/Node.js
   npm install typescript ts-node @types/node --save-dev
   npx tsc --init

   # For React/frontend
   npm install react react-dom @types/react @types/react-dom

   # For backend API
   npm install express cors dotenv
   npm install @types/express @types/cors --save-dev
   ```

3. **Set up Git** (if not already initialized):
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```

## Common Development Commands

### TypeScript/Node.js Project
- **Build**: `npm run build` or `npx tsc`
- **Start**: `npm start` or `node dist/index.js`
- **Dev mode**: `npm run dev` or `npx ts-node src/index.ts`
- **Test**: `npm test` or `npx jest`
- **Lint**: `npm run lint` or `npx eslint .`
- **Format**: `npm run format` or `npx prettier --write .`

### Python Project
- **Activate virtual environment**: `source venv/bin/activate`
- **Install dependencies**: `pip install -r requirements.txt`
- **Run**: `python main.py`
- **Test**: `python -m pytest`

### Git Commands
- **Commit changes**: `git add . && git commit -m "descriptive message"`
- **Push**: `git push origin main`
- **Pull latest**: `git pull origin main`
- **Create branch**: `git checkout -b feature/name`

## Project Structure Recommendations

### For a TypeScript/Node.js Project
```
src/
├── controllers/     # Request handlers
├── services/        # Business logic
├── models/          # Data models/entities
├── routes/          # API route definitions
├── middleware/      # Express middleware
├── utils/           # Utility functions
├── config/          # Configuration files
└── index.ts         # Entry point

tests/
├── unit/           # Unit tests
├── integration/    # Integration tests
└── e2e/            # End-to-end tests

public/ # Static assets (if applicable)
.env # Environment variables
package.json        # Dependencies
README.md           # Project documentation
tsconfig.json      # TypeScript config
.eslintrc.json      # ESLint config
.prettierrc # Prettier config
```

### For a Python Project
```
src/
├── __init__.py
├── main.py          # Entry point
├── api/             # API endpoints
├── models/          # Data models
├── services/        # Business logic
├── utils/           # Utility functions
└── config/          # Configuration

tests/
├── __init__.py
├── test_unit.py
├── test_integration.py

requirements.txt    # Dependencies
requirements-dev.txt # Development dependencies
.env # Environment variables
README.md # Project documentation
```

## Financial Project Specific Guidance

Since this appears to be a financial/money-related project, consider:

1. **Security**:
   - Always validate and sanitize monetary inputs
   - Implement proper authentication and authorization
   - Consider PCI compliance if handling payments
   - Use HTTPS for all API endpoints

2. **Precision**:
   - Use decimal types for monetary calculations (avoid float/double)
   - Consider libraries like `decimal.js` for Node.js or `decimal.Decimal` for Python
   - Implement proper rounding strategies

3. **Testing**:
   - Include edge cases for monetary calculations
   - Test currency conversion if applicable
   - Validate transaction logic thoroughly

4. **Error Handling**:
   - Provide clear error messages for financial operations
   - Implement proper logging for audit trails
   - Handle currency conversion errors gracefully

## Development Workflow

1. **Branching**: Use feature branches for all new work
2. **Pull Requests**: Always submit PRs for code review
3. **Testing**: Write tests for all new functionality
4. **Documentation**: Update README and code comments as needed
5. **Code Review**: Follow team conventions and style guides

## Environment Setup

1. **Node.js**: Recommended v16+ for LTS support
2. **Python**: Recommended 3.8+ for modern features
3. **Database**: Choose based on requirements (PostgreSQL recommended for financial data)
4. **API**: REST or GraphQL based on team preference

## Recommended Libraries

### Node.js/TypeScript
- **Express/Fastify**: Web frameworks
- **Joi/Zod**: Data validation
- **TypeORM/Prisma**: Database ORM
- **Jest**: Testing framework
- **ESLint/Prettier**: Code quality
- **Winston**: Logging

### Python
- **FastAPI/Flask**: Web frameworks
- **Pydantic**: Data validation
- **SQLAlchemy**: Database ORM
- **Pytest**: Testing framework
- **Black/Flake8**: Code quality

## Next Steps

1. Determine the specific project requirements
2. Choose the appropriate tech stack
3. Initialize the project with the chosen framework
4. Set up CI/CD pipeline
5. Implement core functionality
6. Write comprehensive tests
7. Document APIs and features

This CLAUDE.md will be updated as the project evolves with more specific guidance.