#!/usr/bin/env node

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

var rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

var demos = [
  { name: 'xyflow', workspace: '@graph-ui/xyflow', port: 5174 },
  { name: 'jointjs', workspace: '@graph-ui/jointjs', port: 5175 },
  { name: 'cytoscape', workspace: '@graph-ui/cytoscape', port: 5176 },
  { name: 'threejs', workspace: '@graph-ui/threejs', port: 5177 },
  { name: 'd3', workspace: '@graph-ui/d3', port: 5178 }
];

var children = [];
var shuttingDown = false;
var remaining = demos.length;
var exitCode = 0;

function prefixStream(stream, name, dest) {
  var leftover = '';

  stream.on('data', function(chunk) {
    leftover += chunk.toString();
    var lines = leftover.split('\n');
    leftover = lines.pop();
    lines.forEach(function(line) {
      dest.write('[' + name + '] ' + line + '\n');
    });
  });

  stream.on('end', function() {
    if (leftover.length > 0) {
      dest.write('[' + name + '] ' + leftover + '\n');
    }
  });
}

function stopChild(child, signal) {
  if (!child.pid) {
    return;
  }

  try {
    process.kill(-child.pid, signal);
  } catch (error) {
    if (error.code !== 'ESRCH') {
      throw error;
    }
  }
}

function stopAll(signal) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  children.forEach(function(child) {
    stopChild(child, signal);
  });
}

function startDemo(demo) {
  var child = spawn('npm', ['run', 'dev', '--workspace=' + demo.workspace], {
    cwd: rootDir,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
    env: process.env
  });

  children.push(child);
  prefixStream(child.stdout, demo.name, process.stdout);
  prefixStream(child.stderr, demo.name, process.stderr);

  child.on('error', function(error) {
    console.error('[' + demo.name + '] failed to start: ' + error.message);
    exitCode = 1;
    stopAll('SIGTERM');
  });

  child.on('exit', function(code, signal) {
    remaining -= 1;

    if (!shuttingDown) {
      var reason = code === null ? ' from ' + signal : ' with code ' + code;
      console.error('[' + demo.name + '] exited' + reason);
      exitCode = code === null || code === 0 ? 1 : code;
      stopAll('SIGTERM');
    }

    if (remaining === 0) {
      process.exit(exitCode);
    }
  });
}

console.log('Starting 5 demos:');
demos.forEach(function(demo) {
  console.log('  ' + demo.name + '  http://localhost:' + demo.port + '/');
});
console.log('Press Ctrl+C to stop.');

demos.forEach(startDemo);

process.on('SIGINT', function() {
  stopAll('SIGINT');
});

process.on('SIGTERM', function() {
  stopAll('SIGTERM');
});
