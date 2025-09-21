# Terminology API

A FHIR terminology service backend built with Node.js, TypeScript, and Express.

## Prerequisites

- Node.js 20 or higher
- npm or yarn package manager
- PostgreSQL database
- Elasticsearch (optional, for search functionality)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd terminology-api
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your actual configuration values
```

4. Build the project:
```bash
npm run build
```

## Development

Start the development server:
```bash
npm run dev
```

## Production

Build and start the production server:
```bash
npm run build
npm start
```

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build the project for production
- `npm start` - Start the production server
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage report
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues automatically
- `npm run format` - Format code with Prettier
- `npm run format:check` - Check code formatting

## Environment Variables

See `.env.example` for all required environment variables.

## Project Structure

```
terminology-api/
├── src/                 # Source code
├── scripts/             # Build and deployment scripts
├── docker/              # Docker configuration
├── config/              # Configuration files
├── dist/                # Compiled JavaScript (generated)
├── package.json
├── tsconfig.json
└── README.md
```

## License

MIT
