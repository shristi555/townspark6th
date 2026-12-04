# Mediguard backend

## Getting Started

Install Bun, then bootstrap the workspace:

```bash
bun run setup
```

The package workspaces are tracked as Git submodules:

- `packages/typebox` from `https://github.com/Utsav-56/typebox.git`
- `packages/drizzle-typebox` from `https://github.com/Utsav-56/drizzle-typebox.git`

It runs `git submodule update --init --recursive` and then `bun install` at the root.
The checked-out package directories remain editable. Commit package changes in their
respective repositories, then commit the updated submodule pointer in this repository.

To clone this repository with the packages in one step, use:

```bash
git clone --recurse-submodules <repository-url>
```

## Development

To start the development server run:

```bash
bun run dev
```

Open http://localhost:3000/ with your browser to see the result.
