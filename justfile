set positional-arguments

default:
    @just --list

setup:
    bun install --frozen-lockfile

run source output:
    @bun handwriting/writeInkPage.ts "$1" "$2"

check: ts-fmt-check ts-lint ts-typecheck ts-unused ts-test

# Format TypeScript handwriting library.
ts-fmt:
    bun run oxfmt handwriting/ unused.config.ts package.json tsconfig.json .oxlintrc.json .oxfmtrc.json

# Check TypeScript formatting without modifying files.
ts-fmt-check:
    bun run oxfmt --check handwriting/ unused.config.ts package.json tsconfig.json .oxlintrc.json .oxfmtrc.json

# Lint TypeScript handwriting library.
ts-lint:
    bun run oxlint --deny-warnings handwriting/ unused.config.ts

# Typecheck TypeScript handwriting library.
ts-typecheck:
    bun run tsc --noEmit

# Check unused TypeScript exports and properties.
ts-unused:
    bun run --bun ts-unused check tsconfig.json

# Run TypeScript handwriting unit tests with coverage.
ts-test:
    bun test --coverage handwriting/

