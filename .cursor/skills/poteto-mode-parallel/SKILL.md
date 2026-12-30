---
name: poteto-mode-parallel
description: Spawn one agent per graph-ui demo and run /poteto-mode on the passed-in prompt in each. Use when the user asks to apply a prompt across demos, run poteto-mode in parallel, work on every demo, or invokes /poteto-mode-parallel.
disable-model-invocation: true
---

# Poteto mode parallel

spawn a separate agent for each demo

in each use /poteto-mode to work on the passed in prompt

## Demos

A demo is a workspace package under `demos/<tool-name>/`. Discover them from `demos/*/package.json`. If the user named a subset, use only those.

## Run

1. Take the user's prompt as the work each demo must do. Do not rewrite the goal.
2. Spawn every demo agent in one message, in parallel. Use `subagent_type: generalPurpose` so each agent can run `/poteto-mode` itself. Do not use `poteto-agent`; that type is a delegate, not the `/poteto-mode` runner.
3. Give each agent this kickoff:
   - Read and follow `/poteto-mode`.
   - Work only in `demos/<tool-name>/` unless the prompt requires a shared file.
   - Do not edit any other demo.
   - The prompt: the user's prompt, scoped to this demo.
4. Wait for every agent. Report one line per demo: done, blocked, or failed, plus the evidence that agent returned.

## Isolation

Each agent may edit only its own demo folder. Shared files (`packages/`, `data/`, `schemas/`, root `package.json`) stay with the parent unless the prompt is about those files. If two agents would write the same shared file, the parent does that change once after the demo agents finish.
