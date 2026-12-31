# graph-ui

Workspace of sibling demos that all render the **same graph data** with different JavaScript UI tools.

The D3 demo lives in `demos/d3`. Other demos are added later. Each one lives in its own folder under `demos/` and reads the shared dataset from `@graph-ui/data`.

## Layout

```
data/timelines.json      Canonical timelines dataset
packages/data            Shared package that exports that dataset
demos/<tool-name>        One package per demo
```

## Shared data

Every demo should import the timelines dataset from the workspace package so the datasets stay in sync:

```js
import { timelines } from '@graph-ui/data';
```

`data/timelines.json` is the source of truth. It follows `schemas/timelines.schema.json`.

## Add a demo

1. Create `demos/<tool-name>/` as a workspace package.
2. Depend on `@graph-ui/data`.
3. From the repo root, run `npm install`.

```json
{
  "name": "@graph-ui/<tool-name>",
  "private": true,
  "type": "module",
  "dependencies": {
    "@graph-ui/data": "*"
  }
}
```

## Scripts

```
npm install
npm test
npm run dev:d3
npm run dev:all
```
