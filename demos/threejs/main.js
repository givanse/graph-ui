import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { timelines } from '@graph-ui/data';
import { layoutTimelines, LINK_Z } from './layout.js';
import { addVertex } from './vertices.js';
import './style.css';

var TRACK_RADIUS = 0.06;
var NODE_RADIUS = 0.28;
var MIN_TRACK_LENGTH = 0.36;
var TIMELINE_LABEL_GAP = 0.7;
var LINK_COLOR = 0xd1d5db;
var BACKGROUND = 0x111318;

var app = document.getElementById('app');
var layout = layoutTimelines(timelines);
var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(50, app.clientWidth / app.clientHeight, 0.1, 1000);
var renderer = new THREE.WebGLRenderer({ antialias: true });
var labelRenderer = new CSS2DRenderer();
var controls = new OrbitControls(camera, renderer.domElement);
var nodeMeshes = [];
var raycaster = new THREE.Raycaster();
var pointer = new THREE.Vector2();
var linkPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -LINK_Z);
var planeHit = new THREE.Vector3();
var linkDraft = { kind: 'idle' };
var tooltip = document.createElement('div');
tooltip.className = 'tooltip';
tooltip.style.display = 'none';
document.body.appendChild(tooltip);

scene.background = new THREE.Color(BACKGROUND);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(app.clientWidth, app.clientHeight);
app.appendChild(renderer.domElement);

labelRenderer.setSize(app.clientWidth, app.clientHeight);
labelRenderer.domElement.className = 'label-layer';
app.appendChild(labelRenderer.domElement);

controls.enableDamping = true;

scene.add(new THREE.AmbientLight(0xffffff, 0.55));
var keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
keyLight.position.set(8, 10, 16);
scene.add(keyLight);

function makeLabel(text, className) {
  var element = document.createElement('div');
  element.className = className;
  element.textContent = text;
  return new CSS2DObject(element);
}

function makeHandle(node) {
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'node-handle';
  button.dataset.nodeId = node.id;
  button.setAttribute('aria-label', 'Link from ' + node.label);
  button.addEventListener('pointerdown', function(event) {
    onHandlePointerDown(event, node);
  });
  return new CSS2DObject(button);
}

function laidOutNodeById(id) {
  for (var i = 0; i < layout.nodes.length; i++) {
    if (layout.nodes[i].id === id) {
      return layout.nodes[i];
    }
  }
  return null;
}

function addTrack(track) {
  var x0 = track.x0;
  var x1 = track.x1;
  if (x0 === x1) {
    x0 -= MIN_TRACK_LENGTH / 2;
    x1 += MIN_TRACK_LENGTH / 2;
  }
  var length = Math.abs(x1 - x0);
  var geometry = new THREE.CylinderGeometry(TRACK_RADIUS, TRACK_RADIUS, length, 10);
  var material = new THREE.MeshStandardMaterial({ color: track.color });
  var mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.z = Math.PI / 2;
  mesh.position.set((track.x0 + track.x1) / 2, track.y, 0);
  scene.add(mesh);

  var label = makeLabel(track.label, 'timeline-label');
  label.center.set(1, 0.5);
  label.position.set(track.x0 - TIMELINE_LABEL_GAP, track.y, 0);
  scene.add(label);
}

function coincidentKey(node) {
  return node.x + ',' + node.y;
}

function addNodes(nodes) {
  var groups = {};
  nodes.forEach(function(node) {
    var key = coincidentKey(node);
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(node);
  });

  nodes.forEach(function(node) {
    var geometry = new THREE.SphereGeometry(NODE_RADIUS, 24, 16);
    var material = new THREE.MeshStandardMaterial({ color: node.color });
    var mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(node.x, node.y, node.z);
    mesh.userData.node = node;
    nodeMeshes.push(mesh);
    scene.add(mesh);

    var group = groups[coincidentKey(node)];
    var index = group.indexOf(node);
    var label = makeLabel(node.label, 'node-label');
    label.center.set(0.5, 1);
    label.position.set(node.x, node.y + NODE_RADIUS + 0.08 + index * 0.38, node.z);
    scene.add(label);

    var handle = makeHandle(node);
    handle.center.set(0, 0.5);
    handle.position.set(node.x + NODE_RADIUS + 0.08, node.y, node.z);
    scene.add(handle);
  });
}

function addLink(link) {
  var geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(link.x1, link.y1, link.z1),
    new THREE.Vector3(link.x2, link.y2, link.z2)
  ]);
  var material = new THREE.LineBasicMaterial({ color: LINK_COLOR });
  scene.add(new THREE.Line(geometry, material));
}

function layoutBounds(currentLayout) {
  var minX = Infinity;
  var maxX = -Infinity;
  var minY = Infinity;
  var maxY = -Infinity;

  currentLayout.tracks.forEach(function(track) {
    minX = Math.min(minX, track.x0 - TIMELINE_LABEL_GAP - 2.4);
    maxX = Math.max(maxX, track.x1);
    minY = Math.min(minY, track.y);
    maxY = Math.max(maxY, track.y);
  });

  currentLayout.nodes.forEach(function(node) {
    minX = Math.min(minX, node.x);
    maxX = Math.max(maxX, node.x);
    minY = Math.min(minY, node.y - NODE_RADIUS);
    maxY = Math.max(maxY, node.y + NODE_RADIUS + 0.9);
  });

  return {
    minX: minX,
    maxX: maxX,
    minY: minY,
    maxY: maxY
  };
}

function frameCamera(currentLayout) {
  var bounds = layoutBounds(currentLayout);
  var centerX = (bounds.minX + bounds.maxX) / 2;
  var centerY = (bounds.minY + bounds.maxY) / 2;
  var width = bounds.maxX - bounds.minX;
  var height = bounds.maxY - bounds.minY;
  var fov = camera.fov * Math.PI / 180;
  var distanceForHeight = (height / 2) / Math.tan(fov / 2);
  var distanceForWidth = (width / 2) / (Math.tan(fov / 2) * camera.aspect);
  var distance = Math.max(distanceForHeight, distanceForWidth) * 1.2;

  camera.position.set(centerX, centerY, distance);
  camera.near = Math.max(0.1, distance / 100);
  camera.far = distance * 10;
  camera.updateProjectionMatrix();
  controls.target.set(centerX, centerY, 0);
  controls.update();
}

layout.tracks.forEach(addTrack);
addNodes(layout.nodes);
layout.links.forEach(addLink);
frameCamera(layout);

function render() {
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

function animate() {
  requestAnimationFrame(animate);
  render();
}

function resize() {
  var width = app.clientWidth;
  var height = app.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  labelRenderer.setSize(width, height);
}

function showTooltip(event, node) {
  tooltip.style.display = 'block';
  tooltip.style.left = (event.clientX + 12) + 'px';
  tooltip.style.top = (event.clientY + 12) + 'px';
  tooltip.textContent = '';
  var label = document.createElement('div');
  label.className = 'tooltip-label';
  label.textContent = node.label;
  var content = document.createElement('div');
  content.textContent = node.content;
  tooltip.appendChild(label);
  tooltip.appendChild(content);
}

function hideTooltip() {
  tooltip.style.display = 'none';
  renderer.domElement.style.cursor = '';
}

function setPointerFromEvent(event) {
  var rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function nodeFromPointer(event) {
  setPointerFromEvent(event);
  raycaster.setFromCamera(pointer, camera);
  var hits = raycaster.intersectObjects(nodeMeshes, false);
  if (hits.length === 0) {
    return null;
  }
  return hits[0].object.userData.node;
}

function handleNodeFromPoint(event) {
  var element = document.elementFromPoint(event.clientX, event.clientY);
  if (!element || !element.closest) {
    return null;
  }
  var handle = element.closest('.node-handle');
  if (!handle) {
    return null;
  }
  return laidOutNodeById(handle.dataset.nodeId);
}

function nodeFromDrop(event) {
  return handleNodeFromPoint(event) || nodeFromPointer(event);
}

function pointerOnLinkPlane(event) {
  setPointerFromEvent(event);
  raycaster.setFromCamera(pointer, camera);
  return raycaster.ray.intersectPlane(linkPlane, planeHit);
}

function makePreview(source) {
  var geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(source.x, source.y, LINK_Z),
    new THREE.Vector3(source.x, source.y, LINK_Z)
  ]);
  var material = new THREE.LineBasicMaterial({ color: 0xfbbf24 });
  var line = new THREE.Line(geometry, material);
  scene.add(line);
  return line;
}

function setPreviewEnd(line, point) {
  var positions = line.geometry.attributes.position;
  positions.setXYZ(1, point.x, point.y, LINK_Z);
  positions.needsUpdate = true;
}

function clearDraft() {
  if (linkDraft.kind === 'dragging') {
    scene.remove(linkDraft.preview);
    linkDraft.preview.geometry.dispose();
    linkDraft.preview.material.dispose();
  }
  linkDraft = { kind: 'idle' };
  controls.enabled = true;
}

function onHandlePointerDown(event, node) {
  if (event.button !== 0) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  hideTooltip();
  controls.enabled = false;
  linkDraft = {
    kind: 'dragging',
    source: node,
    preview: makePreview(node),
    pointerId: event.pointerId
  };
  if (event.isTrusted) {
    event.currentTarget.setPointerCapture(event.pointerId);
  }
}

function followDraft(event) {
  if (linkDraft.kind !== 'dragging') {
    return;
  }
  var point = pointerOnLinkPlane(event);
  if (!point) {
    return;
  }
  setPreviewEnd(linkDraft.preview, point);
}

function finishDraft(event) {
  if (linkDraft.kind !== 'dragging') {
    return;
  }
  if (event.pointerId !== linkDraft.pointerId) {
    return;
  }
  var source = linkDraft.source;
  var target = nodeFromDrop(event);
  clearDraft();
  if (!target || target.id === source.id) {
    return;
  }
  var vertex = addVertex(timelines, source.id, target.id);
  if (!vertex) {
    return;
  }
  layout = layoutTimelines(timelines);
  addLink(layout.links[layout.links.length - 1]);
}

function onPointerMove(event) {
  if (linkDraft.kind === 'dragging') {
    hideTooltip();
    followDraft(event);
    return;
  }
  var node = nodeFromPointer(event);
  if (!node) {
    hideTooltip();
    return;
  }
  renderer.domElement.style.cursor = 'pointer';
  showTooltip(event, node);
}

renderer.domElement.addEventListener('pointermove', onPointerMove);
renderer.domElement.addEventListener('pointerleave', hideTooltip);
window.addEventListener('pointermove', followDraft);
window.addEventListener('pointerup', finishDraft);
window.addEventListener('pointercancel', finishDraft);

window.addEventListener('resize', resize);
animate();
